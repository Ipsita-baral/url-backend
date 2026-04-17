import Surgery from '../models/Surgery.js';
import Lead from '../models/Lead.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import ActivityLog from '../models/ActivityLog.js';
import { generateOTP, verifyOTP as verifyOTPService } from '../utils/otpService.js';

// Helper to trigger automated OTP 2 after 10 minutes
const scheduleCompletionOTP = (surgeryId, leadId, recipientPhone, hospitalId) => {
    console.log(`[SYSTEM] Scheduling Completion OTP for Surgery ${surgeryId} in 10 minutes...`);
    setTimeout(async () => {
        try {
            const surgery = await Surgery.findById(surgeryId);
            if (!surgery || surgery.status !== 'surgery_started') {
                console.log(`[SYSTEM] Surgery ${surgeryId} not in 'surgery_started' state. Skipping Auto OTP 2.`);
                return;
            }

            console.log(`[SYSTEM] 10 Minutes passed. Automatically dispatching Completion OTP for Surgery ${surgeryId}...`);
            const otpResult = await generateOTP(
                leadId,
                'hospital',
                hospitalId,
                recipientPhone,
                'surgery_verification'
            );

            if (otpResult.success) {
                console.log(`[SYSTEM] Completion OTP dispatched to ${recipientPhone}: ${otpResult.otp.code}`);
            }
        } catch (error) {
            console.error('[SYSTEM] Error in automated Completion OTP dispatch:', error);
        }
    }, 10 * 60 * 1000); // 10 Minutes
};

// Create surgery
export const createSurgery = async (req, res) => {
  try {
    const {
      leadId,
      surgeonId,
      anesthetistId,
      hospitalId,
      surgeryType,
      surgeryName,
      description,
      scheduledDate,
      scheduledTime,
      estimatedDuration,
      location,
      medicalTeam,
      preOperativeNotes,
      preOperativeChecklist,
      surgeryCost
    } = req.body;
    
    // Validate lead exists
    const lead = await Lead.findById(leadId);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }
    
    const surgeon = await Doctor.findById(surgeonId);
    if (!surgeon) return res.status(404).json({ success: false, message: 'Surgeon not found' });

    const anesthetist = await Doctor.findById(anesthetistId);
    if (!anesthetist) return res.status(404).json({ success: false, message: 'Anesthetist not found' });

    const hospital = await Hospital.findById(hospitalId);
    if (!hospital) return res.status(404).json({ success: false, message: 'Hospital not found' });
    
    // Create surgery
    const surgery = await Surgery.create({
      lead: leadId,
      surgeon: surgeonId,
      anesthetist: anesthetistId,
      hospital: hospitalId,
      surgeryType,
      surgeryName,
      description,
      scheduledDate,
      scheduledTime,
      estimatedDuration,
      location: location || {},
      medicalTeam: medicalTeam || [],
      preOperativeNotes,
      preOperativeChecklist: preOperativeChecklist || [],
      surgeryCost
    });
    
    // Update lead status to confirmation (which triggers booking conversion logic if called from lead service, 
    // but here we are creating it directly, so let's just sync the lead)
    await lead.transitionStatus('confirmation', { doctorId, hospitalId }, req.user._id);
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'surgery_created',
      description: `Booking Generated: ${surgery.bookingId} for patient ${lead.patientName}`,
      entityType: 'surgery',
      entityId: surgery._id,
      metadata: { bookingId: surgery.bookingId }
    });
    
    res.status(201).json({
      success: true,
      message: 'Booking generated successfully',
      data: surgery
    });
  } catch (error) {
    console.error('Create surgery error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create booking',
      error: error.message
    });
  }
};

