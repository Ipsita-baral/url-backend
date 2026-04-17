import Lead from '../models/Lead.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import ApiError from '../utils/ApiError.js';
import { sendNotification } from '../utils/notificationService.js';
import { createSurgeryPaymentLink } from '../utils/paymentService.js';
import { emitToUser } from '../utils/socket.js';
import redisService, { TTL } from './redis.service.js';


export const createLead = async (data, user) => {
    // ✅ PRD TASK 3: Required Field Validation
    const missingFields = [];
    if (!data.patientName || !data.patientName.trim()) missingFields.push('Patient Name');
    if (!data.patientPhone) missingFields.push('Mobile Number');
    if (!data.patientAge) missingFields.push('Patient Age');
    if (!data.treatmentRequired && !data.disease) missingFields.push('Treatment / Disease');
    if (!data.city && !data.patientAddress) missingFields.push('City');
    if (missingFields.length > 0) {
        throw new ApiError(400, `Required fields missing: ${missingFields.join(', ')}`);
    }

    // ✅ PRD TASK 1: Mobile Number Validation (10 digits)
    if (!/^[0-9]{10}$/.test(data.patientPhone)) {
        throw new ApiError(400, 'Invalid mobile number. Must be exactly 10 digits.');
    }

    // 🛡️ PRD TASK 2: Duplicate Lead Prevention (REMOVED per User Request to allow multi-service registration)
    /*
    const existingLead = await Lead.findOne({ patientPhone: data.patientPhone, isActive: true });
    if (existingLead) {
        throw new ApiError(409, `A lead already exists for mobile number ${data.patientPhone}. Patient: ${existingLead.patientName} (ID: ${existingLead._id})`);
    }
    */

    // 🚀 BUSINESS LOGIC: Least-Loaded Round-Robin Distribution for Call Center
    const careAgents = await User.find({ role: 'customer_care', isActive: true });
    let assignedCustomerCare = null;

    if (careAgents.length > 0) {
        // Find how many active leads each agent possesses
        const loadDocs = await Lead.aggregate([
            { $match: { assignedCustomerCare: { $in: careAgents.map(a => a._id) }, status: { $ne: 'completed' }, isActive: true } },
            { $group: { _id: '$assignedCustomerCare', count: { $sum: 1 } } }
        ]);

        const loads = {};
        loadDocs.forEach(d => { loads[d._id.toString()] = d.count; });

        // Find agent with the lowest count
        let leastLoadedAgent = careAgents[0];
        let minLoad = loads[leastLoadedAgent._id.toString()] || 0;

        for (let i = 1; i < careAgents.length; i++) {
            const agentLoad = loads[careAgents[i]._id.toString()] || 0;
            if (agentLoad < minLoad) {
                minLoad = agentLoad;
                leastLoadedAgent = careAgents[i];
            }
        }
        assignedCustomerCare = leastLoadedAgent._id;
    }

    // Clean data of empty strings for IDs to avoid BSON errors
    const cleanedData = { ...data };
    ['assignedHospital', 'assignedSurgeon', 'assignedAnesthetist', 'leadGeneratedById', 'leadProviderDoctorId', 'leadProviderHospitalId'].forEach(field => {
        if (cleanedData[field] === '') cleanedData[field] = null;
    });

    const lead = await Lead.create({
        ...cleanedData,
        createdBy: user._id,
        createdByRole: user.role,
        assignedCustomerCare: assignedCustomerCare, // Auto-routed owner

        // Lead Ownership Logic (Yes/No आधारित)
        isDoctorPerformingSurgery: data.isDoctorPerformingSurgery || 'No',
        isDoctorOnlyProvidingLead: data.isDoctorOnlyProvidingLead || 'No',
        isSurgeryPerformedInTheirHospital: data.isSurgeryPerformedInTheirHospital || 'No',
        isHospitalOnlyProvidingLead: data.isHospitalOnlyProvidingLead || 'No',

        notes: data.notes ? [{ content: data.notes, addedBy: user._id }] : []
    });

    if (assignedCustomerCare) {
        const agentDetails = careAgents.find(a => a._id.toString() === assignedCustomerCare.toString());
        if (agentDetails && agentDetails.email) {
            sendNotification('email', { email: agentDetails.email }, {
                subject: `New Lead Routed - Load Balancer`,
                body: `<div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h3 style="color: #143E78;">New patient lead auto-routed to your queue</h3>
                        <p>Hi ${agentDetails.firstName},</p>
                        <p>A new lead (<strong>${lead.patientName}</strong>) has been naturally distributed to you to balance the call center's active load.</p>
                        <p>Please log in and initiate contact as soon as possible.</p>
                       </div>`
            }).catch(e => console.error("Lead Route Notif Error:", e.message));
        }
    }

    const activity = await ActivityLog.logActivity({
        user: user._id,
        action: 'lead_created',
        description: `New lead created for patient ${lead.patientName}`,
        entityType: 'lead',
        entityId: lead._id,
        metadata: { patientName: lead.patientName, disease: lead.disease, source: lead.source }
    });

    // 🔥 REAL-TIME TOSTIFER: Notify the assigned Customer Care Agent immediately
    if (assignedCustomerCare && activity) {
        emitToUser(assignedCustomerCare, 'personal_notification', {
            id: activity._id,
            action: 'lead_assigned_to_you',
            description: `You have been assigned a new lead: ${lead.patientName}`,
            entityType: 'lead',
            entityId: lead._id,
            timestamp: activity.createdAt
        });

        // 📡 BROADCAST: Notify all CC agents and Admins to refresh their lists
        const { emitToRole } = await import('../utils/socket.js');
        emitToRole('customer_care', 'system_activity', {
            entityType: 'lead',
            action: 'created',
            message: `New Lead: ${lead.patientName} just registered.`
        });
        emitToRole('admin', 'system_activity', {
            entityType: 'lead',
            action: 'created',
            message: `New Lead: ${lead.patientName} just registered.`
        });
    }

    // 🗑️ Invalidate all lead-list caches so fresh data is served
    await redisService.delByPattern('leads:*');
    // Also bust the admin dashboard cache since a new lead changes counts
    await redisService.del('admin_dashboard_stats');

    return lead;
};


