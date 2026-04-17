import express from 'express';
import {
  createSurgery,
  getSurgeryById,
  getSurgeries,
  startSurgery,
  completeSurgery,
  cancelSurgery,
  verifySurgeryOTP,
  addSurgeryNote,
  getUpcomingSurgeries,
  getSurgeryStatistics
} from '../controllers/surgery.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateSurgeryCreation, validateMongoId, validatePagination } from '../middlewares/validation.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Create surgery (admin, customer_care)
router.post('/', authorize('admin', 'customer_care'), validateSurgeryCreation, createSurgery);

// Get upcoming surgeries
router.get('/upcoming', getUpcomingSurgeries);

// Get surgery statistics (admin)
router.get('/statistics', authorize('admin'), getSurgeryStatistics);

// Get all surgeries with pagination
router.get('/', validatePagination, getSurgeries);

// Get surgery by ID
router.get('/:id', validateMongoId(), getSurgeryById);

// Start surgery (doctor)
router.post('/:id/start', authorize('doctor'), validateMongoId(), startSurgery);

// Complete surgery (doctor)
router.post('/:id/complete', authorize('doctor'), validateMongoId(), completeSurgery);

// Cancel surgery (admin, customer_care)
router.post('/:id/cancel', authorize('admin', 'customer_care'), validateMongoId(), cancelSurgery);

// Verify OTP for surgery (doctor)
router.post('/:id/verify-otp', authorize('doctor'), validateMongoId(), verifySurgeryOTP);

// Add note to surgery
router.post('/:id/notes', validateMongoId(), addSurgeryNote);

export default router;
