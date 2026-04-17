# Healthcare Workflow Management System

A complete healthcare workflow management system that manages the full lifecycle: Doctor/Hospital Onboarding → Lead Generation → Patient Screening → Surgery → OTP Verification → Follow-up → Payout → Closure.

## 🧠 System Overview

This system manages the complete healthcare workflow with the following stages:

1. **Doctor/Hospital Onboarding** - Registration and verification of medical professionals and facilities
2. **Lead Generation** - Patient leads created by doctors, hospitals, or marketing agents
3. **Patient Screening** - Customer care reviews and screens patient leads
4. **Surgery Scheduling** - Assignment of doctors and hospitals to patient cases
5. **OTP Verification** - Secure verification before surgery begins
6. **Surgery Management** - Tracking surgery status and completion
7. **Follow-up System** - Post-surgery patient follow-up and feedback
8. **Payout Processing** - Financial settlements for doctors and hospitals
9. **Closure** - Complete workflow closure with analytics

## ⚙️ Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Multer
- **Payment Gateway**: Razorpay (Test Mode)
- **Notifications**: WhatsApp API (Mock Implementation)

### Frontend
- **Framework**: React (Vite)
- **Styling**: Tailwind CSS
- **State Management**: React Context API
- **HTTP Client**: Axios
- **Routing**: React Router DOM

## 👥 User Roles

### 1. Admin
- Full system access
- User management
- Payout control
- System analytics
- Configuration management

### 2. Customer Care / Support
- Lead management
- Patient screening
- Doctor/Hospital verification
- Follow-up scheduling
- Customer communication

### 3. Doctor
- View assigned surgeries
- Manage availability
- Complete surgeries
- Record patient feedback
- Track earnings

### 4. Hospital
- Manage hospital profile
- View assigned patients
- Track payments
- Monitor surgeries
- Update facilities

### 5. Marketing Agent
- Create patient leads
- Track lead status
- Monitor conversions
- Performance analytics

## 🧩 Modules

### 1. Authentication System
- User registration for all roles
- JWT-based authentication
- Role-based access control (RBAC)
- Password management
- Session handling

### 2. Doctor & Hospital Onboarding
- Registration with personal details
- Document upload (degrees, licenses, IDs)
- Verification workflow (Pending → Verified → Rejected)
- Profile management
- Hospital affiliation

### 3. Lead Management
- Patient information capture
- Disease/requirement tracking
- Location preferences
- Status tracking (NEW → CONTACTED → SCREENED → CONFIRMED → PAYMENT_PENDING → PAID → SURGERY → COMPLETED)
- Assignment to doctors/hospitals
- Priority management

### 4. Customer Care Dashboard
- View all leads
- Call and update patient details
- Screening notes
- Assign doctors and hospitals
- Follow-up management

### 5. Payment System
- Razorpay payment link generation
- Payment verification
- Payment status tracking
- Refund processing
- Transaction history

### 6. OTP System (Critical)
- Generate OTP after payment
- Send OTP to hospital and doctor via WhatsApp
- OTP expires in 10 minutes
- Doctor must enter OTP to start surgery
- Verification tracking

### 7. Surgery Module
- Surgery scheduling
- Location management
- Medical team assignment
- Pre-operative checklist
- Surgery status tracking
- Post-operative notes

### 8. Follow-up System
- Auto-trigger after 3 days
- Customer care assignment
- Doctor-patient connection
- Feedback recording
- Next follow-up scheduling

### 9. Payout System
- After follow-up completion
- Admin payout processing
- Amount and transaction ID entry
- Status tracking (PENDING → PROCESSING → COMPLETED)
- Financial reporting

### 10. Dashboards
- **Admin Dashboard**: Full analytics, payout control, system overview
- **Doctor Dashboard**: Assigned surgeries, earnings, status
- **Hospital Dashboard**: Payments, surgeries, patient count
- **Customer Care Dashboard**: Leads, follow-ups, screening
- **Marketing Agent Dashboard**: Lead tracking, conversions

## 🧱 Database Design

### Models

#### User
- Basic information (name, email, phone)
- Role (admin, customer_care, doctor, hospital, marketing_agent)
- Authentication (password, tokens)
- Profile (avatar, address)
- Status (active, verified)

#### Doctor
- User reference
- Professional details (specialization, qualification, experience)
- Registration number
- Hospital affiliations
- Consultation details
- Documents
- Verification status
- Statistics (surgeries, earnings, rating)