export const createBookingLead = async (data) => {
    // 🛡️ B2C VALIDATION: Name, Phone, and Treatment are mandatory for web leads
    const missingFields = [];
    if (!data.patientName || !data.patientName.trim()) missingFields.push('Patient Name');
    if (!data.patientPhone) missingFields.push('Mobile Number');
    if (!data.treatmentRequired) missingFields.push('Specialty/Treatment');
    
    if (missingFields.length > 0) {
        throw new ApiError(400, `Protocol: Web-Leads require ${missingFields.join(', ')}`);
    }

    if (!/^[0-9]{10}$/.test(data.patientPhone)) {
        throw new ApiError(400, 'Invalid mobile number. 10 digits required.');
    }

    // 🤖 ATTRIBUTION: Web leads are anonymous. We attribute them to the primary System Admin.
    const adminUser = await User.findOne({ role: 'admin', isActive: true });
    if (!adminUser) throw new ApiError(500, 'System Configuration Error: No Admin found for lead attribution.');

    // 🚀 ROUTING: Use existing round-robin logic to find best Customer Care agent
    const careAgents = await User.find({ role: 'customer_care', isActive: true });
    let assignedCustomerCare = null;

    if (careAgents.length > 0) {
        const loadDocs = await Lead.aggregate([
            { $match: { assignedCustomerCare: { $in: careAgents.map(a => a._id) }, status: { $ne: 'completed' }, isActive: true } },
            { $group: { _id: '$assignedCustomerCare', count: { $sum: 1 } } }
        ]);

        const loads = {};
        loadDocs.forEach(d => { loads[d._id.toString()] = d.count; });

        let leastLoadedAgent = careAgents[0];
        let minLoad = loads[leastLoadedAgent._id.toString()] || 0;

        for (let i = 1; i < careAgents.length; i++) {
            const agentLoad = loads[careAgents[i]._id.toString()] || 0;
            if (agentLoad < minLoad) {
                minLoad = agentLoad;
                leastLoadedAgent = careAgents[i];
            }
        }
        assignedCustomerCare = leastLoadedAgent._id;
    }

    // 💾 DB PERSISTENCE
    const lead = await Lead.create({
        ...data,
        patientAge: data.patientAge || 0, // Default to 0 if not provided by public form
        source: 'DOXEZ', // 🏷️ Source: Official Website
        createdBy: adminUser._id,
        createdByRole: 'admin',
        assignedCustomerCare: assignedCustomerCare,
        status: 'new',
        notes: [{ content: 'Form submission from Doxez Official Website.', addedBy: adminUser._id }]
    });

    const activity = await ActivityLog.logActivity({
        user: adminUser._id,
        action: 'lead_created',
        description: `New web lead created for patient ${lead.patientName}`,
        entityType: 'lead',
        entityId: lead._id,
        metadata: { patientName: lead.patientName, source: 'DOXEZ' }
    });

    // 🔥 REAL-TIME TOSTIFER: Notify the assigned Customer Care Agent immediately
    if (assignedCustomerCare && activity) {
        const { emitToUser, emitToRole } = await import('../utils/socket.js');
        emitToUser(assignedCustomerCare, 'personal_notification', {
            id: activity._id,
            action: 'lead_assigned_to_you',
            description: `🌐 High Priority: New Web Lead - ${lead.patientName}`,
            entityType: 'lead',
            entityId: lead._id,
            timestamp: activity.createdAt
        });

        // 📡 BROADCAST: Notify all CC agents and Admins to refresh their lists
        emitToRole('customer_care', 'system_activity', {
            entityType: 'lead',
            action: 'created',
            message: `New Web Lead: ${lead.patientName} just registered via website.`
        });
        emitToRole('admin', 'system_activity', {
            entityType: 'lead',
            action: 'created',
            message: `New Web Lead: ${lead.patientName} just registered via website.`
        });
    }

    // 🔔 NOTIFICATION: Email the assigned agent
    if (assignedCustomerCare) {
        const agentDetails = careAgents.find(a => a._id.toString() === assignedCustomerCare.toString());
        if (agentDetails && agentDetails.email) {
            sendNotification('email', { email: agentDetails.email }, {
                subject: `🌐 Web-Lead: New Priority Booking - ${lead.patientName}`,
                body: `<div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h3 style="color: #FF8800;">New Web Consultation Request</h3>
                        <p>Hi ${agentDetails.firstName},</p>
                        <p>A patient has just requested a consultation on <strong>doxez.in</strong>.</p>
                        <p><strong>Patient:</strong> ${lead.patientName}</p>
                        <p><strong>Department:</strong> ${lead.treatmentRequired}</p>
                        <p>Please call the patient immediately.</p>
                       </div>`
            }).catch(e => console.error("Web Lead Notif Error:", e.message));
        }
    }

    // 🗑️ Invalidate all lead-list caches
    await redisService.delByPattern('leads:*');
    await redisService.del('admin_dashboard_stats');

    return lead;
};


