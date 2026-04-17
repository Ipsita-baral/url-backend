import OTP from '../models/OTP.js';
import { sendWhatsAppMessage } from './notificationService.js';

// Generate OTP for a lead
export const generateOTP = async (leadId, recipientType, recipientId, recipientPhone, purpose = 'surgery_verification') => {
  try {
    // Check if there's already an active OTP for this recipient
    const existingOTP = await OTP.findByLeadAndRecipient(leadId, recipientType, recipientId);
    
    if (existingOTP && existingOTP.isValid()) {
      return {
        success: true,
        message: 'Active OTP already exists',
        otp: existingOTP
      };
    }
    
    // Generate new OTP
    const otp = await OTP.generate(leadId, recipientType, recipientId, recipientPhone, purpose);
    
    // Send OTP via WhatsApp (mock)
    const message = `Your OTP for surgery verification is: ${otp.code}. This OTP is valid for 10 minutes. Do not share this with anyone.`;
    
    await sendWhatsAppMessage(recipientPhone, message);
    
    return {
      success: true,
      message: 'OTP generated and sent successfully',
      otp: {
        id: otp._id,
        code: otp.code,
        expiresAt: otp.expiresAt,
        recipientType: otp.recipientType,
        recipientPhone: otp.recipientPhone
      }
    };
  } catch (error) {
    console.error('Error generating OTP:', error);
    throw new Error(`Failed to generate OTP: ${error.message}`);
  }
};

// Verify OTP
export const verifyOTP = async (otpId, inputCode, verifiedBy) => {
  try {
    const otp = await OTP.findById(otpId);
    
    if (!otp) {
      return {
        success: false,
        message: 'OTP not found'
      };
    }
    
    // Verify OTP
    await otp.verify(inputCode, verifiedBy);
    
    return {
      success: true,
      message: 'OTP verified successfully',
      otp: {
        id: otp._id,
        status: otp.status,
        verifiedAt: otp.verifiedAt
      }
    };
  } catch (error) {
    console.error('Error verifying OTP:', error);
    return {
      success: false,
      message: error.message
    };
  }
};

// Check if OTP is valid
export const isOTPValid = async (otpId) => {
  try {
    const otp = await OTP.findById(otpId);
    
    if (!otp) {
      return false;
    }
    
    return otp.isValid();
  } catch (error) {
    console.error('Error checking OTP validity:', error);
    return false;
  }
};

// Get active OTPs for a lead
export const getActiveOTPs = async (leadId) => {
  try {
    const otps = await OTP.findActiveByLead(leadId);
    return otps;
  } catch (error) {
    console.error('Error getting active OTPs:', error);
    throw new Error(`Failed to get active OTPs: ${error.message}`);
  }
};

// Expire OTP
export const expireOTP = async (otpId) => {
  try {
    const otp = await OTP.findById(otpId);
    
    if (!otp) {
      return {
        success: false,
        message: 'OTP not found'
      };
    }
    
    await otp.expire();
    
    return {
      success: true,
      message: 'OTP expired successfully'
    };
  } catch (error) {
    console.error('Error expiring OTP:', error);
    throw new Error(`Failed to expire OTP: ${error.message}`);
  }
};

// Clean up expired OTPs
export const cleanupExpiredOTPs = async () => {
  try {
    const result = await OTP.cleanupExpired();
    console.log(`Cleaned up ${result.deletedCount} expired OTPs`);
    return result;
  } catch (error) {
    console.error('Error cleaning up expired OTPs:', error);
    throw new Error(`Failed to cleanup expired OTPs: ${error.message}`);
  }
};

// Get OTP statistics
export const getOTPStatistics = async () => {
  try {
    const stats = await OTP.getStatistics();
    return stats;
  } catch (error) {
    console.error('Error getting OTP statistics:', error);
    throw new Error(`Failed to get OTP statistics: ${error.message}`);
  }
};

export default {
  generateOTP,
  verifyOTP,
  isOTPValid,
  getActiveOTPs,
  expireOTP,
  cleanupExpiredOTPs,
  getOTPStatistics
};
