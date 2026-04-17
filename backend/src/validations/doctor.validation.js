import { z } from 'zod';

export const createDoctorSchema = z.object({
  body: z.object({
    userId: z.string().min(1, 'User ID is required'),
    specialization: z.string().min(1, 'Specialization is required'),
    qualification: z.string().min(1, 'Qualification is required'),
    experience: z.number().int().nonnegative('Experience must be a positive number'),
    registrationNumber: z.string().min(1, 'Registration number is required'),
    consultationFee: z.number().nonnegative('Consultation fee must be positive'),
    availableDays: z.array(z.string()).optional(),
    availableTimeSlots: z.array(z.any()).optional(),
    bio: z.string().max(1000).optional(),
    languages: z.array(z.string()).optional()
  })
});

export const updateDoctorSchema = z.object({
  body: z.object({
    specialization: z.string().optional(),
    qualification: z.string().optional(),
    experience: z.number().int().nonnegative().optional(),
    consultationFee: z.number().nonnegative().optional(),
    availableDays: z.array(z.string()).optional(),
    availableTimeSlots: z.array(z.any()).optional(),
    bio: z.string().max(1000).optional(),
    languages: z.array(z.string()).optional()
  })
});

export const verifyDoctorSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'verified', 'rejected'], { required_error: 'Status is required' }),
    rejectionReason: z.string().optional()
  })
});

export const addHospitalAffiliationSchema = z.object({
  body: z.object({
    hospitalId: z.string().min(1, 'Hospital ID is required'),
    isPrimary: z.boolean().optional()
  })
});
