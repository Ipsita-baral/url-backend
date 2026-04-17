import { body, param, query, validationResult } from 'express-validator';

// Middleware to handle validation errors
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
        value: err.value
      }))
    });
  }
  
  next();
};

// Validation rules for user registration
export const validateUserRegistration = [
  body('firstName')
    .trim()
    .notEmpty().withMessage('First name is required')
    .isLength({ max: 50 }).withMessage('First name cannot exceed 50 characters'),
  
  body('lastName')
    .trim()
    .notEmpty().withMessage('Last name is required')
    .isLength({ max: 50 }).withMessage('Last name cannot exceed 50 characters'),
  
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email')
    .normalizeEmail(),
  
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[0-9]{10}$/).withMessage('Please enter a valid 10-digit phone number'),
  
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  
  body('role')
    .notEmpty().withMessage('Role is required')
    .isIn(['admin', 'customer_care', 'doctor', 'hospital', 'marketing_agent', 'accountant'])
    .withMessage('Invalid role'),
  
  handleValidationErrors
];

// Validation rules for user login
export const validateUserLogin = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email')
    .normalizeEmail(),
  
  body('password')
    .notEmpty().withMessage('Password is required'),
  
  handleValidationErrors
];

// Validation rules for doctor creation
export const validateDoctorCreation = [
  body('specialization')
    .trim()
    .notEmpty().withMessage('Specialization is required'),
  
  body('qualification')
    .trim()
    .notEmpty().withMessage('Qualification is required'),
  
  body('experience')
    .notEmpty().withMessage('Experience is required')
    .isInt({ min: 0 }).withMessage('Experience must be a positive number'),
  
  body('registrationNumber')
    .trim()
    .notEmpty().withMessage('Registration number is required'),
  
  body('consultationFee')
    .notEmpty().withMessage('Consultation fee is required')
    .isFloat({ min: 0 }).withMessage('Consultation fee must be a positive number'),
  
  handleValidationErrors
];

// Validation rules for hospital creation
export const validateHospitalCreation = [
  body('hospitalName')
    .trim()
    .notEmpty().withMessage('Hospital name is required')
    .isLength({ max: 200 }).withMessage('Hospital name cannot exceed 200 characters'),
  
  body('registrationNumber')
    .trim()
    .notEmpty().withMessage('Registration number is required'),
  
  body('hospitalType')
    .notEmpty().withMessage('Hospital type is required')
    .isIn(['government', 'private', 'trust', 'charitable'])
    .withMessage('Invalid hospital type'),
  
  body('address.street')
    .trim()
    .notEmpty().withMessage('Street address is required'),
  
  body('address.city')
    .trim()
    .notEmpty().withMessage('City is required'),
  
  body('address.state')
    .trim()
    .notEmpty().withMessage('State is required'),
  
  body('address.pincode')
    .trim()
    .notEmpty().withMessage('Pincode is required'),
  
  body('contactPerson.name')
    .trim()
    .notEmpty().withMessage('Contact person name is required'),
  
  body('contactPerson.phone')
    .trim()
    .notEmpty().withMessage('Contact phone is required')
    .matches(/^[0-9]{10}$/).withMessage('Please enter a valid 10-digit phone number'),
  
  handleValidationErrors
];

// Validation rules for lead creation
export const validateLeadCreation = [
  body('patientName')
    .trim()
    .notEmpty().withMessage('Patient name is required')
    .isLength({ max: 100 }).withMessage('Patient name cannot exceed 100 characters'),
  
  body('patientPhone')
    .trim()
    .notEmpty().withMessage('Patient phone is required')
    .matches(/^[0-9]{10}$/).withMessage('Please enter a valid 10-digit phone number'),
  
  body('patientEmail')
    .optional()
    .trim()
    .isEmail().withMessage('Please enter a valid email')
    .normalizeEmail(),
  
  body('patientAge')
    .optional()
    .isInt({ min: 0, max: 150 }).withMessage('Age must be between 0 and 150'),
  
  body('patientGender')
    .optional()
    .isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  
  body('disease')
    .trim()
    .notEmpty().withMessage('Disease/Requirement is required'),
  
  body('source')
    .notEmpty().withMessage('Lead source is required')
    .isIn(['doctor', 'hospital', 'marketing_agent', 'website', 'referral', 'other'])
    .withMessage('Invalid lead source'),
  
  handleValidationErrors
];

