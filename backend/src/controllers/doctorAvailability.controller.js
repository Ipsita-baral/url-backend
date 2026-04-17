import asyncHandler from '../utils/asyncHandler.js';
import DoctorAvailability from '../models/DoctorAvailability.js';
import Doctor from '../models/Doctor.js';
import Surgery from '../models/Surgery.js';
import ActivityLog from '../models/ActivityLog.js';
import { validateMongoId } from '../middlewares/validation.middleware.js';

// Get doctor availability by doctor ID or via /me
export const getDoctorAvailability = asyncHandler(async (req, res) => {
  // Support both /me (logged-in doctor) and /:id (admin lookup)
  let doctorId = req.params.id;

  if (!doctorId) {
    // Resolve doctor profile from the authenticated user
    const doctorProfile = await Doctor.findOne({ user: req.user._id }).select('_id');
    if (!doctorProfile) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found for this account.' });
    }
    doctorId = doctorProfile._id;
  }
  
  const availability = await DoctorAvailability.findOne({ doctor: doctorId })
    .populate('doctor', 'specialization consultationFee');
  
  res.status(200).json({
    success: true,
    data: availability || null
  });
});

// Update/create doctor availability
export const updateDoctorAvailability = asyncHandler(async (req, res) => {
  const { weeklySchedule } = req.body;

  // Support both /me and /:id
  let doctorId = req.params.id;
  if (!doctorId) {
    const doctorProfile = await Doctor.findOne({ user: req.user._id }).select('_id');
    if (!doctorProfile) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found for this account.' });
    }
    doctorId = doctorProfile._id;
  }
  
  let availability = await DoctorAvailability.findOne({ doctor: doctorId });
  
  if (availability) {
    availability.weeklySchedule = weeklySchedule;
    availability.isComplete = true;
    availability.completedAt = new Date();
    availability.lastUpdated = new Date();
  } else {
    availability = await DoctorAvailability.create({
      doctor: doctorId,
      weeklySchedule,
      isComplete: true,
      completedAt: new Date()
    });
    
    // Update doctor ref
    await Doctor.findByIdAndUpdate(doctorId, { doctorAvailability: availability._id });
  }
  
  await availability.save();
  
  // Log activity
  const daysUpdated = Array.isArray(weeklySchedule) ? weeklySchedule.map(s => s.day).join(', ') : 'no days provided';
  await ActivityLog.logActivity({
    user: req.user._id,
    action: 'doctor_availability_updated',
    description: `Doctor availability updated for days: ${daysUpdated}`,
    entityType: 'doctor_availability',
    entityId: availability._id
  });
  
  res.status(200).json({
    success: true,
    message: 'Availability updated successfully',
    data: availability
  });
});

// Get available doctors by specialty and date
export const getAvailableDoctors = asyncHandler(async (req, res) => {
  const { specialty, date, page = 1, limit = 10 } = req.query;
  
  const targetDate = new Date(date);
  const dayName = targetDate.toLocaleDateString('en-US', { weekday: 'long' });
  
  const matchStage = {
    isComplete: true,
    'weeklySchedule.isAvailable': true,
    'weeklySchedule.day': dayName
  };
  
  if (specialty) {
    const doctors = await DoctorAvailability.aggregate([
      { $lookup: {
        from: 'doctors',
        localField: 'doctor',
        foreignField: '_id',
        as: 'doctor'
      }},
      { $unwind: '$doctor' },
      { $match: {
        ...matchStage,
        'doctor.specialization': { $regex: specialty, $options: 'i' },
        'doctor.verificationStatus': 'verified',
        'doctor.isActive': true
      }},
      { $lookup: {
        from: 'users',
        localField: 'doctor.user',
        foreignField: '_id',
        as: 'doctor.userDetails'
      }},
      { $unwind: '$doctor.userDetails' },
      { $project: {
        _id: 1,
        doctor: {
          $mergeObjects: ['$doctor', { userDetails: { $arrayElemAt: ['$doctor.userDetails', 0] } }]
        },
        weeklySchedule: 1
      }},
      { $skip: (page - 1) * limit },
      { $limit: parseInt(limit) }
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        doctors,
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      }
    });
  } else {
    // Simple query if no specialty
    const availabilities = await DoctorAvailability.find(matchStage)
      .populate({
        path: 'doctor',
        match: { verificationStatus: 'verified', isActive: true },
        populate: {
          path: 'user',
          select: 'firstName lastName email phone'
        }
      })
      .skip((page - 1) * parseInt(limit))
      .limit(parseInt(limit));
    
    res.status(200).json({
      success: true,
      data: {
        doctors: availabilities,
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      }
    });
  }
});

// Check proposed schedule for conflicts with existing bookings
export const checkAvailabilityConflicts = asyncHandler(async (req, res) => {
  const { weeklySchedule } = req.body;
  const doctorProfile = await Doctor.findOne({ user: req.user._id }).select('_id');
  
  if (!doctorProfile) {
    return res.status(404).json({ success: false, message: 'Doctor profile not found for this account.' });
  }

  // Find all future surgeries for this doctor
  const surgeries = await Surgery.find({
    doctor: doctorProfile._id,
    scheduledDate: { $gte: new Date() },
    status: { $in: ['assigned', 'confirmed', 'payment_pending', 'payment_completed'] }
  }).populate('lead', 'patientName');

  const conflicts = [];

  surgeries.forEach(surgery => {
    const surgeryDate = new Date(surgery.scheduledDate);
    const dayName = surgeryDate.toLocaleDateString('en-US', { weekday: 'long' });
    const surgeryStartTime = surgeryDate.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

    // Check if this day is marked as unavailable in the new schedule
    const dayConfig = weeklySchedule.find(d => d.day === dayName);
    
    if (!dayConfig || !dayConfig.isAvailable) {
      conflicts.push({
        bookingId: surgery.bookingId,
        patientName: surgery.lead?.patientName || 'Unknown Patient',
        date: surgeryDate.toDateString(),
        reason: `The day (${dayName}) is now marked as unavailable.`
      });
    } else {
      // Check if current surgery time falls within any new slot
      const hasSlot = dayConfig.timeSlots.some(slot => {
        return surgeryStartTime >= slot.startTime && surgeryStartTime <= slot.endTime;
      });

      if (!hasSlot) {
        conflicts.push({
          bookingId: surgery.bookingId,
          patientName: surgery.lead?.patientName || 'Unknown Patient',
          date: surgeryDate.toDateString(),
          reason: `Surgery time (${surgeryStartTime}) is not within the new slots: ${dayConfig.timeSlots.map(s => `${s.startTime}-${s.endTime}`).join(', ')}`
        });
      }
    }
  });

  res.status(200).json({
    success: true,
    hasConflicts: conflicts.length > 0,
    conflicts
  });
});

export default {
  getDoctorAvailability,
  updateDoctorAvailability,
  getAvailableDoctors,
  checkAvailabilityConflicts
};

