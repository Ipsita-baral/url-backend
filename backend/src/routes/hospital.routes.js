import express from 'express';
import * as hospitalController from '../controllers/hospital.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/zodValidate.middleware.js';
import { updateHospitalSchema, verifyHospitalSchema } from '../validations/hospital.validation.js';

const router = express.Router();

router.use(authenticate);

// Get all hospitals
router.get('/', hospitalController.getHospitals);

// Get hospital by ID
router.get('/:id', hospitalController.getHospitalById);

// Update hospital profile
router.put('/:id', validate(updateHospitalSchema), hospitalController.updateHospital);

// Verify hospital (admin, customer_care)
router.put('/:id/verify', authorize('admin', 'customer_care'), validate(verifyHospitalSchema), hospitalController.verifyHospital);

export default router;
