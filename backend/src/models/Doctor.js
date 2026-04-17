import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema({
  // Reference to User
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
    unique: true
  },

  // SECTION 1: CLASSIFICATION
  doctorType: {
    type: String,
    enum: ['Surgeon', 'Anesthetist'],
    required: [true, 'Please select if you are a Surgeon or an Anesthetist']
  },
  workingHospital: {
    type: String,
    required: [true, 'Please specify which hospital you are currently working in'],
    trim: true
  },
  
  // SECTION 2: QUALIFICATION DETAILS
  primaryQualification: {
    type: String,
    enum: ['MBBS', 'BDS', 'BAMS', 'BHMS', 'BUMS', 'BNYS'],
    required: [true, 'Primary qualification is required']
  },
  universityName: String,
  yearOfCompletion: Number,
  specialization: {
    type: String,
    trim: true,
    required: [true, 'Specialization is required']
  },
  specializationBranch: String, // E.g. Cardiology, Anaesthesiology
  specializationUniversity: String,
  specializationYear: Number,

  // SECTION 3: REGISTRATION DETAILS
  councilName: String, // State Medical Council / AYUSH Council
  registrationNumber: {
    type: String,
    required: [true, 'Medical registration number is required'],
    unique: true,
    trim: true
  },
  registrationValidity: Date,

  // SECTION 5: PROFESSIONAL DETAILS
  totalExperience: Number, // Total years
  postSpecializationExperience: Number,
  employmentStatus: {
    type: String,
    enum: ['Full-time', 'Visiting Consultant', 'Freelance']
  },
  currentHospitalAttachments: [String],

  // SECTION 6: PROCEDURAL EXPERTISE (Conditional)
  // Store as a Map or object for Anaesthesiology or other branches in future
  proceduralExpertise: {
    type: Map,
    of: Boolean,
    default: {} 
  },
  
  // SECTION 7: OPTIONAL EXPERTISE (Self-Written)
  optionalExpertise: {
    type: String,
    maxlength: 2000
  },

  // SECTION 8: AVAILABILITY & ROSTER SETTINGS
  workingWindow: {
    startTime: { type: String, default: '07:30' },
    endTime: { type: String, default: '20:00' }
  },
  availabilityModel: {
    type: String,
    enum: ['3 Days', '7 Days', 'Custom']
  },
  noticePreference: {
    type: String,
    enum: ['2 Hours', '4 Hours', '12 Hours', '24 Hours', 'Open for Any time']
  },
  emergencyOnCall: {
    isAvailable: { type: Boolean, default: false },
    scheduleNote: String
  },

  // SECTION 9: FINANCIAL DETAILS
  financials: {
    expectedChargesPerCase: Number,
    emergencyCharges: Number,
    minGuaranteeRequirement: { type: Boolean, default: false },
    bankName: String,
    accountNumber: String,
    ifscCode: String,
    upiId: String
  },

  // SECTION 10: PROFESSIONAL INDEMNITY INSURANCE
  insurance: {
    hasInsurance: { type: Boolean, default: false },
    provider: String,
    policyNumber: String,
    validTill: Date
  },

  // SECTION 11-13: POLICIES AGREEMENT
  acceptedTerms: {
    type: Boolean,
    default: false
  },

  // Documents (MANDATORY per framework section 4)
  documents: [{
    name: String,
    type: { 
      type: String, 
      enum: ['REGISTRATION_CERTIFICATE', 'MBBS_DEGREE', 'PG_DEGREE', 'GOVT_ID', 'CANCELLED_CHEQUE', 'PHOTO', 'INSURANCE_POLICY', 'OTHER'] 
    },
    url: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  
  // Internal Verification Status
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date,
  rejectionReason: String,
  
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

doctorSchema.index({ specialization: 1 });

doctorSchema.index({ verificationStatus: 1 });

const Doctor = mongoose.model('Doctor', doctorSchema);
export default Doctor;
