import * as authService from '../services/auth.service.js';
import User from '../models/User.js';
import ApiResponse from '../utils/ApiResponse.js';
import ActivityLog from '../models/ActivityLog.js';

export const register = async (req, res, next) => {
    try {
        const result = await authService.registerUser(req.body);
        res.status(201).json(new ApiResponse(201, 'User registered successfully', {
            user: {
                id: result.user._id,
                firstName: result.user.firstName,
                lastName: result.user.lastName,
                email: result.user.email,
                phone: result.user.phone,
                role: result.user.role,
                isVerified: result.user.isVerified
            },
            token: result.token,
            refreshToken: result.refreshToken
        }));
    } catch (error) {
        next(error);
    }
};

export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const result = await authService.loginUser(email, password, req.ip, req.get('user-agent'));
        res.status(200).json(new ApiResponse(200, 'Login successful', {
            user: {
                id: result.user._id,
                customId: result.user.customId,
                firstName: result.user.firstName,
                lastName: result.user.lastName,
                email: result.user.email,
                phone: result.user.phone,
                role: result.user.role,
                isVerified: result.user.isVerified,
                lastLogin: result.user.lastLogin
            },
            token: result.token,
            refreshToken: result.refreshToken
        }));
    } catch (error) {
        if (error.message === 'Invalid login credentials') {
            res.status(401).json({ success: false, message: 'Invalid login credentials' });
        } else {
            next(error);
        }
    }
};

export const getProfile = async (req, res, next) => {
    try {
        const profile = await authService.getUserProfile(req.user._id, req.user.role);
        res.status(200).json(new ApiResponse(200, 'Profile retrieved successfully', profile));
    } catch (error) {
        next(error);
    }
};

export const updateProfile = async (req, res, next) => {
    try {
        const user = await authService.updateProfile(req.user._id, req.body);
        res.status(200).json(new ApiResponse(200, 'Profile updated successfully', {
            id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            address: user.address
        }));
    } catch (error) {
        next(error);
    }
};

export const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        await authService.changePassword(req.user._id, currentPassword, newPassword);
        res.status(200).json(new ApiResponse(200, 'Password changed successfully'));
    } catch (error) {
        next(error);
    }
};

export const logout = async (req, res, next) => {
    try {
        await ActivityLog.logActivity({
            user: req.user._id,
            action: 'user_logout',
            description: `User ${req.user.fullName} logged out`,
            entityType: 'user',
            entityId: req.user._id
        });
        
        res.status(200).json(new ApiResponse(200, 'Logged out successfully'));
    } catch (error) {
        next(error);
    }
};

export const refreshToken = async (req, res, next) => {
    try {
        const { refreshToken: token } = req.body;
        if (!token) {
            return res.status(400).json({ success: false, message: 'Refresh token is required' });
        }
        const tokens = await authService.processRefreshToken(token);
        res.status(200).json(new ApiResponse(200, 'Token refreshed successfully', tokens));
    } catch (error) {
        res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }
};

export const markNotificationRead = async (req, res, next) => {
    try {
        const { logId } = req.body;
        await User.findByIdAndUpdate(req.user._id, {
            $addToSet: { readNotifications: logId }
        });
        res.status(200).json(new ApiResponse(200, 'Notification marked as read'));
    } catch (error) {
        next(error);
    }
};

export const clearAllNotifications = async (req, res, next) => {
    try {
        await User.findByIdAndUpdate(req.user._id, {
            $set: { notificationsLastClearedAt: new Date() }
        });
        res.status(200).json(new ApiResponse(200, 'All notifications cleared'));
    } catch (error) {
        next(error);
    }
};

export default { register, login, getProfile, updateProfile, changePassword, logout, refreshToken, markNotificationRead, clearAllNotifications };
