import Lead from '../models/Lead.js';
import Doctor from '../models/Doctor.js';
import Hospital from '../models/Hospital.js';
import Payment from '../models/Payment.js';
import Surgery from '../models/Surgery.js';
import Payout from '../models/Payout.js';
import FollowUp from '../models/FollowUp.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import redisService, { TTL } from '../services/redis.service.js';


// Get admin dashboard data
export const getAdminDashboard = async (req, res) => {
  try {
    const cacheKey = 'admin_dashboard_stats';
    const cachedData = await redisService.get(cacheKey);

    if (cachedData) {
      console.log('Serving Admin Dashboard from Redis cache');
      return res.status(200).json({
        success: true,
        data: cachedData,
        fromCache: true
      });
    }

    // Get counts
    const totalLeads = await Lead.countDocuments({ isActive: true });
    const totalDoctors = await Doctor.countDocuments({ isActive: true });
    const totalHospitals = await Hospital.countDocuments({ isActive: true });
    const totalUsers = await User.countDocuments({ isActive: true });

    // Get lead statistics
    const leadStats = await Lead.getStatistics();

    // Get payment statistics
    const paymentStats = await Payment.getStatistics();
    const totalRevenue = await Payment.getTotalRevenue();

    // Get surgery statistics
    const surgeryStats = await Surgery.getStatistics();

    // Get payout statistics
    const payoutStats = await Payout.getStatistics();
    const totalPayouts = await Payout.getTotalPayouts();

    // Get follow-up statistics
    const followUpStats = await FollowUp.getStatistics();

    // Get recent leads
    const recentLeads = await Lead.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('createdBy', 'firstName lastName')
      .populate('assignedDoctor', 'specialization')
      .populate('assignedHospital', 'hospitalName');

    // Get recent payments
    const recentPayments = await Payment.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('lead', 'patientName')
      .populate('paidBy', 'firstName lastName');

    // Get upcoming surgeries
    const upcomingSurgeries = await Surgery.findUpcoming(7);

    // Get overdue follow-ups
    const overdueFollowUps = await FollowUp.findOverdue();

    const dashboardData = {
      counts: {
        totalLeads,
        totalDoctors,
        totalHospitals,
        totalUsers
      },
      financials: {
        totalRevenue,
        totalPayouts,
        netProfit: totalRevenue - totalPayouts,
        disbursementRate: totalRevenue > 0 ? (totalPayouts / totalRevenue) * 100 : 0
      },
      leadStats,
      paymentStats: {
        ...paymentStats,
        totalRevenue
      },
      surgeryStats,
      payoutStats: {
        ...payoutStats,
        totalPayouts
      },
      followUpStats,
      recentLeads,
      recentPayments,
      upcomingSurgeries,
      overdueFollowUps
    };

    // Cache dashboard stats for 5 minutes
    await redisService.set(cacheKey, dashboardData, TTL.MEDIUM);

    res.status(200).json({
      success: true,
      data: dashboardData
    });
  } catch (error) {
    console.error('Get admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get admin dashboard data',
      error: error.message
    });
  }
};

