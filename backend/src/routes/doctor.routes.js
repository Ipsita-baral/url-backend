import express from 'express';
import * as doctorController from '../controllers/doctor.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/zodValidate.middleware.js';
import { updateDoctorSchema, verifyDoctorSchema, addHospitalAffiliationSchema } from '../validations/doctor.validation.js';

const router = express.Router();

router.use(authenticate);

// Get all doctors
router.get('/', doctorController.getDoctors);

// Get doctor by ID
router.get('/:id', doctorController.getDoctorById);

// Update doctor profile
router.put('/:id', validate(updateDoctorSchema), doctorController.updateDoctor);

// Verify doctor (admin, customer_care)
router.put('/:id/verify', authorize('admin', 'customer_care'), validate(verifyDoctorSchema), doctorController.verifyDoctor);

// Add hospital affiliation
router.post('/:id/hospitals', validate(addHospitalAffiliationSchema), doctorController.addHospital);

// Remove hospital affiliation
router.delete('/:id/hospitals/:hospitalId', doctorController.removeHospital);

export default router;
