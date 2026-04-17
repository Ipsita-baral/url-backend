import * as doctorService from '../services/doctor.service.js';
import ApiResponse from '../utils/ApiResponse.js';

export const getDoctors = async (req, res, next) => {
    try {
        const result = await doctorService.getDoctors(req.query);
        res.status(200).json(new ApiResponse(200, 'Doctors retrieved successfully', result));
    } catch (error) {
        next(error);
    }
};

export const getDoctorById = async (req, res, next) => {
    try {
        const doctor = await doctorService.getDoctorById(req.params.id);
        res.status(200).json(new ApiResponse(200, 'Doctor retrieved successfully', doctor));
    } catch (error) {
        next(error);
    }
};

export const updateDoctor = async (req, res, next) => {
    try {
        const doctor = await doctorService.updateDoctorProfile(req.params.id, req.body, req.user);
        res.status(200).json(new ApiResponse(200, 'Doctor updated successfully', doctor));
    } catch (error) {
        next(error);
    }
};

export const verifyDoctor = async (req, res, next) => {
    try {
        const { status, rejectionReason } = req.body;
        const doctor = await doctorService.verifyDoctor(req.params.id, status, rejectionReason, req.user._id);
        res.status(200).json(new ApiResponse(200, `Doctor ${status} successfully`, doctor));
    } catch (error) {
        next(error);
    }
};

export const addHospital = async (req, res, next) => {
    try {
        const { hospitalId, isPrimary } = req.body;
        const doctor = await doctorService.addHospitalAffiliation(req.params.id, hospitalId, isPrimary);
        res.status(200).json(new ApiResponse(200, 'Hospital affiliation added', doctor));
    } catch (error) {
        next(error);
    }
};

export const removeHospital = async (req, res, next) => {
    try {
        const doctor = await doctorService.removeHospitalAffiliation(req.params.id, req.params.hospitalId);
        res.status(200).json(new ApiResponse(200, 'Hospital affiliation removed', doctor));
    } catch (error) {
        next(error);
    }
};

export default { getDoctors, getDoctorById, updateDoctor, verifyDoctor, addHospital, removeHospital };
