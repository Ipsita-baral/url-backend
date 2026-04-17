import Razorpay from 'razorpay';
import crypto from 'crypto';
import Payment from '../models/Payment.js';
import Lead from '../models/Lead.js';
import Surgery from '../models/Surgery.js';
import { generateOTP } from './otpService.js';
import ApiError from './ApiError.js';

// Initialize Razorpay instance once
let razorpay = null;
const initializeRazorpay = () => {
  if (!razorpay && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });
  }
  return razorpay;
};

/**
 * Creates a Payment Link for a specific Booking (Surgery)
 * Automatically marks the Surgery status as 'payment_pending'.
 */
export const createSurgeryPaymentLink = async (surgeryId, userId) => {
  try {
    const surgery = await Surgery.findById(surgeryId).populate('lead').populate('hospital');
    if (!surgery) throw new ApiError(404, 'Surgery (Booking) not found');

    const amount = surgery.surgeryCost || 1; // Default to 1 if not set (for testing)
    const razorpayInstance = initializeRazorpay();

    let paymentLink = `https://rzp.io/i/mock_${surgeryId}`;
    let paymentLinkId = `plink_mock_${Date.now()}`;

    if (razorpayInstance) {
      // 🚀 Using Razorpay's Native Payment Link API for automatic notification
      const plData = {
        amount: Math.round(amount * 100),
        currency: 'INR',
        accept_partial: false,
        expire_by: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60), // 7 days
        reference_id: `surgery_${surgeryId}`,
        description: `Payment for ${surgery.surgeryType} - ${surgery.lead.patientName}`,
        customer: {
          name: surgery.hospital.contactPerson?.name || surgery.hospital.hospitalName || 'Operating Facility',
          email: surgery.hospital.contactPerson?.email || surgery.hospital.mailId || 'admin@doxez.com',
          contact: surgery.hospital.contactPerson?.phone || '9999999999'
        },
        notify: {
          sms: true,
          email: true,
          whatsapp: true // ⚡ Razorpay native WhatsApp notification
        },
        reminder_enable: true,
        notes: {
          surgeryId: surgeryId.toString(),
          bookingId: surgery.bookingId
        }
      };
      const response = await razorpayInstance.paymentLink.create(plData);
      paymentLink = response.short_url;
      paymentLinkId = response.id;
    }

    // 🔥 DUAL NOTIFICATION: Manual WhatsApp Trigger (Mock / Integration Hook)
    console.log(`[WHATSAPP_AUTO] Sending secure payment link ${paymentLink} to hospital ${surgery.hospital.hospitalName}`);
    
    // Create the Payment Record
    const payment = await Payment.create({
      lead: surgery.lead._id,
      surgery: surgery._id,
      amount,
      razorpayOrderId: paymentLinkId, // Store link ID here for tracking
      paymentLink,
      paidBy: surgery.hospital.user || userId, // Usually hospital pays
      paidByRole: 'hospital',
      status: 'pending'
    });

    // Move Surgery Status to Payment Pending
    await surgery.transitionBookingState('payment_pending', {}, userId);

    return { success: true, paymentLink, bookingId: surgery.bookingId };
  } catch (error) {
    console.error('Error creating surgery payment link:', error);
    throw error;
  }
};

/**
 * Master Webhook / Verification Handler
 * Validates the Razorpay Signature and moves the Surgery to 'payment_completed'
 * Also automatically triggers the first OTP dispatch.
 */
export const verifyAndCompletePayment = async (payload, userId) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = payload;
    
    // 1. Verify Signature
    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'MOCK_SECRET')
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (process.env.RAZORPAY_KEY_SECRET && generatedSignature !== razorpaySignature) {
        throw new ApiError(400, 'Invalid Razorpay Token Signature');
    }

    // 2. Find the Payment and Surgery
    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment) throw new ApiError(404, 'Internal Error: Payment record not found for this Order ID');

    const surgery = await Surgery.findById(payment.surgery).populate('hospital').populate('lead');
    if (!surgery) throw new ApiError(404, 'Internal Error: Associated Booking not found');

    // 3. Status Transition: paid
    await surgery.transitionBookingState('payment_completed', {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    }, userId);

    // 4. Update the Payment record
    payment.status = 'completed';
    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.isVerified = true;
    await payment.save();

    // 5. AUTOMATIC TRIGGER: Send first OTP (Surgery Started OTP) to Hospital
    console.log(`[PAYMENT] Success. Automatically dispatching OTP 1 for Booking ${surgery.bookingId}`);
    const otpResult = await generateOTP(
        surgery.lead._id,
        'hospital',
        surgery.hospital._id,
        surgery.hospital.contactPhone || surgery.hospital.phone,
        'surgery_verification'
    );

    return { 
        success: true, 
        message: 'Payment Captured. Surgery Stage: Paid. OTP 1 Dispatched.',
        bookingId: surgery.bookingId,
        otpId: otpResult.otp.id
    };
  } catch (error) {
    console.error('Error in payment verification flow:', error);
    throw error;
  }
};

export default {
  createSurgeryPaymentLink,
  verifyAndCompletePayment,
  initializeRazorpay
};
