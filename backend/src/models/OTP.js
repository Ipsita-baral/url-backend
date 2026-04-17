import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema({
  // Reference to Lead
  lead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    required: [true, 'Lead reference is required']
  },
  
  // OTP Information
  code: {
    type: String,
    minlength: [6, 'OTP must be 6 digits'],
    maxlength: [6, 'OTP must be 6 digits']
  },
  
  // Recipient Information
  recipientType: {
    type: String,
    enum: ['doctor', 'hospital'],
    required: [true, 'Recipient type is required']
  },
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'Recipient ID is required'],
    refPath: 'recipientType'
  },
  recipientPhone: {
    type: String,
    required: [true, 'Recipient phone is required']
  },
  
  // OTP Status
  status: {
    type: String,
    enum: ['pending', 'verified', 'expired'],
    default: 'pending'
  },
  
  // Expiry
  expiresAt: {
    type: Date,
    required: [true, 'Expiry time is required'],
    index: { expires: 0 } // TTL index - document will be deleted after expiry
  },
  
  // Verification
  verifiedAt: Date,
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Attempts
  attempts: {
    type: Number,
    default: 0,
    max: [3, 'Maximum 3 attempts allowed']
  },
  
  // Additional Information
  purpose: {
    type: String,
    enum: ['surgery_verification', 'payment_confirmation', 'other'],
    default: 'surgery_verification'
  },
  
  // Metadata
  metadata: {
    type: Map,
    of: String
  },
  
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
// Note: expiresAt already has index: { expires: 0 } which creates an index
otpSchema.index({ lead: 1 });
otpSchema.index({ code: 1 });
otpSchema.index({ recipientType: 1, recipientId: 1 });
otpSchema.index({ status: 1 });

// Virtual for getting lead details
otpSchema.virtual('leadDetails', {
  ref: 'Lead',
  localField: 'lead',
  foreignField: '_id',
  justOne: true
});

// Pre-save middleware to check expiry
otpSchema.pre('save', function(next) {
  if (this.isModified('expiresAt') || this.isNew) {
    const now = new Date();
    if (this.expiresAt < now) {
      this.status = 'expired';
    }
  }
  next();
});

// Method to verify OTP
otpSchema.methods.verify = function(inputCode, verifiedBy) {
  // Check if OTP is expired
  if (this.expiresAt < new Date()) {
    this.status = 'expired';
    this.save();
    throw new Error('OTP has expired');
  }
  
  // Check if OTP is already verified
  if (this.status === 'verified') {
    throw new Error('OTP has already been verified');
  }
  
  // Check if maximum attempts exceeded
  if (this.attempts >= 3) {
    this.status = 'expired';
    this.save();
    throw new Error('Maximum verification attempts exceeded');
  }
  
  // Increment attempts
  this.attempts += 1;
  
  // Verify code
  if (this.code !== inputCode) {
    this.save();
    throw new Error('Invalid OTP code');
  }
  
  // Mark as verified
  this.status = 'verified';
  this.verifiedAt = new Date();
  this.verifiedBy = verifiedBy;
  
  return this.save();
};

// Method to check if OTP is valid
otpSchema.methods.isValid = function() {
  return this.status === 'pending' && this.expiresAt > new Date() && this.attempts < 3;
};

// Method to expire OTP
otpSchema.methods.expire = function() {
  this.status = 'expired';
  return this.save();
};

// Static method to generate OTP
otpSchema.statics.generate = function(leadId, recipientType, recipientId, recipientPhone, purpose = 'surgery_verification') {
  // Generate 6-digit OTP
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  
  // Set expiry to 10 minutes from now
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  
  return this.create({
    lead: leadId,
    code,
    recipientType,
    recipientId,
    recipientPhone,
    expiresAt,
    purpose
  });
};

// Static method to find OTP by lead and recipient
otpSchema.statics.findByLeadAndRecipient = function(leadId, recipientType, recipientId) {
  return this.findOne({
    lead: leadId,
    recipientType,
    recipientId,
    status: 'pending',
    expiresAt: { $gt: new Date() }
  }).sort({ createdAt: -1 });
};

// Static method to find active OTPs for a lead
otpSchema.statics.findActiveByLead = function(leadId) {
  return this.find({
    lead: leadId,
    status: 'pending',
    expiresAt: { $gt: new Date() }
  });
};

// Static method to clean up expired OTPs
otpSchema.statics.cleanupExpired = function() {
  return this.deleteMany({
    $or: [
      { status: 'expired' },
      { expiresAt: { $lt: new Date() } }
    ]
  });
};

// Static method to get OTP statistics
otpSchema.statics.getStatistics = async function() {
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

const OTP = mongoose.model('OTP', otpSchema);

export default OTP;