#### Hospital
- User reference
- Hospital details (name, type, registration)
- Location (address, coordinates)
- Contact information
- Facilities (beds, ICUs, operation theaters)
- Specialties
- Documents
- Verification status
- Statistics (surgeries, revenue, patients)

#### Lead
- Patient information (name, phone, email, age, gender)
- Medical information (disease, description, history)
- Location preferences
- Source tracking
- Creator information
- Assignment (doctor, hospital)
- Status tracking
- Screening notes
- Financial information
- Surgery and follow-up references

#### Payment
- Lead reference
- Amount and currency
- Razorpay details (order ID, payment ID, signature)
- Status (pending, processing, completed, failed, refunded)
- Payer information
- Transaction details
- Refund information

#### OTP
- Lead reference
- OTP code
- Recipient (doctor/hospital)
- Status (pending, verified, expired)
- Expiry time
- Verification attempts
- Purpose (surgery verification)

#### Surgery
- Lead reference
- Doctor and hospital
- Surgery details (type, name, description)
- Scheduling (date, time, duration)
- Location (building, floor, room)
- Status (scheduled, in_progress, completed, cancelled)
- OTP verification
- Medical team
- Pre/post-operative information
- Financial details

#### Payout
- Lead reference
- Doctor and hospital
- Amount and type
- Share distribution (doctor/hospital)
- Status (pending, processing, completed, failed)
- Transaction details
- Bank information
- Verification

#### FollowUp
- Lead and surgery references
- Patient information
- Follow-up details (number, date, time, type)
- Status (pending, scheduled, completed, missed, cancelled)
- Assignment
- Results (feedback, condition, complications)
- Next follow-up planning

#### ActivityLog
- User action tracking
- Action type and description
- Entity references
- Previous/new values
- Metadata
- IP and user agent

## 🔁 API Structure

### Authentication APIs
```
POST   /api/auth/register          - Register new user
POST   /api/auth/login             - User login
POST   /api/auth/refresh-token     - Refresh JWT token
GET    /api/auth/profile           - Get current user profile
PUT    /api/auth/profile           - Update user profile
PUT    /api/auth/change-password   - Change password
POST   /api/auth/logout            - User logout
```

### User APIs
```
GET    /api/users                  - Get all users (admin)
GET    /api/users/:id              - Get user by ID (admin)
PUT    /api/users/:id              - Update user (admin)
DELETE /api/users/:id              - Delete user (admin)
GET    /api/users/doctors/list     - Get all doctors
GET    /api/users/hospitals/list   - Get all hospitals
```

### Doctor APIs
```
POST   /api/doctors                - Create doctor profile
GET    /api/doctors                - Get all doctors
GET    /api/doctors/:id            - Get doctor by ID
PUT    /api/doctors/:id            - Update doctor profile
PUT    /api/doctors/:id/verify     - Verify doctor
POST   /api/doctors/:id/hospitals  - Add hospital affiliation
DELETE /api/doctors/:id/hospitals/:hospitalId - Remove hospital
```

### Hospital APIs
```
POST   /api/hospitals              - Create hospital profile
GET    /api/hospitals              - Get all hospitals
GET    /api/hospitals/:id          - Get hospital by ID
PUT    /api/hospitals/:id          - Update hospital profile
PUT    /api/hospitals/:id/verify   - Verify hospital
```

### Lead APIs
```
POST   /api/leads                  - Create new lead
GET    /api/leads                  - Get all leads (with filters)
GET    /api/leads/statistics       - Get lead statistics
GET    /api/leads/:id              - Get lead by ID
PUT    /api/leads/:id/status       - Update lead status
PUT    /api/leads/:id/assign       - Assign doctor/hospital
PUT    /api/leads/:id/screening    - Update screening notes
POST   /api/leads/:id/notes        - Add note to lead
DELETE /api/leads/:id              - Delete lead (soft delete)
```

### Payment APIs
```
POST   /api/payments/create        - Create payment order
POST   /api/payments/verify        - Verify payment
POST   /api/payments/failure       - Handle payment failure
POST   /api/payments/refund        - Process refund
GET    /api/payments/statistics    - Get payment statistics
GET    /api/payments               - Get all payments
GET    /api/payments/lead/:leadId  - Get payments by lead
GET    /api/payments/:id           - Get payment by ID
```

