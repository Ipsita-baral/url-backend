import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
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
  
  // Payment Information
  amount: {
    type: Number,
    required: [true, 'Payment amount is required'],
    min: [0, 'Amount cannot be negative']
  },
  currency: {
    type: String,
    default: 'INR',
    enum: ['INR', 'USD']
  },
  
  // Razorpay Details
  razorpayOrderId: {
    type: String,
    unique: true,
    sparse: true
  },
  razorpayPaymentId: {
    type: String,
    unique: true,
    sparse: true
  },
  razorpaySignature: String,
  
  // Payment Status
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'refunded'],
    default: 'pending'
  },
  
  // Payment Method
  paymentMethod: {
    type: String,
    enum: ['card', 'netbanking', 'upi', 'wallet', 'other']
  },
  
  // Payer Information
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Payer is required']
  },
  paidByRole: {
    type: String,
    enum: ['hospital', 'doctor', 'patient'],
    required: [true, 'Payer role is required']
  },
  
  // Payment Link
  paymentLink: {
    type: String,
    trim: true
  },
  paymentLinkExpiresAt: Date,
  
  // Transaction Details
  transactionId: String,
  bankReference: String,
  
  // Refund Information
  refundId: String,
  refundAmount: {
    type: Number,
    min: [0, 'Refund amount cannot be negative']
  },
  refundStatus: {
    type: String,
    enum: ['pending', 'processed', 'failed']
  },
  refundReason: String,
  refundedAt: Date,
  
  // Payment Verification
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
// Note: razorpayOrderId and razorpayPaymentId already have unique: true which creates indexes
paymentSchema.index({ lead: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ paidBy: 1 });
paymentSchema.index({ createdAt: -1 });

// Virtual for getting lead details
paymentSchema.virtual('leadDetails', {
  ref: 'Lead',
  localField: 'lead',
  foreignField: '_id',
  justOne: true
});

// Virtual for getting payer details
paymentSchema.virtual('payerDetails', {
  ref: 'User',
  localField: 'paidBy',
  foreignField: '_id',
  justOne: true
});

// Method to mark payment as completed
paymentSchema.methods.markAsCompleted = function(razorpayPaymentId, razorpaySignature) {
  this.status = 'completed';
  this.razorpayPaymentId = razorpayPaymentId;
  this.razorpaySignature = razorpaySignature;
  this.isVerified = true;
  this.verifiedAt = new Date();
  return this.save();
};

// Method to mark payment as failed
paymentSchema.methods.markAsFailed = function(reason) {
  this.status = 'failed';
  this.notes.push({
    content: `Payment failed: ${reason}`,
    addedAt: new Date()
  });
  return this.save();
};

// Method to process refund
paymentSchema.methods.processRefund = function(refundAmount, reason, refundId) {
  this.status = 'refunded';
  this.refundId = refundId;
  this.refundAmount = refundAmount;
  this.refundStatus = 'processed';
  this.refundReason = reason;
  this.refundedAt = new Date();
  return this.save();
};

// Method to add note
paymentSchema.methods.addNote = function(content, addedBy) {
  this.notes.push({
    content,
    addedBy,
    addedAt: new Date()
  });
  return this.save();
};

// Static method to find payments by lead
paymentSchema.statics.findByLead = function(leadId) {
  return this.find({ lead: leadId, isActive: true }).sort({ createdAt: -1 });
};

// Static method to find payments by status
paymentSchema.statics.findByStatus = function(status) {
  return this.find({ status, isActive: true }).sort({ createdAt: -1 });
};

// Static method to find payments by payer
paymentSchema.statics.findByPayer = function(userId) {
  return this.find({ paidBy: userId, isActive: true }).sort({ createdAt: -1 });
};

// Static method to get payment statistics
paymentSchema.statics.getStatistics = async function() {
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

// Static method to get total revenue
paymentSchema.statics.getTotalRevenue = async function() {
  const result = await this.aggregate([
    { $match: { status: 'completed', isActive: true } },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$amount' }
      }
    }
  ]);
  
  return result.length > 0 ? result[0].totalRevenue : 0;
};

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
