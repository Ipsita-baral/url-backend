import mongoose from 'mongoose';

const doctorAvailabilitySchema = new mongoose.Schema({
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: true,
    unique: true
  },
  weeklySchedule: [{
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true
    },
    isAvailable: {
      type: Boolean,
      default: false
    },
    timeSlots: [{
      startTime: String, // '09:00'
      endTime: String, // '17:00'
      maxSurgeries: {
        type: Number,
        default: 5
      }
    }]
  }],
  isComplete: {
    type: Boolean,
    default: false
  },
  completedAt: Date,
  reminderSent: [{
    day: Number, // 3,5,7
    sentAt: Date
  }],
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

doctorAvailabilitySchema.index({ 'weeklySchedule.day': 1 });
doctorAvailabilitySchema.index({ isComplete: 1 });

const DoctorAvailability = mongoose.model('DoctorAvailability', doctorAvailabilitySchema);

export default DoctorAvailability;