### OTP APIs
```
POST   /api/otp/generate           - Generate OTP
POST   /api/otp/verify             - Verify OTP
GET    /api/otp/statistics         - Get OTP statistics
GET    /api/otp/lead/:leadId       - Get active OTPs for lead
GET    /api/otp/:id                - Get OTP by ID
POST   /api/otp/:id/resend         - Resend OTP
```

### Surgery APIs
```
POST   /api/surgeries              - Create surgery
GET    /api/surgeries/upcoming     - Get upcoming surgeries
GET    /api/surgeries/statistics   - Get surgery statistics
GET    /api/surgeries              - Get all surgeries
GET    /api/surgeries/:id          - Get surgery by ID
POST   /api/surgeries/:id/start    - Start surgery
POST   /api/surgeries/:id/complete - Complete surgery
POST   /api/surgeries/:id/cancel   - Cancel surgery
POST   /api/surgeries/:id/verify-otp - Verify OTP for surgery
POST   /api/surgeries/:id/notes    - Add note to surgery
```

### Payout APIs
```
POST   /api/payouts                - Create payout
GET    /api/payouts/statistics     - Get payout statistics
GET    /api/payouts                - Get all payouts
GET    /api/payouts/:id            - Get payout by ID
POST   /api/payouts/:id/process    - Process payout
POST   /api/payouts/:id/complete   - Complete payout
POST   /api/payouts/:id/fail       - Mark payout as failed
POST   /api/payouts/:id/notes      - Add note to payout
```

### Follow-up APIs
```
POST   /api/follow-ups             - Create follow-up
GET    /api/follow-ups/pending     - Get pending follow-ups
GET    /api/follow-ups/overdue     - Get overdue follow-ups
GET    /api/follow-ups/statistics  - Get follow-up statistics
GET    /api/follow-ups             - Get all follow-ups
GET    /api/follow-ups/:id         - Get follow-up by ID
POST   /api/follow-ups/:id/schedule - Schedule follow-up
POST   /api/follow-ups/:id/complete - Complete follow-up
POST   /api/follow-ups/:id/missed  - Mark as missed
POST   /api/follow-ups/:id/cancel  - Cancel follow-up
POST   /api/follow-ups/:id/assign  - Assign follow-up
POST   /api/follow-ups/:id/notes   - Add note to follow-up
```

### Dashboard APIs
```
GET    /api/dashboard              - Get dashboard (role-based)
GET    /api/dashboard/admin        - Get admin dashboard
GET    /api/dashboard/doctor       - Get doctor dashboard
GET    /api/dashboard/hospital     - Get hospital dashboard
GET    /api/dashboard/customer-care - Get customer care dashboard
GET    /api/dashboard/marketing-agent - Get marketing agent dashboard
```

## 🔐 Security Features

### Authentication
- JWT-based token authentication
- Token refresh mechanism
- Password hashing with bcrypt
- Session management

### Authorization
- Role-based access control (RBAC)
- Route-level permissions
- Resource-level permissions
- Owner-based access control

### Data Protection
- Input validation and sanitization
- SQL injection prevention (Mongoose)
- XSS protection
- CORS configuration
- Rate limiting (configurable)

### OTP Security
- 6-digit OTP generation
- 10-minute expiry
- Maximum 3 verification attempts
- One-time use only
- Secure storage

### Payment Security
- Razorpay signature verification
- Transaction ID validation
- Duplicate payment prevention
- Secure refund processing

## 📦 Installation & Setup

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (v6 or higher)
- npm or yarn

### Backend Setup

1. **Navigate to backend directory**
```bash
cd backend
```

2. **Install dependencies**
```bash
npm install
```

3. **Create environment file**
```bash
cp .env.example .env
```

4. **Configure environment variables**
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/healthcare_workflow

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# Razorpay Configuration (Test Mode)
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_secret

# WhatsApp API Configuration (Mock)
WHATSAPP_API_URL=https://api.whatsapp.com/send
WHATSAPP_API_KEY=your_whatsapp_api_key

# OTP Configuration
OTP_EXPIRY_MINUTES=10
OTP_LENGTH=6

# File Upload Configuration
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads

# CORS Configuration
CORS_ORIGIN=http://localhost:5173
```

5. **Start the server**
```bash
npm run dev
```

### Frontend Setup

1. **Navigate to frontend directory**
```bash
cd frontend
```

2. **Install dependencies**
```bash
npm install
```

3. **Create environment file**
```bash
cp .env.example .env
```

4. **Configure environment variables**
```env
VITE_API_URL=http://localhost:5000
```

5. **Start the development server**
```bash
npm run dev
```

## 🚀 Deployment

### Backend Deployment

1. **Build for production**
```bash
npm run build
```

2. **Start production server**
```bash
npm start
```

### Frontend Deployment

1. **Build for production**
```bash
npm run build
```

2. **Serve static files**
```bash
npm run preview
```

## 📊 Database Seeding

### Create Admin User
```javascript
// Run this script to create an admin user
import User from './models/User.js';

