import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './Components/ProtectedRoute';
import RoleGuard from './Components/RoleGuard';
import Layout from './Components/Layout';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ResetPassword from './pages/auth/ResetPassword';
import OnboardingForm from './pages/onboarding/OnboardingForm';
import OnboardingGenerator from './pages/onboarding/OnboardingGenerator';
import OnboardingReview from './pages/onboarding/OnboardingReview';

// Dashboard Pages
import AdminDashboard from './pages/dashboard/AdminDashboard';
import DoctorDashboard from './pages/dashboard/DoctorDashboard';
import HospitalDashboard from './pages/dashboard/HospitalDashboard';
import CustomerCareDashboard from './pages/dashboard/CustomerCareDashboard';
import MarketingAgentDashboard from './pages/dashboard/MarketingAgentDashboard';
import AccountantDashboard from './pages/dashboard/AccountantDashboard';

// Lead Pages
import LeadList from './pages/leads/LeadList';
import LeadCreate from './pages/leads/LeadCreate';
import LeadRegistrationCC from './pages/leads/LeadRegistrationCC';
import LeadDetail from './pages/leads/LeadDetail';
import ClinicalSubmission from './pages/public/ClinicalSubmission';
import HospitalClinicalSubmission from './pages/public/HospitalClinicalSubmission';
import DoctorReview from './pages/public/DoctorReview';

// Surgery Pages
import SurgeryList from './pages/surgeries/SurgeryList';
import SurgeryDetail from './pages/surgeries/SurgeryDetail';
import SurgeryCaseDashboard from './pages/surgeries/SurgeryCaseDashboard';

// Payment Pages
import PaymentList from './pages/payments/PaymentList';
import PaymentDetail from './pages/payments/PaymentDetail';

// Follow-up Pages
import FollowUpList from './pages/followups/FollowUpList';
import FollowUpDetail from './pages/followups/FollowUpDetail';

// Payout Pages
import PayoutList from './pages/payouts/PayoutList';
import PayoutDetail from './pages/payouts/PayoutDetail';
import AccountantPayoutDashboard from './pages/payouts/AccountantPayoutDashboard';

// User Management Pages
import UserList from './pages/users/UserList';
import UserDetail from './pages/users/UserDetail';

// Doctor Pages
import DoctorList from './pages/doctors/DoctorList';
import DoctorDetail from './pages/doctors/DoctorDetail';

// Hospital Pages
import HospitalList from './pages/hospitals/HospitalList';
import HospitalDetail from './pages/hospitals/HospitalDetail';

// OTP Pages
import OTPList from './pages/otp/OTPList';
import OTPDetail from './pages/otp/OTPDetail';
import OTPGenerate from './pages/otp/OTPGenerate';

// Doctor Availability Pages
import DoctorAvailability from './pages/doctorAvailability/DoctorAvailability';

// Enquiry Pages
import EnquiryForm from './pages/enquiry/EnquiryForm';

// Profile Page
import Profile from './pages/Profile';

// Admin Pages
import OnboardingManagement from './pages/admin/OnboardingManagement';

