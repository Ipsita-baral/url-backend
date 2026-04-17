import FollowUp from '../models/FollowUp.js';
import Lead from '../models/Lead.js';
import Surgery from '../models/Surgery.js';
import Doctor from '../models/Doctor.js';
import ActivityLog from '../models/ActivityLog.js';

// Create follow-up
export const createFollowUp = async (req, res) => {
  try {
    const {
      leadId,
      surgeryId,
      doctorId,
      patientName,
      patientPhone,
      followUpNumber,
      scheduledDate,
      scheduledTime,
      followUpType
    } = req.body;
    
    // Validate lead exists
    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }
    
    // Validate surgery exists
    const surgery = await Surgery.findById(surgeryId);
    if (!surgery) {
      return res.status(404).json({
        success: false,
        message: 'Surgery not found'
      });
    }
    
    // Validate doctor exists
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }
    
    // Create follow-up
    const followUp = await FollowUp.create({
      lead: leadId,
      surgery: surgeryId,
      doctor: doctorId,
      patientName,
      patientPhone,
      followUpNumber,
      scheduledDate,
      scheduledTime,
      followUpType
    });
    
    // Update lead
    lead.followUpId = followUp._id;
    lead.followUpDate = scheduledDate;
    await lead.save();
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'followup_created',
      description: `Follow-up #${followUpNumber} created for ${patientName}`,
      entityType: 'followup',
      entityId: followUp._id,
      metadata: { leadId, surgeryId, doctorId, followUpNumber }
    });
    
    res.status(201).json({
      success: true,
      message: 'Follow-up created successfully',
      data: followUp
    });
  } catch (error) {
    console.error('Create follow-up error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create follow-up',
      error: error.message
    });
  }
};

// Get follow-up by ID
export const getFollowUpById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const followUp = await FollowUp.findById(id)
      .populate('lead', 'patientName patientPhone disease')
      .populate('surgery', 'surgeryType surgeryName scheduledDate')
      .populate('doctor', 'specialization qualification')
      .populate('assignedTo', 'firstName lastName email')
      .populate('completedBy', 'firstName lastName email');
    
    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: followUp
    });
  } catch (error) {
    console.error('Get follow-up error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get follow-up',
      error: error.message
    });
  }
};

// Get all follow-ups with pagination
export const getFollowUps = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      doctorId,
      assignedTo,
      sortBy = 'scheduledDate',
      sortOrder = 'desc'
    } = req.query;
    
    // Build query
    const query = { isActive: true };
    
    // Filter by status
    if (status) {
      query.status = status;
    }
    
    // Filter by doctor
    if (doctorId) {
      query.doctor = doctorId;
    }
    
    // Filter by assigned user
    if (assignedTo) {
      query.assignedTo = assignedTo;
    }
    
    // Role-based filtering
    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: req.user._id });
      if (doctor) {
        query.doctor = doctor._id;
      }
    } else if (req.user.role === 'customer_care') {
      query.assignedTo = req.user._id;
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    // Execute query
    const followUps = await FollowUp.find(query)
      .populate('lead', 'patientName patientPhone disease')
      .populate('surgery', 'surgeryType surgeryName')
      .populate('doctor', 'specialization qualification')
      .populate('assignedTo', 'firstName lastName email')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count
    const total = await FollowUp.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: {
        followUps,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Get follow-ups error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get follow-ups',
      error: error.message
    });
  }
};

// Schedule follow-up
export const scheduleFollowUp = async (req, res) => {
  try {
    const { id } = req.params;
    const { scheduledDate, scheduledTime } = req.body;
    
    const followUp = await FollowUp.findById(id);
    
    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found'
      });
    }
    
    // Schedule follow-up
    await followUp.schedule(req.user._id, scheduledDate, scheduledTime);
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'followup_scheduled',
      description: `Follow-up scheduled for ${scheduledDate}`,
      entityType: 'followup',
      entityId: followUp._id,
      metadata: { scheduledDate, scheduledTime }
    });
    
    res.status(200).json({
      success: true,
      message: 'Follow-up scheduled successfully',
      data: followUp
    });
  } catch (error) {
    console.error('Schedule follow-up error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to schedule follow-up',
      error: error.message
    });
  }
};

