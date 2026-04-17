import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import redisService from './services/redis.service.js';


// Load environment variables
dotenv.config();

const app = express();

// Security Middlewares
app.use(helmet()); // Sets various HTTP headers for security

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per windowMs
  message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' }
});
app.use('/api', limiter);

// Middleware
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = process.env.CORS_ORIGIN 
      ? process.env.CORS_ORIGIN.split(',') 
      : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'];
    
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes('*')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  preflightContinue: false
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '5mb' })); // Reduced limit for better security
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());

// Static files
app.use('/uploads', express.static('uploads'));

// Health check endpoint
app.get('/health', async (req, res) => {
  const redisAlive = await redisService.ping();
  res.status(200).json({
    success: true,
    message: 'Healthcare Workflow System API is running',
    timestamp: new Date().toISOString(),
    services: {
      redis: redisAlive ? 'connected' : 'disconnected'
    }
  });
});


// Import routes
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import doctorRoutes from './routes/doctor.routes.js';
import doctorAvailabilityRoutes from './routes/doctorAvailability.routes.js';
import hospitalRoutes from './routes/hospital.routes.js';
import leadRoutes from './routes/lead.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import otpRoutes from './routes/otp.routes.js';
import surgeryRoutes from './routes/surgery.routes.js';
import payoutRoutes from './routes/payout.routes.js';
import followUpRoutes from './routes/followUp.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import seedRoutes from './routes/seed.routes.js';
import onboardingRoutes from './routes/onboarding.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import partnerRoutes from './routes/partner.routes.js';

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/doctor-availability', doctorAvailabilityRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/otp', otpRoutes);
app.use('/api/surgeries', surgeryRoutes);
app.use('/api/payouts', payoutRoutes);
app.use('/api/follow-ups', followUpRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/seed', seedRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/partners', partnerRoutes);

// 404 handler
app.use('/{*splat}', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

export default app;
