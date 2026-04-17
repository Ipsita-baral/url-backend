import express from 'express';
import {
  createPayment,
  verifyPayment,
  handlePaymentFailure,
  getPaymentById,
  getPayments
} from '../controllers/payment.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateMongoId, validatePagination } from '../middlewares/validation.middleware.js';

const router = express.Router();

// Public Webhook / Callback Route (No Auth)
// Razorpay will hit this to confirm payments automatically
router.post('/webhook', verifyPayment);

// Authenticated Routes
router.use(authenticate);

// Generate Payment Link for a Surgery (Booking)
router.post('/create', authorize('hospital', 'admin', 'customer_care'), createPayment);

// Manual Verification / Callback from Frontend
router.post('/verify', verifyPayment);

// Handle payment failure from UI
router.post('/failure', handlePaymentFailure);

// Admin: Get all payments
router.get('/', authorize('admin'), validatePagination, getPayments);

// Get payment by ID
router.get('/:id', validateMongoId(), getPaymentById);

export default router;