// Complete follow-up
export const completeFollowUp = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      feedback,
      patientCondition,
      complications,
      recommendations,
      nextFollowUpDate,
      nextFollowUpNotes
    } = req.body;
    
    const followUp = await FollowUp.findById(id);
    
    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found'
      });
    }
    
    // Complete follow-up
    await followUp.complete(
      req.user._id,
      feedback,
      patientCondition,
      complications,
      recommendations,
      nextFollowUpDate,
      nextFollowUpNotes
    );
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'followup_completed',
      description: `Follow-up completed`,
      entityType: 'followup',
      entityId: followUp._id,
      metadata: { patientCondition }
    });
    
    res.status(200).json({
      success: true,
      message: 'Follow-up completed successfully',
      data: followUp
    });
  } catch (error) {
    console.error('Complete follow-up error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete follow-up',
      error: error.message
    });
  }
};

// Mark follow-up as missed
export const markFollowUpMissed = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const followUp = await FollowUp.findById(id);
    
    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found'
      });
    }
    
    // Mark as missed
    await followUp.markAsMissed(req.user._id, reason);
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'followup_missed',
      description: `Follow-up marked as missed: ${reason}`,
      entityType: 'followup',
      entityId: followUp._id,
      metadata: { reason }
    });
    
    res.status(200).json({
      success: true,
      message: 'Follow-up marked as missed',
      data: followUp
    });
  } catch (error) {
    console.error('Mark follow-up missed error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark follow-up as missed',
      error: error.message
    });
  }
};

// Cancel follow-up
export const cancelFollowUp = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const followUp = await FollowUp.findById(id);
    
    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found'
      });
    }
    
    // Cancel follow-up
    await followUp.cancel(req.user._id, reason);
    
    res.status(200).json({
      success: true,
      message: 'Follow-up cancelled successfully',
      data: followUp
    });
  } catch (error) {
    console.error('Cancel follow-up error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel follow-up',
      error: error.message
    });
  }
};

// Assign follow-up to customer care
export const assignFollowUp = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    
    const followUp = await FollowUp.findById(id);
    
    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found'
      });
    }
    
    // Assign follow-up
    await followUp.assignTo(userId);
    
    res.status(200).json({
      success: true,
      message: 'Follow-up assigned successfully',
      data: followUp
    });
  } catch (error) {
    console.error('Assign follow-up error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign follow-up',
      error: error.message
    });
  }
};

// Add note to follow-up
export const addFollowUpNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    
    const followUp = await FollowUp.findById(id);
    
    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found'
      });
    }
    
    await followUp.addNote(content, req.user._id);
    
    res.status(200).json({
      success: true,
      message: 'Note added successfully',
      data: followUp
    });
  } catch (error) {
    console.error('Add follow-up note error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add note',
      error: error.message
    });
  }
};

// Get pending follow-ups
export const getPendingFollowUps = async (req, res) => {
  try {
    const followUps = await FollowUp.findPending();
    
    res.status(200).json({
      success: true,
      data: followUps
    });
  } catch (error) {
    console.error('Get pending follow-ups error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get pending follow-ups',
      error: error.message
    });
  }
};

// Get overdue follow-ups
export const getOverdueFollowUps = async (req, res) => {
  try {
    const followUps = await FollowUp.findOverdue();
    
    res.status(200).json({
      success: true,
      data: followUps
    });
  } catch (error) {
    console.error('Get overdue follow-ups error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get overdue follow-ups',
      error: error.message
    });
  }
};

// Get follow-up statistics
export const getFollowUpStatistics = async (req, res) => {
  try {
    const stats = await FollowUp.getStatistics();
    
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get follow-up statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get follow-up statistics',
      error: error.message
    });
  }
};

export default {
  createFollowUp,
  getFollowUpById,
  getFollowUps,
  scheduleFollowUp,
  completeFollowUp,
  markFollowUpMissed,
  cancelFollowUp,
  assignFollowUp,
  addFollowUpNote,
  getPendingFollowUps,
  getOverdueFollowUps,
  getFollowUpStatistics
};
