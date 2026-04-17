import * as leadService from '../services/lead.service.js';
import Lead from '../models/Lead.js';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';

import * as notificationService from '../utils/notificationService.js';
import redisService from '../services/redis.service.js';

export const createLead = async (req, res, next) => {
    try {
        const lead = await leadService.createLead(req.body, req.user);
        res.status(201).json(new ApiResponse(201, 'Lead created successfully', lead));
    } catch (error) {
        next(error);
    }
};

export const createBookingLead = async (req, res, next) => {
    try {
        const lead = await leadService.createBookingLead(req.body);
        res.status(201).json(new ApiResponse(201, 'Consultation request received. Our team will contact you shortly.', lead));
    } catch (error) {
        next(error);
    }
};

export const getLeads = async (req, res, next) => {
    try {
        const result = await leadService.getLeads(req.query, req.user);
        res.status(200).json(new ApiResponse(200, 'Leads retrieved successfully', result));
    } catch (error) {
        next(error);
    }
};

export const getLeadStatistics = async (req, res, next) => {
    try {
        const stats = await leadService.getLeadStatistics();
        res.status(200).json(new ApiResponse(200, 'Lead stats retrieved successfully', stats));
    } catch (error) {
        next(error);
    }
};

export const getLeadById = async (req, res, next) => {
    try {
        const lead = await leadService.getLeadById(req.params.id, req.user);
        res.status(200).json(new ApiResponse(200, 'Lead retrieved successfully', lead));
    } catch (error) {
        next(error);
    }
};

export const updatePublicLead = async (req, res, next) => {
    try {
        const lead = await leadService.updatePublicLead(req.params.id, req.body);
        res.status(200).json(new ApiResponse(200, 'Lead profile updated', lead));
    } catch (error) {
        next(error);
    }
};

// Internal PATCH: CC/Admin can update basic lead fields + append documents
export const updateLead = async (req, res, next) => {
    try {
        const lead = await leadService.updateLead(req.params.id, req.body, req.user);
        res.status(200).json(new ApiResponse(200, 'Lead updated successfully', lead));
    } catch (error) {
        next(error);
    }
};

export const updateLeadStatus = async (req, res, next) => {
    try {
        // Now fully accepts dynamic payload arrays per stage (e.g. Razorpay info, docs, remarks)
        const { status, payload } = req.body;
        const lead = await leadService.updateLeadStatus(req.params.id, status, payload || {}, req.user);
        res.status(200).json(new ApiResponse(200, 'Lead status updated successfully', lead));
    } catch (error) {
        next(error);
    }
};

export const assignLead = async (req, res, next) => {
    try {
        const { doctorId, hospitalId } = req.body;
        const lead = await leadService.assignLead(req.params.id, doctorId, hospitalId, req.user);
        res.status(200).json(new ApiResponse(200, 'Lead assigned successfully', lead));
    } catch (error) {
        next(error);
    }
};

export const updateScreeningNotes = async (req, res, next) => {
    try {
        const { screeningNotes } = req.body;
        const lead = await leadService.updateScreeningNotes(req.params.id, screeningNotes, req.user);
        await lead.save();

        // 🗑️ Redis Cache Invalidation
        const redisService = (await import('../services/redis.service.js')).default;
        await redisService.del(`lead:${req.params.id}`);

        res.status(200).json(new ApiResponse(200, 'Screening notes updated successfully', lead));
    } catch (error) {
        next(error);
    }
};

export const addLeadNote = async (req, res, next) => {
    try {
        const { content } = req.body;
        const lead = await leadService.addLeadNote(req.params.id, content, req.user);
        res.status(200).json(new ApiResponse(200, 'Note added successfully', lead));

        // 🗑️ Redis Cache Invalidation
        const redisService = (await import('../services/redis.service.js')).default;
        await redisService.del(`lead:${req.params.id}`);
    } catch (error) {
        next(error);
    }
};

