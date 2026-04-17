import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import MarketingAgent from '../models/MarketingAgent.js';

dotenv.config();

const demoUsers = [
  {
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@healthcare.com',
    phone: '9876543210',
    password: 'password123',
    role: 'admin',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Customer',
    lastName: 'Care',
    email: 'care@healthcare.com',
    phone: '9876543211',
    password: 'password123',
    role: 'customer_care',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Vikram',
    lastName: 'Surgeon',
    email: 'surgeon@healthcare.com',
    phone: '9876543212',
    password: 'password123',
    role: 'doctor',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Aditi',
    lastName: 'Anesthetist',
    email: 'anesthetist@healthcare.com',
    phone: '9876543222',
    password: 'password123',
    role: 'doctor',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Karan',
    lastName: 'Cardio',
    email: 'cardio@healthcare.com',
    phone: '9876543232',
    password: 'password123',
    role: 'doctor',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Sonia',
    lastName: 'Gynaec',
    email: 'gynaec@healthcare.com',
    phone: '9876543242',
    password: 'password123',
    role: 'doctor',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Rahul',
    lastName: 'Ortho',
    email: 'ortho@healthcare.com',
    phone: '9876543252',
    password: 'password123',
    role: 'doctor',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'City',
    lastName: 'Hospital',
    email: 'hospital@healthcare.com',
    phone: '9876543213',
    password: 'password123',
    role: 'hospital',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Arjun',
    lastName: 'Marketing',
    email: 'marketing1@healthcare.com',
    phone: '9876543214',
    password: 'password123',
    role: 'marketing_agent',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Priya',
    lastName: 'LeadGen',
    email: 'marketing2@healthcare.com',
    phone: '9876543215',
    password: 'password123',
    role: 'marketing_agent',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Rahul',
    lastName: 'Growth',
    email: 'marketing3@healthcare.com',
    phone: '9876543216',
    password: 'password123',
    role: 'marketing_agent',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Sneha',
    lastName: 'Partner',
    email: 'marketing4@healthcare.com',
    phone: '9876543217',
    password: 'password123',
    role: 'marketing_agent',
    isActive: true,
    isVerified: true
  },
  {
    firstName: 'Vikram',
    lastName: 'Agent',
    email: 'marketing5@healthcare.com',
    phone: '9876543218',
    password: 'password123',
    role: 'marketing_agent',
    isActive: true,
    isVerified: true
  }
];

const seedDemoUsers = async () => {
  try {
    // Connect to MongoDB if not already connected
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare_workflow');
      console.log('Connected to MongoDB');
    }

    // Clear existing demo users
    await User.deleteMany({ email: { $in: demoUsers.map(u => u.email) } });
    console.log('Cleared existing demo users');

    // Create users
    const createdUsers = [];
    for (const userData of demoUsers) {
      const user = await User.create(userData);
      createdUsers.push(user);
      console.log(`Created user: ${user.email} (${user.role})`);

      // Create doctor profile if role is doctor
      if (user.role === 'doctor') {
        const specMap = {
          'surgeon@healthcare.com': { spec: 'General Surgeon', qual: 'MBBS, MS (Surgery)', exp: 12 },
          'anesthetist@healthcare.com': { spec: 'Anesthetist', qual: 'MBBS, MD (Anesthesia)', exp: 8 },
          'cardio@healthcare.com': { spec: 'Cardiologist', qual: 'MBBS, MD, DM (Cardiology)', exp: 15 },
          'gynaec@healthcare.com': { spec: 'Gynecologist', qual: 'MBBS, MS (OBG)', exp: 10 },
          'ortho@healthcare.com': { spec: 'Orthopedic Surgeon', qual: 'MBBS, MS (Ortho)', exp: 9 }
        };

        const docData = specMap[user.email] || { spec: 'General Physician', qual: 'MBBS', exp: 5 };

        await Doctor.create({
          user: user._id,
          specialization: docData.spec,
          primaryQualification: docData.qual.split(',')[0],
          qualification: docData.qual,
          experience: docData.exp,
          registrationNumber: 'DOC' + Math.floor(Math.random() * 1000000),
          consultationFee: 1000,
          verificationStatus: 'verified',
          isActive: true
        });
        console.log(`Created ${docData.spec} profile for: ${user.email}`);
      }

      // Create hospital profile if role is hospital
      if (user.role === 'hospital') {
        await Hospital.create({
          user: user._id,
          hospitalName: 'City General Hospital',
          registrationNumber: 'HOSP' + Date.now(),
          hospitalType: 'Private Limited',
          panNumber: 'ABCDE1234F',
          address: {
            street: '123 Medical Street',
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400001',
            country: 'India'
          },
          contactPerson: {
            name: 'Hospital Admin',
            phone: user.phone,
            email: user.email
          },
          verificationStatus: 'verified',
          isActive: true
        });
        console.log(`Created hospital profile for: ${user.email}`);
      }

      // Create marketing agent profile if role is marketing_agent
      if (user.role === 'marketing_agent') {
        await MarketingAgent.create({
          user: user._id,
          region: 'North India',
          baseCommission: 15,
          verificationStatus: 'verified',
          identificationNumber: 'MA' + Date.now()
        });
        console.log(`Created marketing agent profile for: ${user.email}`);
      }
    }

    console.log('\n✅ Demo users seeded successfully!');
    console.log('\n📋 Demo Credentials:');
    console.log('─────────────────────────────────────');
    console.log('Admin:          admin@healthcare.com / password123');
    console.log('Customer Care:  care@healthcare.com / password123');
    console.log('Surgeon:        surgeon@healthcare.com / password123');
    console.log('Anesthetist:    anesthetist@healthcare.com / password123');
    console.log('Cardiologist:   cardio@healthcare.com / password123');
    console.log('Hospital:       hospital@healthcare.com / password123');
    console.log('Marketing:      marketing1@healthcare.com / password123');
    console.log('─────────────────────────────────────\n');

    return true;
  } catch (error) {
    console.error('Error seeding demo users:', error);
    throw error;
  }
};

export { seedDemoUsers };

if (process.argv[1].endsWith('seedDemoUsers.js')) {
  seedDemoUsers().then(() => process.exit(0)).catch(err => {
    console.error(err);
    process.exit(1);
  });
}
