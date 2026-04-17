import express from 'express';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import ActivityLog from '../models/ActivityLog.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateMongoId, validatePagination, validateSearch } from '../middlewares/validation.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get all users with pagination (admin only)
router.get('/', authorize('admin'), validatePagination, validateSearch, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      role,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    // Build query
    const query = { isActive: true };
    
    // Filter by role
    if (role) {
      query.role = role;
    }
    
    // Search by name or email
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    // Execute query
    const users = await User.find(query)
      .select('-password')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count
    const total = await User.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get users',
      error: error.message
    });
  }
});

// Get user by ID (admin only)
router.get('/:id', authorize('admin'), validateMongoId(), async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    let profile = user.toObject();
    
    // If user is a doctor, get doctor profile
    if (user.role === 'doctor') {
      const doctor = await Doctor.findOne({ user: user._id });
      if (doctor) {
        profile.doctorProfile = doctor;
      }
    }
    
    // If user is a hospital, get hospital profile
    if (user.role === 'hospital') {
      const hospital = await Hospital.findOne({ user: user._id });
      if (hospital) {
        profile.hospitalProfile = hospital;
      }
    }
    
    res.status(200).json({
      success: true,
      data: profile
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user',
      error: error.message
    });
  }
});

// Update user (admin only)
router.put('/:id', authorize('admin'), validateMongoId(), async (req, res) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, phone, role, isActive, isVerified } = req.body;
    
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Update fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;
    if (role) user.role = role;
    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (typeof isVerified === 'boolean') user.isVerified = isVerified;
    
    await user.save();
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'user_updated',
      description: `User ${user.fullName} updated by admin`,
      entityType: 'user',
      entityId: user._id
    });
    
    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        isVerified: user.isVerified
      }
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user',
      error: error.message
    });
  }
});

// Delete user (soft delete - admin only)
router.delete('/:id', authorize('admin'), validateMongoId(), async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Soft delete
    user.isActive = false;
    await user.save();
    
    // Log activity
    await ActivityLog.logActivity({
      user: req.user._id,
      action: 'user_deleted',
      description: `User ${user.fullName} deleted by admin`,
      entityType: 'user',
      entityId: user._id
    });
    
    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      error: error.message
    });
  }
});

// Get all doctors with pagination
router.get('/doctors/list', validatePagination, validateSearch, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      specialization,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    // Build query
    const query = { isActive: true, verificationStatus: 'verified' };
    
    // Filter by specialization
    if (specialization) {
      query.specialization = { $regex: specialization, $options: 'i' };
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    // Execute query
    const doctors = await Doctor.find(query)
      .populate('user', 'firstName lastName email phone')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count
    const total = await Doctor.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: {
        doctors,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Get doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get doctors',
      error: error.message
    });
  }
});

// Get all hospitals with pagination
router.get('/hospitals/list', validatePagination, validateSearch, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      city,
      state,
      specialty,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    // Build query
    const query = { isActive: true, verificationStatus: 'verified' };
    
    // Filter by city
    if (city) {
      query['address.city'] = { $regex: city, $options: 'i' };
    }
    
    // Filter by state
    if (state) {
      query['address.state'] = { $regex: state, $options: 'i' };
    }
    
    // Filter by specialty
    if (specialty) {
      query.specialties = { $regex: specialty, $options: 'i' };
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    // Execute query
    const hospitals = await Hospital.find(query)
      .populate('user', 'firstName lastName email phone')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count
    const total = await Hospital.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: {
        hospitals,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (error) {
    console.error('Get hospitals error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get hospitals',
      error: error.message
    });
  }
});

export default router;
