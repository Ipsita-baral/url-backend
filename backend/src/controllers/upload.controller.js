import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import Lead from '../models/Lead.js';
import * as notificationService from '../utils/notificationService.js';

/**
 * Universal Endpoint to handle cloud file attachments
 * Accepts a multipart format and leverages the Multer Cloudinary storage engine 
 */
export const uploadFiles = asyncHandler(async (req, res) => {
    // 🕵️ DIAGNOSTIC: Log the files arriving from Multer
    console.log("Multer Files Processed:", req.files);

    if (!req.files || req.files.length === 0) {
        throw new ApiError(400, "No files detected in request payload - Check multipart boundary and field name 'documents'");
    }

    try {
        // Map Cloudinary results back - handling varying property names (path/secure_url/url)
        const uploadedAssets = req.files.map(file => ({
            url: file.path || file.secure_url || file.url, // Cloudinary link fallback
            filename: file.filename || file.originalname,
            size: file.size,
            mimetype: file.mimetype
        }));

        res.status(200).json(
            new ApiResponse(200, "Files successfully uploaded to secure cloud storage", { files: uploadedAssets })
        );
    } catch (error) {
        console.error("Cloudinary Transformation Error:", error);
        throw new ApiError(500, `Cloud Mapping Failed: ${error.message}`);
    }
});

export const publicUploadFiles = asyncHandler(async (req, res) => {
    const { leadId } = req.params;
    if (!req.files || req.files.length === 0) throw new ApiError(400, "No files detected");

    const lead = await Lead.findById(leadId);
    if (!lead) throw new ApiError(404, "Lead context not found");

    try {
        const uploadedAssets = req.files.map(file => ({
            url: file.path || file.secure_url || file.url,
            name: file.originalname,
            type: req.query.type || 'medical_report',
            source: 'Patient'
        }));

        lead.documents = [...lead.documents, ...uploadedAssets];
        lead.statusHistory.push({
            status: lead.status,
            notes: `Patient uploaded ${uploadedAssets.length} documents via clinical link.`
        });

        await lead.save();

        // 📡 REAL-TIME: Notify CC agents and assigned CC/Generator via global and role-based broadcasts
        try {
            const { emitGlobal, emitToRole } = await import('../utils/socket.js');
            
            emitGlobal('lead_updated', {
                leadId: lead._id,
                patientName: lead.patientName,
                documentCount: uploadedAssets.length,
                status: lead.status,
                documents: lead.documents, // Send full docs for real-time reflect
                type: req.query.type || 'medical_report',
                message: `${lead.patientName} just submitted clinical documents.`
            });

            // 📡 BROADCAST: Notify all relevant department dashboards to refresh
            emitToRole('customer_care', 'system_activity', {
                entityType: 'lead',
                action: 'updated',
                leadId: lead._id,
                message: `${lead.patientName} submitted clinical protocols.`
            });
            emitToRole('admin', 'system_activity', {
                entityType: 'lead',
                action: 'updated',
                leadId: lead._id,
                message: `${lead.patientName} submitted clinical protocols.`
            });
        } catch (socketError) {
            console.error("Real-time notification failed (Socket.io skip):", socketError.message);
        }

        // 📧 CC NOTIFY: If this is the medical report (final step), notify the CC email
        if (req.query.type === 'medical_report' && lead.clinicalLinkCCEmail) {
            try {
                const data = {
                    subject: `Protocol Secured: Documents Received for ${lead.patientName}`,
                    body: `
                        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #10b981; border-radius: 12px;">
                            <h3 style="color: #059669;">Clinical Protocols Secured</h3>
                            <p>Hello,</p>
                            <p>The patient <strong>${lead.patientName}</strong> has successfully completed their medical document submission via the secure clinical intake link.</p>
                            <p><strong>Lead ID:</strong> ${lead._id}</p>
                            <p><strong>Documents Uploaded:</strong> ${uploadedAssets.length} files during this session.</p>
                            <p>The lead record has been updated in real-time. Please review the documents in the dashboard.</p>
                            <p style="font-size: 12px; color: #666; margin-top: 30px;">Regards,<br/>DOXEZ Automation Bot</p>
                        </div>
                    `
                };
                await notificationService.sendEmailNotification(lead.clinicalLinkCCEmail, data.subject, data.body);
            } catch (notifyError) {
                console.error("CC Notification Failure:", notifyError.message);
            }
        }

        res.status(200).json(new ApiResponse(200, "Documents submitted successfully", { files: uploadedAssets }));
    } catch (error) {
        throw new ApiError(500, `Submission Failed: ${error.message}`);
    }
});