export const getLeads = async (params, user) => {
    const { page = 1, limit = 10, status, source, priority, search, registrationPending, registrationComplete, sortBy = 'createdAt', sortOrder = 'desc' } = params;

    // Build a deterministic cache key from all query params + user identity
    const cacheKey = `leads:${user._id}:${user.role}:${page}:${limit}:${status || ''}:${source || ''}:${priority || ''}:${search || ''}:${registrationPending || ''}:${registrationComplete || ''}:${sortBy}:${sortOrder}`;

    const cached = await redisService.get(cacheKey);
    if (cached) {
        console.log(`[Redis] Serving lead list from cache (key: ${cacheKey})`);
        return cached;
    }

    // Default to active leads unless specifically asking for not_interested
    const query = status === 'not_interested' ? { status: 'not_interested' } : { isActive: true };

    if (registrationPending === 'true' || registrationPending === true) {
        query.status = 'new';
        query.registrationStep = { $exists: true, $lt: 5 };
    } else if (registrationComplete === 'true' || registrationComplete === true) {
        query.$or = [
            { registrationStep: 5 },
            { registrationStep: { $exists: false } }
        ];
    } else if (status && status !== 'not_interested') {
        query.status = status;
    }
    if (source) query.source = source;
    if (priority) query.priority = priority;

    if (search) {
        query.$or = [
            { patientName: { $regex: search, $options: 'i' } },
            { patientPhone: { $regex: search, $options: 'i' } }
        ];
    }

    // 📅 FOLLOW-UP FILTERING
    if (params.hasFollowUp === 'true') {
        query.nextFollowUpDate = { $exists: true, $ne: null };
        query.status = { $ne: 'not_interested' };
    }

    if (params.followUpDue === 'true') {
        const now = new Date();
        // Set end of day in local time, then query for anything <= that
        const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        query.nextFollowUpDate = { $lte: endOfToday, $ne: null };
        query.status = { $ne: 'not_interested' };
    }

    // Enforce Strict RBAC Filtering
    if (['doctor', 'hospital', 'marketing_agent', 'marketing'].includes(user.role)) {
        // External partners can ONLY see leads they personally generated
        query.createdBy = user._id;
    } else if (user.role === 'customer_care') {
        // Customer Care sees their routed pipeline (Admin sees global)
        // query.assignedCustomerCare = user._id; // Commented out to allow CC global view if requested, but plan said CC see all.
        // Actually, user request said "Admin/CC see all leads". So we leave query as is.
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const leads = await Lead.find(query)
        .populate('createdBy', 'firstName lastName email phone')
        .populate('assignedSurgeon', 'specialization qualification')
        .populate('assignedAnesthetist', 'specialization qualification')
        .populate('assignedHospital', 'hospitalName address.city')
        .populate('leadProviderDoctorId', 'specialization qualification')
        .populate('leadProviderHospitalId', 'hospitalName address.city')
        .sort(sort).skip(skip).limit(parseInt(limit));

    const total = await Lead.countDocuments(query);
    const result = { leads, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } };

    // Cache the result — skip caching when a search query is active to avoid polluting cache
    if (!search) {
        await redisService.set(cacheKey, result, TTL.MEDIUM);
    }

    return result;
};


export const getLeadStatistics = async () => {
    return await Lead.getStatistics();
};

