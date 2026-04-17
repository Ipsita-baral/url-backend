import mongoose from 'mongoose';

const hospitalSchema = new mongoose.Schema({
  // Reference to User
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
    unique: true
  },
  
  // Hospital Information
  hospitalName: {
    type: String,
    required: [true, 'Hospital name is required'],
    trim: true,
    maxlength: [200, 'Hospital name cannot exceed 200 characters']
  },
  registrationNumber: {
    type: String,
    required: [true, 'Hospital registration number is required'],
    unique: true,
    trim: true
  },
  issuingAuthority: String,
  licenseValidity: Date,
  hospitalType: {
    type: String,
    enum: ['Sole Proprietorship', 'Partnership', 'Private Limited', 'LLP', 'Trust', 'Others'],
    required: [true, 'Hospital type/entity is required']
  },
  entityContactName: String, // Names of partners/directors/proprietor depending on type
  
  // Location
  address: {
    street: { type: String },
    city: { type: String },
    district: { type: String },
    state: { type: String },
    pincode: { type: String },
    country: { type: String, default: 'India' },
    googleMapLocation: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  mailId: String,
  websiteUrl: String,
  
  // Contact Information
  contactPerson: {
    name: { type: String },
    designation: String,
    phone: { type: String },
    email: String
  },
  
  // Infrastructure Details
  totalBeds: {
    type: Number,
    min: [0, 'Bed count cannot be negative']
  },
  icuBeds: {
    type: Number,
    min: [0, 'ICU count cannot be negative']
  },
  otRooms: {
    type: Number,
    min: [0, 'Operation theater count cannot be negative']
  },
  emergencyServices: {
    type: Boolean,
    default: false
  },
  nabhAccredited: {
    type: Boolean,
    default: false
  },
  ayushmanBharatEmpanelled: {
    type: Boolean,
    default: false
  },
  
  // Specialties
  specialties: [{
    type: String,
    trim: true
  }],
  
  // Documents
  documents: [{
    name: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['registration', 'license', 'accreditation', 'other'],
      required: true
    },
    url: {
      type: String,
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Verification Status
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  rejectionReason: String,
  
  // Financial & KYC Information
  panNumber: {
    type: String,
    required: [true, 'PAN is mandatory']
  },
  gstNumber: String,
  gstBillingName: String,
  bankDetails: {
    accountName: String,
    accountNumber: String,
    bankName: String,
    ifscCode: String
  },
  
  // Statistics
  totalSurgeries: {
    type: Number,
    default: 0
  },
  totalRevenue: {
    type: Number,
    default: 0
  },
  totalPatients: {
    type: Number,
    default: 0
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Additional Information
  facilities: [{
    type: String,
    trim: true
  }],
  insuranceAccepted: [{
    type: String,
    trim: true
  }],
  website: String,
  description: {
    type: String,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
// Note: user already has unique: true which creates an index
hospitalSchema.index({ hospitalName: 1 });
hospitalSchema.index({ verificationStatus: 1 });
hospitalSchema.index({ 'address.city': 1 });
hospitalSchema.index({ 'address.state': 1 });
hospitalSchema.index({ specialties: 1 });

// Virtual for getting user details
hospitalSchema.virtual('userDetails', {
  ref: 'User',
  localField: 'user',
  foreignField: '_id',
  justOne: true
});

// Virtual for getting affiliated doctors
hospitalSchema.virtual('doctors', {
  ref: 'Doctor',
  localField: '_id',
  foreignField: 'hospitals.hospital'
});

// Method to update revenue
hospitalSchema.methods.updateRevenue = function(amount) {
  this.totalRevenue += amount;
  return this.save();
};

// Method to increment surgery count
hospitalSchema.methods.incrementSurgeryCount = function() {
  this.totalSurgeries += 1;
  return this.save();
};

// Method to increment patient count
hospitalSchema.methods.incrementPatientCount = function() {
  this.totalPatients += 1;
  return this.save();
};

// Static method to find hospitals by city
hospitalSchema.statics.findByCity = function(city) {
  return this.find({ 
    'address.city': new RegExp(city, 'i'),
    verificationStatus: 'verified',
    isActive: true
  });
};

// Static method to find hospitals by specialty
hospitalSchema.statics.findBySpecialty = function(specialty) {
  return this.find({ 
    specialties: new RegExp(specialty, 'i'),
    verificationStatus: 'verified',
    isActive: true
  });
};

// Static method to find hospitals by state
hospitalSchema.statics.findByState = function(state) {
  return this.find({ 
    'address.state': new RegExp(state, 'i'),
    verificationStatus: 'verified',
    isActive: true
  });
};

const Hospital = mongoose.model('Hospital', hospitalSchema);

export default Hospital;
