import express from 'express';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateMongoId } from '../middlewares/validation.middleware.js';
import {
  getDoctorAvailability,
  updateDoctorAvailability,
  getAvailableDoctors,
  checkAvailabilityConflicts
} from '../controllers/doctorAvailability.controller.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get my availability (doctor)
router.get('/me', getDoctorAvailability);

// Update my availability (doctor)
router.put('/me', updateDoctorAvailability);

// Check for conflicts before updating
router.post('/check-conflicts', checkAvailabilityConflicts);

// Get available doctors by specialty/date (customer_care, admin)
router.get('/available', authorize('admin', 'customer_care'), getAvailableDoctors);

// Admin can view/update any doctor availability
router.get('/:id', authorize('admin'), getDoctorAvailability);
router.put('/:id', authorize('admin'), updateDoctorAvailability);

export default router;