export const getLeadById = async (id, user) => {
    const cacheKey = `lead:${id}`;

    // Only serve from cache for authenticated privileged users (not public link access)
    if (user && user._id && user.role) {
        const cached = await redisService.get(cacheKey);
        if (cached) {
            console.log(`[Redis] Serving lead detail from cache (${id})`);
            return cached;
        }
    }

    const lead = await Lead.findById(id)
        .populate('createdBy', 'firstName lastName email phone')
        .populate('assignedSurgeon', 'specialization qualification experience')
        .populate('assignedAnesthetist', 'specialization qualification experience')
        .populate('assignedHospital', 'hospitalName address contactPerson')
        .populate('leadProviderDoctorId', 'specialization qualification experience')
        .populate('leadProviderHospitalId', 'hospitalName address contactPerson');

    if (!lead) throw new ApiError(404, 'Lead not found');

    // 🛡️ Public Access Bypass (for submission portal)
    if (!user || !user.role || !user._id) {
        // Enforce Expiration & One-Time Use Protocol
        const now = new Date();
        if (lead.isClinicalLinkUsed) {
            throw new ApiError(403, 'This submission link has already been used.');
        }
        if (lead.clinicalLinkExpiresAt && now > lead.clinicalLinkExpiresAt) {
            throw new ApiError(403, 'This submission link has expired (Link valid for 30 minutes).');
        }
        return lead;
    }

    // SEC CHECK: RBAC ENFORCEMENT
    const isPrivileged = ['admin', 'customer_care'].includes(user.role);
    const creatorId = lead.createdBy?._id || lead.createdBy;
    const isCreator = creatorId?.toString() === user._id.toString();

    if (!isPrivileged && !isCreator) {
        throw new ApiError(403, 'Permission denied: External partners can only view their own leads');
    }

    // Cache full lead document for fast subsequent reads
    await redisService.set(cacheKey, lead, TTL.LONG);

    return lead;
};


export const updatePublicLead = async (id, data) => {
    const lead = await Lead.findById(id);
    if (!lead) throw new ApiError(404, 'Lead not found');

    // 🛡️ SECURITY: Enforce Expiration & One-Time Use Protocol
    const now = new Date();
    if (lead.isClinicalLinkUsed) {
        throw new ApiError(403, 'This protocol link has already been used.');
    }
    if (lead.clinicalLinkExpiresAt && now > lead.clinicalLinkExpiresAt) {
        throw new ApiError(403, 'This protocol link has expired.');
    }

    if (data.eligibilityMode === 'ayushman') {
        lead.hasAyushmanCard = true;
        lead.paymentType = [];
    } else if (data.eligibilityMode === 'cash') {
        lead.hasAyushmanCard = false;
        lead.paymentType = ['Cash'];
    } else if (data.eligibilityMode === 'insurance') {
        lead.hasAyushmanCard = false;
        lead.paymentType = ['Insurance'];
    }

    if (data.notes) {
        lead.notes.push({ content: data.notes, addedAt: new Date() });
    }

    if (data.clinicalIntake) {
        lead.clinicalIntake = {
            ...lead.clinicalIntake,
            ...data.clinicalIntake
        };
    }

    // 🛡️ SECURITY: Burn the link NOW that the entire upload sequence (files + text) is complete
    lead.isClinicalLinkUsed = true;

    await lead.save();

    // 🗑️ Redis Cache Invalidation
    await redisService.del(`lead:${id}`);
    await redisService.delByPattern('leads:*');

    return lead;
};

// Internal update: CC/Admin can update lead patient details + append documents
export const updateLead = async (id, data, user) => {
    if (!['admin', 'customer_care'].includes(user.role)) {
        throw new ApiError(403, 'Permission denied: Only Admin or Customer Care can update lead details.');
    }

    const lead = await Lead.findById(id);
    if (!lead) throw new ApiError(404, 'Lead not found');

    // Updatable fields - whitelist to prevent accidental pipeline state mutation
    const allowedFields = [
        'patientName', 'patientPhone', 'patientAge', 'patientAddress',
        'treatmentRequired', 'city', 'hasAyushmanCard', 'paymentType',
        'source', 'leadGeneratedByType', 'leadGeneratedById',
        'leadGeneratedByName', 'status', 'assignedHospital', 'registrationStep'
    ];

    const filteredData = {};
    allowedFields.forEach(field => {
        if (data[field] !== undefined) {
            filteredData[field] = data[field];
            lead[field] = data[field];
        }
    });

    // Append new documents rather than overwrite
    if (data.documents && data.documents.length > 0) {
        lead.documents = [...(lead.documents || []), ...data.documents];
    }

    // Merge clinical intake if provided
    if (data.clinicalIntake) {
        lead.clinicalIntake = { ...lead.clinicalIntake, ...data.clinicalIntake };
    }

    // Handle notes with recent-update logic
    if (typeof data.notes === 'string' && data.notes.trim()) {
        const noteContent = data.notes;
        const lastNote = lead.notes?.[lead.notes.length - 1];
        const isRecent = lastNote &&
            lastNote.addedBy?.toString() === user._id.toString() &&
            (new Date() - new Date(lastNote.addedAt)) < 1800000;

        if (isRecent) {
            lastNote.content = noteContent;
        } else {
            lead.notes.push({
                content: noteContent,
                addedBy: user._id,
                addedAt: new Date()
            });
        }
    }

    await lead.save();

    await ActivityLog.logActivity({
        user: user._id,
        action: 'lead_updated',
        description: `Lead for ${lead.patientName} updated manually.`,
        entityType: 'lead',
        entityId: lead._id,
        metadata: data
    });

    // 🗑️ Invalidate caches for this lead
    await redisService.del(`lead:${id}`);
    await redisService.delByPattern('leads:*');
    await redisService.del('admin_dashboard_stats');

    return lead;
};


