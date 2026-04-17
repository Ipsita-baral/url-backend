import express from 'express';
import multer from 'multer';
import { storage } from '../utils/cloudinary.js';
import { uploadFiles, publicUploadFiles } from '../controllers/upload.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Initialize Multer directly wired via stream to Cloudinary
const upload = multer({ 
    storage,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB Limit per file
});

// Primary universally protected endpoint for document drops (CC/Admin)
router.post(
    '/',
    authenticate,
    upload.array('documents', 15), // Allow max 15 files encoded as 'documents'
    uploadFiles
);

// Public endpoint for document submission
router.post(
    '/public/:leadId',
    upload.array('documents', 10), 
    publicUploadFiles
);

export default router;
