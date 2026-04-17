import mongoose from 'mongoose';
import Lead from './src/models/Lead.js';
import Surgery from './src/models/Surgery.js';
import Payment from './src/models/Payment.js';
import Payout from './src/models/Payout.js';
import User from './src/models/User.js';
import Doctor from './src/models/Doctor.js';
import Hospital from './src/models/Hospital.js';
import paymentService from './src/utils/paymentService.js';

// MOCK DB CONNECTION
const MONGO_URI = 'mongodb+srv://sumeet:123456789S@cluster0.p0j9f.mongodb.net/headena-healthcare?retryWrites=true&w=majority';

async function runTest() {
  try {
    console.log('--- 🚀 STARTING END-TO-END WORKFLOW TEST ---');
    await mongoose.connect(MONGO_URI);
    console.log('Connected to DB...');

    // 1. SETUP: Find a test user, doctor, and hospital
    const admin = await User.findOne({ role: 'admin' });
    const doctor = await Doctor.findOne();
    const hospital = await Hospital.findOne();
    
    if (!admin || !doctor || !hospital) {
        throw new Error('Not enough seed data (Admin/Doctor/Hospital) to run test.');
    }

    // 2. LEAD STAGE: Create New Lead
    console.log('Step 1: Creating Lead...');
    const lead = await Lead.create({
      patientName: "TEST PATIENT " + Date.now(),
      patientPhone: "9999999999",
      disease: "Dental Implant",
      city: "Test City",
      status: "new",
      createdBy: admin._id
    });
    console.log(`Lead Created: ID ${lead._id}`);

    // 3. BOOKING STAGE: Convert Lead to Booking
    console.log('Step 2: Transitioning Lead to Confirmed & Creating Booking...');
    lead.status = 'confirmed';
    lead.assignedDoctor = doctor._id;
    lead.assignedHospital = hospital._id;
    await lead.save();

    const surgery = await Surgery.create({
      lead: lead._id,
      doctor: doctor._id,
      hospital: hospital._id,
      surgeryName: "Implant Procedure",
      surgeryType: "Dental",
      surgeryCost: 50000,
      scheduledDate: new Date(),
      scheduledTime: "10:30 AM",
      status: "scheduled",
      bookingId: "BOK-" + Math.floor(Math.random()*100000)
    });
    console.log(`Booking Created: ${surgery.bookingId} (${surgery._id})`);

    // 4. PAYMENT STAGE: Generate Payment Link
    console.log('Step 3: Generating Payment Link (Automatic Stage Transition)...');
    const paymentLinkData = await paymentService.createSurgeryPaymentLink(surgery._id, admin._id);
    console.log(`Payment Link Generated. Order ID: ${paymentLinkData.orderId}`);
    
    const updatedSurgery = await Surgery.findById(surgery._id);
    console.log(`Surgery Status is now: ${updatedSurgery.status}`); // Should be payment_pending

    // 5. WEBHOOK SIMULATION: Payment Captured
    console.log('Step 4: Simulated Webhook (Payment Captured)...');
    // We simulate the payload Razorpay would send
    const simulatedWebhookPayload = {
        razorpayOrderId: paymentLinkData.orderId,
        razorpayPaymentId: "pay_simulated_" + Date.now(),
        razorpaySignature: "simulated_sig"
    };
    
    // In actual app, verifyAndCompletePayment checks signature. 
    // For this internal test, we'll manually trigger the state transition it performs.
    console.log('Dispatching Payment Verification...');
    const verificationResult = await paymentService.verifyAndCompletePayment(simulatedWebhookPayload, admin._id);
    console.log(`Verification Result: ${verificationResult.message}`);
    
    const paidSurgery = await Surgery.findById(surgery._id);
    console.log(`Surgery Status is now: ${paidSurgery.status}`); // Should be payment_completed
    console.log(`OTP 1 Generated: ${paidSurgery.startOTP?.code || 'NO OTP FOUND'}`);

    // 6. SURGERY START: Verify OTP 1
    console.log('Step 5: Verifying OTP 1 (Surgery Starts)...');
    // We call the state machine transition directly
    await paidSurgery.transitionBookingState('in_progress', { otp: paidSurgery.startOTP?.code }, admin._id);
    console.log(`Surgery Status is now: ${paidSurgery.status}`); // Already updated on save? No, let's re-fetch.
    
    const liveSurgery = await Surgery.findById(surgery._id);
    console.log(`Surgery Status is now: ${liveSurgery.status}`); // Should be in_progress
    console.log(`OTP 2 Dispatch Timer Started? (System-side Timeout check)...`);

    // 7. SURGERY COMPLETED: Simulation
    console.log('Step 6: Simulating Surgery Completion (OTP 2)...');
    liveSurgery.completionOTP = {
        code: "888888", // Simulated
        isVerified: false,
        expiresAt: new Date(Date.now() + 600000)
    };
    await liveSurgery.save();
    
    await liveSurgery.transitionBookingState('surgery_completed', { otp: "888888" }, admin._id);
    const completedSurgery = await Surgery.findById(surgery._id);
    console.log(`Surgery Status is now: ${completedSurgery.status}`); // Should be surgery_completed

    // 8. FINAL CLOSURE: Accountant Payout
    console.log('Step 7: Accountant Payout Process...');
    const payout = await Payout.create({
        surgery: completedSurgery._id,
        lead: lead._id,
        doctor: doctor._id,
        hospital: hospital._id,
        amount: 45000,
        payoutType: 'both'
    });
    
    console.log('Finalizing Payout and Closing Booking...');
    await completedSurgery.transitionBookingState('closed', { payoutId: payout._id }, admin._id);
    
    const closedSurgery = await Surgery.findById(surgery._id);
    console.log(`--- FINAL STATUS: ${closedSurgery.status} ---`); // SHOULD BE CLOSED

    process.exit(0);

  } catch (error) {
    console.error('❌ TEST FAILED:', error);
    process.exit(1);
  }
}

runTest();