export const updateLeadStatus = async (id, status, payload, user) => {
    // RBAC: Only Admin and CC can drive the pipeline
    if (!['admin', 'customer_care'].includes(user.role)) {
        throw new ApiError(403, 'Permission denied: Only Customer Care or Admin can change the stage');
    }

    const lead = await Lead.findById(id);
    if (!lead) throw new ApiError(404, 'Lead not found');

    const prevStatus = lead.status;

    // 🛡️ PROTOCOL: Clean empty strings for ObjectIds in payload to prevent BSON casting failures 
    const cleanedPayload = { ...payload };
    const objectIdFields = ['reviewingDoctorId', 'assignedSurgeon', 'assignedAnesthetist', 'assignedHospital', 'surgeonId', 'anesthetistId', 'hospitalId'];
    objectIdFields.forEach(field => {
        if (cleanedPayload[field] === '') cleanedPayload[field] = null;
    });

    // Trigger the Mongoose Backend Master State Machine validator
    await lead.transitionStatus(status, cleanedPayload, user._id);

    // ============================================
    // CONVERSION EVENT: LEAD -> BOOKING (SURGERY)
    // ============================================
    // Once Lead clears Scheduling -> It hits payment_pending step.
    if (lead.status === 'payment_pending') {
        // 🛡️ DEFENSIVE: Ensure all mandatory team members are assigned before auto-creating Surgery
        if (!lead.assignedSurgeon || !lead.assignedAnesthetist || !lead.assignedHospital) {
            throw new ApiError(400, 'DEPLOYMENT_BLOCKER: Surgeon, Anesthetist, and Hospital must be assigned before payment link generation.');
        }

        // Auto-generate the Booking Profile (Using Surgery model) - Idempotent
        const BookingModel = (await import('../models/Surgery.js')).default;

        const newBooking = await BookingModel.findOneAndUpdate(
            { lead: lead._id },
            {
                $set: {
                    surgeon: lead.assignedSurgeon,
                    anesthetist: lead.assignedAnesthetist,
                    hospital: lead.assignedHospital,
                    surgeryType: lead.treatmentRequired || 'TBD',
                    surgeryName: lead.treatmentRequired || 'Surgical Procedure',
                    scheduledDate: (lead.schedulingData && lead.schedulingData.surgeryDate) || new Date(),
                    scheduledTime: (lead.schedulingData && lead.schedulingData.otSlot) || 'TBD',
                    status: 'assigned',
                    isActive: true
                }
            },
            { upsert: true, new: true, runValidators: true }
        );

        await ActivityLog.logActivity({
            user: user._id,
            action: 'lead_converted_to_booking',
            description: `Lead converted. ${newBooking.isNew ? 'Generated' : 'Re-synced'} unique Booking ID: ${newBooking.bookingId}`,
            entityType: 'surgery',
            entityId: newBooking._id
        });

        // NATIVE RAZORPAY INJECTION: 
        // Automatically generate the secure cloud payment link.
        await createSurgeryPaymentLink(newBooking._id, user._id);
    }

    const activity = await ActivityLog.logActivity({
        user: user._id,
        action: 'lead_status_changed',
        description: `Lead jumped from ${prevStatus} to ${status} seamlessly.`,
        entityType: 'lead',
        entityId: lead._id,
        previousValue: prevStatus,
        newValue: status
    });

    // 🔥 REAL-TIME TOSTIFER: Notify stakeholders of stage change
    if (activity) {
        const payload = {
            id: activity._id,
            action: 'lead_status_updated',
            description: `Lead for ${lead.patientName} moved: ${prevStatus} ➔ ${status}`,
            entityType: 'lead',
            entityId: lead._id,
            timestamp: activity.createdAt
        };

        // Notify Assigned Customer Care (As requested: CC only)
        if (lead.assignedCustomerCare) {
            emitToUser(lead.assignedCustomerCare, 'personal_notification', payload);
        }
    }

    // BUSINESS LOGIC: Notify the Lead Creator (Marketing Agent, etc.) that their Lead advanced
    if (status !== prevStatus) {
        // We'll populate the creator specifically for this email
        const leadWithCreator = await Lead.findById(id).populate('createdBy', 'email firstName lastName role');
        if (leadWithCreator && leadWithCreator.createdBy && leadWithCreator.createdBy.email) {
            sendNotification('email', { email: leadWithCreator.createdBy.email }, {
                subject: `Lead Status Update: ${lead.patientName}`,
                body: `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h3 style="color: #143E78;">Lead Pipeline Update</h3>
                        <p>Hi ${leadWithCreator.createdBy.firstName},</p>
                        <p>The patient lead you generated (<strong>${lead.patientName}</strong>) has advanced to the next stage.</p>
                        <p><strong>Previous Status:</strong> ${prevStatus}</p>
                        <p style="color: #059669; font-weight: bold;"><strong>New Status:</strong> ${status}</p>
                        <p>Thank you for contributing to the DOXEZ ecosystem.</p>
                    </div>
                `
            }).catch(e => console.error("Failed to notify lead creator:", e.message));
        }
    }

    // 🗑️ Invalidate caches after status change
    await redisService.del(`lead:${id}`);
    await redisService.delByPattern('leads:*');
    await redisService.del('admin_dashboard_stats');

    return lead;
};