const createAdmin = async () => {
  const admin = await User.create({
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@healthcare.com',
    phone: '9876543210',
    password: 'admin123',
    role: 'admin',
    isVerified: true,
    isActive: true
  });
  
  console.log('Admin user created:', admin.email);
};

createAdmin();
```

## 🔧 Configuration

### Razorpay Setup
1. Create a Razorpay account at https://razorpay.com
2. Get your test API keys from the dashboard
3. Update `.env` with your keys:
```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
```

### WhatsApp API Setup (Mock)
The system uses a mock WhatsApp API for development. For production:
1. Set up WhatsApp Business API
2. Update `.env` with your credentials:
```env
WHATSAPP_API_URL=https://api.whatsapp.com/send
WHATSAPP_API_KEY=your_api_key
```

### MongoDB Setup
1. Install MongoDB locally or use MongoDB Atlas
2. Update `.env` with your connection string:
```env
MONGODB_URI=mongodb://localhost:27017/healthcare_workflow
# or for Atlas:
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/healthcare_workflow
```

## 📈 Monitoring & Logging

### Activity Logs
All user actions are logged in the `ActivityLog` collection with:
- User information
- Action type
- Description
- Entity references
- Previous/new values
- Timestamps
- IP address and user agent

### Error Logging
Errors are logged to the console with:
- Error message
- Stack trace (in development)
- Request information
- Timestamps

## 🧪 Testing

### API Testing
Use tools like Postman or Insomnia to test the API endpoints.

### Test Credentials
```
Admin:
  Email: admin@healthcare.com
  Password: admin123

Customer Care:
  Email: support@healthcare.com
  Password: support123

Doctor:
  Email: doctor@healthcare.com
  Password: doctor123

Hospital:
  Email: hospital@healthcare.com
  Password: hospital123

Marketing Agent:
  Email: marketing@healthcare.com
  Password: marketing123
```

## 🔄 Workflow Examples

### Complete Patient Journey

1. **Lead Creation**
   - Marketing agent creates lead for patient
   - Status: NEW

2. **Screening**
   - Customer care contacts patient
   - Updates screening notes
   - Status: CONTACTED → SCREENED

3. **Confirmation**
   - Patient confirms treatment
   - Status: CONFIRMED

4. **Payment**
   - Hospital creates payment order
   - Patient pays via Razorpay
   - Status: PAYMENT_PENDING → PAID

5. **OTP Generation**
   - System generates OTP
   - OTP sent to doctor and hospital
   - Status: PAID

6. **Surgery**
   - Doctor verifies OTP
   - Surgery starts
   - Status: SURGERY

7. **Completion**
   - Doctor completes surgery
   - Status: COMPLETED

8. **Follow-up**
   - Customer care schedules follow-up
   - Doctor provides feedback
   - Status: COMPLETED

9. **Payout**
   - Admin processes payout
   - Doctor and hospital receive payment
   - Status: CLOSED

## 🛠️ Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Check if MongoDB is running
   - Verify connection string in `.env`
   - Ensure network access (for Atlas)

2. **JWT Token Error**
   - Verify JWT_SECRET in `.env`
   - Check token expiration
   - Ensure token is sent in Authorization header

3. **Razorpay Payment Error**
   - Verify API keys in `.env`
   - Check Razorpay account status
   - Ensure amount is in paise (multiply by 100)

4. **File Upload Error**
   - Check upload directory permissions
   - Verify file size limits
   - Ensure correct file types

5. **OTP Not Sending**
   - Check WhatsApp API configuration
   - Verify phone number format
   - Check API rate limits

## 📞 Support

For issues and questions:
- Check the documentation
- Review error logs
- Contact system administrator

## 📄 License

This project is licensed under the ISC License.

## 🎯 Future Enhancements

- Real-time notifications (WebSocket)
- Advanced analytics dashboard
- Mobile application
- Video consultation integration
- AI-powered patient matching
- Automated follow-up reminders
- Multi-language support
- Advanced reporting
- Integration with medical devices
- Telemedicine features

---

**Built with ❤️ for Healthcare Management**
