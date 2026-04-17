import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

const statusEnum = [
  'new',                // Stage 1: Lead Creation
  'screening',          // Stage 2: Pre-screening
  'patient_ready',      // Gate: Confirmed for Stage 3
  'doc_verification',   // Stage 3: Document Management
  'clinical_approval',  // Stage 4: Clinical Review
  'hospital_assignment',// Stage 5: Hospital Matching (Surgeon + Anesthetist)
  'scheduling',         // Stage 6: Scheduling
  'payment_pending',    // Stage 7: Payment Link Sent
  'paid',               // Stage 7b: Payment Received
  'surgery',            // Stage 8: In Surgery (OTP 1 verified)
  'closure',            // Stage 9: Case Closure (Post-Op)
  'payout_processing',  // Stage 10: Financial Lifecycle
  'not_interested'      // Terminal: Lost Lead
];

const leadSchema = new mongoose.Schema({
  bookingId: { type: String },
  patientName: { type: String, required: [true, 'Patient name is required'], trim: true },
  patientPhone: { type: String, required: [true, 'Patient phone is required'], trim: true },
  patientEmail: { type: String, trim: true },
  city: { type: String, trim: true },
  treatmentRequired: { type: String, trim: true },
  disease: { type: String, trim: true },

  // Ownership & Lead Type Logic (Yes/No आधारित)
  source: {
    type: String,
    enum: ['admin', 'doctor', 'hospital', 'marketing', 'DOXEZ', 'marketing_agent', 'other'],
    default: 'admin'
  },

  // Doctor Source Intent
  isDoctorPerformingSurgery: { type: String, enum: ['Yes', 'No'], default: 'No' },
  isDoctorOnlyProvidingLead: { type: String, enum: ['Yes', 'No'], default: 'No' },
  isCreatorSurgeon: { type: String, enum: ['Yes', 'No'], default: 'No' },
  isCreatorAnesthetist: { type: String, enum: ['Yes', 'No'], default: 'No' },

  // Hospital Source Intent
  isSurgeryPerformedInTheirHospital: { type: String, enum: ['Yes', 'No'], default: 'No' },
  isHospitalOnlyProvidingLead: { type: String, enum: ['Yes', 'No'], default: 'No' },

  // 2. Assigned Roles (Dual Doctor System)
  leadProviderDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
  leadProviderHospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital' },
  assignedSurgeon: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
  assignedAnesthetist: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
  assignedHospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital' },
  assignedCustomerCare: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Call Center Implementation Fields
  leadGeneratedByType: { type: String, enum: ['doctor', 'hospital', 'marketing'] },
  leadGeneratedById: { type: mongoose.Schema.Types.ObjectId },
  leadGeneratedByName: { type: String },

  patientAge: { type: Number },
  patientAddress: { type: String },
  paymentType: [{ type: String, enum: ['Cash', 'Insurance'] }],
  leadType: { type: String, enum: ['lead_only', 'surgery'], default: 'lead_only' },

  // System Tracking
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'Creator User ID is required'] },

  // 3. Workflow State Data
  isContacted: { type: Boolean, default: false },
  contactNotes: { type: String },
  hasAyushmanCard: { type: Boolean, default: false },

  documents: [{
    name: String,
    type: { type: String, default: 'medical_report' },
    url: String,
    source: { type: String, enum: ['CC', 'Patient', 'Hospital'], default: 'CC' },
    uploadedAt: { type: Date, default: Date.now }
  }],
  medicalDetails: { type: String },

  // Stage Tracking Data
  screeningData: {
    eligibility: Boolean,
    conditionSuitable: Boolean,
    complications: String,
    patientWilling: Boolean,
    timeline: { type: String, enum: ['Immediate', 'Later'] },
    followUpDate: Date,
    followUpNotes: String
  },

  clinicalIntake: {
    readinessDate: Date,
    readinessNotes: String,
    reportType: String,
    hasMedicalReports: { type: String, enum: ['Yes', 'No'] },
    hospitalProcessStatus: { type: String, enum: ['pending', 'test_ongoing', 'completed'], default: 'pending' },
    bedAvailabilityConfirmed: { type: Boolean, default: false },
    insurance: {
      hasAyushmanCard: { type: String, enum: ['Yes', 'No'] },
      ayushmanCardFront: String,
      ayushmanCardBack: String,
      insuranceCard: String
    },
    idProofs: {
      aadhaarCard: String,
      panCard: String,
      passport: String,
      patientPhoto: String,
      isVerified: { type: Boolean, default: false }
    },
    medicalDetails: {
      history: {
        currentIllness: String,
        pastDiseases: String,
        previousSurgeries: String,
        familyHistory: String
      },
      medications: {
        currentMedicines: String,
        bloodThinners: String,
        steroids: String,
        otherTreatments: String
      },
      allergies: {
        drugAllergy: String,
        foodAllergy: String,
        anesthesiaAllergy: String
      },
      vitals: {
        bp: String,
        sugarLevel: String,
        weight: String,
        height: String,
        oxygenLevel: String,
        heartCondition: String
      }
    }
  },

  // Follow-up Tracking
  followUpHistory: [{
    date: { type: Date, required: true },
    notes: String,
    status: { type: String, enum: ['pending', 'completed', 'rescheduled'], default: 'pending' },
    outcome: { type: String, enum: ['ready', 'not_ready', 'not_interested'] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  }],
  nextFollowUpDate: Date,
  closedReason: String,
  isClosedAsNotInterested: { type: Boolean, default: false },

  clinicalData: {
    doctorReviewDone: { type: Boolean, default: false },
    surgeryFeasible: Boolean,
    anaesthesiaClearance: Boolean,
    riskLevel: { type: String, enum: ['Low', 'Medium', 'High'] },
    isFit: Boolean,

    // Doctor Review Workflow Tracking
    reviewToken: String,
    reviewLinkSentAt: Date,
    reviewOpenedAt: Date,
    reviewSubmittedAt: Date,
    reviewDecision: { type: String, enum: ['Surgery Possible', 'Surgery Not Possible'] },
    reviewRemarks: String,
    reviewingDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' }
  },

  schedulingData: {
    surgeryDate: Date,
    otSlot: String,
    surgeonConfirmed: Boolean,
    anaesthetistConfirmed: Boolean
  },

  // Payment Tracking (Razorpay)
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  razorpayDetails: {
    orderId: String,
    paymentId: String,
    paymentLinkId: String,
    paymentLinkUrl: String,
    status: String
  },

  // OTP Verification
  surgeryOtp1: {
    otpId: { type: mongoose.Schema.Types.ObjectId, ref: 'OTP' },
    isVerified: { type: Boolean, default: false }
  },
  surgeryOtp2: {
    otpId: { type: mongoose.Schema.Types.ObjectId, ref: 'OTP' },
    isVerified: { type: Boolean, default: false }
  },

  // 4. Financial & Payout Logic (Full Business Logic आधारित)
  payoutEligibility: {
    isReferralFeeEligible: { type: Boolean, default: false },
    isSurgeonFeeEligible: { type: Boolean, default: false },
    isAnesthetistFeeEligible: { type: Boolean, default: false },
    isHospitalFacilityFeeEligible: { type: Boolean, default: false },
    baseCommissionRate: { type: Number, default: 0 }
  },

  status: {
    type: String,
    enum: statusEnum,
    default: 'new'
  },

  statusHistory: [{
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    notes: String
  }],

  // Stakeholder Communication (Notes)
  notes: [{
    content: { type: String, required: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    addedAt: { type: Date, default: Date.now }
  }],

  isActive: { type: Boolean, default: true },
  isGloballyClosed: { type: Boolean, default: false },
  globallyClosedAt: { type: Date },
  previousStatus: { type: String, enum: statusEnum },
  clinicalLinkExpiresAt: { type: Date },
  isClinicalLinkUsed: { type: Boolean, default: false },
  clinicalLinkCCEmail: { type: String, trim: true },
  registrationStep: { type: Number, default: 1 } // Tracks progress in CC Registration flow
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

/**
 * 🚀 INTELLIGENT OWNERSHIP LOGIC (PRE-SAVE)
 * This hook translates Yes/No flags into Financial & Clinical Rules
 */
leadSchema.pre('save', function (next) {
  // 🛡️ AUTO-PROTOCOL: Generate unique Booking ID if missing
  if (!this.bookingId) {
    this.bookingId = `DOX-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }

  // Initialize payoutEligibility if missing
  if (!this.payoutEligibility) {
    this.payoutEligibility = {};
  }

  // Logic for DOCTOR Source
  if (this.source === 'doctor' || this.source === 'DOXEZ') {
    if (this.isDoctorPerformingSurgery === 'Yes' || this.isCreatorSurgeon === 'Yes') {
      this.payoutEligibility.isSurgeonFeeEligible = true;
      this.payoutEligibility.isReferralFeeEligible = false;
    } else if (this.isDoctorOnlyProvidingLead === 'Yes') {
      this.payoutEligibility.isReferralFeeEligible = true;
      this.payoutEligibility.isSurgeonFeeEligible = false;
    }
  }

  // Logic for HOSPITAL Source
  if (this.source === 'hospital') {
    if (this.isSurgeryPerformedInTheirHospital === 'Yes') {
      this.payoutEligibility.isHospitalFacilityFeeEligible = true;
      this.payoutEligibility.isReferralFeeEligible = false;
    } else if (this.isHospitalOnlyProvidingLead === 'Yes') {
      this.payoutEligibility.isReferralFeeEligible = true;
      this.payoutEligibility.isHospitalFacilityFeeEligible = false;
    }
  }

  // Logic for Marketing
  if (this.source === 'marketing' || this.source === 'marketing_agent') {
    this.payoutEligibility.isReferralFeeEligible = true;
  }

  next();
});

// MASTER STATUS TRANSITION LOGIC
leadSchema.methods.transitionStatus = function (newStatus, payload, userId) {
  const currentStatus = this.status;
  const currentIndex = statusEnum.indexOf(currentStatus);
  const nextIndex = statusEnum.indexOf(newStatus);

  // Allow explicit revert from patient_ready back to screening (Follow-up)
  const isRevertingToFollowUp = currentStatus === 'patient_ready' && newStatus === 'screening';
  const isRecoveringFromArchived = currentStatus === 'not_interested';

  if (nextIndex <= currentIndex && newStatus !== currentStatus && !isRevertingToFollowUp && newStatus !== 'not_interested' && !isRecoveringFromArchived) {
    throw new ApiError(400, `INVALID_FLOW: Cannot move from ${currentStatus} back to ${newStatus}`);
  }

  // 🛡️ RECOVERY PROTOCOL: Reset flags if coming back from archive
  if (isRecoveringFromArchived) {
    this.isActive = true;
    this.isClosedAsNotInterested = false;
  }

  // 🛡️ REVISION: Allow Jumping to 'not_interested' from ANY status
  const isLostExit = newStatus === 'not_interested';

  // 🛡️ REVISION: Allow Jumping to 'doc_verification' or 'patient_ready' from 'new' or 'screening_ongoing'
  const isDocVerificationSkip = (['new', 'screening'].includes(currentStatus)) && newStatus === 'doc_verification';
  const isImmediateReadySkip = currentStatus === 'new' && newStatus === 'patient_ready';

  if (nextIndex > currentIndex + 1 && !isDocVerificationSkip && !isImmediateReadySkip && !isLostExit) {
    throw new ApiError(400, `STAGE_SKIPPING_PROHIBITED: Must pass through ${statusEnum[currentIndex + 1]} before reaching ${newStatus}`);
  }

  const logHistory = (notes = '') => {
    this.statusHistory.push({
      status: newStatus,
      changedBy: userId,
      changedAt: new Date(),
      notes: notes
    });
    this.status = newStatus;
  };

  switch (newStatus) {
    case 'screening':
      const isRevert = this.status === 'patient_ready';
      const isRecovery = currentStatus === 'not_interested';
      if (!isRevert && !isRecovery && !payload?.eligibility) {
        throw new ApiError(400, 'ELIGIBILITY_REJECTED: Patient must be marked as eligible to proceed.');
      }
      if (payload?.timeline === 'Later' && !payload?.followUpDate) {
        throw new ApiError(400, 'FOLLOW_UP_DATE_REQUIRED: A follow-up date is mandatory when timeline is Plan for Later');
      }
      this.screeningData = { ...this.screeningData, ...payload };
      // Auto-create the first follow-up entry
      if (payload.timeline === 'Later' && payload.followUpDate) {
        this.followUpHistory.push({
          date: new Date(payload.followUpDate),
          notes: payload.followUpNotes || '',
          status: 'pending'
        });
        this.nextFollowUpDate = new Date(payload.followUpDate);
      }
      logHistory('Pre-screening completed.');
      break;

    case 'patient_ready':
      if (!payload?.readinessDate && !this.clinicalIntake?.readinessDate) {
        throw new ApiError(400, 'READINESS_DATE_REQUIRED: Surgery readiness date must be specified');
      }

      // If jumping from 'new', save screening data if provided
      if (this.status === 'new' && payload.screeningData) {
        this.screeningData = {
          ...payload.screeningData,
          timeline: 'Immediate'
        };
      }

      if (!this.clinicalIntake) this.clinicalIntake = {};
      if (payload?.readinessDate) this.clinicalIntake.readinessDate = new Date(payload.readinessDate);
      if (payload?.notes) this.clinicalIntake.readinessNotes = payload.notes || '';

      // Ingest Insurance/Ayushman status if provided
      if (payload.clinicalIntake?.insurance) {
        this.clinicalIntake.insurance = {
          ...this.clinicalIntake.insurance,
          ...payload.clinicalIntake.insurance
        };
      }

      // Ingest documents (e.g., Ayushman card)
      if (payload.documents && Array.isArray(payload.documents)) {
        this.documents = [...this.documents, ...payload.documents];
      }

      // Also clear next follow up since patient is now active in intake
      this.nextFollowUpDate = null;
      this.registrationStep = 1; // 🚀 Protocol: Always reset to Stage 1 (CC Call) on readiness confirmation
      logHistory('Patient confirmed ready for surgery. Initiating clinical intake protocol.');
      break;

    case 'doc_verification':
      // 🛡️ PROTOCOL: Ingest Clinical Intake & Documents
      if (payload.clinicalIntake) {
        this.clinicalIntake = {
          ...this.clinicalIntake,
          ...payload.clinicalIntake
        };
      }

      // Ensure readiness date is present if skipping patient_ready
      if (!this.clinicalIntake?.readinessDate) {
        throw new ApiError(400, 'READINESS_DATE_REQUIRED: Enrollment protocol requires a confirmed surgery readiness date.');
      }

      if (payload.documents && Array.isArray(payload.documents)) {
        this.documents = [...this.documents, ...payload.documents];
      }

      // Validation: At least one identity proof or medical report is required to bypass simple screening
      const hasDocs = (this.documents && this.documents.length > 0) || (payload.documents && payload.documents.length > 0);
      const hasAyushman = (this.clinicalIntake?.insurance?.hasAyushmanCard === 'Yes') || (payload.clinicalIntake?.insurance?.hasAyushmanCard === 'Yes');
      const isRecoveryFromArchived = currentStatus === 'not_interested';

      if (!hasDocs && !hasAyushman && !isRecoveryFromArchived) {
        throw new ApiError(400, 'INTAKE_INCOMPLETE: Enrollment requires at least one ID proof or Medical Document.');
      }

      logHistory('Clinical intake and document verification completed.');
      break;

    case 'clinical_approval':
      const isClinRecovery = currentStatus === 'not_interested';
      if (!isClinRecovery && (!payload.doctorReviewDone || !payload.isFit)) {
        throw new ApiError(400, 'CLINICAL_REJECTED');
      }
      this.clinicalData = { ...this.clinicalData, ...payload };
      logHistory('Clinical approval granted.');
      break;

    case 'hospital_assignment':
      // 🛡️ PROTOCOL: Ingest clinical team IDs from payload into standardized fields
      // Supports both old and new keys for resilience
      if (payload.assignedSurgeon || payload.surgeonId) this.assignedSurgeon = payload.assignedSurgeon || payload.surgeonId;
      if (payload.assignedAnesthetist || payload.anesthetistId) this.assignedAnesthetist = payload.assignedAnesthetist || payload.anesthetistId;
      if (payload.assignedHospital || payload.hospitalId) this.assignedHospital = payload.assignedHospital || payload.hospitalId;

      logHistory(`Surgical Team & Hospital assignment updated: ${payload.notes || 'Matching Complete'}.`);
      break;

    case 'scheduling':
      if ((!payload?.surgeryDate && !this.schedulingData?.surgeryDate) || (!payload?.otSlot && !this.schedulingData?.otSlot)) {
        throw new ApiError(400, 'SCHEDULING_DATA_MISSING: Surgery Date and OT Slot are mandatory.');
      }
      this.schedulingData = { ...this.schedulingData, ...payload };
      logHistory('Surgery scheduled.');
      break;

    case 'payment_pending':
      logHistory('Payment link initiated.');
      break;

    case 'paid':
      logHistory('Payment received.');
      break;

    case 'not_interested':
      // 🛡️ PROTOCOL: Save existing status for future restoration before final exit
      if (this.status !== 'not_interested') {
        this.previousStatus = this.status;
      }
      this.isActive = false;
      this.isClosedAsNotInterested = true;
      this.isGloballyClosed = true; // Sync with global closure flag
      this.globallyClosedAt = new Date();
      // 🛡️ PRESERVE: nextFollowUpDate is NOT nulled anymore to allow resuming with the card visible
      this.closedReason = payload?.reason || 'Not Interested';
      logHistory(`Lead marked as Not Interested. Reason: ${this.closedReason}`);
      break;

    default:
      logHistory();
      break;
  }

  return this.save();
};

// Static method to find leads by hospital
leadSchema.statics.findByHospital = function (hospitalId) {
  return this.find({ assignedHospital: hospitalId, isActive: true }).sort({ createdAt: -1 });
};

// Static method to find leads by doctor (as surgeon or anesthetist)
leadSchema.statics.findByDoctor = function (doctorId) {
  return this.find({
    $or: [{ assignedSurgeon: doctorId }, { assignedAnesthetist: doctorId }],
    isActive: true
  }).sort({ createdAt: -1 });
};

// Static method to get lead statistics
leadSchema.statics.getStatistics = async function () {
  const stats = await this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  return stats.reduce((acc, stat) => {
    acc[stat._id] = stat.count;
    return acc;
  }, {});
};

// Method to add a general note
leadSchema.methods.addNote = function (content, userId) {
  this.notes.push({
    content,
    addedBy: userId,
    addedAt: new Date()
  });
  return this.save();
};

const Lead = mongoose.model('Lead', leadSchema);
export default Lead;