// Get doctor dashboard data
export const getDoctorDashboard = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user._id });

    if (!doctor) {
      return res.status(200).json({
        success: true,
        data: {
          doctor: null,
          assignedLeads: 0,
          surgeries: 0,
          followUps: 0,
          payouts: 0,
          leadStats: {},
          surgeryStats: {},
          followUpStats: {},
          upcomingSurgeries: [],
          pendingFollowUps: [],
          message: 'Doctor profile is being set up. Check back shortly.'
        }
      });
    }

    // Get assigned leads
    const assignedLeads = await Lead.findByDoctor(doctor._id) || [];

    // Get surgeries
    const surgeries = await Surgery.findByDoctor(doctor._id) || [];

    // Get follow-ups
    const followUps = await FollowUp.findByDoctor(doctor._id) || [];

    // Get payouts
    const payouts = await Payout.findByDoctor(doctor._id) || [];

    // Get statistics (Global for now, ideally Doctor-specific in future)
    const leadStats = await Lead.getStatistics();
    const surgeryStats = await Surgery.getStatistics();
    const followUpStats = await FollowUp.getStatistics();

    // Get upcoming surgeries
    const upcomingSurgeries = await Surgery.find({
      $or: [{ surgeon: doctor._id }, { anesthetist: doctor._id }],
      scheduledDate: { $gte: new Date() },
      status: { $in: ['assigned', 'payment_pending', 'payment_completed', 'surgery_started'] },
      isActive: true
    }).populate('hospital', 'hospitalName').sort({ scheduledDate: 1 }).limit(5);

    // Get pending follow-ups
    const pendingFollowUps = await FollowUp.find({
      $or: [{ doctor: doctor._id }, { assignedTo: req.user._id }], // Check both profile link and user ID link
      status: { $in: ['pending', 'scheduled'] },
      isActive: true
    }).sort({ scheduledDate: 1 }).limit(5);

    res.status(200).json({
      success: true,
      data: {
        doctor: {
          id: doctor._id,
          specialization: doctor.specialization,
          specializationBranch: doctor.specializationBranch,
          primaryQualification: doctor.primaryQualification,
          registrationNumber: doctor.registrationNumber,
          totalExperience: doctor.totalExperience,
          proceduralExpertise: doctor.proceduralExpertise,
          availabilityModel: doctor.availabilityModel,
          noticePreference: doctor.noticePreference,
          insurance: doctor.insurance
        },
        assignedLeads: assignedLeads.length,
        surgeries: surgeries.length,
        followUps: followUps.length,
        payouts: payouts.length,
        leadStats,
        surgeryStats,
        followUpStats,
        upcomingSurgeries,
        pendingFollowUps
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get hospital dashboard data
export const getHospitalDashboard = async (req, res, next) => {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id });

    if (!hospital) {
      return res.status(200).json({
        success: true,
        data: {
          hospital: null,
          assignedLeads: 0,
          surgeries: 0,
          payouts: 0,
          leadStats: {},
          surgeryStats: {},
          payoutStats: {},
          upcomingSurgeries: [],
          message: 'Hospital profile is being set up. Check back shortly.'
        }
      });
    }

    // Get assigned leads
    const assignedLeads = await Lead.findByHospital(hospital._id);

    // Get surgeries
    const surgeries = await Surgery.findByHospital(hospital._id);

    // Get payouts
    const payouts = await Payout.findByHospital(hospital._id);

    // Get statistics
    const leadStats = await Lead.getStatistics();
    const surgeryStats = await Surgery.getStatistics();
    const payoutStats = await Payout.getStatistics();

    // Get upcoming surgeries
    const upcomingSurgeries = await Surgery.find({
      hospital: hospital._id,
      scheduledDate: { $gte: new Date() },
      status: { $in: ['scheduled', 'in_progress'] },
      isActive: true
    }).sort({ scheduledDate: 1 }).limit(5);

    res.status(200).json({
      success: true,
      data: {
        hospital: {
          id: hospital._id,
          hospitalName: hospital.hospitalName,
          totalSurgeries: hospital.totalSurgeries,
          totalRevenue: hospital.totalRevenue,
          totalPatients: hospital.totalPatients
        },
        assignedLeads: assignedLeads.length,
        surgeries: surgeries.length,
        payouts: payouts.length,
        leadStats,
        surgeryStats,
        payoutStats,
        upcomingSurgeries
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get customer care dashboard data
export const getCustomerCareDashboard = async (req, res) => {
  try {
    // Get lead counts by status using aggregation
    const leadCounts = await Lead.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const leadCountMap = {};
    leadCounts.forEach(item => { leadCountMap[item._id] = item.count; });
    const totalLeads = leadCounts.reduce((sum, item) => sum + item.count, 0);

    // Get follow-ups assigned to this user
    const assignedFollowUps = await FollowUp.find({
      assignedTo: req.user._id,
      isActive: true
    }).sort({ scheduledDate: 1 });

    // Get pending follow-ups
    const pendingFollowUps = assignedFollowUps.filter(f => f.status === 'pending' || f.status === 'scheduled');

    // Get overdue follow-ups
    const overdueFollowUps = await FollowUp.findOverdue();

    // Get recent leads
    const recentLeads = await Lead.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('createdBy', 'firstName lastName')
      .populate('assignedDoctor', 'specialization')
      .populate('assignedHospital', 'hospitalName');

    res.status(200).json({
      success: true,
      data: {
        leadCounts: {
          total: totalLeads,
          new: leadCountMap['new'] || 0,
          contacted: leadCountMap['contacted'] || 0,
          screened: leadCountMap['screened'] || 0,
          confirmed: leadCountMap['confirmed'] || 0
        },
        followUpCounts: {
          assigned: assignedFollowUps.length,
          pending: pendingFollowUps.length,
          overdue: overdueFollowUps.length
        },
        recentLeads,
        pendingFollowUps: pendingFollowUps.slice(0, 5),
        overdueFollowUps: overdueFollowUps.slice(0, 5)
      }
    });
  } catch (error) {
    console.error('Get customer care dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get customer care dashboard data',
      error: error.message
    });
  }
};

// Get marketing agent dashboard data
export const getMarketingAgentDashboard = async (req, res) => {
  try {
    // Get lead counts by status using aggregation
    const leadCounts = await Lead.aggregate([
      { $match: { createdBy: req.user._id, isActive: true } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const leadCountMap = {};
    leadCounts.forEach(item => { leadCountMap[item._id] = item.count; });
    const totalLeads = leadCounts.reduce((sum, item) => sum + item.count, 0);

    // Get recent leads
    const recentLeads = await Lead.find({ createdBy: req.user._id, isActive: true })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('assignedDoctor', 'specialization')
      .populate('assignedHospital', 'hospitalName');

    res.status(200).json({
      success: true,
      data: {
        leadCounts: {
          total: totalLeads,
          new: leadCountMap['new'] || 0,
          contacted: leadCountMap['contacted'] || 0,
          screened: leadCountMap['screened'] || 0,
          confirmed: leadCountMap['confirmed'] || 0,
          completed: leadCountMap['completed'] || 0
        },
        recentLeads
      }
    });
  } catch (error) {
    console.error('Get marketing agent dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get marketing agent dashboard data',
      error: error.message
    });
  }
};

// Get accountant dashboard data
export const getAccountantDashboard = async (req, res) => {
  try {
    const totalPayouts = await Payout.countDocuments({ isActive: true });
    const pendingPayouts = await Surgery.countDocuments({ status: 'surgery_completed', isActive: true });
    const totalPayments = await Payment.countDocuments({ status: 'completed', isActive: true });

    // Financial highlights
    const totalRevenue = await Payment.getTotalRevenue();
    const totalDisbursed = await Payout.getTotalPayouts();

    // Recent activity for accountant
    const recentPayouts = await Payout.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('lead', 'patientName')
      .populate('surgery', 'bookingId');

    const recentPayments = await Payment.find({ status: 'completed', isActive: true })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('lead', 'patientName')
      .populate('surgery', 'bookingId');

    res.status(200).json({
      success: true,
      data: {
        financials: { totalRevenue, totalDisbursed, netProfit: totalRevenue - totalDisbursed },
        counts: { totalPayouts, pendingPayouts, totalPayments },
        recentPayouts,
        recentPayments
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get recent activity history for the user
export const getActivityHistory = async (req, res) => {
  try {
    const { role, _id } = req.user;

    // Fetch user for notification settings
    const user = await User.findById(_id).select('notificationsLastClearedAt readNotifications');
    const lastCleared = user?.notificationsLastClearedAt || new Date(0);
    const readIds = user?.readNotifications?.map(id => id.toString()) || [];

    let query = {
      createdAt: { $gt: lastCleared }
    };

    if (role !== 'admin' && role !== 'customer_care') {
      query.$or = [
        { user: _id },
        { action: { $regex: 'global', $options: 'i' } }
      ];
    }

    const activities = await ActivityLog.find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('user', 'firstName lastName');

    // Map read status and format
    const data = activities.map(log => {
      const logObj = log.toObject();
      return {
        ...logObj,
        read: readIds.includes(log._id.toString())
      };
    });

    res.status(200).json({
      success: true,
      data: data
    });
  } catch (error) {
    console.error('Get activity history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get activity history',
      error: error.message
    });
  }
};

// Get dashboard based on user role
export const getDashboard = async (req, res) => {
  try {
    const { role } = req.user;

    switch (role) {
      case 'admin':
        return await getAdminDashboard(req, res);
      case 'doctor':
        return await getDoctorDashboard(req, res);
      case 'hospital':
        return await getHospitalDashboard(req, res);
      case 'customer_care':
        return await getCustomerCareDashboard(req, res);
      case 'marketing_agent':
        return await getMarketingAgentDashboard(req, res);
      case 'accountant':
        return await getAccountantDashboard(req, res);
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid user role'
        });
    }
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard data',
      error: error.message
    });
  }
};

export default {
  getAdminDashboard,
  getDoctorDashboard,
  getHospitalDashboard,
  getCustomerCareDashboard,
  getMarketingAgentDashboard,
  getAccountantDashboard,
  getActivityHistory,
  getDashboard
};
