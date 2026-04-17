import OTP from '../models/OTP.js';
import Lead from '../models/Lead.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import ActivityLog from '../models/ActivityLog.js';
import { generateOTP, verifyOTP } from '../utils/otpService.js';

// Generate OTP for lead
export const generateOTPForLead = async (req, res) => {
  try {
    const { leadId, recipientType, recipientId } = req.body;
    
    // Validate lead exists
    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }
    
    // Get recipient phone number
    let recipientPhone;
    let recipientName;
    
    if (recipientType === 'doctor') {
      const doctor = await Doctor.findById(recipientId).populate('user', 'firstName lastName phone');
      if (!doctor) {
        return res.status(404).json({
          success: false,
          message: 'Doctor not found'
        });
      }
      recipientPhone = doctor.user.phone;
      recipientName = doctor.user.firstName;
    } else if (recipientType === 'hospital') {
      const hospital = await Hospital.findById(recipientId);
      if (!hospital) {
        return res.status(404).json({
          success: false,
          message: 'Hospital not found'
        });
      }
      recipientPhone = hospital.contactPerson.phone;
      recipientName = hospital.contactPerson.name;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid recipient type'
      });
    }
    
    // Generate OTP
    const result = await generateOTP(leadId, recipientType, recipientId, recipientPhone);
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'otp_generated',
      description: `OTP generated for ${recipientType} - ${recipientName}`,
      entityType: 'otp',
      entityId: result.otp.id,
      metadata: { leadId, recipientType, recipientId }
    });
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        otpId: result.otp.id,
        recipientType: result.otp.recipientType,
        recipientPhone: result.otp.recipientPhone,
        expiresAt: result.otp.expiresAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Verify OTP
export const verifyOTPCode = async (req, res) => {
  try {
    const { otpId, code } = req.body;
    
    // Verify OTP
    const result = await verifyOTP(otpId, code, req.user._id);
    
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.message
      });
    }
    
    // Get OTP details
    const otp = await OTP.findById(otpId);
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'otp_verified',
      description: `OTP verified successfully`,
      entityType: 'otp',
      entityId: otpId,
      metadata: { leadId: otp.lead, recipientType: otp.recipientType }
    });
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        otpId: result.otp.id,
        status: result.otp.status,
        verifiedAt: result.otp.verifiedAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get OTP by ID
export const getOTPById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const otp = await OTP.findById(id)
      .populate('lead', 'patientName patientPhone disease')
      .populate('verifiedBy', 'firstName lastName email');
    
    if (!otp) {
      return res.status(404).json({
        success: false,
        message: 'OTP not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: otp
    });
  } catch (error) {
    next(error);
  }
};

// Get active OTPs for lead
export const getActiveOTPsForLead = async (req, res) => {
  try {
    const { leadId } = req.params;
    
    // Validate lead exists
    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }
    
    const otps = await OTP.findActiveByLead(leadId);
    
    res.status(200).json({
      success: true,
      data: otps
    });
  } catch (error) {
    next(error);
  }
};

// Resend OTP
export const resendOTP = async (req, res) => {
  try {
    const { otpId } = req.params;
    
    const otp = await OTP.findById(otpId);
    
    if (!otp) {
      return res.status(404).json({
        success: false,
        message: 'OTP not found'
      });
    }
    
    // Check if OTP is still valid
    if (otp.status === 'verified') {
      return res.status(400).json({
        success: false,
        message: 'OTP has already been verified'
      });
    }
    
    // Expire old OTP
    await otp.expire();
    
    // Generate new OTP
    const result = await generateOTP(
      otp.lead,
      otp.recipientType,
      otp.recipientId,
      otp.recipientPhone,
      otp.purpose
    );
    
    res.status(200).json({
      success: true,
      message: 'OTP resent successfully',
      data: {
        otpId: result.otp.id,
        recipientType: result.otp.recipientType,
        recipientPhone: result.otp.recipientPhone,
        expiresAt: result.otp.expiresAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get OTP statistics
export const getOTPStatistics = async (req, res) => {
  try {
    const stats = await OTP.getStatistics();
    
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
};

// Get all OTPs with pagination
export const getAllOTPs = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    
    const query = {};
    if (search) {
      query.purpose = { $regex: search, $options: 'i' };
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const otps = await OTP.find(query)
      .populate('lead', 'patientName patientPhone treatmentRequired')
      .populate('verifiedBy', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
      
    const total = await OTP.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: {
        otps,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export default {
  generateOTPForLead,
  verifyOTPCode,
  getOTPById,
  getActiveOTPsForLead,
  resendOTP,
  getOTPStatistics,
  getAllOTPs
};
