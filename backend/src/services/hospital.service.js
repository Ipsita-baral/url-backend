import Hospital from '../models/Hospital.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import VerificationLog from '../models/VerificationLog.js';
import ApiError from '../utils/ApiError.js';
import redisService, { TTL } from './redis.service.js';

export const getHospitals = async (params) => {
    const { page = 1, limit = 10, city, state, specialty, verificationStatus, search, sortBy = 'createdAt', sortOrder = 'desc' } = params;

    // Deterministic cache key; skip cache when searching
    const cacheKey = `hospitals:${page}:${limit}:${city||''}:${state||''}:${specialty||''}:${verificationStatus||''}:${sortBy}:${sortOrder}`;

    if (!search) {
        const cached = await redisService.get(cacheKey);
        if (cached) {
            console.log(`[Redis] Serving hospital list from cache`);
            return cached;
        }
    }
    
    const query = { isActive: true };
    if (city) query['address.city'] = { $regex: city, $options: 'i' };
    if (state) query['address.state'] = { $regex: state, $options: 'i' };
    if (specialty) query.specialties = { $regex: specialty, $options: 'i' };
    if (verificationStatus) query.verificationStatus = verificationStatus;
    if (search) {
        query.$or = [
            { hospitalName: { $regex: search, $options: 'i' } },
            { 'address.city': { $regex: search, $options: 'i' } }
        ];
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const hospitals = await Hospital.find(query)
      .populate('user', 'firstName lastName email phone')
      .sort(sort).skip(skip).limit(parseInt(limit));
      
    const total = await Hospital.countDocuments(query);
    const result = { 
        hospitals, 
        pagination: { 
            page: parseInt(page), 
            limit: parseInt(limit), 
            total, 
            pages: Math.ceil(total / parseInt(limit)) 
        } 
    };

    if (!search) {
        await redisService.set(cacheKey, result, TTL.MEDIUM);
    }

    return result;
};

export const getHospitalById = async (id) => {
    const cacheKey = `hospital:${id}`;

    const cached = await redisService.get(cacheKey);
    if (cached) {
        console.log(`[Redis] Serving hospital from cache (${id})`);
        return cached;
    }

    const hospital = await Hospital.findById(id)
      .populate('user', 'firstName lastName email phone address')
      .populate('doctors', 'specialization qualification experience');
    if (!hospital) throw new ApiError(404, 'Hospital not found');

    await redisService.set(cacheKey, hospital, TTL.LONG);
    return hospital;
};

export const updateHospitalProfile = async (id, data, requester) => {
    const hospital = await Hospital.findById(id);
    if (!hospital) throw new ApiError(404, 'Hospital not found');

    if (hospital.user.toString() !== requester._id.toString() && requester.role !== 'admin') {
      throw new ApiError(403, 'Permission denied');
    }

    Object.keys(data).forEach(key => { 
        if (data[key] !== undefined) hospital[key] = data[key]; 
    });
    
    await hospital.save();

    // 🗑️ Invalidate caches
    await redisService.del(`hospital:${id}`);
    await redisService.delByPattern('hospitals:*');

    return hospital;
};

export const verifyHospital = async (id, status, rejectionReason, verifiedBy) => {
    const hospital = await Hospital.findById(id).populate('user');
    if (!hospital) throw new ApiError(404, 'Hospital not found');

    hospital.verificationStatus = status;
    hospital.verifiedBy = verifiedBy;
    hospital.verifiedAt = new Date();
    if (status === 'rejected' && rejectionReason) hospital.rejectionReason = rejectionReason;
    
    await hospital.save();

    await VerificationLog.create({
        entityId: hospital._id,
        entityType: 'Hospital',
        status,
        remarks: rejectionReason || 'Status changed',
        verifiedBy
    });

    await ActivityLog.logActivity({
      user: verifiedBy,
      action: status === 'verified' ? 'hospital_verified' : 'hospital_rejected',
      description: `Hospital ${status === 'verified' ? 'verified' : 'rejected'}`,
      entityType: 'hospital',
      entityId: hospital._id
    });

    // 🗑️ Invalidate caches
    await redisService.del(`hospital:${id}`);
    await redisService.delByPattern('hospitals:*');

    return hospital;
};

