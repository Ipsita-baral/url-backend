import express from 'express';
import { validateLeadGenerator } from '../controllers/partner.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authenticate);

// Validate lead generator by mobile
router.get('/validate-generator', validateLeadGenerator);

export default router;
