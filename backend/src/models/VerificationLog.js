import mongoose from 'mongoose';

const verificationLogSchema = new mongoose.Schema({
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'entityType'
  },
  entityType: {
    type: String,
    required: true,
    enum: ['Doctor', 'Hospital']
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'verified', 'rejected']
  },
  remarks: {
    type: String
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

const VerificationLog = mongoose.model('VerificationLog', verificationLogSchema);
export default VerificationLog;
