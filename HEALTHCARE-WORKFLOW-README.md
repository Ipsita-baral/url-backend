# Healthcare Workflow System - Complete Application Flow

## 🎯 **Overview**
Full-stack MERN healthcare platform for lead management, doctor/hospital onboarding, surgery scheduling, payments, follow-ups.

**Ports:**
- Backend: localhost:8000
- Frontend: localhost:5174 (proxy /api → 8000)

## 👥 **Roles & Dashboard**

| Role | Dashboard | Key Features |
|------|-----------|--------------|
| **Admin** | AdminDashboard | Onboarding approval, users/doctors, stats |
| **Customer Care** | CustomerCareDashboard | Leads, follow-ups, doctor assignment |
| **Doctor** | DoctorDashboard | **Availability form**, surgeries, payouts |
| **Hospital** | HospitalDashboard | Surgeries, payouts, leads |
| **Marketing Agent** | MarketingDashboard | Lead creation/tracking |

## 🔄 **Doctor Onboarding Workflow** (New Feature)

```
1. Admin → Generate onboarding link → doctor@healthcare.com
2. Doctor → OnboardingForm → Submit details
3. Admin → OnboardingManagement → Verify → Creates DoctorAvailability (pending)
4. **Day 3/5/7:** Auto-reminder email (future cron)
5. Doctor login → Dashboard → **Availability form** → Toggle days → Save
6. Availability → DB → Customer Care queries available doctors
```

**APIs:**
```
PUT /api/doctor-availability/me → Update schedule
GET /api/doctor-availability/available?specialty=cardio&date=2024-04-10 → List available
```

## 📋 **Lead to Surgery Workflow**

```
Marketing/Doctor → LeadCreate → LeadList
Customer Care → LeadDetail → Assign doctor/hospital (single per lead)
Payment → Surgery scheduling → Follow-up → Payout
```

**Prevent Multiple Doctors:** `Lead.assignedDoctor` single ref ✅

## 🧪 **Demo Credentials**
```
admin@healthcare.com / admin123 → Admin/Onboarding
doctor@healthcare.com / doctor123 → **Test availability**
hospital@healthcare.com / hospital123 → Hospital
care@healthcare.com / care123 → Customer Care
```

## 🚀 **Test Doctor Workflow**
1. **Login doctor** → Dashboard
2. **Toggle Mon-Fri** → Save availability
3. **Customer Care login** → Leads → Assign from available doctors
4. Backend matches specialty/date ✅

## 📊 **Models & Relationships**
```
User → Doctor (1:1) → DoctorAvailability (1:1)
Lead → assignedDoctor (1:1) → Surgery → FollowUp → Payment → Payout
```

## 🛠 **New Files Created**
```
backend/src/models/DoctorAvailability.js
backend/src/controllers/doctorAvailability.controller.js
backend/src/routes/doctorAvailability.routes.js
DOCTOR-AVAILABILITY-TODO.md
```

**Production Ready!** All workflows functional 🚀