// NotFound Page
import NotFound from './pages/NotFound';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#363636',
              color: '#fff',
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: '#22c55e',
                secondary: '#fff',
              },
            },
            error: {
              duration: 5000,
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/onboarding-form/:token" element={<OnboardingForm />} />
          <Route path="/onboarding/:role/:token" element={<OnboardingForm />} />
          <Route path="/contact" element={<EnquiryForm />} />
          <Route path="/submit-reports/:id" element={<ClinicalSubmission />} />
          <Route path="/hospital-submit-reports/:id" element={<HospitalClinicalSubmission />} />
          <Route path="/clinical-intake/:id" element={<ClinicalSubmission />} />
          <Route path="/public/doctor-review/:token" element={<DoctorReview />} />

          {/* Protected Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            {/* Dashboard Routes */}
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardRouter />} />

            {/* Lead Routes */}
            <Route path="leads" element={<LeadList />} />
            <Route path="leads/create" element={<LeadCreate />} />
            <Route path="leads/register-cc/:id?" element={<LeadRegistrationCC />} />
            <Route path="leads/:id" element={<LeadDetail />} />

            {/* Surgery Routes */}
            <Route path="surgeries" element={<SurgeryList />} />
            <Route path="surgeries/test-ui" element={<SurgeryCaseDashboard />} />
            <Route path="surgeries/:id" element={<SurgeryDetail />} />

            {/* Payment Routes (Admin & Accountant) */}
            <Route path="payments" element={
              <RoleGuard allowedRoles={['admin', 'accountant', 'customer_care']}>
                <PaymentList />
              </RoleGuard>
            } />
            <Route path="payments/:id" element={
              <RoleGuard allowedRoles={['admin', 'accountant', 'customer_care']}>
                <PaymentDetail />
              </RoleGuard>
            } />

            {/* Follow-up Routes */}
            <Route path="follow-ups" element={<FollowUpList />} />
            <Route path="follow-ups/:id" element={<FollowUpDetail />} />

            {/* Payout Routes (Admin & Accountant) */}
            <Route path="payouts/action-center" element={
              <RoleGuard allowedRoles={['admin', 'accountant']}>
                <AccountantPayoutDashboard />
              </RoleGuard>
            } />
            <Route path="payouts" element={
              <RoleGuard allowedRoles={['admin', 'accountant']}>
                <PayoutList />
              </RoleGuard>
            } />
            <Route path="payouts/:id" element={
              <RoleGuard allowedRoles={['admin', 'accountant']}>
                <PayoutDetail />
              </RoleGuard>
            } />

            {/* User Management Routes (Admin Only) */}
            <Route path="users" element={
              <RoleGuard allowedRoles={['admin', 'customer_care']}>
                <UserList />
              </RoleGuard>
            } />
            <Route path="users/:id" element={
              <RoleGuard allowedRoles={['admin', 'customer_care']}>
                <UserDetail />
              </RoleGuard>
            } />

            {/* Doctor Routes */}
            <Route path="doctors" element={<DoctorList />} />
            <Route path="doctors/:id" element={<DoctorDetail />} />

            {/* Hospital Routes */}
            <Route path="hospitals" element={<HospitalList />} />
            <Route path="hospitals/:id" element={<HospitalDetail />} />

            {/* OTP Routes */}
            <Route path="otp" element={<OTPList />} />
            <Route path="otp/generate" element={<OTPGenerate />} />
            <Route path="otp/:id" element={<OTPDetail />} />

            {/* Doctor Availability Routes */}
            <Route path="doctor-availability" element={<DoctorAvailability />} />

            {/* Profile Route */}
            <Route path="profile" element={<Profile />} />

            {/* Admin Routes */}
            <Route path="register" element={
              <RoleGuard allowedRoles={['admin']}>
                <Register />
              </RoleGuard>
            } />
            <Route path="onboarding" element={
              <RoleGuard allowedRoles={['admin', 'customer_care']}>
                <OnboardingReview />
              </RoleGuard>
            } />
            <Route path="onboarding/generate" element={
              <RoleGuard allowedRoles={['admin', 'customer_care']}>
                <OnboardingGenerator />
              </RoleGuard>
            } />
          </Route>

          {/* 404 Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

// Dashboard Router Component
function DashboardRouter() {
  const { user } = useAuth();

  switch (user?.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'doctor':
      return <DoctorDashboard />;
    case 'hospital':
      return <HospitalDashboard />;
    case 'customer_care':
      return <CustomerCareDashboard />;
    case 'marketing_agent':
      return <MarketingAgentDashboard />;
    case 'accountant':
      return <AccountantDashboard />;
    default:
      return <Navigate to="/login" replace />;
  }
}

export default App;
