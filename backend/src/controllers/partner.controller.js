import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import MarketingAgent from '../models/MarketingAgent.js';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';

export const validateLeadGenerator = async (req, res, next) => {
    try {
        const { mobile, type } = req.query;

        if (!mobile) {
            throw new ApiError(400, "Mobile number is required for validation");
        }

        // Search for user with this mobile
        const user = await User.findOne({ phone: mobile });

        if (!user) {
            return res.status(200).json(new ApiResponse(200, "Lead Generator not registered", { registered: false }));
        }

        let partnerData = null;
        let pType = null;

        // Verify the user role matches or check all if type not provided
        if (user.role === 'doctor') {
            partnerData = await Doctor.findOne({ user: user._id });
            pType = 'doctor';
        } else if (user.role === 'hospital') {
            partnerData = await Hospital.findOne({ user: user._id });
            pType = 'hospital';
        } else if (user.role === 'marketing_agent') {
            partnerData = await MarketingAgent.findOne({ user: user._id });
            pType = 'marketing';
            
            // 🛠️ SELF-HEAL: If user exists as marketing_agent but profile is missing
            if (!partnerData) {
                partnerData = await MarketingAgent.create({
                    user: user._id,
                    region: 'India',
                    verificationStatus: 'verified',
                    identificationNumber: 'MA_GEN_' + Date.now()
                });
                console.log(`Self-healed missing profile for marketing agent: ${user.email}`);
            }
        }

        if (!partnerData) {
            return res.status(200).json(new ApiResponse(200, "User found but no partner profile exists", { registered: false }));
        }

        // Success response
        return res.status(200).json(new ApiResponse(200, "Lead Generator validated", {
            registered: true,
            type: pType,
            id: partnerData._id,
            name: user.firstName + ' ' + user.lastName,
            mobile: user.phone,
            email: user.email,
            uniqueId: partnerData.identificationNumber || partnerData._id
        }));

    } catch (error) {
        next(error);
    }
};
