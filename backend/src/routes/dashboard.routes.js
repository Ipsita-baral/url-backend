import express from 'express';
import {
  getAdminDashboard,
  getDoctorDashboard,
  getHospitalDashboard,
  getCustomerCareDashboard,
  getMarketingAgentDashboard,
  getActivityHistory,
  getDashboard
} from '../controllers/dashboard.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get dashboard based on user role
router.get('/', getDashboard);

// Get activity history for the user
router.get('/activity', getActivityHistory);

// Diagnostic: Test WebSocket Toast
router.get('/test-toast', async (req, res) => {
    const { emitToUser } = await import('../utils/socket.js');
    emitToUser(req.user._id, 'personal_notification', {
        action: 'diagnostic_test',
        description: '⚡ Real-time connection verified! Your Tostifer is active.',
        timestamp: new Date()
    });
    res.json({ success: true, message: 'Test notification triggered.' });
});

// Get admin dashboard (admin only)
router.get('/admin', authorize('admin'), getAdminDashboard);

// Get doctor dashboard (doctor only)
router.get('/doctor', authorize('doctor'), getDoctorDashboard);

// Get hospital dashboard (hospital only)
router.get('/hospital', authorize('hospital'), getHospitalDashboard);

// Get customer care dashboard (customer_care only)
router.get('/customer-care', authorize('customer_care'), getCustomerCareDashboard);

// Get marketing agent dashboard (marketing_agent only)
router.get('/marketing-agent', authorize('marketing_agent'), getMarketingAgentDashboard);

export default router;
