import express from 'express';
import {
  createLead,
  getLeads,
  getLeadById,
  updateLeadStatus,
  assignLead,
  updateScreeningNotes,
  addLeadNote,
  getLeadStatistics,
  notifyPayment,
  notifyClinicalLink,
  notifyHospitalChange,
  scheduleFollowUp,
  handleFollowUpAction,
  markNotInterested,
  deleteLead,
  updatePublicLead,
  updateLead,
  getLeadByReviewToken,
  submitDoctorReview,
  notifyDoctorReview,
  toggleLeadClosure,
  reopenLead,
  createBookingLead
} from '../controllers/lead.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/zodValidate.middleware.js';
import { createLeadSchema, updateLeadStatusSchema, assignLeadSchema, updateScreeningNotesSchema, addLeadNoteSchema } from '../validations/lead.validation.js';

const router = express.Router();

// 🛡️ Public routes for submission portal
// 🛡️ Public routes for submission portal
router.get('/public/:id', getLeadById);
router.patch('/public/:id', updatePublicLead);
router.post('/public/booking', createBookingLead);
router.get('/public/review/:token', getLeadByReviewToken);
router.post('/public/review/:token', submitDoctorReview);

router.use(authenticate);

// Create lead (doctor, hospital, marketing_agent)
router.post('/', authorize('doctor', 'hospital', 'marketing_agent', 'customer_care', 'admin'), validate(createLeadSchema), createLead);

// Get all leads with pagination and filters
router.get('/', getLeads);

// Get lead statistics (admin, customer_care)
router.get('/statistics', authorize('admin', 'customer_care'), getLeadStatistics);

// Get lead by ID
router.get('/:id', getLeadById);

// PATCH lead (CC/Admin internal update: patient info, documents, clinical intake)
router.patch('/:id', authorize('admin', 'customer_care'), updateLead);

// Update lead status (admin, customer_care)
router.put('/:id/status', authorize('admin', 'customer_care'), validate(updateLeadStatusSchema), updateLeadStatus);

// Assign doctor and hospital to lead (admin, customer_care)
router.put('/:id/assign', authorize('admin', 'customer_care'), validate(assignLeadSchema), assignLead);

// Update screening notes (admin, customer_care)
router.put('/:id/screening', authorize('admin', 'customer_care'), validate(updateScreeningNotesSchema), updateScreeningNotes);

// Add note to lead
router.post('/:id/notes', validate(addLeadNoteSchema), addLeadNote);

// Trigger Payment Notifications (Email/WhatsApp)
router.post('/:id/notify-payment', authorize('admin', 'customer_care'), notifyPayment);

router.post('/:id/notify-clinical-link', authorize('admin', 'customer_care'), notifyClinicalLink);
router.post('/:id/notify-hospital-change', authorize('admin', 'customer_care'), notifyHospitalChange);
router.post('/:id/notify-doctor-review', authorize('admin', 'customer_care'), notifyDoctorReview);

// Follow-up Management System
router.post('/:id/follow-up', authorize('admin', 'customer_care'), scheduleFollowUp);
router.post('/:id/follow-up-action', authorize('admin', 'customer_care'), handleFollowUpAction);
router.post('/:id/not-interested', authorize('admin', 'customer_care'), markNotInterested);
router.put('/:id/toggle-closure', authorize('admin', 'customer_care'), toggleLeadClosure);
router.put('/:id/reopen', authorize('admin', 'customer_care'), reopenLead);

// Delete lead (soft delete - admin only)
router.delete('/:id', authorize('admin'), deleteLead);

export default router;
