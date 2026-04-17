import express from 'express';
import {
  createFollowUp,
  getFollowUpById,
  getFollowUps,
  scheduleFollowUp,
  completeFollowUp,
  markFollowUpMissed,
  cancelFollowUp,
  assignFollowUp,
  addFollowUpNote,
  getPendingFollowUps,
  getOverdueFollowUps,
  getFollowUpStatistics
} from '../controllers/followUp.controller.js';
import { authenticate, authorize, isCustomerCare } from '../middlewares/auth.middleware.js';
import { validateMongoId, validatePagination } from '../middlewares/validation.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Create follow-up (admin, customer_care)
router.post('/', authorize('admin', 'customer_care'), createFollowUp);

// Get pending follow-ups
router.get('/pending', getPendingFollowUps);

// Get overdue follow-ups
router.get('/overdue', getOverdueFollowUps);

// Get follow-up statistics (admin)
router.get('/statistics', authorize('admin'), getFollowUpStatistics);

// Get all follow-ups with pagination
router.get('/', validatePagination, getFollowUps);

// Get follow-up by ID
router.get('/:id', validateMongoId(), getFollowUpById);

// Schedule follow-up (customer_care)
router.post('/:id/schedule', isCustomerCare, validateMongoId(), scheduleFollowUp);

// Complete follow-up (customer_care)
router.post('/:id/complete', isCustomerCare, validateMongoId(), completeFollowUp);

// Mark follow-up as missed (customer_care)
router.post('/:id/missed', isCustomerCare, validateMongoId(), markFollowUpMissed);

// Cancel follow-up (admin, customer_care)
router.post('/:id/cancel', authorize('admin', 'customer_care'), validateMongoId(), cancelFollowUp);

// Assign follow-up to customer care (admin)
router.post('/:id/assign', authorize('admin'), validateMongoId(), assignFollowUp);

// Add note to follow-up
router.post('/:id/notes', validateMongoId(), addFollowUpNote);

export default router;