export const assignLead = async (id, doctorId, hospitalId, user) => {

    // RBAC check
    if (!['admin', 'customer_care'].includes(user.role)) {
        throw new ApiError(403, 'Permission denied: Only Customer Care or Admin can assign partners');
    }

    const lead = await Lead.findById(id);
    if (!lead) throw new ApiError(404, 'Lead not found');

    const doctor = await Doctor.findById(doctorId).populate('user', 'email firstName lastName');
    if (!doctor) throw new ApiError(404, 'Doctor not found');

    const hospital = await Hospital.findById(hospitalId).populate('user', 'email firstName lastName');
    if (!hospital) throw new ApiError(404, 'Hospital info missing');

    await lead.assignDoctorAndHospital(doctorId, hospitalId, user._id);

    const activity = await ActivityLog.logActivity({
        user: user._id,
        action: 'lead_assigned',
        description: `Lead for ${lead.patientName} assigned to Dr. ${doctor.user?.lastName}`,
        entityType: 'lead',
        entityId: lead._id,
        metadata: { doctorId, hospitalId }
    });

    // 🔥 REAL-TIME TOSTIFER: Notify Doctor and Hospital immediately
    if (activity) {
        const payload = {
            id: activity._id,
            action: 'lead_assigned_to_you',
            description: `A new patient (${lead.patientName}) has been assigned to you.`,
            entityType: 'lead',
            entityId: lead._id,
            timestamp: activity.createdAt
        };

        if (doctor.user?._id) emitToUser(doctor.user._id, 'personal_notification', payload);
        if (hospital.user?._id) emitToUser(hospital.user._id, 'personal_notification', payload);
    }

    // BUSINESS LOGIC: Send real email notifications to the assigned entities
    if (doctor.user && doctor.user.email) {
        sendNotification('email', { email: doctor.user.email }, {
            subject: 'New Lead Assigned to You - DOXEZ',
            body: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2 style="color: #143E78;">New Patient Lead Assigned</h2>
                    <p>Dear Dr. ${doctor.user.lastName},</p>
                    <p>A new patient lead (<strong>${lead.patientName}</strong>) has been assigned to you.</p>
                    <p>Treatment Required: ${lead.treatmentRequired || 'Not specified'}</p>
                    <p>Please log in to your DOXEZ dashboard to review the patient's medical details and take action.</p>
                </div>
            `
        }).catch(e => console.error("Failed to notify doctor via email:", e.message));
    }

    if (hospital.user && hospital.user.email) {
        let hospitalContactName = hospital.user.firstName || 'Admin';
        sendNotification('email', { email: hospital.user.email }, {
            subject: 'New Lead Assigned to Your Hospital - DOXEZ',
            body: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2 style="color: #143E78;">New Patient Lead Assigned</h2>
                    <p>Dear ${hospitalContactName},</p>
                    <p>A new patient lead (<strong>${lead.patientName}</strong>) has been assigned to your hospital.</p>
                    <p>Treatment Required: ${lead.treatmentRequired || 'Not specified'}</p>
                    <p>Please log in to your DOXEZ hospital dashboard to coordinate with the patient and assigned doctor.</p>
                </div>
            `
        }).catch(e => console.error("Failed to notify hospital via email:", e.message));
    }

    // 🗑️ Invalidate caches after assignment
    await redisService.del(`lead:${id}`);
    await redisService.delByPattern('leads:*');

    return lead;
};

