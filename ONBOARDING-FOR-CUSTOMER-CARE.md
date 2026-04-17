# Hospital & Marketing Agent Onboarding by Customer Care

## 🎯 **Current Flow** (Admin Only)
```
Admin → OnboardingManagement → Review → Verify → User login
```

## 🔄 **New Flow** (Customer Care)
```
Customer Care → CustomerCareDashboard → Onboarding form (email/phone/role)
POST /api/auth/register → Temp password generated
notificationService → Email:
  "Welcome Dr. Smith!
   Email: doctor@hospital.com
   Temp Password: Xyz123
   Reset Password: /reset-password?token=abc"
User → Login → Dashboard → Change password
Customer Care → Review users → Approve/Activate
```

## 📋 **Implementation Steps**

### 1. **Backend** 
```
**auth.routes.js:** POST /register authorize('customer_care', 'admin')
**auth.controller.js register():**
 - Generate temp password
 - Send welcome email via notificationService.js
 - User.isVerified = false (pending review)
**User model:** isActive default false (customer care activates)

### 2. **Frontend CustomerCareDashboard.jsx**
```
**Section:** "Onboard New Users"
Form: Name, Email, Phone, Role (doctor/hospital/marketing_agent)
Submit → POST /api/auth/register
Pending users list → Activate button
```

### 3. **Email Template** (notificationService.js)
```
Subject: Welcome to Healthcare Workflow!
Template: HTML email with login creds + reset link
```

### 4. **Demo**
```
Customer Care login → Onboard doctor → Email sent
Demo doctor gets creds → Login → Availability form ✅
```

**Customer Care becomes onboarding gatekeeper!**

**Proceed with implementation?**
