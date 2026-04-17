import { z } from 'zod';

export const createLeadSchema = z.object({
  body: z.object({
    patientName: z.string().min(1, 'Patient name is required').trim(),
    patientPhone: z.string().regex(/^[0-9]{10}$/, 'Must be exactly 10 digits').trim(),
    treatmentRequired: z.string().nullable().optional(),
    disease: z.string().nullable().optional(),
    city: z.string().nullable().optional(),
    source: z.string().nullable().optional(),
    
    // Ownership Identifiers
    isDoctorPerformingSurgery: z.string().nullable().optional(),
    isDoctorOnlyProvidingLead: z.string().nullable().optional(),
    isSurgeryPerformedInTheirHospital: z.string().nullable().optional(),
    isHospitalOnlyProvidingLead: z.string().nullable().optional(),
    isCreatorSurgeon: z.string().nullable().optional(),
    isCreatorAnesthetist: z.string().nullable().optional(),

    // Specific Assignments
    leadProviderDoctorId: z.string().nullable().optional(),
    leadProviderHospitalId: z.string().nullable().optional(),
    assignedSurgeon: z.string().nullable().optional(),
    assignedAnesthetist: z.string().nullable().optional(),
    assignedHospital: z.string().nullable().optional(),

    // Call Center Implementation Fields
    leadGeneratedByType: z.string().nullable().optional(),
    leadGeneratedById: z.string().nullable().optional(),
    leadGeneratedByName: z.string().nullable().optional(),
    patientAge: z.union([z.number(), z.string()]).nullable().optional(),
    patientAddress: z.string().nullable().optional(),
    paymentType: z.array(z.string()).nullable().optional(),
    leadType: z.string().nullable().optional(),
    registrationStep: z.number().nullable().optional(),
    hasAyushmanCard: z.boolean().nullable().optional(),
    
    documents: z.array(z.any()).optional(),
    notes: z.string().nullable().optional(),
    createdBy: z.string().nullable().optional()
  }).passthrough()
});

export const updateLeadStatusSchema = z.object({
  body: z.object({
    status: z.enum([
      'new',
      'screening',
      'patient_ready',
      'doc_verification',
      'clinical_approval',
      'hospital_assignment',
      'scheduling',
      'payment_pending',
      'paid',
      'surgery',
      'closure',
      'payout_processing',
      'not_interested'
    ], { required_error: 'Valid Clinical Status is required' }),
    payload: z.object({}).passthrough().optional(),
    notes: z.string().max(1000).optional()
  })
});

export const assignLeadSchema = z.object({
  body: z.object({
    doctorId: z.string().min(1, 'Doctor ID is required'),
    hospitalId: z.string().min(1, 'Hospital ID is required')
  })
});

export const updateScreeningNotesSchema = z.object({
  body: z.object({
    screeningNotes: z.string().min(1, 'Screening notes are required')
  })
});

export const addLeadNoteSchema = z.object({
  body: z.object({
    content: z.string().min(1, 'Note content is required')
  })
});