export const updateScreeningNotes = async (id, screeningNotes, user) => {

    const lead = await Lead.findById(id);
    if (!lead) throw new ApiError(404, 'Lead not found');

    lead.screeningNotes = screeningNotes;
    lead.screenedBy = user._id;
    lead.screenedAt = new Date();
    await lead.save();

    return lead;
};

export const addLeadNote = async (id, content, user) => {
    const lead = await Lead.findById(id);
    if (!lead) throw new ApiError(404, 'Lead not found');

    await lead.addNote(content, user._id);
    return lead;
};

export const deleteLead = async (id) => {
    const lead = await Lead.findById(id);
    if (!lead) throw new ApiError(404, 'Lead not found');

    lead.isActive = false;
    await lead.save();
    return true;
};

export const notifyDoctorReview = async (leadId, doctorId, user) => {
    const lead = await Lead.findById(leadId);
    if (!lead) throw new ApiError(404, 'Lead not found');

    const doctor = await Doctor.findById(doctorId).populate('user');
    if (!doctor) throw new ApiError(404, 'Doctor not found');

    // Generate unique token for the review link
    const crypto = await import('crypto');
    const token = crypto.randomBytes(32).toString('hex');

    lead.clinicalData.reviewToken = token;
    lead.clinicalData.reviewingDoctorId = doctorId;
    lead.clinicalData.reviewLinkSentAt = new Date();
    await lead.save();

    const reviewUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/public/doctor-review/${token}`;

    const notificationData = {
        message: `Hello Dr. ${doctor.user.lastName},\n\nYou have been requested to review a surgical case for patient ${lead.patientName}.\n\nPlease use this link to view reports and submit your decision: ${reviewUrl}\n\nRegards,\nDOXEZ Medical Team`,
        subject: `Surgical Review Request: ${lead.patientName}`,
        body: `
            <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #143E78; border-radius: 12px;">
                <h3 style="color: #143E78;">Surgical Case Review Request</h3>
                <p>Dear Dr. ${doctor.user.lastName},</p>
                <p>A new surgical case has been assigned to you for clinical review.</p>
                <p><strong>Patient:</strong> ${lead.patientName}</p>
                <p><strong>Treatment Requested:</strong> ${lead.treatmentRequired || lead.disease}</p>
                <p>Please review the medical reports and patient history using the secure link below:</p>
                <p><a href="${reviewUrl}" style="padding: 12px 24px; background-color: #143E78; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Review Case Reports</a></p>
                <p>Regards,<br/>DOXEZ Clinical Team</p>
            </div>
        `
    };

    const recipient = {
        phone: doctor.user.phone,
        email: doctor.user.email
    };

    // Dispatch via WhatsApp (Primary) - Non-blocking to preserve UX
    sendNotification('whatsapp', recipient, notificationData)
        .catch(e => console.error("Doctor WhatsApp Notification Failed:", e.message));

    // Dispatch via Email (Secondary) - Non-blocking
    if (recipient.email) {
        sendNotification('email', recipient, notificationData)
            .catch(e => console.error("Doctor Email Notification Failed:", e.message));
    }

    await ActivityLog.logActivity({
        user: user._id,
        action: 'doctor_review_link_sent',
        description: `Surgical review link dispatched to Dr. ${doctor.user.lastName} for patient ${lead.patientName}.`,
        entityType: 'lead',
        entityId: lead._id,
        metadata: { doctorId, channel: ['whatsapp', recipient.email ? 'email' : null].filter(Boolean) }
    });

    return { success: true, message: 'Review link successfully dispatched to doctor.' };
};

export const submitDoctorReview = async (token, reviewData) => {
    const lead = await Lead.findOne({ 'clinicalData.reviewToken': token });
    if (!lead) throw new ApiError(404, 'Invalid or expired review link');

    const { decision, remarks } = reviewData;
    if (!['Surgery Possible', 'Surgery Not Possible'].includes(decision)) {
        throw new ApiError(400, 'Invalid decision protocol.');
    }

    // 1. Data Preservation & Tracking
    lead.clinicalData.reviewDecision = decision;
    lead.clinicalData.reviewRemarks = remarks || '';
    lead.clinicalData.reviewSubmittedAt = new Date();
    lead.clinicalData.doctorReviewDone = true;

    // 2. Automated Pipeline Orchestration
    let nextStatus = lead.status;
    let transitionPayload = { ...lead.clinicalData.toObject(), doctorReviewDone: true };

    if (decision === 'Surgery Possible') {
        lead.clinicalData.isFit = true;
        lead.clinicalData.surgeryFeasible = true;
        transitionPayload.isFit = true;

        // Advance to Hospital Assignment Stage (Stage 5)
        nextStatus = 'hospital_assignment';
    } else {
        lead.clinicalData.isFit = false;
        lead.clinicalData.surgeryFeasible = false;
        transitionPayload.isFit = false;

        // Terminal Stage: Not Interested / Not Possible
        nextStatus = 'not_interested';
        transitionPayload.reason = 'Medically Not Possible';
    }

    // Execute status transition via State Machine
    try {
        await lead.transitionStatus(nextStatus, transitionPayload, lead.clinicalData.reviewingDoctorId);
    } catch (error) {
        console.error("Auto-transition failed during doctor review:", error.message);
        await lead.save();
    }

    // 3. Multichannel Stakeholder Notification (CC/Admin)
    const notificationBody = `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #143E78; border-radius: 12px;">
            <h3 style="color: #143E78;">Alert: Surgical Review Decision Submitted</h3>
            <p>A doctor has completed the clinical review for lead <strong>${lead.patientName}</strong>.</p>
            <div style="background-color: ${decision === 'Surgery Possible' ? '#ecfdf5' : '#fef2f2'}; padding: 15px; border-radius: 8px; margin: 15px 0;">
                <p style="margin: 0; font-weight: bold; color: ${decision === 'Surgery Possible' ? '#059669' : '#dc2626'}; text-transform: uppercase;">
                    Decision: ${decision}
                </p>
            </div>
            <p><strong>Remarks:</strong> ${remarks || 'No remarks provided'}</p>
            <p style="font-size: 12px; color: #666; margin-top: 20px;">Please check the CC Dashboard for further action.</p>
        </div>
    `;

    const adminNotifyData = {
        message: `DOCTOR ALERT: Review for ${lead.patientName} submitted.\n\nDecision: ${decision}\nRemarks: ${remarks || 'None'}`,
        subject: `Surgical Review: ${decision} - ${lead.patientName}`,
        body: notificationBody
    };

    // Notify the assigned CC Agent - Non-blocking
    if (lead.assignedCustomerCare) {
        User.findById(lead.assignedCustomerCare).then(agent => {
            if (agent) {
                sendNotification('whatsapp', { phone: agent.phone }, adminNotifyData).catch(e => console.error("CC WhatsApp Notif Failed:", e.message));
                if (agent.email) sendNotification('email', { email: agent.email }, adminNotifyData).catch(e => console.error("CC Email Notif Failed:", e.message));
            }
        });
    }

    // 4. Notify Lead Generator (Partner Engagement)
    try {
        let generatorContact = null;
        if (lead.leadGeneratedByType === 'doctor') {
            const docGen = await Doctor.findById(lead.leadGeneratedById).populate('user');
            if (docGen?.user) generatorContact = { phone: docGen.user.phone, email: docGen.user.email };
        } else if (lead.leadGeneratedByType === 'hospital') {
            const hospGen = await Hospital.findById(lead.leadGeneratedById);
            if (hospGen) generatorContact = { phone: hospGen.contactPerson?.phone, email: hospGen.contactPerson?.email || hospGen.mailId };
        } else if (lead.leadGeneratedByType === 'marketing') {
            const markGen = await User.findById(lead.leadGeneratedById);
            if (markGen) generatorContact = { phone: markGen.phone, email: markGen.email };
        }

        if (generatorContact) {
            const generatorMsg = decision === 'Surgery Possible'
                ? `GOOD NEWS: Patient ${lead.patientName} is READY FOR SURGERY after clinical review.`
                : `UPDATE: Patient ${lead.patientName} case is medically NOT ELIGIBLE for surgery at this time.`;

            const generatorSubject = decision === 'Surgery Possible' ? `Ready for Surgery: ${lead.patientName}` : `Case Not Eligible: ${lead.patientName}`;

            if (generatorContact.phone) {
                await sendNotification('whatsapp', { phone: generatorContact.phone }, { message: generatorMsg }).catch(e => console.error("Gen WhatsApp Notif Failed:", e.message));
            }
            if (generatorContact.email) {
                await sendNotification('email', { email: generatorContact.email }, { subject: generatorSubject, body: `<p>${generatorMsg}</p>` }).catch(e => console.error("Gen Email Notif Failed:", e.message));
            }
        }
    } catch (err) {
        console.error("Generator notification process failed:", err.message);
    }

    // 5. Real-Time Dashboard Sync (WebSocket)
    const { emitToRole, emitToUser } = await import('../utils/socket.js');
    const updatePayload = {
        leadId: lead._id,
        patientName: lead.patientName,
        reviewDecision: decision,
        remarks: remarks,
        status: lead.status,
        type: 'doctor_review_submitted',
        timestamp: new Date()
    };

    if (lead.assignedCustomerCare) emitToUser(lead.assignedCustomerCare, 'lead_updated', updatePayload);
    emitToRole('admin', 'lead_updated', updatePayload);

    // 🗑️ Redis Cache Invalidation (Critical for status sync)
    await redisService.del(`lead:${lead._id}`);
    await redisService.delByPattern('leads:*');
    await redisService.del('admin_dashboard_stats');

    return lead;
};


