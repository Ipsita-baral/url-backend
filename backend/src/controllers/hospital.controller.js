import * as hospitalService from '../services/hospital.service.js';
import ApiResponse from '../utils/ApiResponse.js';

export const getHospitals = async (req, res, next) => {
    try {
        const result = await hospitalService.getHospitals(req.query);
        res.status(200).json(new ApiResponse(200, 'Hospitals retrieved successfully', result));
    } catch (error) {
        next(error);
    }
};

export const getHospitalById = async (req, res, next) => {
    try {
        const hospital = await hospitalService.getHospitalById(req.params.id);
        res.status(200).json(new ApiResponse(200, 'Hospital retrieved successfully', hospital));
    } catch (error) {
        next(error);
    }
};

export const updateHospital = async (req, res, next) => {
    try {
        const hospital = await hospitalService.updateHospitalProfile(req.params.id, req.body, req.user);
        res.status(200).json(new ApiResponse(200, 'Hospital updated successfully', hospital));
    } catch (error) {
        next(error);
    }
};

export const verifyHospital = async (req, res, next) => {
    try {
        const { status, rejectionReason } = req.body;
        const hospital = await hospitalService.verifyHospital(req.params.id, status, rejectionReason, req.user._id);
        res.status(200).json(new ApiResponse(200, `Hospital ${status} successfully`, hospital));
    } catch (error) {
        next(error);
    }
};

export default { getHospitals, getHospitalById, updateHospital, verifyHospital };
