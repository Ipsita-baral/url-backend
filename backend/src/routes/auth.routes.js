import express from 'express';
import { register, login, getProfile, updateProfile, changePassword, logout, refreshToken, markNotificationRead, clearAllNotifications } from '../controllers/auth.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/zodValidate.middleware.js';
import { registerSchema, loginSchema } from '../validations/auth.validation.js';

const router = express.Router();

// Public routes
router.post('/login', validate(loginSchema), login);
router.post('/refresh-token', refreshToken);

// Protected routes
router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);
router.put('/change-password', authenticate, changePassword);
router.post('/logout', authenticate, logout);

// Notification management
router.put('/notifications/mark-read', authenticate, markNotificationRead);
router.put('/notifications/clear', authenticate, clearAllNotifications);

// Admin only routes
router.post('/register', authenticate, authorize('admin', 'customer_care'), validate(registerSchema), register);

export default router;