// Validation rules for lead status update
export const validateLeadStatusUpdate = [
  body('status')
    .notEmpty().withMessage('Status is required')
    .isIn([
      'new',
      'contacted',
      'screened',
      'confirmed',
      'payment_pending',
      'paid',
      'surgery',
      'completed'
    ]).withMessage('Invalid status'),
  
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters'),
  
  handleValidationErrors
];

// Validation rules for OTP generation
export const validateOTPGeneration = [
  body('leadId')
    .notEmpty().withMessage('Lead ID is required')
    .isMongoId().withMessage('Invalid lead ID'),
  
  body('recipientType')
    .notEmpty().withMessage('Recipient type is required')
    .isIn(['doctor', 'hospital']).withMessage('Invalid recipient type'),
  
  body('recipientId')
    .notEmpty().withMessage('Recipient ID is required')
    .isMongoId().withMessage('Invalid recipient ID'),
  
  handleValidationErrors
];

// Validation rules for OTP verification
export const validateOTPVerification = [
  body('otpId')
    .notEmpty().withMessage('OTP ID is required')
    .isMongoId().withMessage('Invalid OTP ID'),
  
  body('code')
    .notEmpty().withMessage('OTP code is required')
    .isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
    .isNumeric().withMessage('OTP must contain only numbers'),
  
  handleValidationErrors
];

// Validation rules for payment creation
export const validatePaymentCreation = [
  body('leadId')
    .notEmpty().withMessage('Lead ID is required')
    .isMongoId().withMessage('Invalid lead ID'),
  
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
  
  handleValidationErrors
];

// Validation rules for surgery creation
export const validateSurgeryCreation = [
  body('leadId')
    .notEmpty().withMessage('Lead ID is required')
    .isMongoId().withMessage('Invalid lead ID'),
  
  body('doctorId')
    .notEmpty().withMessage('Doctor ID is required')
    .isMongoId().withMessage('Invalid doctor ID'),
  
  body('hospitalId')
    .notEmpty().withMessage('Hospital ID is required')
    .isMongoId().withMessage('Invalid hospital ID'),
  
  body('surgeryType')
    .trim()
    .notEmpty().withMessage('Surgery type is required'),
  
  body('surgeryName')
    .trim()
    .notEmpty().withMessage('Surgery name is required'),
  
  body('scheduledDate')
    .notEmpty().withMessage('Scheduled date is required')
    .isISO8601().withMessage('Invalid date format'),
  
  body('scheduledTime')
    .trim()
    .notEmpty().withMessage('Scheduled time is required'),
  
  handleValidationErrors
];

// Validation rules for payout processing
export const validatePayoutProcessing = [
  body('payoutId')
    .notEmpty().withMessage('Payout ID is required')
    .isMongoId().withMessage('Invalid payout ID'),
  
  body('transactionId')
    .trim()
    .notEmpty().withMessage('Transaction ID is required'),
  
  body('transactionMode')
    .notEmpty().withMessage('Transaction mode is required')
    .isIn(['bank_transfer', 'upi', 'cheque', 'cash', 'other'])
    .withMessage('Invalid transaction mode'),
  
  handleValidationErrors
];

// Validation rules for MongoDB ID parameter
export const validateMongoId = (paramName = 'id') => [
  param(paramName)
    .isMongoId().withMessage(`Invalid ${paramName}`),
  
  handleValidationErrors
];

// Validation rules for pagination
export const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  
  handleValidationErrors
];

// Validation rules for search
export const validateSearch = [
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Search query cannot exceed 100 characters'),
  
  handleValidationErrors
];

export default {
  handleValidationErrors,
  validateUserRegistration,
  validateUserLogin,
  validateDoctorCreation,
  validateHospitalCreation,
  validateLeadCreation,
  validateLeadStatusUpdate,
  validateOTPGeneration,
  validateOTPVerification,
  validatePaymentCreation,
  validateSurgeryCreation,
  validatePayoutProcessing,
  validateMongoId,
  validatePagination,
  validateSearch
};
