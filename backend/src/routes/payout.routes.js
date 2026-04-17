import express from 'express';
import {
  createPayout,
  getPayoutById,
  getPayouts,
  processPayout,
  completePayout,
  failPayout,
  addPayoutNote,
  getPayoutStatistics,
  processAndCompletePayout,
  exportPayoutReport
} from '../controllers/payout.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validatePayoutProcessing, validateMongoId, validatePagination } from '../middlewares/validation.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Create payout (admin only)
router.post('/', authorize('admin'), createPayout);

// Atomic Payout & Closure Process (Recommended for Dashboard)
router.post('/process-atomic', authorize('accountant', 'admin'), processAndCompletePayout);

// Get payout statistics (admin)
router.get('/statistics', authorize('admin'), getPayoutStatistics);

// Export report
router.get('/export', authorize('accountant', 'admin'), exportPayoutReport);

// Get all payouts with pagination
router.get('/', validatePagination, getPayouts);

// Get payout by ID
router.get('/:id', validateMongoId(), getPayoutById);

// Process payout (admin only)
router.post('/:id/process', authorize('accountant', 'admin'), validateMongoId(), validatePayoutProcessing, processPayout);

// Complete payout (admin only)
router.post('/:id/complete', authorize('accountant', 'admin'), validateMongoId(), completePayout);

// Mark payout as failed (admin only)
router.post('/:id/fail', authorize('accountant', 'admin'), validateMongoId(), failPayout);

// Add note to payout
router.post('/:id/notes', validateMongoId(), addPayoutNote);

export default router;
