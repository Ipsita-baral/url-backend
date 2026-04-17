# Full Application Flow Analysis - Step by Step

## 🎯 **Architecture Overview**
```
Frontend (Vite/React + Tailwind) → Proxy /api → Backend (Express + MongoDB)
Roles: Admin, CustomerCare, Doctor, Hospital, MarketingAgent
Models: User, Doctor, Hospital, Lead, Surgery, FollowUp, Payment, Payout, DoctorAvailability (NEW)
```

## 1. **Authentication Flow**
```
Frontend Login.jsx → AuthContext.jsx → api.post('/api/auth/login')
Auth.middleware → JWT → role-based dashboards
Demo: doctor@healthcare.com/doctor123
```

## 2. **Doctor Onboarding Flow** (Customer Care Initiated)
```
Customer Care → OnboardingManagement → Generate form link
Doctor → OnboardingForm → Submit details
Customer Care → Review/Verify → notificationService → Email creds + reset link
Doctor → Login → Change password → Dashboard → Availability form
```

## 3. **Lead Creation → Surgery Workflow**
```
Marketing → LeadCreate → patientName/disease/source
Customer Care → LeadList → Assign doctor/hospital (single via assignedDoctor ref)
Payment → SurgeryList → Schedule → FollowUp → Payout
Status: new → contacted → screened → confirmed → surgery → completed
```

## 4. **Doctor Availability Workflow** (NEW FEATURE)
```
Onboarding verify → Creates DoctorAvailability (isComplete: false)
**Day 3/5/7:** Future cron emails
Doctor Dashboard → Weekly checkboxes → PUT /api/doctor-availability/me
Customer Care → GET /api/doctor-availability/available?specialty=&date=
```

## 5. **Role-Specific Flows**
| Role | Key Actions |
|------|-------------|
| Admin | User/Doctor/Hospital list, onboarding approve |
| Customer Care | Leads → Assign doctors, follow-ups |
| Doctor | **Availability form**, surgeries, payouts |
| Hospital | Surgeries, payouts |
| Marketing | Lead create/track |

## 6. **Payment & Payout Flow**
```
Lead confirmed → PaymentList → Razorpay → Surgery → FollowUp → PayoutList → Bank/UPI
```

## 7. **Key Technical Features**
```
- Role-based auth (JWT + middleware)
- Vite proxy CORS fix ✅
- DoctorAvailability single doctor per lead ✅
- Seeding (npm run seed)
- Docker ready
```

## 8. **API Endpoints Tree**
```
Auth: /api/auth/login/register/profile
Leads: /api/leads (CRUD + status/assign)
Doctors: /api/doctors + /api/doctor-availability/me|available**
Onboarding: /api/onboarding/verify
Payments/Surgeries/Payouts/FollowUps...
```

## 9. **Demo Test Flow**
```
1. admin@healthcare.com/admin123 → Verify doctor
2. doctor@healthcare.com/doctor123 → Dashboard → Availability ON Mon-Fri
3. care@healthcare.com/care123 → Leads → Assign available doctor
4. Lead → Payment → Surgery → Done ✅
```

**Production Ready - All Flows Documented!**
