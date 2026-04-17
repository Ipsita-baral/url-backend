import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import VerificationLog from '../models/VerificationLog.js';
import ApiError from '../utils/ApiError.js';
import redisService, { TTL } from './redis.service.js';

export const getDoctors = async (params) => {
    const { page = 1, limit = 10, specialization, verificationStatus, search, sortBy = 'createdAt', sortOrder = 'desc' } = params;

    // Build a deterministic cache key; skip caching for search queries
    const cacheKey = `doctors:${page}:${limit}:${specialization||''}:${verificationStatus||''}:${sortBy}:${sortOrder}`;

    if (!search) {
        const cached = await redisService.get(cacheKey);
        if (cached) {
            console.log(`[Redis] Serving doctor list from cache`);
            return cached;
        }
    }
    
    const query = { isActive: true };
    if (specialization) query.specialization = { $regex: specialization, $options: 'i' };
    if (verificationStatus) query.verificationStatus = verificationStatus;
    if (search) {
        query.$or = [
            { specialization: { $regex: search, $options: 'i' } },
            { registrationNumber: { $regex: search, $options: 'i' } }
        ];
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const doctors = await Doctor.find(query)
      .populate('user', 'firstName lastName email phone')
      .sort(sort).skip(skip).limit(parseInt(limit));
      
    const total = await Doctor.countDocuments(query);
    const result = { 
        doctors, 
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

export const getDoctorById = async (id) => {
    const cacheKey = `doctor:${id}`;

    const cached = await redisService.get(cacheKey);
    if (cached) {
        console.log(`[Redis] Serving doctor from cache (${id})`);
        return cached;
    }

    const doctor = await Doctor.findById(id)
        .populate('user', 'firstName lastName email phone address')
        .populate('hospitals.hospital', 'hospitalName address.city');
    if (!doctor) throw new ApiError(404, 'Doctor not found');

    await redisService.set(cacheKey, doctor, TTL.LONG);
    return doctor;
};

export const updateDoctorProfile = async (id, data, requester) => {
    const doctor = await Doctor.findById(id);
    if (!doctor) throw new ApiError(404, 'Doctor not found');

    if (doctor.user.toString() !== requester._id.toString() && requester.role !== 'admin') {
      throw new ApiError(403, 'Permission denied');
    }

    Object.keys(data).forEach(key => { 
        if (data[key] !== undefined) doctor[key] = data[key]; 
    });
    
    await doctor.save();

    // 🗑️ Invalidate caches
    await redisService.del(`doctor:${id}`);
    await redisService.delByPattern('doctors:*');

    return doctor;
};

export const verifyDoctor = async (id, status, rejectionReason, verifiedBy) => {
    const doctor = await Doctor.findById(id).populate('user');
    if (!doctor) throw new ApiError(404, 'Doctor not found');

    doctor.verificationStatus = status;
    doctor.verifiedBy = verifiedBy;
    doctor.verifiedAt = new Date();
    if (status === 'rejected' && rejectionReason) doctor.rejectionReason = rejectionReason;
    
    await doctor.save();

    await VerificationLog.create({
        entityId: doctor._id,
        entityType: 'Doctor',
        status,
        remarks: rejectionReason || 'Status changed',
        verifiedBy
    });

    await ActivityLog.logActivity({
      user: verifiedBy,
      action: status === 'verified' ? 'doctor_verified' : 'doctor_rejected',
      description: `Doctor ${status === 'verified' ? 'verified' : 'rejected'}`,
      entityType: 'doctor',
      entityId: doctor._id
    });

    // 🗑️ Invalidate caches
    await redisService.del(`doctor:${id}`);
    await redisService.delByPattern('doctors:*');

    return doctor;
};

export const addHospitalAffiliation = async (id, hospitalId, isPrimary) => {
    const doctor = await Doctor.findById(id);
    if (!doctor) throw new ApiError(404, 'Doctor not found');
    await doctor.addHospital(hospitalId, isPrimary);

    // 🗑️ Invalidate individual doctor cache
    await redisService.del(`doctor:${id}`);

    return doctor;
};

export const removeHospitalAffiliation = async (id, hospitalId) => {
    const doctor = await Doctor.findById(id);
    if (!doctor) throw new ApiError(404, 'Doctor not found');
    await doctor.removeHospital(hospitalId);

    // 🗑️ Invalidate individual doctor cache
    await redisService.del(`doctor:${id}`);

    return doctor;
};