export const notifyPayment = async (req, res, next) => {
    try {
        const lead = await leadService.getLeadById(req.params.id, req.user);
        if (!lead.razorpayDetails?.paymentLinkUrl) {
            throw new ApiError(400, 'Strategic Error: Secure Payment Channel not yet initialized for this deal.');
        }

        const notificationService = await import('../utils/notificationService.js');
        await notificationService.sendPaymentLinkNotification(
            lead.patientPhone,
            lead.patientEmail,
            lead.patientName,
            lead.razorpayDetails.paymentLinkUrl
        );

        res.status(200).json(new ApiResponse(200, 'Deal settlement link successfully dispatched to patient via Email/WhatsApp.'));
    } catch (error) {
        next(error);
    }
};

export const notifyClinicalLink = async (req, res, next) => {
    try {
        const { channel, shareUrl, alternativePhone, alternativeEmail, ccEmail, expiryTime, generatorName, generatorPhone, generatorEmail } = req.body;
        const lead = await Lead.findById(req.params.id);
        if (!lead) throw new ApiError(404, 'Lead not found');

        const recipient = {
            phone: alternativePhone || lead.patientPhone,
            email: alternativeEmail || lead.patientEmail
        };

        // 🛡️ SECURITY: Define the communication channel strictly
        const targetChannel = channel || 'whatsapp';

        // 🛡️ DEFENSIVE: Ensure recipient details exist for the selected channel
        if (targetChannel === 'email' && !recipient.email) {
            throw new ApiError(400, "Recipient email is missing. Please provide an alternative email.");
        }
        if (targetChannel === 'whatsapp' && !recipient.phone) {
            throw new ApiError(400, "Recipient phone number is missing.");
        }

        const expiryMinutes = parseInt(expiryTime) || 30;
        const expiryDate = new Date(Date.now() + expiryMinutes * 60 * 1000);
        const expiryText = expiryMinutes >= 1440 ? `${Math.round(expiryMinutes / 1440)} days` : expiryMinutes >= 60 ? `${Math.round(expiryMinutes / 60)} hours` : `${expiryMinutes} minutes`;

        const generatorInfo = generatorName ? `\n\nGenerated by: ${generatorName}${generatorPhone ? ` (${generatorPhone})` : ''}` : '';

        const data = {
            message: `Hello ${lead.patientName}, please use this secure link to upload your medical documents for clinical evaluation: ${shareUrl}\n\nNote: This link will expire in ${expiryText}.${generatorInfo}\n\nRegards,\nDOXEZ Clinical Team`,
            subject: 'Clinical Document Submission - DOXEZ Healthcare',
            cc: ccEmail,
            body: `
                <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #143E78; border-radius: 12px;">
                    <h3 style="color: #143E78;">Medical Document Upload Request</h3>
                    <p>Dear ${lead.patientName},</p>
                    <p>To proceed with your surgical evaluation, please upload your identity proof and medical reports using our secure portal:</p>
                    <p><a href="${shareUrl}" style="padding: 12px 24px; background-color: #143E78; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Upload Documents</a></p>
                    <p style="background-color: #fff7ed; padding: 10px; border-radius: 6px; font-size: 13px; color: #c2410c;">
                        <strong>⚠️ Security Note:</strong> This secure link will expire in <strong>${expiryText}</strong>.
                    </p>
                    ${generatorName ? `
                    <div style="margin-top: 20px; border-top: 1px solid #eee; pt-20px;">
                        <p style="font-size: 12px; color: #666;"><strong>Lead Generator:</strong> ${generatorName}</p>
                        ${generatorEmail ? `<p style="font-size: 12px; color: #666;"><strong>Email:</strong> ${generatorEmail}</p>` : ''}
                        ${generatorPhone ? `<p style="font-size: 12px; color: #666;"><strong>Phone:</strong> ${generatorPhone}</p>` : ''}
                    </div>
                    ` : ''}
                    <p style="font-size: 12px; color: #666; margin-top: 30px;">Regards,<br/>DOXEZ Clinical Team</p>
                </div>
            `
        };

        await notificationService.sendNotification(targetChannel, recipient, data);

        // 🛡️ SECURITY: Set Link Expiration and Usage Flag
        lead.clinicalLinkExpiresAt = expiryDate;
        lead.isClinicalLinkUsed = false;
        if (ccEmail) lead.clinicalLinkCCEmail = ccEmail;
        await lead.save();

        res.status(200).json(new ApiResponse(200, `Clinical intake notification successfully dispatched via ${targetChannel}. Link valid for ${expiryText}.`));
    } catch (error) {
        next(error);
    }
};