// Start surgery (Verifies OTP 1)
export const startSurgery = async (req, res) => {
  try {
    const { id } = req.params; // Surgery ID
    const { otpCode } = req.body;
    
    const surgery = await Surgery.findById(id).populate('hospital').populate('lead');
    if (!surgery) return res.status(404).json({ success: false, message: 'Surgery not found' });

    // 1. Find the pending OTP for this surgery
    const otpRecord = await verifyOTPService(req.body.otpId, otpCode, req.user._id);
    if (!otpRecord.success) {
        return res.status(400).json({ success: false, message: otpRecord.message });
    }

    // 2. Transition state machine
    await surgery.transitionBookingState('surgery_started', { otpId: req.body.otpId }, req.user._id);
    
    // 3. Schedule the 10-minute automated OTP 2
    scheduleCompletionOTP(
        surgery._id, 
        surgery.lead._id, 
        surgery.hospital.contactPhone || surgery.hospital.phone, 
        surgery.hospital._id
    );

    res.status(200).json({
      success: true,
      message: 'OTP Verified. Surgery Started. OTP 2 will be sent in 10 minutes.',
      data: surgery
    });
  } catch (error) {
    console.error('Start surgery error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start surgery',
      error: error.message
    });
  }
};

// Complete surgery (Verifies OTP 2)
export const completeSurgery = async (req, res) => {
  try {
    const { id } = req.params;
    const { otpCode, otpId, postOperativeNotes, outcome } = req.body;
    
    const surgery = await Surgery.findById(id);
    if (!surgery) return res.status(404).json({ success: false, message: 'Surgery not found' });

    // 1. Verify OTP 2
    const otpRecord = await verifyOTPService(otpId, otpCode, req.user._id);
    if (!otpRecord.success) {
        return res.status(400).json({ success: false, message: otpRecord.message });
    }

    // 2. Transition state machine to complete
    await surgery.transitionBookingState('surgery_completed', { otpId }, req.user._id);
    
    // Update additional fields
    surgery.postOperativeNotes = postOperativeNotes;
    surgery.outcome = outcome;
    await surgery.save();

    res.status(200).json({
      success: true,
      message: 'Surgery completed successfully.',
      data: surgery
    });
  } catch (error) {
    console.error('Complete surgery error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete surgery',
      error: error.message
    });
  }
};

// Get surgery by ID
export const getSurgeryById = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.user;
    
    const surgery = await Surgery.findById(id)
      .populate('lead', 'patientName patientPhone treatmentRequired city')
      .populate('doctor', 'specialization qualification experience')
      .populate('hospital', 'hospitalName address contactPerson phone');
    
    if (!surgery) {
      return res.status(404).json({
        success: false,
        message: 'Surgery not found'
      });
    }

    // SEC CHECK: IDOR PROTECTION
    if (role === 'doctor') {
        const doctor = await Doctor.findOne({ user: req.user._id });
        if (!doctor || surgery.doctor?.toString() !== doctor._id.toString()) {
            return res.status(403).json({ success: false, message: 'Permission denied to view this surgery' });
        }
    } else if (role === 'hospital') {
        const hospital = await Hospital.findOne({ user: req.user._id });
        if (!hospital || surgery.hospital?.toString() !== hospital._id.toString()) {
            return res.status(403).json({ success: false, message: 'Permission denied to view this surgery' });
        }
    }
    
    res.status(200).json({
      success: true,
      data: surgery
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get surgery', error: error.message });
  }
};

// Get all surgeries with pagination
export const getSurgeries = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, sortBy = 'scheduledDate', sortOrder = 'desc' } = req.query;
    let { doctorId, hospitalId } = req.query;
    const query = { isActive: true };
    
    if (status) query.status = status;
    
    // STRICT ROLE ENFORCEMENT
    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: req.user._id });
      if (!doctor) return res.status(403).json({ success: false, message: 'Doctor profile not found' });
      query.$or = [{ surgeon: doctor._id }, { anesthetist: doctor._id }];
    } else if (req.user.role === 'hospital') {
      const hospital = await Hospital.findOne({ user: req.user._id });
      if (!hospital) return res.status(403).json({ success: false, message: 'Hospital profile not found' });
      query.hospital = hospital._id;
    } else {
      // For Admin/CC who might pass IDs in query
      if (doctorId) query.$or = [{ surgeon: doctorId }, { anesthetist: doctorId }];
      if (hospitalId) query.hospital = hospitalId;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
    
    const surgeries = await Surgery.find(query)
      .populate('lead', 'patientName patientPhone treatmentRequired')
      .populate('surgeon', 'specialization qualification user')
      .populate({
        path: 'surgeon',
        populate: { path: 'user', select: 'firstName lastName' }
      })
      .populate({
        path: 'anesthetist',
        populate: { path: 'user', select: 'firstName lastName' }
      })
      .populate('hospital', 'hospitalName address.city')
      .sort(sort).skip(skip).limit(parseInt(limit));
    
    const total = await Surgery.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: {
        surgeries,
        pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get surgeries', error: error.message });
  }
};

