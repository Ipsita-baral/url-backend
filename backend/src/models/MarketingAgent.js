import mongoose from 'mongoose';

const marketingAgentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  
  // Marketing Specifics
  region: {
    type: String,
    required: [true, 'Operating region is required']
  },
  baseCommission: {
    type: Number,
    default: 10
  },
  
  // Performance & Identity
  identificationNumber: {
    type: String,
    trim: true
  },
  documents: [{
    name: String,
    type: { type: String, enum: ['id_proof', 'agreement', 'photo'] },
    url: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  
  // Relationships
  activeLeads: {
    type: Number,
    default: 0
  },
  conversionRate: {
    type: Number,
    default: 0
  },
  
  // Verification
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date
}, {
  timestamps: true
});

const MarketingAgent = mongoose.model('MarketingAgent', marketingAgentSchema);

export default MarketingAgent;
