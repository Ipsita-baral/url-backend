import mongoose from 'mongoose';
import { emitGlobal, emitToRole, emitToUser } from '../utils/socket.js';

const activityLogSchema = new mongoose.Schema({
  // User who performed the action
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // System actions may not have a session user
  },

  // Action Details
  action: {
    type: String,
    required: [true, 'Action is required'],
    enum: [
      'user_registered',
      'user_login',
      'user_logout',
      'user_updated',
      'user_deleted',
      'doctor_created',
      'doctor_verified',
      'doctor_rejected',
      'hospital_created',
      'hospital_verified',
      'hospital_rejected',
      'lead_created',
      'lead_updated',
      'lead_status_changed',
      'lead_assigned',
      'payment_initiated',
      'payment_completed',
      'payment_failed',
      'payment_refunded',
      'otp_generated',
      'otp_verified',
      'otp_expired',
      'surgery_created',
      'surgery_started',
      'surgery_completed',
      'surgery_cancelled',
      'followup_created',
      'followup_scheduled',
      'followup_completed',
      'followup_missed',
      'payout_initiated',
      'payout_processing',
      'payout_completed',
      'payout_failed',
      'onboarding_submitted',
      'onboarding_verified',
      'onboarding_rejected',
      'document_uploaded',
      'note_added',
      'settings_updated',
      'doctor_availability_updated',
      'doctor_review_link_sent',
      'doctor_review_submitted',
      'lead_converted_to_booking'
    ]
  },

  // Action Description
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [500, 'Description cannot exceed 500 characters']
  },

  // Related Entity
  entityType: {
    type: String,
    enum: ['user', 'doctor', 'hospital', 'lead', 'payment', 'otp', 'surgery', 'followup', 'payout', 'system', 'doctor_availability'],
    required: [true, 'Entity type is required']
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'Entity ID is required']
  },

  // Previous and New Values (for updates)
  previousValue: {
    type: mongoose.Schema.Types.Mixed
  },
  newValue: {
    type: mongoose.Schema.Types.Mixed
  },

  // Metadata
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },

  // IP Address and User Agent
  ipAddress: String,
  userAgent: String,

  // Status
  status: {
    type: String,
    enum: ['success', 'failed', 'pending'],
    default: 'success'
  },

  // Error Information (if failed)
  errorMessage: String,
  errorStack: String
}, {
  timestamps: true
});

// Indexes for better query performance
activityLogSchema.index({ user: 1 });
activityLogSchema.index({ action: 1 });
activityLogSchema.index({ entityType: 1, entityId: 1 });
activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ status: 1 });

// Static method to log activity
activityLogSchema.statics.logActivity = async function (data) {
  try {
    const activity = await this.create(data);

    // 🔥 REAL-TIME NOTIFICATION BROADCAST FOR EVERYTHING
    try {
      const payload = {
        id: activity._id.toString(),
        action: activity.action,
        description: activity.description,
        entityType: activity.entityType,
        entityId: activity.entityId ? activity.entityId.toString() : null,
        metadata: activity.metadata,
        timestamp: activity.createdAt
      };

      // 1. Send purely to the user who triggered/owns the action
      if (activity.user) {
        emitToUser(activity.user, 'personal_notification', payload);
      }

      // 2. Alert Admins / Watchers of any system activity
      emitToRole('admin', 'system_activity', payload);

      // 3. 🚀 Lead Routing: Notify Customer Care room for relevant events
      if (['lead_created', 'lead_assigned', 'lead_status_changed'].includes(activity.action)) {
        emitToRole('customer_care', 'personal_notification', payload);
      }

      // 4. Selective Global Broadcast (Disabled for Privacy)
      // emitGlobal('global_notification', payload);

    } catch (socketErr) {
      console.error('Socket.IO Emission Warning:', socketErr.message);
    }

    return activity;
  } catch (error) {
    console.error('Error logging activity:', error);
    // Don't throw error to avoid breaking the main flow
    return null;
  }
};

// Static method to find activities by user
activityLogSchema.statics.findByUser = function (userId, limit = 50) {
  return this.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('user', 'firstName lastName email');
};

// Static method to find activities by entity
activityLogSchema.statics.findByEntity = function (entityType, entityId, limit = 50) {
  return this.find({ entityType, entityId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('user', 'firstName lastName email');
};

// Static method to find activities by action
activityLogSchema.statics.findByAction = function (action, limit = 50) {
  return this.find({ action })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('user', 'firstName lastName email');
};

// Static method to find recent activities
activityLogSchema.statics.findRecent = function (limit = 100) {
  return this.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('user', 'firstName lastName email');
};

// Static method to get activity statistics
activityLogSchema.statics.getStatistics = async function (startDate, endDate) {
  const matchStage = {};

  if (startDate || endDate) {
    matchStage.createdAt = {};
    if (startDate) matchStage.createdAt.$gte = new Date(startDate);
    if (endDate) matchStage.createdAt.$lte = new Date(endDate);
  }

  const stats = await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$action',
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } }
  ]);

  return stats;
};

// Static method to get user activity statistics
activityLogSchema.statics.getUserStatistics = async function (startDate, endDate) {
  const matchStage = {};

  if (startDate || endDate) {
    matchStage.createdAt = {};
    if (startDate) matchStage.createdAt.$gte = new Date(startDate);
    if (endDate) matchStage.createdAt.$lte = new Date(endDate);
  }

  const stats = await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$user',
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } },
    { $limit: 10 },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'userDetails'
      }
    },
    { $unwind: '$userDetails' },
    {
      $project: {
        userId: '$_id',
        userName: { $concat: ['$userDetails.firstName', ' ', '$userDetails.lastName'] },
        userEmail: '$userDetails.email',
        activityCount: '$count'
      }
    }
  ]);

  return stats;
};

// Static method to clean up old logs
activityLogSchema.statics.cleanupOldLogs = function (daysToKeep = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

  return this.deleteMany({
    createdAt: { $lt: cutoffDate }
  });
};

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

export default ActivityLog;


