import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import Lead from '../models/Lead.js';
import bcrypt from 'bcrypt';

// Seed demo data for testing
export const seedDemoData = async (req, res) => {
  try {
    // Clear existing data
    await User.deleteMany({});
    await Doctor.deleteMany({});
    await Hospital.deleteMany({});
    await Lead.deleteMany({});

    console.log('Cleared existing data');

    // Create demo users
    // Removed manual bcrypt hashing since User.js pre-save hook hashes it automatically
    const defaultPassword = 'password123';

    // Admin user
    const admin = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@healthcare.com',
      phone: '1234567890',
      password: defaultPassword,
      role: 'admin',
      isActive: true,
      isVerified: true
    });

    // Customer Care user
    const customerCare = await User.create({
      firstName: 'Customer',
      lastName: 'Care',
      email: 'care@healthcare.com',
      phone: '1234567891',
      password: defaultPassword,
      role: 'customer_care',
      isActive: true,
      isVerified: true
    });

    // Doctor user
    const doctorUser = await User.create({
      firstName: 'Dr. John',
      lastName: 'Smith',
      email: 'doctor@healthcare.com',
      phone: '1234567892',
      password: defaultPassword,
      role: 'doctor',
      isActive: true,
      isVerified: true
    });

    // Hospital user
    const hospitalUser = await User.create({
      firstName: 'City',
      lastName: 'Hospital',
      email: 'hospital@healthcare.com',
      phone: '1234567893',
      password: defaultPassword,
      role: 'hospital',
      isActive: true,
      isVerified: true
    });

    // Marketing Agent user
    const marketingAgent = await User.create({
      firstName: 'Marketing',
      lastName: 'Agent',
      email: 'marketing@healthcare.com',
      phone: '1234567894',
      password: defaultPassword,
      role: 'marketing_agent',
      isActive: true,
      isVerified: true
    });

    console.log('Created demo users');

    // Create Doctor profile
    const doctor = await Doctor.create({
      user: doctorUser._id,
      specialization: 'Cardiology',
      qualification: 'MBBS, MD (Cardiology)',
      experience: 15,
      registrationNumber: 'DOC123456',
      consultationFee: 1000,
      availableDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      availableTimeSlots: [
        { day: 'Monday', startTime: '09:00', endTime: '17:00' },
        { day: 'Tuesday', startTime: '09:00', endTime: '17:00' },
        { day: 'Wednesday', startTime: '09:00', endTime: '17:00' },
        { day: 'Thursday', startTime: '09:00', endTime: '17:00' },
        { day: 'Friday', startTime: '09:00', endTime: '17:00' }
      ],
      verificationStatus: 'verified',
      bio: 'Experienced cardiologist with 15 years of practice',
      languages: ['English', 'Hindi'],
      totalSurgeries: 50,
      totalEarnings: 500000,
      rating: 4.8
    });

    // Create Hospital profile
    const hospital = await Hospital.create({
      user: hospitalUser._id,
      hospitalName: 'City General Hospital',
      registrationNumber: 'HOSP789012',
      hospitalType: 'private',
      address: {
        street: '123 Medical Street',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        country: 'India'
      },
      contactPerson: {
        name: 'Hospital Admin',
        designation: 'Administrator',
        phone: '1234567893',
        email: 'hospital@healthcare.com'
      },
      bedCount: 200,
      icuCount: 20,
      operationTheaters: 10,
      specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Oncology'],
      verificationStatus: 'verified',
      totalSurgeries: 100,
      totalRevenue: 10000000,
      totalPatients: 500,
      facilities: ['ICU', 'Emergency', 'Pharmacy', 'Laboratory'],
      insuranceAccepted: ['Mediclaim', 'Star Health', 'ICICI Lombard'],
      description: 'A leading multi-specialty hospital in Mumbai'
    });

    console.log('Created doctor and hospital profiles');

    // Create demo leads
    const leads = await Lead.create([
      {
        patientName: 'Rahul Kumar',
        patientPhone: '9876543210',
        patientEmail: 'rahul@example.com',
        patientAge: 45,
        patientGender: 'male',
        disease: 'Heart Disease',
        description: 'Patient needs bypass surgery',
        preferredLocation: { city: 'Mumbai', state: 'Maharashtra' },
        source: 'marketing_agent',
        createdBy: marketingAgent._id,
        createdByRole: 'marketing_agent',
        status: 'new',
        priority: 'high'
      },
      {
        patientName: 'Priya Sharma',
        patientPhone: '9876543211',
        patientEmail: 'priya@example.com',
        patientAge: 35,
        patientGender: 'female',
        disease: 'Valve Replacement',
        description: 'Mitral valve replacement needed',
        preferredLocation: { city: 'Mumbai', state: 'Maharashtra' },
        source: 'doctor',
        createdBy: doctorUser._id,
        createdByRole: 'doctor',
        assignedDoctor: doctor._id,
        assignedHospital: hospital._id,
        status: 'confirmed',
        priority: 'high'
      },
      {
        patientName: 'Amit Patel',
        patientPhone: '9876543212',
        patientEmail: 'amit@example.com',
        patientAge: 55,
        patientGender: 'male',
        disease: 'Angioplasty',
        description: 'Coronary angioplasty required',
        preferredLocation: { city: 'Mumbai', state: 'Maharashtra' },
        source: 'hospital',
        createdBy: hospitalUser._id,
        createdByRole: 'hospital',
        assignedDoctor: doctor._id,
        assignedHospital: hospital._id,
        status: 'surgery',
        priority: 'medium'
      },
      {
        patientName: 'Sneha Reddy',
        patientPhone: '9876543213',
        patientEmail: 'sneha@example.com',
        patientAge: 28,
        patientGender: 'female',
        disease: 'Heart Transplant',
        description: 'Patient needs heart transplant evaluation',
        preferredLocation: { city: 'Mumbai', state: 'Maharashtra' },
        source: 'website',
        createdBy: marketingAgent._id,
        createdByRole: 'marketing_agent',
        status: 'contacted',
        priority: 'urgent'
      },
      {
        patientName: 'Vikram Singh',
        patientPhone: '9876543214',
        patientEmail: 'vikram@example.com',
        patientAge: 60,
        patientGender: 'male',
        disease: 'Pacemaker Implant',
        description: 'Pacemaker implantation required',
        preferredLocation: { city: 'Mumbai', state: 'Maharashtra' },
        source: 'referral',
        createdBy: marketingAgent._id,
        createdByRole: 'marketing_agent',
        assignedDoctor: doctor._id,
        assignedHospital: hospital._id,
        status: 'completed',
        priority: 'medium'
      }
    ]);

    console.log('Created demo leads');

    res.status(200).json({
      success: true,
      message: 'Demo data seeded successfully',
      data: {
        users: {
          admin: { email: 'admin@healthcare.com' },
          customerCare: { email: 'care@healthcare.com' },
          doctor: { email: 'doctor@healthcare.com' },
          hospital: { email: 'hospital@healthcare.com' },
          marketingAgent: { email: 'marketing@healthcare.com' }
        },
        doctor: {
          id: doctor._id,
          specialization: doctor.specialization,
          verificationStatus: doctor.verificationStatus
        },
        hospital: {
          id: hospital._id,
          hospitalName: hospital.hospitalName,
          verificationStatus: hospital.verificationStatus
        },
        leadsCount: leads.length
      }
    });
  } catch (error) {
    console.error('Seed error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to seed demo data',
      error: error.message
    });
  }
};

// Get demo credentials
export const getDemoCredentials = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Demo credentials',
      data: {
        users: [
          { role: 'Admin', email: 'admin@healthcare.com' },
          { role: 'Customer Care', email: 'care@healthcare.com' },
          { role: 'Doctor', email: 'doctor@healthcare.com' },
          { role: 'Hospital', email: 'hospital@healthcare.com' },
          { role: 'Marketing Agent', email: 'marketing@healthcare.com' }
        ]
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get demo credentials',
      error: error.message
    });
  }
};
