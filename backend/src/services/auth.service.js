import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import MarketingAgent from '../models/MarketingAgent.js';
import ActivityLog from '../models/ActivityLog.js';
import ApiError from '../utils/ApiError.js';
import jwt from 'jsonwebtoken';
import { sendNotification } from '../utils/notificationService.js';
import redisService, { TTL } from './redis.service.js';


export const registerUser = async (data) => {
    const existingUser = await User.findOne({ 
        $or: [{ email: data.email }, { phone: data.phone }] 
    });
      
    if (existingUser) {
        throw new ApiError(400, 'User with this email or phone already exists');
    }

    const user = await User.create({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        password: data.password,
        role: data.role
    });

    if (data.role === 'doctor') {
        await Doctor.create({
            user: user._id,
            specialization: data.specialization,
            qualification: data.qualification,
            experience: data.experience,
            registrationNumber: data.registrationNumber,
            consultationFee: data.consultationFee
        });
    }

    if (data.role === 'hospital') {
        await Hospital.create({
            user: user._id,
            hospitalName: data.hospitalName,
            registrationNumber: data.registrationNumber,
            hospitalType: data.hospitalType,
            address: data.address,
            contactPerson: data.contactPerson
        });
    }

    const token = user.generateAuthToken();
    const refreshToken = user.generateRefreshToken();

    await ActivityLog.logActivity({
        user: user._id,
        action: 'user_registered',
        description: `User ${user.fullName} registered with role ${user.role}`,
        entityType: 'user',
        entityId: user._id,
        metadata: { role: user.role }
    });

    // BUSINESS LOGIC: Send real Welcome / Next-Steps Email
    sendNotification('email', { email: user.email }, {
        subject: `Welcome to DOXEZ - Complete your ${user.role.replace('_', ' ')} Profile`,
        body: `
            <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center; border: 1px solid #143E78; border-radius: 10px; max-width: 600px; margin: auto;">
                <h2 style="color: #143E78;">Welcome to DOXEZ!</h2>
                <p>Hello ${user.firstName},</p>
                <p>Thank you for registering on the DOXEZ Healthcare Ecosystem.</p>
                <p>Your account has been created. Please log in to complete your profile verification and begin operations.</p>
                <p style="margin-top: 20px; font-size: 12px; color: #555;">Best regards,<br/>The DOXEZ Team</p>
            </div>
        `
    }).catch(e => console.error("Welcome email failed:", e.message));

    return { user, token, refreshToken };
};

export const loginUser = async (email, password, ip, userAgent) => {
    const user = await User.findByCredentials(email, password);
    
    user.lastLogin = new Date();
    await user.save();
    
    const token = user.generateAuthToken();
    const refreshToken = user.generateRefreshToken();

    await ActivityLog.logActivity({
        user: user._id,
        action: 'user_login',
        description: `User ${user.fullName} logged in`,
        entityType: 'user',
        entityId: user._id,
        ipAddress: ip,
        userAgent: userAgent
    });

    return { user, token, refreshToken };
};

export const getUserProfile = async (userId, role) => {
    const cacheKey = `user:profile:${userId}`;

    const cached = await redisService.get(cacheKey);
    if (cached) {
        console.log(`[Redis] Serving user profile from cache (${userId})`);
        return cached;
    }

    const user = await User.findById(userId).select('-password');
    let profile = user.toObject();

    if (role === 'doctor') {
        const doctor = await Doctor.findOne({ user: userId });
        if (doctor) profile.doctorProfile = doctor;
    }
    
    if (role === 'hospital') {
        const hospital = await Hospital.findOne({ user: userId });
        if (hospital) profile.hospitalProfile = hospital;
    }

    if (role === 'marketing_agent') {
        const marketing = await MarketingAgent.findOne({ user: userId });
        if (marketing) profile.marketingProfile = marketing;
    }

    // Cache for 30 minutes
    await redisService.set(cacheKey, profile, TTL.LONG);

    return profile;
};


export const updateProfile = async (userId, updateData) => {
    const user = await User.findById(userId);
    
    if (updateData.firstName) user.firstName = updateData.firstName;
    if (updateData.lastName) user.lastName = updateData.lastName;
    if (updateData.phone) user.phone = updateData.phone;
    if (updateData.address) user.address = updateData.address;
    
    await user.save();

    await ActivityLog.logActivity({
        user: user._id,
        action: 'user_updated',
        description: `User ${user.fullName} updated profile`,
        entityType: 'user',
        entityId: user._id
    });

    // 🗑️ Bust the user profile cache
    await redisService.del(`user:profile:${userId}`);
    await redisService.del(`auth:token:${userId}`);

    return user;
};



export const changePassword = async (userId, currentPassword, newPassword) => {
    const user = await User.findById(userId).select('+password');
    
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
       throw new ApiError(400, 'Current password is incorrect');
    }
    
    user.password = newPassword;
    await user.save();

    // 🗑️ Bust the user profile cache on password change
    await redisService.del(`user:profile:${userId}`);
    await redisService.del(`auth:token:${userId}`);

    return true;
};



export const processRefreshToken = async (token) => {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    
    if (!user) {
        throw new ApiError(401, 'Invalid refresh token');
    }
    
    return {
        token: user.generateAuthToken(),
        refreshToken: user.generateRefreshToken()
    };
};
