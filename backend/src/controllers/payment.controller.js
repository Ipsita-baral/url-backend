import Payment from '../models/Payment.js';
import Lead from '../models/Lead.js';
import ActivityLog from '../models/ActivityLog.js';
import Surgery from '../models/Surgery.js';
import paymentService from '../utils/paymentService.js';

// Generate Payment Link for a Booking
export const createPayment = async (req, res) => {
  try {
    const { surgeryId } = req.body;
    if (!surgeryId) return res.status(400).json({ success: false, message: 'Surgery ID is required' });

    // Create payment link using enhanced service
    const result = await paymentService.createSurgeryPaymentLink(surgeryId, req.user._id);
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'payment_initiated',
      description: `Payment link generated for Booking ID.`,
      entityType: 'payment',
      entityId: surgeryId
    });
    
    res.status(201).json({
      success: true,
      message: 'Payment link generated successfully',
      data: result
    });
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment link',
      error: error.message
    });
  }
};

// Verify payment / Webhook Receiver
// This automates the Surgery -> Paid status and Dispatches OTP 1
export const verifyPayment = async (req, res) => {
  try {
    // Accepts body from either frontend callback or Razorpay direct webhook
    const payload = {
        razorpayOrderId: req.body.razorpay_order_id || req.body.razorpayOrderId,
        razorpayPaymentId: req.body.razorpay_payment_id || req.body.razorpayPaymentId,
        razorpaySignature: req.body.razorpay_signature || req.body.razorpaySignature
    };

    const result = await paymentService.verifyAndCompletePayment(payload, req.user?._id || null);
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user?._id,
      action: 'payment_completed',
      description: `Payment captured and verified. System automatically moved booking to PAID and sent OTP 1.`,
      entityType: 'surgery',
      metadata: { razorpayOrderId: payload.razorpayOrderId }
    });
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: result
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment verification failed',
      error: error.message
    });
  }
};

// Handle payment failure
export const handlePaymentFailure = async (req, res) => {
  try {
    const { paymentId, reason } = req.body;
    const payment = await Payment.findById(paymentId);
    if (payment) {
        payment.status = 'failed';
        await payment.save();
    }
    
    res.status(200).json({
      success: true,
      message: 'Payment marked as failed',
      data: payment
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error', error: error.message });
  }
};

// Get payment by ID
export const getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('surgery')
      .populate('lead', 'patientName patientPhone');
    
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    
    res.status(200).json({ success: true, data: payment });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get all payments (Admin)
export const getPayments = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = {};
    if (status) query.status = status;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const payments = await Payment.find(query)
      .populate('lead', 'patientName')
      .populate('surgery', 'bookingId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Payment.countDocuments(query);
    res.status(200).json({ 
        success: true, 
        data: { payments, pagination: { total, pages: Math.ceil(total / limit) } } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export default {
  createPayment,
  verifyPayment,
  handlePaymentFailure,
  getPaymentById,
  getPayments
};