export const notifyHospitalChange = async (req, res, next) => {
    try {
        const { hospitalName, location } = req.body;
        // Populate both the assigned hospital and the lead generator (creator)
        const lead = await Lead.findById(req.params.id)
            .populate('createdBy')
            .populate('assignedHospital');

        if (!lead) throw new ApiError(404, 'Lead not found');

        const ns = await import('../utils/notificationService.js');
        const notificationService = ns.default || ns;

        // 1. Notify the PATIENT
        const patientRecipient = {
            phone: lead.patientPhone,
            email: lead.patientEmail
        };

        const patientData = {
            message: `Hello ${lead.patientName}, your diagnostic center has been updated to ${hospitalName} (${location}) due to bed availability. Our team will contact you shortly.`,
            subject: 'Assigned Hospital Update - DOXEZ Healthcare',
            body: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h3 style="color: #143E78;">Diagnostic Center Update</h3>
                    <p>Dear ${lead.patientName},</p>
                    <p>We have updated your assigned diagnostic center to ensure faster processing of your clinical evaluation.</p>
                    <p><strong>New Facility:</strong> ${hospitalName}</p>
                    <p><strong>Location:</strong> ${location || 'N/A'}</p>
                    <p>The hospital staff or our CC team will contact you for clinical tests.</p>
                    <p>Regards,<br/>DOXEZ Clinical Team</p>
                </div>
            `
        };

        await notificationService.sendNotification('whatsapp', patientRecipient, patientData);
        if (lead.patientEmail) {
            try { await notificationService.sendNotification('email', patientRecipient, patientData); } catch (e) { }
        }

        // 2. Notify the LEAD GENERATOR (Creator)
        if (lead.createdBy) {
            const creatorRecipient = {
                phone: lead.createdBy.phone,
                email: lead.createdBy.email
            };

            const creatorData = {
                message: `Alert: The hospital for lead ${lead.patientName} has been updated to ${hospitalName} by the DOXEZ CC team.`,
                subject: 'Lead Facility Update Notification',
                body: `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h3 style="color: #143E78;">Facility Update for Your Lead</h3>
                        <p>Hello ${lead.createdBy.firstName},</p>
                        <p>The surgery/diagnostic facility for your lead <strong>${lead.patientName}</strong> has been updated for better operational flow.</p>
                        <p><strong>Lead Name:</strong> ${lead.patientName}</p>
                        <p><strong>New Facility:</strong> ${hospitalName}</p>
                        <p>Our CC team is managing the transition. No action is required from your side.</p>
                        <p>Regards,<br/>DOXEZ Partner Support</p>
                    </div>
                `
            };

            try {
                await notificationService.sendNotification('whatsapp', creatorRecipient, creatorData);
                await notificationService.sendNotification('email', creatorRecipient, creatorData);
            } catch (e) {
                console.error("Lead generator notification failed:", e.message);
            }
        }

        res.status(200).json(new ApiResponse(200, 'Hospital change notification successfully dispatched to patient and lead generator.'));
    } catch (error) {
        next(error);
    }
};

// ─── FOLLOW-UP SYSTEM ──────────────────────────────────────────────────────

export const scheduleFollowUp = async (req, res, next) => {
    try {
        const { date, notes } = req.body;
        if (!date) throw new ApiError(400, 'FOLLOW_UP_DATE_REQUIRED');

        // RBAC: Only Admin/CC can schedule clinical follow-ups
        if (!['admin', 'customer_care'].includes(req.user.role)) {
            throw new ApiError(403, 'Permission denied: Contact Customer Care to schedule follow-ups');
        }

        const lead = await Lead.findById(req.params.id);
        if (!lead) throw new ApiError(404, 'Lead not found');

        lead.followUpHistory.push({
            date: new Date(date),
            notes: notes || '',
            status: 'pending',
            createdBy: req.user._id
        });
        lead.nextFollowUpDate = new Date(date);
        lead.statusHistory.push({
            status: lead.status,
            changedBy: req.user._id,
            notes: `Follow-up rescheduled to ${new Date(date).toLocaleDateString()}.${notes ? ' Notes: ' + notes : ''}`
        });

        await lead.save();
        res.status(200).json(new ApiResponse(200, 'Follow-up scheduled successfully', lead));
    } catch (error) {
        next(error);
    }
};

export const handleFollowUpAction = async (req, res, next) => {
    try {
        const { action, newDate, newNotes, reason } = req.body;
        const lead = await Lead.findById(req.params.id);
        if (!lead) throw new ApiError(404, 'Lead not found');

        // Mark the latest pending follow-up as acted on
        const pending = lead.followUpHistory.find(f => f.status === 'pending');
        if (pending) {
            pending.status = action === 'not_ready' ? 'rescheduled' : 'completed';
            pending.outcome = action;
        }

        if (action === 'ready') {
            // Patient ready → advance to doc_verification
            lead.status = 'doc_verification';
            lead.nextFollowUpDate = null;
            lead.statusHistory.push({
                status: 'doc_verification',
                changedBy: req.user._id,
                notes: 'Patient confirmed ready after follow-up. Advanced to Document Verification.'
            });
        } else if (action === 'not_ready') {
            if (!newDate) throw new ApiError(400, 'New follow-up date required for reschedule');
            lead.followUpHistory.push({
                date: new Date(newDate),
                notes: newNotes || '',
                status: 'pending',
                createdBy: req.user._id
            });
            lead.nextFollowUpDate = new Date(newDate);
            lead.statusHistory.push({
                status: lead.status,
                changedBy: req.user._id,
                notes: `Patient not ready. Follow-up rescheduled to ${new Date(newDate).toLocaleDateString()}.`
            });
        } else if (action === 'not_interested') {
            await lead.transitionStatus('not_interested', { reason }, req.user._id);

            // 🗑️ Redis Cache Invalidation (Critical for persistence on refresh)
            const redisService = (await import('../services/redis.service.js')).default;
            await redisService.del(`lead:${req.params.id}`);
            await redisService.delByPattern('leads:*');
            await redisService.del('admin_dashboard_stats');

            return res.status(200).json(new ApiResponse(200, 'Lead exited pipeline via follow-up action', lead));
        }

        await lead.save();

        // 🗑️ Redis Cache Invalidation: Ensure Lists and Dashboard refresh immediately
        const redisService = (await import('../services/redis.service.js')).default;
        await redisService.del(`lead:${req.params.id}`);
        await redisService.delByPattern('leads:*');
        await redisService.del('admin_dashboard_stats');

        // 📡 REAL-TIME SYNC: Trigger UI refresh on Dashboard and LeadList
        const { emitToRole, emitToUser } = await import('../utils/socket.js');
        const socketPayload = {
            leadId: lead._id,
            patientName: lead.patientName,
            status: lead.status,
            entityType: 'lead',
            type: 'follow_up_rescheduled',
            nextFollowUpDate: lead.nextFollowUpDate
        };

        emitToRole('customer_care', 'lead_updated', socketPayload);
        emitToRole('admin', 'lead_updated', socketPayload);

        res.status(200).json(new ApiResponse(200, `Follow-up action (${action}) applied successfully`, lead));
    } catch (error) {
        next(error);
    }
};

export const markNotInterested = async (req, res, next) => {
    try {
        const { reason } = req.body;
        const lead = await Lead.findById(req.params.id);
        if (!lead) throw new ApiError(404, 'Lead not found');

        await lead.transitionStatus('not_interested', { reason }, req.user._id);

        // 🗑️ Redis Cache Invalidation (Critical for persistence on refresh)
        const redisService = (await import('../services/redis.service.js')).default;
        await redisService.del(`lead:${req.params.id}`);
        await redisService.delByPattern('leads:*');
        await redisService.del('admin_dashboard_stats');

        res.status(200).json(new ApiResponse(200, 'Lead marked as not interested and exited pipeline', lead));
    } catch (error) {
        next(error);
    }
};

export const deleteLead = async (req, res, next) => {
    try {
        await leadService.deleteLead(req.params.id);
        res.status(200).json(new ApiResponse(200, 'Lead deleted successfully'));
    } catch (error) {
        next(error);
    }
};

export const notifyDoctorReview = async (req, res, next) => {
    try {
        const { doctorId } = req.body;
        const result = await leadService.notifyDoctorReview(req.params.id, doctorId, req.user);
        res.status(200).json(new ApiResponse(200, result.message, result));
    } catch (error) {
        next(error);
    }
};

export const getLeadByReviewToken = async (req, res, next) => {
    try {
        const lead = await Lead.findOne({ 'clinicalData.reviewToken': req.params.token })
            .populate('clinicalData.reviewingDoctorId')
            .select('patientName patientAge patientGender treatmentRequired disease clinicalData symptoms medicalDetails documents clinicalIntake');

        if (!lead) throw new ApiError(404, 'Invalid or expired review link');

        // Tracking: check if this is the first time opening
        if (!lead.clinicalData.reviewOpenedAt) {
            lead.clinicalData.reviewOpenedAt = new Date();
            await lead.save();
        }

        res.status(200).json(new ApiResponse(200, 'Lead details for review retrieved', lead));
    } catch (error) {
        next(error);
    }
};

export const submitDoctorReview = async (req, res, next) => {
    try {
        const lead = await leadService.submitDoctorReview(req.params.token, req.body);
        res.status(200).json(new ApiResponse(200, 'Review submitted successfully', lead));
    } catch (error) {
        next(error);
    }
};

export const toggleLeadClosure = async (req, res, next) => {
    try {
        const lead = await Lead.findById(req.params.id);
        if (!lead) throw new ApiError(404, 'Lead not found');

        const { reason } = req.body;
        const isClosing = !lead.isGloballyClosed;

        lead.isGloballyClosed = isClosing;
        if (isClosing) {
            lead.globallyClosedAt = new Date();
            lead.previousStatus = lead.status; // Save current status before "locking"
            if (reason) lead.closedReason = reason;
        }

        lead.statusHistory.push({
            status: lead.status,
            changedBy: req.user._id,
            changedAt: new Date(),
            notes: isClosing ? `Lead globally closed/archived. Reason: ${reason || 'Manual Closure'}` : 'Lead reopened for active workflow.'
        });

        await lead.save();

        // 🗑️ Redis Cache Invalidation
        const redisService = (await import('../services/redis.service.js')).default;
        await redisService.del(`lead:${req.params.id}`);

        res.status(200).json(new ApiResponse(200, `Lead ${isClosing ? 'closed' : 'reopened'} successfully`, lead));
    } catch (error) {
        next(error);
    }
};

export const reopenLead = async (req, res, next) => {
    try {
        const lead = await Lead.findById(req.params.id);
        if (!lead) throw new ApiError(404, 'Lead not found');

        const { revertToScreening } = req.body || {};

        // 🛡️ RECOVERY PROTOCOL: If lead was marked as Not Interested, restore previous status
        if (lead.status === 'not_interested' && lead.previousStatus) {
            lead.status = lead.previousStatus;
            lead.isActive = true;
            lead.isClosedAsNotInterested = false;
        }

        // 🔄 REVERSION PROTOCOL: Explicitly move back to screening if requested
        if (revertToScreening) {
            lead.status = 'screening';
            lead.isActive = true;
            lead.isClosedAsNotInterested = false;
        }

        lead.isGloballyClosed = false;
        lead.globallyClosedAt = null;

        lead.statusHistory.push({
            status: lead.status,
            changedBy: req.user._id,
            changedAt: new Date(),
            notes: revertToScreening ? 'Lead explicitly reverted to Follow-up queue (Screening).' : 'Lead resumed and reopened at previous stage.'
        });

        await lead.save();

        // 🗑️ Redis Cache Invalidation
        await redisService.del(`lead:${req.params.id}`);

        res.status(200).json(new ApiResponse(200, lead.isGloballyClosed ? 'Lead updated' : 'Lead reopened successfully', lead));
    } catch (error) {
        next(error);
    }
};

export default { createLead, getLeads, getLeadStatistics, getLeadById, updateLead, updateLeadStatus, assignLead, updateScreeningNotes, addLeadNote, notifyPayment, notifyClinicalLink, notifyHospitalChange, scheduleFollowUp, handleFollowUpAction, markNotInterested, deleteLead, notifyDoctorReview, getLeadByReviewToken, submitDoctorReview, toggleLeadClosure, reopenLead };
