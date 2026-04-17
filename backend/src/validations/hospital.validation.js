import { z } from 'zod';

export const createHospitalSchema = z.object({
  body: z.object({
    userId: z.string().min(1, 'User ID is required'),
    hospitalName: z.string().min(1, 'Hospital name is required').max(200),
    registrationNumber: z.string().min(1, 'Registration number is required'),
    hospitalType: z.enum(['government', 'private', 'trust', 'charitable'], { required_error: 'Hospital type is required' }),
    address: z.object({
      street: z.string().min(1, 'Street is required'),
      city: z.string().min(1, 'City is required'),
      state: z.string().min(1, 'State is required'),
      pincode: z.string().min(1, 'Pincode is required'),
      country: z.string().optional()
    }),
    contactPerson: z.object({
      name: z.string().min(1, "Contact person name is required"),
      phone: z.string().regex(/^[0-9]{10}$/, "Valid 10-digit phone number is required")
    }),
    bedCount: z.number().int().nonnegative().optional(),
    icuCount: z.number().int().nonnegative().optional(),
    operationTheaters: z.number().int().nonnegative().optional(),
    specialties: z.array(z.string()).optional(),
    facilities: z.array(z.string()).optional(),
    insuranceAccepted: z.boolean().optional(),
    website: z.string().url().optional().or(z.literal('')),
    description: z.string().max(2000).optional()
  })
});

export const updateHospitalSchema = z.object({
  body: z.object({
    hospitalName: z.string().max(200).optional(),
    hospitalType: z.enum(['government', 'private', 'trust', 'charitable']).optional(),
    address: z.object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      pincode: z.string().optional(),
      country: z.string().optional()
    }).optional(),
    contactPerson: z.object({
      name: z.string().optional(),
      phone: z.string().regex(/^[0-9]{10}$/).optional()
    }).optional(),
    bedCount: z.number().int().nonnegative().optional(),
    icuCount: z.number().int().nonnegative().optional(),
    operationTheaters: z.number().int().nonnegative().optional(),
    specialties: z.array(z.string()).optional(),
    facilities: z.array(z.string()).optional(),
    insuranceAccepted: z.boolean().optional(),
    website: z.string().url().optional().or(z.literal('')),
    description: z.string().max(2000).optional()
  })
});

export const verifyHospitalSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'verified', 'rejected'], { required_error: 'Status is required' }),
    rejectionReason: z.string().optional()
  })
});
