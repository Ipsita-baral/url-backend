import mongoose from 'mongoose';

const followUpSchema = new mongoose.Schema({
  // Reference to Lead
  lead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lead',
    required: [true, 'Lead reference is required']
  },
  
  // Reference to Surgery
  surgery: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Surgery',
    required: [true, 'Surgery reference is required']
  },
  
  // Doctor and Patient
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: [true, 'Doctor is required']
  },
  patientName: {
    type: String,
    required: [true, 'Patient name is required'],
    trim: true
  },
  patientPhone: {
    type: String,
    required: [true, 'Patient phone is required'],
    trim: true
  },
  
  // Follow-up Details
  followUpNumber: {
    type: Number,
    required: [true, 'Follow-up number is required'],
    min: [1, 'Follow-up number must be at least 1']
  },
  scheduledDate: {
    type: Date,
    required: [true, 'Scheduled date is required']
  },
  scheduledTime: {
    type: String,
    required: [true, 'Scheduled time is required']
  },
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'scheduled', 'completed', 'missed', 'cancelled'],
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
  
  // Follow-up Type
  followUpType: {
    type: String,
    enum: ['phone_call', 'video_call', 'in_person', 'other'],
    default: 'phone_call'
  },
  
  // Customer Care Assignment
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  assignedAt: Date,
  
  // Follow-up Results
  feedback: {
    type: String,
    maxlength: [2000, 'Feedback cannot exceed 2000 characters']
  },
  patientCondition: {
    type: String,
    enum: ['excellent', 'good', 'fair', 'poor', 'critical'],
    default: 'good'
  },
  complications: {
    type: String,
    maxlength: [2000, 'Complications cannot exceed 2000 characters']
  },
  recommendations: {
    type: String,
    maxlength: [2000, 'Recommendations cannot exceed 2000 characters']
  },
  
  // Next Follow-up
  nextFollowUpDate: Date,
  nextFollowUpNotes: String,
  
  // Completion
  completedAt: Date,
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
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
  
  // Documents
  documents: [{
    name: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['prescription', 'medical_report', 'photo', 'other'],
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
followUpSchema.index({ lead: 1 });
followUpSchema.index({ surgery: 1 });
followUpSchema.index({ doctor: 1 });
followUpSchema.index({ status: 1 });
followUpSchema.index({ scheduledDate: 1 });
followUpSchema.index({ assignedTo: 1 });
followUpSchema.index({ createdAt: -1 });

// Virtual for getting lead details
followUpSchema.virtual('leadDetails', {
  ref: 'Lead',
  localField: 'lead',
  foreignField: '_id',
  justOne: true
});

// Virtual for getting surgery details
followUpSchema.virtual('surgeryDetails', {
  ref: 'Surgery',
  localField: 'surgery',
  foreignField: '_id',
  justOne: true
});

// Virtual for getting doctor details
followUpSchema.virtual('doctorDetails', {
  ref: 'Doctor',
  localField: 'doctor',
  foreignField: '_id',
  justOne: true
});

// Pre-save middleware to update status history
followUpSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      changedAt: new Date()
    });
  }
  next();
});

// Method to schedule follow-up
followUpSchema.methods.schedule = function(scheduledBy, scheduledDate, scheduledTime) {
  this.status = 'scheduled';
  this.scheduledDate = scheduledDate;
  this.scheduledTime = scheduledTime;
  
  this.statusHistory.push({
    status: 'scheduled',
    changedBy: scheduledBy,
    changedAt: new Date(),
    notes: 'Follow-up scheduled'
  });
  
  return this.save();
};

// Method to complete follow-up
followUpSchema.methods.complete = function(completedBy, feedback, patientCondition, complications, recommendations, nextFollowUpDate, nextFollowUpNotes) {
  this.status = 'completed';
  this.completedAt = new Date();
  this.completedBy = completedBy;
  this.feedback = feedback;
  this.patientCondition = patientCondition;
  this.complications = complications;
  this.recommendations = recommendations;
  this.nextFollowUpDate = nextFollowUpDate;
  this.nextFollowUpNotes = nextFollowUpNotes;
  
  this.statusHistory.push({
    status: 'completed',
    changedBy: completedBy,
    changedAt: new Date(),
    notes: 'Follow-up completed'
  });
  
  return this.save();
};

// Method to mark as missed
followUpSchema.methods.markAsMissed = function(markedBy, reason) {
  this.status = 'missed';
  
  this.statusHistory.push({
    status: 'missed',
    changedBy: markedBy,
    changedAt: new Date(),
    notes: reason
  });
  
  return this.save();
};

// Method to cancel follow-up
followUpSchema.methods.cancel = function(cancelledBy, reason) {
  this.status = 'cancelled';
  
  this.statusHistory.push({
    status: 'cancelled',
    changedBy: cancelledBy,
    changedAt: new Date(),
    notes: reason
  });
  
  return this.save();
};

// Method to assign to customer care
followUpSchema.methods.assignTo = function(userId) {
  this.assignedTo = userId;
  this.assignedAt = new Date();
  return this.save();
};

// Method to add note
followUpSchema.methods.addNote = function(content, addedBy) {
  this.notes.push({
    content,
    addedBy,
    addedAt: new Date()
  });
  
  return this.save();
};

// Static method to find follow-ups by lead
followUpSchema.statics.findByLead = function(leadId) {
  return this.find({ lead: leadId, isActive: true }).sort({ followUpNumber: 1 });
};

// Static method to find follow-ups by doctor
followUpSchema.statics.findByDoctor = function(doctorId) {
  return this.find({ doctor: doctorId, isActive: true }).sort({ scheduledDate: -1 });
};

// Static method to find follow-ups by status
followUpSchema.statics.findByStatus = function(status) {
  return this.find({ status, isActive: true }).sort({ scheduledDate: -1 });
};

// Static method to find pending follow-ups
followUpSchema.statics.findPending = function() {
  return this.find({ 
    status: { $in: ['pending', 'scheduled'] },
    isActive: true 
  }).sort({ scheduledDate: 1 });
};

// Static method to find overdue follow-ups
followUpSchema.statics.findOverdue = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return this.find({
    scheduledDate: { $lt: today },
    status: { $in: ['pending', 'scheduled'] },
    isActive: true
  }).sort({ scheduledDate: 1 });
};

// Static method to get follow-up statistics
followUpSchema.statics.getStatistics = async function() {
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

const FollowUp = mongoose.model('FollowUp', followUpSchema);

export default FollowUp;
