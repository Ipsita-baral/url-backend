import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import MarketingAgent from '../models/MarketingAgent.js';
import DoctorAvailability from '../models/DoctorAvailability.js';
import ActivityLog from '../models/ActivityLog.js';
import crypto from 'crypto';
import { sendEmail, getOnboardingTemplate, getActivationTemplate } from '../utils/emailService.js';

// Generate unique onboarding token
const generateOnboardingToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// --- REAL EMAIL SERVICE DISPATCHERS --- //
const sendOnboardingEmail = async (user, tempPassword, resetLink) => {
    const { subject, html } = getActivationTemplate(user.firstName, user.email, tempPassword, resetLink);
    await sendEmail({ to: user.email, subject, html, text: `Welcome ${user.firstName}! Your account is active. Login: ${user.email}, Temp Password: ${tempPassword}. Reset Link: ${resetLink}` });
};

const sendOnboardingLinkEmail = async (email, link, role) => {
    const { subject, html } = getOnboardingTemplate(link, role);
    await sendEmail({ to: email, subject, html, text: `Enrollment Hub: Complete your profile as a ${role}. Link: ${link}` });
};

/**
 * 1. Generate Link & Invite Candidate
 * Admin/CC creates a entry point.
 */
export const generateOnboardingLink = async (req, res) => {
  try {
    const { role, email, firstName, lastName, phone, alternativePhone } = req.body;

    if (!['doctor', 'hospital', 'marketing_agent'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Unsupported role for onboarding' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return res.status(400).json({ 
            success: false, 
            message: `Enrollment Aborted: An account for ${email} already exists or is pending review.` 
        });
    }

    // Sanitize Phone for Mongoose Validation
    const cleanPhone = (phone || '0000000000').replace(/\D/g, '').slice(-10);
    const validatedPhone = cleanPhone.length === 10 ? cleanPhone : '0000000000';

    const token = generateOnboardingToken();
    const link = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/onboarding-form/${token}?role=${role}`;

    // Create a placeholder user to track this token
    const user = await User.create({
      firstName: firstName || 'To Be Filled',
      lastName: lastName || 'To Be Filled',
      email,
      phone: validatedPhone,
      alternativePhone: alternativePhone || '',
      password: crypto.randomBytes(32).toString('hex'),
      role,
      onboardingStatus: 'pending',
      onboardingToken: token,
      isActive: false
    });

    try {
        await sendOnboardingLinkEmail(email, link, role);
    } catch (mailError) {
        console.error('MAIL_RELAY_FAILED but Link Generated:', mailError.message);
    }

    res.status(200).json({ 
        success: true, 
        message: 'Onboarding link generated successfully.', 
        data: { link, token } 
    });
  } catch (error) {
    console.error('GENERATE_LINK_ERROR:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error during partner invitation.', error: error.message });
  }
};

/**
 * 2. Submit Onboarding Form (Public)
 * Candidate fills detailed data + documents.
 */
export const submitOnboardingForm = async (req, res) => {
  try {
    const { token, formData, documents } = req.body;

    const user = await User.findOne({ onboardingToken: token });
    if (!user) return res.status(404).json({ success: false, message: 'Onboarding token is invalid or expired.' });

    // Allow resubmission if status is pending OR already submitted (to handle remediation)
    // Only block if already fully verified/activated
    if (user.onboardingStatus === 'verified') {
      return res.status(400).json({ success: false, message: 'This profile has already been verified and activated. No further edits allowed.' });
    }

    // Update User Identity details from form only if provided
    if (formData.firstName) user.firstName = formData.firstName;
    if (formData.lastName) user.lastName = formData.lastName;
    
    // Sanitize Phone: strip everything, take last 10 digits
    const phoneToClean = formData.phone || user.phone || '0000000000';
    const cleanedPhone = phoneToClean.replace(/\D/g, '');
    const tenDigitPhone = cleanedPhone.slice(-10);
    
    if (tenDigitPhone.length !== 10) {
        return res.status(400).json({ 
            success: false, 
            message: 'A 10-digit phone number is required (avoid country codes if possible).' 
        });
    }
    
    user.phone = tenDigitPhone;
    user.alternativePhone = formData.alternativePhone || '';
    user.onboardingData = formData;
    user.onboardingDocuments = documents || [];
    user.onboardingStatus = 'submitted';
    
    try {
        await user.save();
    } catch (saveError) {
        console.error('User Save Validation Failure:', saveError);
        return res.status(400).json({ 
            success: false, 
            message: 'Profile validation failed. Please check your inputs.',
            error: saveError.message 
        });
    }

    // Log the event
    await ActivityLog.logActivity({
      user: null, 
      action: 'onboarding_submitted',
      description: `Partner onboarding submitted for: ${user.email} (${user.role})`,
      entityType: 'user',
      entityId: user._id
    });

    res.status(200).json({ success: true, message: 'Your application has been received and will be reviewed shortly.' });
  } catch (error) {
    console.error('Onboarding Submission Error:', error);
    res.status(500).json({ 
        success: false, 
        message: 'Internal System Error during enrollment.',
        error: error.message 
    });
  }
};

// Helper to generate branded custom ID
const generateUniqueId = (role) => {
    const prefixes = { 'doctor': 'DOC', 'hospital': 'HSP', 'marketing_agent': 'AGT' };
    const random = Math.floor(1000 + Math.random() * 9000);
    const year = new Date().getFullYear();
    return `DX-${prefixes[role] || 'USR'}-${year}-${random}`;
};

/**
 * 3. Verify & Activate (Admin / Customer Care)
 * Review documents and finalize user creation.
 */
export const verifyOnboarding = async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, reason } = req.body; // 'verified' or 'rejected'

    const candidate = await User.findById(userId);
    if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found' });

    if (candidate.onboardingStatus === 'verified') {
        return res.status(400).json({ success: false, message: 'Already verified.' });
    }

    if (status === 'rejected') {
        candidate.onboardingStatus = 'rejected';
        candidate.rejectionReason = reason;
        await candidate.save();
        return res.status(200).json({ success: true, message: 'Application rejected.' });
    }

    // --- APPROVAL PROCESS --- //
    // --- APPROVAL PROCESS --- //
    try {
        const tempPassword = crypto.randomBytes(4).toString('hex').toUpperCase() + '@2026';
        candidate.password = tempPassword;
        candidate.onboardingStatus = 'verified';
        candidate.isActive = true;
        candidate.isVerified = true;
        candidate.verifiedBy = req.user?._id || null;
        candidate.verifiedAt = new Date();
        
        // Assign Globally Unique DOXEZ ID
        candidate.customId = generateUniqueId(candidate.role);

        // Generate specific credentials for their profile type
        if (candidate.role === 'doctor') {
            const d = candidate.onboardingData || {};
            await Doctor.create({
                user: candidate._id,
                primaryQualification: d.primaryQualification,
                universityName: d.universityName,
                yearOfCompletion: d.yearOfCompletion || null,
                doctorType: d.doctorType,
                workingHospital: d.workingHospital,
                specialization: d.specialization,
                specializationBranch: d.specializationBranch,
                specializationUniversity: d.specializationUniversity,
                specializationYear: d.specializationYear || null,
                councilName: d.councilName,
                registrationNumber: d.registrationNumber,
                registrationValidity: d.registrationValidity || null,
                totalExperience: d.totalExperience || null,
                postSpecializationExperience: d.postSpecializationExperience || null,
                employmentStatus: d.employmentStatus,
                currentHospitalAttachments: d.currentHospitalAttachments,
                proceduralExpertise: d.proceduralExpertise || {},
                optionalExpertise: d.optionalExpertise,
                workingWindow: d.workingWindow,
                availabilityModel: d.availabilityModel,
                noticePreference: d.noticePreference,
                emergencyOnCall: d.emergencyOnCall,
                financials: d.financials,
                insurance: d.insurance,
                acceptedTerms: d.acceptedTerms,
                verificationStatus: 'verified',
                verifiedBy: req.user?._id || null,
                verifiedAt: new Date()
            });
        } else if (candidate.role === 'hospital') {
            const hospData = candidate.onboardingData || {};
            await Hospital.create({
                user: candidate._id,
                hospitalName: hospData.hospitalName,
                registrationNumber: hospData.registrationNumber,
                hospitalType: hospData.hospitalType || 'Others',
                issuingAuthority: hospData.issuingAuthority,
                licenseValidity: hospData.licenseValidity || null,
                entityContactName: hospData.entityContactName,
                // Map flat form address fields to nested address sub-document
                address: {
                    street: hospData.currentAddress || hospData.address?.street || '',
                    city: hospData.city || hospData.address?.city || '',
                    district: hospData.district || hospData.address?.district || '',
                    state: hospData.state || hospData.address?.state || '',
                    pincode: hospData.pincode || hospData.address?.pincode || '',
                    googleMapLocation: hospData.googleMapLocation,
                    country: 'India'
                },
                mailId: hospData.mailId || hospData.email || candidate.email,
                websiteUrl: hospData.websiteUrl,
                // Derive contactPerson from the hospital's primary user record
                contactPerson: {
                    name: hospData.entityContactName || `${candidate.firstName} ${candidate.lastName}`,
                    phone: candidate.phone || '',
                    email: candidate.email || ''
                },
                totalBeds: hospData.totalBeds || null,
                icuBeds: hospData.icuBeds || null,
                otRooms: hospData.otRooms || null,
                emergencyServices: hospData.emergencyServices || false,
                nabhAccredited: hospData.nabhAccredited || false,
                ayushmanBharatEmpanelled: hospData.ayushmanBharatEmpanelled || false,
                panNumber: hospData.panNumber,
                gstNumber: hospData.gstNumber,
                gstBillingName: hospData.gstBillingName,
                bankDetails: hospData.bankDetails,
                verificationStatus: 'verified',
                verifiedBy: req.user?._id || null,
                verifiedAt: new Date()
            });
        } else if (candidate.role === 'marketing_agent') {
            const mktData = candidate.onboardingData || {};
            await MarketingAgent.create({
                user: candidate._id,
                region: mktData.region,
                identificationNumber: mktData.identificationNumber,
                verificationStatus: 'verified',
                verifiedBy: req.user?._id || null,
                verifiedAt: new Date()
            });
        }
        
        // Password Reset Path
        const resetToken = crypto.randomBytes(32).toString('hex');
        candidate.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
        candidate.passwordResetExpires = Date.now() + 7 * 24 * 60 * 60 * 1000;
        await candidate.save();

        const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
        
        try {
            await sendOnboardingEmail(candidate, tempPassword, resetLink);
        } catch (mailError) {
            console.error('ACTIVATION_MAIL_FAIL:', mailError.message);
            // Optionally log that the user needs manual password reset help
        }

        res.status(200).json({ 
            success: true, 
            message: 'User activated successfully. Profile record created.',
            tempPassword // Return it so admin can see it if mail fails
        });

    } catch (saveError) {
        console.error('VERIFICATION_FAILURE_DIAGNOSTICS:', saveError);
        res.status(400).json({ 
            success: false, 
            message: 'Application approval failed validation. Please ensure all mandatory framework fields are filled.',
            details: saveError.errors ? Object.keys(saveError.errors) : saveError.message 
        });
    }

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
/**
 * Update candidate onboarding data (Admin/Customer Care only)
 */
export const updateOnboardingData = async (req, res) => {
    try {
        const { userId } = req.params;
        const { onboardingData } = req.body;

        const candidate = await User.findById(userId);
        if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found' });

        // Deep merge of onboarding data
        candidate.onboardingData = {
            ...(candidate.onboardingData || {}),
            ...onboardingData
        };
        
        // Mark as modified if Mongoose doesn't catch nested object
        candidate.markModified('onboardingData');
        
        await candidate.save();
        res.status(200).json({ success: true, message: 'Candidate information updated successfully.' });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};


/**
 * Utility for dashboard review
 */
export const getPendingOnboardings = async (req, res) => {
    try {
        const query = { onboardingStatus: { $in: ['submitted', 'pending'] } };
        const candidates = await User.find(query).sort({ updatedAt: -1 });
        res.status(200).json({ success: true, data: candidates });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

export const getOnboardingByToken = async (req, res) => {
   try {
    const user = await User.findOne({ onboardingToken: req.params.token });
    if (!user) return res.status(404).json({ success: false, message: 'Token invalid' });
    res.status(200).json({ success: true, data: user });
   } catch (error) {
    res.status(500).json({ success: false, error: error.message });
   }
};

export const resendCredentials = async (req, res) => {
    const user = await User.findById(req.params.userId);
    if (!user || !user.isActive) return res.status(404).json({ success: false, message: 'Active user not found' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 24 * 60 * 60 * 1000;
    await user.save();

    const link = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
    await sendOnboardingEmail(user, 'EXISTING_PASSWORD', link);
    
    res.status(200).json({ success: true, message: 'Refreshed credentials sent.' });
};

export const resendOnboardingLink = async (req, res) => {
    try {
        const { email } = req.body;
        // Explicitly select onboardingToken because it is select: false in schema
        const user = await User.findOne({ email, onboardingStatus: 'pending' }).select('+onboardingToken');
        
        if (!user) {
            return res.status(404).json({ success: false, message: 'Pending onboarding not found for this email address.' });
        }
        
        const link = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/onboarding-form/${user.onboardingToken}?role=${user.role}`;
        await sendOnboardingLinkEmail(email, link, user.role);
        
        res.status(200).json({ success: true, message: 'Onboarding link has been resent via DOXEZ Cloud.' });
    } catch (error) {
        console.error('Resend Link Error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Email dispatch failed. Please verify SMTP credentials in .env',
            error: error.message 
        });
    }
};

export const sendMissingDataReminder = async (req, res) => {
    try {
        const { userId, missingItems } = req.body;
        const user = await User.findById(userId).select('+onboardingToken');
        if (!user) return res.status(404).json({ success: false, message: 'Candidate not found' });

        const link = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/onboarding-form/${user.onboardingToken}?role=${user.role}`;
        
        const { getMissingDataTemplate, sendEmail } = await import('../utils/emailService.js');
        const { subject, html } = getMissingDataTemplate(user.firstName, missingItems, link);
        
        await sendEmail({ to: user.email, subject, html, text: `Action Required: Missing ${missingItems}. Link: ${link}` });
        
        res.status(200).json({ success: true, message: 'Personalized missing data reminder sent.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

export const adminAddDocument = async (req, res) => {
    try {
        const { userId, documentName, documentUrl } = req.body;
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ success: false, message: 'Candidate not found' });

        user.onboardingDocuments.push({
            name: documentName,
            url: documentUrl,
            status: 'verified',
            uploadedAt: new Date()
        });
        
        await user.save();
        res.status(200).json({ success: true, message: 'Document administratively added to user profile.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

