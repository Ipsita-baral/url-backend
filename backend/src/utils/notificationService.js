// Mock WhatsApp notification service
// In production, integrate with actual WhatsApp Business API
import { sendEmail } from './emailService.js';
import ApiError from './ApiError.js';

// Send WhatsApp message (mock implementation)
export const sendWhatsAppMessage = async (phoneNumber, message) => {
  try {
    // Mock implementation - in production, use WhatsApp Business API
    console.log(`[WhatsApp Mock] Sending message to ${phoneNumber}:`);
    console.log(`Message: ${message}`);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return {
      success: true,
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    throw new ApiError(500, `Failed to send WhatsApp message: ${error.message}`);
  }
};

// Send OTP via WhatsApp
export const sendOTPViaWhatsApp = async (phoneNumber, otp, recipientName) => {
  const message = `Hello ${recipientName},\n\nYour OTP for surgery verification is: ${otp}\n\nThis OTP is valid for 10 minutes. Do not share this with anyone.\n\nRegards,\nHealthcare Team`;
  
  return await sendWhatsAppMessage(phoneNumber, message);
};

// Send payment confirmation via WhatsApp
export const sendPaymentConfirmation = async (phoneNumber, patientName, amount) => {
  const message = `Hello,\n\nPayment of ₹${amount} has been received successfully for patient ${patientName}.\n\nYour surgery will be scheduled soon. You will receive an OTP for verification.\n\nRegards,\nHealthcare Team`;
  
  return await sendWhatsAppMessage(phoneNumber, message);
};

// Send surgery reminder via WhatsApp
export const sendSurgeryReminder = async (phoneNumber, patientName, surgeryDate, hospitalName) => {
  const message = `Hello,\n\nThis is a reminder for the surgery of ${patientName} scheduled on ${surgeryDate} at ${hospitalName}.\n\nPlease ensure all pre-operative preparations are complete.\n\nRegards,\nHealthcare Team`;
  
  return await sendWhatsAppMessage(phoneNumber, message);
};

// Send follow-up reminder via WhatsApp
export const sendFollowUpReminder = async (phoneNumber, patientName, followUpDate) => {
  const message = `Hello,\n\nThis is a reminder for the follow-up appointment for ${patientName} scheduled on ${followUpDate}.\n\nPlease be available for the call.\n\nRegards,\nHealthcare Team`;
  
  return await sendWhatsAppMessage(phoneNumber, message);
};

// Send lead status update via WhatsApp
export const sendLeadStatusUpdate = async (phoneNumber, patientName, status) => {
  const statusMessages = {
    contacted: `Hello,\n\nWe have contacted you regarding the treatment for ${patientName}. Our team will assist you further.\n\nRegards,\nHealthcare Team`,
    screened: `Hello,\n\nThe screening for ${patientName} has been completed. We will update you soon.\n\nRegards,\nHealthcare Team`,
    confirmed: `Hello,\n\nThe treatment for ${patientName} has been confirmed. Please proceed with the payment.\n\nRegards,\nHealthcare Team`,
    surgery: `Hello,\n\nThe surgery for ${patientName} has been scheduled. You will receive an OTP for verification.\n\nRegards,\nHealthcare Team`,
    completed: `Hello,\n\nThe treatment for ${patientName} has been completed successfully. Thank you for choosing our services.\n\nRegards,\nHealthcare Team`
  };
  
  const message = statusMessages[status] || `Hello,\n\nThe status for ${patientName} has been updated to: ${status}.\n\nRegards,\nHealthcare Team`;
  
  return await sendWhatsAppMessage(phoneNumber, message);
};

// Send payment link via WhatsApp and Email
export const sendPaymentLinkNotification = async (phoneNumber, email, patientName, paymentLinkUrl) => {
  const whatsappMessage = `Hello ${patientName},\n\nYour clinical case has been approved. Please complete the secure payment to finalize your surgery schedule:\n\nPayment Link: ${paymentLinkUrl}\n\nRegards,\nDOXEZ Healthcare Team`;
  
  const emailBody = `
    <h3>Secure Surgical Payment Link</h3>
    <p>Hello ${patientName},</p>
    <p>Your clinical case has been approved for surgery. Please click the link below to complete the secure payment through Razorpay:</p>
    <p><a href="${paymentLinkUrl}" style="padding: 10px 20px; background-color: #143E78; color: white; text-decoration: none; border-radius: 5px;">Proceed to Payment</a></p>
    <p>Or copy this link: ${paymentLinkUrl}</p>
    <p>Regards,<br/>DOXEZ Healthcare Team</p>
  `;

  // Send via both channels
  const whatsappResult = await sendWhatsAppMessage(phoneNumber, whatsappMessage);
  let emailResult = { success: false };
  
  if (email) {
    emailResult = await sendEmailNotification(email, `Secure Payment Link: ${patientName}`, emailBody);
  }

  return { whatsappResult, emailResult };
};

// Send email notification (Real Implementation via nodemailer)
export const sendEmailNotification = async (email, subject, body, cc) => {
  try {
    const info = await sendEmail({
      to: email,
      cc: cc,
      subject: subject,
      html: body,
      text: body // Fallback text
    });
    
    return {
      success: true,
      messageId: info.messageId,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error sending email:', error);
    throw new ApiError(error.statusCode || 500, `Failed to send email: ${error.message}`);
  }
};

// Send SMS notification (mock implementation)
export const sendSMSNotification = async (phoneNumber, message) => {
  try {
    // Mock implementation - in production, use actual SMS service
    console.log(`[SMS Mock] Sending SMS to ${phoneNumber}:`);
    console.log(`Message: ${message}`);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return {
      success: true,
      messageId: `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error SMS notification:', error);
    throw new ApiError(500, `Failed to send SMS: ${error.message}`);
  }
};

// Send notification based on type
export const sendNotification = async (type, recipient, data) => {
  try {
    switch (type) {
      case 'whatsapp':
        return await sendWhatsAppMessage(recipient.phone, data.message);
      
      case 'email':
        return await sendEmailNotification(recipient.email, data.subject, data.body, data.cc);
      
      case 'sms':
        return await sendSMSNotification(recipient.phone, data.message);
      
      default:
        throw new Error(`Unsupported notification type: ${type}`);
    }
  } catch (error) {
    console.error('Error sending notification:', error);
    throw new ApiError(error.statusCode || 500, `Notification Protocol Failure: ${error.message}`);
  }
};

// Send bulk notifications
export const sendBulkNotifications = async (notifications) => {
  try {
    const results = await Promise.allSettled(
      notifications.map(notification => 
        sendNotification(notification.type, notification.recipient, notification.data)
      )
    );
    
    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;
    
    return {
      success: true,
      total: notifications.length,
      successful,
      failed,
      results
    };
  } catch (error) {
    console.error('Error sending bulk notifications:', error);
    throw new ApiError(500, `Failed to send bulk notifications: ${error.message}`);
  }
};

export default {
  sendWhatsAppMessage,
  sendOTPViaWhatsApp,
  sendPaymentConfirmation,
  sendSurgeryReminder,
  sendFollowUpReminder,
  sendLeadStatusUpdate,
  sendEmailNotification,
  sendSMSNotification,
  sendNotification,
  sendBulkNotifications
};
