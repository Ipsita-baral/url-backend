import express from 'express';
import {
  submitOnboardingForm,
  getPendingOnboardings,
  getOnboardingByToken,
  verifyOnboarding,
  updateOnboardingData,
  generateOnboardingLink,
  resendCredentials,
  resendOnboardingLink,
  sendMissingDataReminder,
  adminAddDocument
} from '../controllers/onboarding.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';

import multer from 'multer';
import { storage } from '../utils/cloudinary.js';
const upload = multer({ storage });

const router = express.Router();

// Public routes
router.post('/submit', submitOnboardingForm);
router.get('/token/:token', getOnboardingByToken);
router.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    res.status(200).json({ 
        success: true, 
        data: { 
            url: req.file.path, 
            publicId: req.file.filename,
            originalName: req.file.originalname 
        } 
    });
});

// Admin & Customer Care routes
router.get('/pending', authenticate, authorize('admin', 'customer_care'), getPendingOnboardings);
router.post('/verify/:userId', authenticate, authorize('admin', 'customer_care'), verifyOnboarding);
router.patch('/update/:userId', authenticate, authorize('admin', 'customer_care'), updateOnboardingData);
router.post('/generate-link', authenticate, authorize('admin', 'customer_care'), generateOnboardingLink);
router.post('/resend-link', authenticate, authorize('admin', 'customer_care'), resendOnboardingLink);
router.post('/resend-credentials/:userId', authenticate, authorize('admin', 'customer_care'), resendCredentials);
router.post('/remind-missing', authenticate, authorize('admin', 'customer_care'), sendMissingDataReminder);
router.post('/add-document', authenticate, authorize('admin', 'customer_care'), adminAddDocument);

export default router;
