import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  generateOTPForLead,
  verifyOTPCode,
  getOTPById,
  getActiveOTPsForLead,
  resendOTP,
  getOTPStatistics,
  getAllOTPs
} from '../controllers/otp.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateOTPGeneration, validateOTPVerification, validateMongoId, validatePagination, validateSearch } from '../middlewares/validation.middleware.js';

const router = express.Router();

// Strict Rate Limiter for OTP Brute-Force Protection
const otpVerifyLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5, // Limit each IP to 5 OTP verification attempts per window
  message: { success: false, message: 'Too many OTP verification attempts. Please try again after 5 minutes.' }
});

// All routes require authentication
router.use(authenticate);

// Get all OTPs (Admin, Customer Care)
router.get('/', authorize('admin', 'customer_care'), validatePagination, validateSearch, getAllOTPs);

// Generate OTP for lead (admin, customer_care)
router.post('/generate', authorize('admin', 'customer_care'), validateOTPGeneration, generateOTPForLead);

// Verify OTP (With Strict Limiting)
router.post('/verify', otpVerifyLimiter, validateOTPVerification, verifyOTPCode);

// Get OTP statistics (admin)
router.get('/statistics', authorize('admin'), getOTPStatistics);

// Get active OTPs for lead
router.get('/lead/:leadId', validateMongoId('leadId'), getActiveOTPsForLead);

// Get OTP by ID
router.get('/:id', validateMongoId(), getOTPById);

// Resend OTP (admin, customer_care)
router.post('/:id/resend', authorize('admin', 'customer_care'), validateMongoId(), resendOTP);

export default router;
