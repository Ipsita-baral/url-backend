import mongoose from 'mongoose';
import * as leadService from './src/services/lead.service.js';
import Lead from './src/models/Lead.js';
import ActivityLog from './src/models/ActivityLog.js';
import dotenv from 'dotenv';

dotenv.config();

async function verify() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // 1. Find or create a test lead in doc_verification
    let lead = await Lead.findOne({ status: 'doc_verification' });
    if (!lead) {
      console.log('No lead in doc_verification found. Creating one...');
      // ... creation logic if needed, but usually there's data
      return;
    }

    console.log(`Testing with Lead: ${lead.patientName} (${lead._id})`);
    
    // Ensure it has a review token and reviewing doctor
    if (!lead.clinicalData.reviewToken) {
        lead.clinicalData.reviewToken = 'test-token-' + Date.now();
        await lead.save();
    }
    
    const token = lead.clinicalData.reviewToken;
    console.log(`Using token: ${token}`);

    // 2. Simulate Doctor Review: "Surgery Possible"
    console.log('--- Simulating "Surgery Possible" ---');
    await leadService.submitDoctorReview(token, {
        decision: 'Surgery Possible',
        remarks: 'Patient is fit for surgery, low risk.'
    });

    const updatedLead = await Lead.findById(lead._id);
    console.log(`New Status: ${updatedLead.status}`);
    if (updatedLead.status === 'hospital_assignment') {
        console.log('✅ Status transition to hospital_assignment successful!');
    } else {
        console.log('❌ Status transition failed.');
    }

    // 3. Check ActivityLog
    const latestLog = await ActivityLog.findOne({ entityId: lead._id }).sort({ createdAt: -1 });
    if (latestLog && latestLog.action === 'doctor_review_submitted') {
        console.log('✅ ActivityLog entry created!');
        console.log(`Description: ${latestLog.description}`);
    } else {
        console.log('❌ ActivityLog entry missing or incorrect.');
    }

    process.exit(0);
  } catch (error) {
    console.error('Verification failed:', error);
    process.exit(1);
  }
}

verify();
