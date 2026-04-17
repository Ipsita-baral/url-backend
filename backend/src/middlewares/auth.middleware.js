import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import redisService, { TTL } from '../services/redis.service.js';


// Middleware to verify JWT token
export const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    console.log('Auth Header:', authHeader);
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }
    
    const token = authHeader.split(' ')[1];
    
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ Redis cache: token → user (avoids DB hit on every request)
    const cacheKey = `auth:token:${decoded.id}`;
    let user = await redisService.get(cacheKey);

    if (!user) {
        // Cache miss: fetch from DB
        user = await User.findById(decoded.id).select('-password');
        if (user) {
            await redisService.set(cacheKey, user, TTL.AUTH);
        }
    }
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. User not found.'
      });
    }
    
    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated. Please contact admin.'
      });
    }
    
    // Check if password was changed after token was issued
    if (user.changedPasswordAfter && user.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({
        success: false,
        message: 'Password was changed recently. Please login again.'
      });
    }
    
    // Add user to request object
    req.user = user;
    next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please login again.'
      });
    }
    
    return res.status(500).json({
      success: false,
      message: 'Authentication failed.',
      error: error.message
    });
  }
};

// Middleware to check user roles
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this resource.`
      });
    }
    
    next();
  };
};

// Middleware to check if user is admin
export const isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }
  
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required.'
    });
  }
  
  next();
};

// Middleware to check if user is customer care
export const isCustomerCare = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }
  
  if (req.user.role !== 'customer_care' && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Customer care access required.'
    });
  }
  
  next();
};

// Middleware to check if user is accountant
export const isAccountant = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }
  
  if (req.user.role !== 'accountant' && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Accountant access required.'
    });
  }
  
  next();
};

// Middleware to check if user is doctor
export const isDoctor = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }
  
  if (req.user.role !== 'doctor') {
    return res.status(403).json({
      success: false,
      message: 'Doctor access required.'
    });
  }
  
  next();
};

// Middleware to check if user is hospital
export const isHospital = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }
  
  if (req.user.role !== 'hospital') {
    return res.status(403).json({
      success: false,
      message: 'Hospital access required.'
    });
  }
  
  next();
};

// Middleware to check if user is marketing agent
export const isMarketingAgent = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.'
    });
  }
  
  if (req.user.role !== 'marketing_agent') {
    return res.status(403).json({
      success: false,
      message: 'Marketing agent access required.'
    });
  }
  
  next();
};

// Middleware to check if user can access resource (owner or admin)
export const canAccessResource = (resourceUserField = 'user') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }
    
    // Admin can access all resources
    if (req.user.role === 'admin') {
      return next();
    }
    
    // Check if user owns the resource
    const resourceUserId = req.resource?.[resourceUserField]?.toString() || 
                          req.params?.userId || 
                          req.body?.[resourceUserField];
    
    if (resourceUserId && resourceUserId === req.user._id.toString()) {
      return next();
    }
    
    return res.status(403).json({
      success: false,
      message: 'You do not have permission to access this resource.'
    });
  };
};

// Middleware to check if user can modify lead
export const canModifyLead = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }
    
    // Admin and customer care can modify all leads
    if (req.user.role === 'admin' || req.user.role === 'customer_care') {
      return next();
    }
    
    // Get lead ID from params or body
    const leadId = req.params.id || req.body.leadId;
    
    if (!leadId) {
      return res.status(400).json({
        success: false,
        message: 'Lead ID is required.'
      });
    }
    
    // Import Lead model
    const Lead = (await import('../models/Lead.js')).default;
    
    // Find lead
    const lead = await Lead.findById(leadId);
    
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.'
      });
    }
    
    // Check if user created the lead or is assigned in any surgical role
    const isCreator = lead.createdBy.toString() === req.user._id.toString();
    const isAssignedClinical = 
        lead.assignedSurgeon?.toString() === req.user._id.toString() ||
        lead.assignedAnesthetist?.toString() === req.user._id.toString();
    const isAssignedHospital = lead.assignedHospital?.toString() === req.user._id.toString();
    
    if (!isCreator && !isAssignedClinical && !isAssignedHospital) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to modify this lead.'
      });
    }
    
    // Add lead to request object
    req.lead = lead;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Authorization check failed.',
      error: error.message
    });
  }
};

export default {
  authenticate,
  authorize,
  isAdmin,
  isCustomerCare,
  isDoctor,
  isHospital,
  isMarketingAgent,
  isAccountant,
  canAccessResource,
  canModifyLead
};
