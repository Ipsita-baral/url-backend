import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

const surgerySchema = new mongoose.Schema({
  // Core Booking Identity
  bookingId: {
    type: String,
    unique: true,
    required: [true, 'Booking ID is absolutely required'],
    default: () => 'BKG-' + Date.now().toString().slice(-6) + Math.random().toString(36).substr(2, 4).toUpperCase()
  },
  
  // Reference to Lead
  lead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    required: [true, 'Lead reference is required'],
    unique: true
  },
  
  // Doctor and Hospital (Dual Doctor System)
  surgeon: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: [true, 'Surgeon is required']
  },
  anesthetist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: [true, 'Anesthetist is required']
  },
  hospital: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: [true, 'Hospital is required']
  },
  
  // Booking / Surgery Details
  surgeryType: {
    type: String,
    required: [true, 'Surgery type is required'],
    trim: true
  },
  surgeryName: {
    type: String,
    required: [true, 'Surgery name is required'],
    trim: true
  },
  description: {
    type: String,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  
  // Scheduling
  scheduledDate: {
    type: Date,
    required: [true, 'Scheduled date is required']
  },
  scheduledTime: {
    type: String,
    required: [true, 'Scheduled time is required']
  },
  estimatedDuration: {
    type: Number, // in minutes
    min: [0, 'Duration cannot be negative']
  },
  
  // Location
  location: {
    building: String,
    floor: String,
    room: String,
    operationTheater: String
  },
  
  // Status / State Machine
  status: {
    type: String,
    enum: [
      'assigned', // Doctor & Hospital Assigned
      'payment_pending', // Link sent
      'payment_completed', // Hospital paid
      'surgery_started', // OTP 1 Verified
      'surgery_completed', // OTP 2 Verified
      'follow_up_completed', // 3 Days Post-Op Checked
      'payout_generated', // Accountant Notified
      'closed', // Deal Fully Completed
      'cancelled',
      'postponed'
    ],
    default: 'assigned'
  },
  statusHistory: [{
    status: {
      type: String,
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    notes: String
  }],
  
  // Dual OTP Verification System (Start & Completion)
  surgeryStartOtp: {
    otpId: { type: mongoose.Schema.Types.ObjectId, ref: 'OTP' },
    isVerified: { type: Boolean, default: false },
    verifiedAt: Date,
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  surgeryCompleteOtp: {
    otpId: { type: mongoose.Schema.Types.ObjectId, ref: 'OTP' },
    isVerified: { type: Boolean, default: false },
    verifiedAt: Date,
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  
  // Follow-Up System (3 Days Post-Op)
  followUp: {
    isCompleted: { type: Boolean, default: false },
    completedAt: Date,
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: String
  },
  
  // Surgery Timing Lifecycle
  startTime: Date,
  endTime: Date,
  actualDuration: {
    type: Number // in minutes
  },
  
  // Medical Team
  medicalTeam: [{
    name: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ['surgeon', 'assistant_surgeon', 'anesthetist', 'nurse', 'technician', 'other'],
      required: true
    },
    contact: String
  }],
  
  // Pre-operative Information
  preOperativeNotes: {
    type: String,
    maxlength: [2000, 'Pre-operative notes cannot exceed 2000 characters']
  },
  preOperativeChecklist: [{
    item: {
      type: String,
      required: true
    },
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date,
    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  
  // Post-operative Information
  postOperativeNotes: {
    type: String,
    maxlength: [2000, 'Post-operative notes cannot exceed 2000 characters']
  },
  complications: {
    type: String,
    maxlength: [2000, 'Complications cannot exceed 2000 characters']
  },
  outcome: {
    type: String,
    enum: ['successful', 'partially_successful', 'unsuccessful', 'pending'],
    default: 'pending'
  },
  
  // Financial & Payment Link Architecture
  surgeryCost: {
    type: Number,
    min: [0, 'Surgery cost cannot be negative']
  },
  paymentLinkDetails: {
    url: String, // Payment link URL
    amount: Number,
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    razorpayOrderId: String, // Razorpay Order ID generated on link creation
    razorpayPaymentId: String, // Received on success
    razorpaySignature: String, // Used for webhook verification
    paidAt: Date
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'partial', 'completed'],
    default: 'pending'
  },
  
  // Documents
  documents: [{
    name: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['consent_form', 'medical_report', 'prescription', 'other'],
      required: true
    },
    url: {
      type: String,
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Additional Information
  notes: [{
    content: {
      type: String,
      required: true
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
surgerySchema.index({ surgeon: 1 });
surgerySchema.index({ anesthetist: 1 });
surgerySchema.index({ hospital: 1 });
surgerySchema.index({ status: 1 });
surgerySchema.index({ scheduledDate: 1 });

// Virtual for getting lead details
surgerySchema.virtual('leadDetails', {
  ref: 'Lead',
  localField: 'lead',
  foreignField: '_id',
  justOne: true
});

// Virtual for getting surgeon details
surgerySchema.virtual('surgeonDetails', {
  ref: 'Doctor',
  localField: 'surgeon',
  foreignField: '_id',
  justOne: true
});

// Virtual for getting anesthetist details
surgerySchema.virtual('anesthetistDetails', {
  ref: 'Doctor',
  localField: 'anesthetist',
  foreignField: '_id',
  justOne: true
});

// Virtual for getting hospital details
surgerySchema.virtual('hospitalDetails', {
  ref: 'Hospital',
  localField: 'hospital',
  foreignField: '_id',
  justOne: true
});

// ============================================
// CORE STATUS TRANSITION LOGIC (BOOKING ENGINE)
// ============================================
surgerySchema.methods.transitionBookingState = function(newStatus, payload = {}, userId) {
  const currentStatus = this.status;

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
    case 'payment_pending':
      if (currentStatus !== 'assigned') throw new ApiError(400, 'Booking must be purely assigned before requesting payment');
      logHistory('Payment Link Generated and Dispatched to Hospital.');
      break;

    case 'payment_completed':
      if (currentStatus !== 'payment_pending') throw new ApiError(400, 'No pending payment found for this Booking ID');
      if (!payload.razorpayPaymentId || !payload.razorpayOrderId) throw new ApiError(400, 'Razorpay Verification Failed: Missing identifiers');
      
      this.paymentLinkDetails = {
         ...this.paymentLinkDetails,
         status: 'paid',
         razorpayOrderId: payload.razorpayOrderId,
         razorpayPaymentId: payload.razorpayPaymentId,
         razorpaySignature: payload.razorpaySignature,
         paidAt: new Date()
      };
      this.paymentStatus = 'completed';
      logHistory('Razorpay Payment completely verified from Webhook/Frontend bypass.');
      break;

    case 'surgery_started':
      // The old .startSurgery() wrapper logic
      if (currentStatus !== 'payment_completed') throw new ApiError(400, 'Payment must clear before OTP deployment & Surgery start');
      if (!payload.otpId) throw new ApiError(400, 'Invalid OTP validation ID');
      
      this.surgeryStartOtp = {
        otpId: payload.otpId,
        isVerified: true,
        verifiedAt: new Date(),
        verifiedBy: userId
      };
      this.startTime = new Date();
      logHistory('Primary OTP (1st) Verified. Surgery officially started.');
      break;

    case 'surgery_completed':
      // The old .completeSurgery() wrapper logic
      if (currentStatus !== 'surgery_started') throw new ApiError(400, 'Cannot complete an unstarted surgery');
      if (!payload.otpId) throw new ApiError(400, 'Invalid OTP validation ID');

      this.surgeryCompleteOtp = {
        otpId: payload.otpId,
        isVerified: true,
        verifiedAt: new Date(),
        verifiedBy: userId
      };
      this.endTime = new Date();
      if (this.startTime) {
        this.actualDuration = Math.round((this.endTime - this.startTime) / (1000 * 60));
      }
      logHistory('Completion OTP (2nd) Verified. Surgery automatically marked as completed.');
      break;

    case 'follow_up_completed':
      if (currentStatus !== 'surgery_completed') throw new ApiError(400, 'Surgery must occur before Follow up');
      
      this.followUp = {
        isCompleted: true,
        completedAt: new Date(),
        completedBy: userId,
        notes: payload.notes || 'Follow Up Completed'
      };
      logHistory('3-Day follow up completed successfully. Ready for payout generation workflow.');
      break;

    case 'payout_generated':
      if (currentStatus !== 'follow_up_completed') throw new ApiError(400, 'Follow up required before Payout Generation');
      logHistory('Accountant subsystem automatically triggered for Payout.');
      break;

    case 'closed':
      if (currentStatus !== 'payout_generated') throw new ApiError(400, 'Cannot close deal before generating payout');
      logHistory('Accountant successfully linked PDF. Booking ID closed forever.');
      break;

    default:
      throw new ApiError(400, `Invalid Routing State logic hit in Booking ID: ${this.bookingId}`);
  }

  return this.save();
};

// Method to verify OTP-1 and start surgery
surgerySchema.methods.startSurgery = function(otpId, startedBy) {
  this.surgeryStartOtp = {
    otpId: otpId,
    isVerified: true,
    verifiedAt: new Date(),
    verifiedBy: startedBy
  };
  
  this.status = 'surgery_started';
  this.startTime = new Date();
  this.statusHistory.push({
    status: 'surgery_started',
    changedBy: startedBy,
    changedAt: new Date(),
    notes: 'Primary OTP (1st) Verified. Surgery officially started.'
  });
  
  return this.save();
};

// Method to verify OTP-2 and complete surgery
surgerySchema.methods.completeSurgery = function(otpId, completedBy, postOperativeNotes, outcome) {
  this.surgeryCompleteOtp = {
    otpId: otpId,
    isVerified: true,
    verifiedAt: new Date(),
    verifiedBy: completedBy
  };

  this.status = 'surgery_completed';
  this.endTime = new Date();
  this.postOperativeNotes = postOperativeNotes;
  this.outcome = outcome;
  
  // Calculate actual duration
  if (this.startTime) {
    this.actualDuration = Math.round((this.endTime - this.startTime) / (1000 * 60));
  }
  
  this.statusHistory.push({
    status: 'surgery_completed',
    changedBy: completedBy,
    changedAt: new Date(),
    notes: 'Completion OTP (2nd) Verified. Surgery automatically marked as completed.'
  });
  
  return this.save();
};

// Method to verify 3 Days follow-up is complete
surgerySchema.methods.completeFollowUp = function(completedBy, notes) {
  this.followUp = {
    isCompleted: true,
    completedAt: new Date(),
    completedBy: completedBy,
    notes: notes
  };
  
  this.status = 'follow_up_completed';
  this.statusHistory.push({
    status: 'follow_up_completed',
    changedBy: completedBy,
    changedAt: new Date(),
    notes: '3-Day follow up completed successfully. Ready for payout generation.'
  });

  return this.save();
};

// Method to add note
surgerySchema.methods.addNote = function(content, addedBy) {
  this.notes.push({
    content,
    addedBy,
    addedAt: new Date()
  });
  
  return this.save();
};

// Method to complete pre-operative checklist item
surgerySchema.methods.completeChecklistItem = function(itemId, completedBy) {
  const item = this.preOperativeChecklist.id(itemId);
  if (!item) {
    throw new ApiError(404, 'Checklist item not found');
  }
  
  item.completed = true;
  item.completedAt = new Date();
  item.completedBy = completedBy;
  
  return this.save();
};

// Static method to find surgeries by any involved doctor
surgerySchema.statics.findByDoctor = function(doctorId) {
  return this.find({ 
    $or: [{ surgeon: doctorId }, { anesthetist: doctorId }], 
    isActive: true 
  }).sort({ scheduledDate: -1 });
};

// Static method to find surgeries by hospital
surgerySchema.statics.findByHospital = function(hospitalId) {
  return this.find({ hospital: hospitalId, isActive: true }).sort({ scheduledDate: -1 });
};

// Static method to find surgeries by status
surgerySchema.statics.findByStatus = function(status) {
  return this.find({ status, isActive: true }).sort({ scheduledDate: -1 });
};

// Static method to find upcoming surgeries
surgerySchema.statics.findUpcoming = function(days = 7) {
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);
  
  return this.find({
    scheduledDate: { $gte: startDate, $lte: endDate },
    status: { $in: ['scheduled', 'in_progress'] },
    isActive: true
  }).sort({ scheduledDate: 1 });
};

// Static method to get surgery statistics
surgerySchema.statics.getStatistics = async function() {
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

// Static method to find surgeries by hospital
surgerySchema.statics.findByHospital = function(hospitalId) {
  return this.find({ hospital: hospitalId, isActive: true }).sort({ scheduledDate: -1 });
};

// Static method to find surgeries by doctor (surgeon or anesthetist)
surgerySchema.statics.findByDoctor = function(doctorId) {
  return this.find({
    $or: [{ surgeon: doctorId }, { anesthetist: doctorId }],
    isActive: true
  }).sort({ scheduledDate: -1 });
};

const Surgery = mongoose.model('Surgery', surgerySchema);

export default Surgery;
