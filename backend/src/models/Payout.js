import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema({
  // Reference to Lead
  lead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    required: [true, 'Lead reference is required']
  },
  
  // Reference to Surgery (Booking)
  surgery: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Surgery'
  },
  
  // Doctor and Hospital
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: [true, 'Doctor is required']
  },
  hospital: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: [true, 'Hospital is required']
  },
  
  // Payout Amount
  amount: {
    type: Number,
    required: [true, 'Payout amount is required'],
    min: [0, 'Amount cannot be negative']
  },
  currency: {
    type: String,
    default: 'INR',
    enum: ['INR', 'USD']
  },
  
  // Payout Type
  payoutType: {
    type: String,
    enum: ['doctor', 'hospital', 'both'],
    required: [true, 'Payout type is required']
  },
  
  // Doctor's Share
  doctorShare: {
    amount: {
      type: Number,
      min: [0, 'Doctor share cannot be negative']
    },
    percentage: {
      type: Number,
      min: [0, 'Percentage cannot be negative'],
      max: [100, 'Percentage cannot exceed 100']
    }
  },
  
  // Hospital's Share
  hospitalShare: {
    amount: {
      type: Number,
      min: [0, 'Hospital share cannot be negative']
    },
    percentage: {
      type: Number,
      min: [0, 'Percentage cannot be negative'],
      max: [100, 'Percentage cannot exceed 100']
    }
  },
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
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
  
  // Transaction Details
  transactionId: {
    type: String,
    unique: true,
    sparse: true
  },
  transactionDate: Date,
  transactionMode: {
    type: String,
    enum: ['bank_transfer', 'upi', 'cheque', 'cash', 'other']
  },
  
  // Bank Details (for doctor)
  doctorBankDetails: {
    accountName: String,
    accountNumber: String,
    bankName: String,
    ifscCode: String,
    branch: String
  },
  
  // Bank Details (for hospital)
  hospitalBankDetails: {
    accountName: String,
    accountNumber: String,
    bankName: String,
    ifscCode: String,
    branch: String
  },
  
  // Processing Information
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedAt: Date,
  
  // Verification
  isVerified: {
    type: Boolean,
    default: false
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  
  // Additional Information
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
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
  
  // Documents
  documents: [{
    name: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['invoice', 'receipt', 'bank_statement', 'other'],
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
// Note: transactionId already has unique: true which creates an index
payoutSchema.index({ lead: 1 });
payoutSchema.index({ doctor: 1 });
payoutSchema.index({ hospital: 1 });
payoutSchema.index({ status: 1 });
payoutSchema.index({ createdAt: -1 });

// Virtual for getting lead details
payoutSchema.virtual('leadDetails', {
  ref: 'Lead',
  localField: 'lead',
  foreignField: '_id',
  justOne: true
});

// Virtual for getting doctor details
payoutSchema.virtual('doctorDetails', {
  ref: 'Doctor',
  localField: 'doctor',
  foreignField: '_id',
  justOne: true
});

// Virtual for getting hospital details
payoutSchema.virtual('hospitalDetails', {
  ref: 'Hospital',
  localField: 'hospital',
  foreignField: '_id',
  justOne: true
});

// Pre-save middleware to update status history
payoutSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      changedAt: new Date()
    });
  }
  next();
});

// Method to process payout
payoutSchema.methods.process = function(processedBy, transactionId, transactionMode) {
  this.status = 'processing';
  this.processedBy = processedBy;
  this.processedAt = new Date();
  this.transactionId = transactionId;
  this.transactionMode = transactionMode;
  this.transactionDate = new Date();
  
  this.statusHistory.push({
    status: 'processing',
    changedBy: processedBy,
    changedAt: new Date(),
    notes: 'Payout processing started'
  });
  
  return this.save();
};

// Method to complete payout
payoutSchema.methods.complete = function(completedBy) {
  this.status = 'completed';
  this.isVerified = true;
  this.verifiedBy = completedBy;
  this.verifiedAt = new Date();
  
  this.statusHistory.push({
    status: 'completed',
    changedBy: completedBy,
    changedAt: new Date(),
    notes: 'Payout completed'
  });
  
  return this.save();
};

// Method to mark payout as failed
payoutSchema.methods.markAsFailed = function(failedBy, reason) {
  this.status = 'failed';
  
  this.statusHistory.push({
    status: 'failed',
    changedBy: failedBy,
    changedAt: new Date(),
    notes: reason
  });
  
  return this.save();
};

// Method to add note
payoutSchema.methods.addNote = function(content, addedBy) {
  this.notes.push({
    content,
    addedBy,
    addedAt: new Date()
  });
  
  return this.save();
};

// Static method to find payouts by doctor
payoutSchema.statics.findByDoctor = function(doctorId) {
  return this.find({ doctor: doctorId, isActive: true }).sort({ createdAt: -1 });
};

// Static method to find payouts by hospital
payoutSchema.statics.findByHospital = function(hospitalId) {
  return this.find({ hospital: hospitalId, isActive: true }).sort({ createdAt: -1 });
};

// Static method to find payouts by status
payoutSchema.statics.findByStatus = function(status) {
  return this.find({ status, isActive: true }).sort({ createdAt: -1 });
};

// Static method to get payout statistics
payoutSchema.statics.getStatistics = async function() {
  const stats = await this.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' }
      }
    }
  ]);
  
  return stats.reduce((acc, stat) => {
    acc[stat._id] = {
      count: stat.count,
      totalAmount: stat.totalAmount
    };
    return acc;
  }, {});
};

// Static method to get total payouts
payoutSchema.statics.getTotalPayouts = async function() {
  const result = await this.aggregate([
    { $match: { status: 'completed', isActive: true } },
    {
      $group: {
        _id: null,
        totalPayouts: { $sum: '$amount' }
      }
    }
  ]);
  
  return result.length > 0 ? result[0].totalPayouts : 0;
};

const Payout = mongoose.model('Payout', payoutSchema);

export default Payout;