// Cancel surgery
export const cancelSurgery = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const surgery = await Surgery.findById(id);
    if (!surgery) return res.status(404).json({ success: false, message: 'Surgery not found' });
    
    surgery.status = 'cancelled';
    surgery.statusHistory.push({ status: 'cancelled', changedBy: req.user._id, notes: reason });
    await surgery.save();
    
    res.status(200).json({ success: true, message: 'Surgery cancelled', data: surgery });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to cancel', error: error.message });
  }
};

// Manual OTP Request (If needed)
export const requestSurgeryOTP = async (req, res) => {
    try {
        const { id } = req.params;
        const surgery = await Surgery.findById(id).populate('hospital').populate('lead');
        
        if (!surgery) return res.status(404).json({ success: false, message: 'Surgery not found' });

        const otpResult = await generateOTP(
            surgery.lead._id,
            'hospital',
            surgery.hospital._id,
            surgery.hospital.contactPhone || surgery.hospital.phone,
            'surgery_verification'
        );

        res.status(200).json(otpResult);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Add note to surgery
export const addSurgeryNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    
    const surgery = await Surgery.findById(id);
    if (!surgery) return res.status(404).json({ success: false, message: 'Surgery not found' });
    
    // Add to history as a note transition
    surgery.statusHistory.push({
      status: surgery.status,
      changedBy: req.user._id,
      notes: content
    });
    
    await surgery.save();
    
    res.status(200).json({ success: true, message: 'Note added successfully', data: surgery });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to add note', error: error.message });
  }
};

// Get upcoming surgeries
export const getUpcomingSurgeries = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const query = {
      isActive: true,
      status: { $in: ['scheduled', 'in_progress'] },
      scheduledDate: { $gte: new Date() }
    };
    
    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: req.user._id });
      if (doctor) query.$or = [{ surgeon: doctor._id }, { anesthetist: doctor._id }];
    } else if (req.user.role === 'hospital') {
      const hospital = await Hospital.findOne({ user: req.user._id });
      if (hospital) query.hospital = hospital._id;
    }
    
    const surgeries = await Surgery.find(query)
      .populate('lead', 'patientName patientPhone')
      .populate({
        path: 'surgeon',
        populate: { path: 'user', select: 'firstName lastName' }
      })
      .populate({
        path: 'anesthetist',
        populate: { path: 'user', select: 'firstName lastName' }
      })
      .populate('hospital', 'hospitalName')
      .sort({ scheduledDate: 1, scheduledTime: 1 })
      .limit(10);
    
    res.status(200).json({ success: true, data: surgeries });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error', error: error.message });
  }
};

// Get surgery statistics
export const getSurgeryStatistics = async (req, res) => {
  try {
    const stats = await Surgery.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    
    const statMap = {};
    stats.forEach(s => statMap[s._id] = s.count);
    
    res.status(200).json({ success: true, data: statMap });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Proxy for OTP verification if route uses it separately
export const verifySurgeryOTP = async (req, res) => {
    return startSurgery(req, res);
};

export default {
  createSurgery,
  getSurgeryById,
  getSurgeries,
  startSurgery,
  completeSurgery,
  cancelSurgery,
  requestSurgeryOTP,
  addSurgeryNote,
  getUpcomingSurgeries,
  getSurgeryStatistics,
  verifySurgeryOTP
};
