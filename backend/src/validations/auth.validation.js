import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    firstName: z.string().min(1, 'First name is required').max(50),
    lastName: z.string().min(1, 'Last name is required').max(50),
    email: z.string().email('Valid email is required'),
    phone: z.string().regex(/^[0-9]{10}$/, 'Must be a valid 10-digit phone number'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['admin', 'customer_care', 'doctor', 'hospital', 'marketing_agent', 'accountant']),
    
    // Conditional fields for Doctor
    specialization: z.string().optional(),
    qualification: z.string().optional(),
    experience: z.number().nonnegative().optional(),
    registrationNumber: z.string().optional(),
    consultationFee: z.number().nonnegative().optional(),

    // Conditional fields for Hospital
    hospitalName: z.string().optional(),
    hospitalType: z.enum(['government', 'private', 'trust', 'charitable']).optional(),
    address: z.object({
        street: z.string(),
        city: z.string(),
        state: z.string(),
        pincode: z.string()
    }).optional(),
    contactPerson: z.object({
        name: z.string(),
        phone: z.string().regex(/^[0-9]{10}$/)
    }).optional()
  }).refine((data) => {
    if (data.role === 'doctor') {
      return data.specialization && data.qualification && data.experience !== undefined && data.registrationNumber && data.consultationFee !== undefined;
    }
    if (data.role === 'hospital') {
      return data.hospitalName && data.registrationNumber && data.hospitalType && data.address && data.contactPerson;
    }
    return true;
  }, {
    message: "Missing required fields for specified role",
    path: ["role"]
  })
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Valid email is required'),
    password: z.string().min(1, 'Password is required')
  })
});
