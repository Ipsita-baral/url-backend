# Healthcare Workflow System API Documentation

## Overview

This API documentation covers the complete Healthcare Workflow Management System, providing endpoints for authentication, user management, healthcare provider operations, patient care workflows, financial processing, and utility functions.

## Base URL
```
https://api.healthcare-workflow.com/api
```

## Authentication
All APIs (except public endpoints) require JWT token authentication. Include the token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

## User Roles
- `admin`: System administrator with full access
- `doctor`: Medical practitioner
- `hospital`: Healthcare facility
- `customer_care`: Patient care coordinator
- `marketing_agent`: Lead generation specialist
- `accountant`: Financial operations

---

## Authentication APIs (`/auth`)

### Public Endpoints

#### POST `/auth/login`
Authenticate user and return JWT token.
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

#### POST `/auth/refresh-token`
Refresh expired JWT token.
```json
{
  "refreshToken": "refresh_token_here"
}
```

### Protected Endpoints

#### GET `/auth/profile`
Get current user profile information.

#### PUT `/auth/profile`
Update user profile.
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890"
}
```

#### PUT `/auth/change-password`
Change user password.
```json
{
  "currentPassword": "oldpass",
  "newPassword": "newpass123"
}
```

#### POST `/auth/logout`
Logout user and invalidate token.

### Admin Endpoints

#### POST `/auth/register`
Create new user account (Admin only).
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "user@example.com",
  "password": "password123",
  "role": "doctor"
}
```

---

## User Management APIs (`/users`)

### GET `/users`
List all users with pagination and filters (Admin only).
**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)
- `role`: Filter by role
- `search`: Search by name/email

### GET `/users/:id`
Get detailed user information (Admin only).

### PUT `/users/:id`
Update user details (Admin only).
```json
{
  "firstName": "John",
  "lastName": "Updated",
  "phone": "+1234567890",
  "role": "doctor",
  "isActive": true,
  "isVerified": true
}
```

### DELETE `/users/:id`
Soft delete user (Admin only).

### GET `/users/doctors/list`
List verified doctors with filtering.
**Query Parameters:**
- `page`, `limit`, `specialization`, `search`

### GET `/users/hospitals/list`
List verified hospitals with filtering.
**Query Parameters:**
- `page`, `limit`, `city`, `state`, `specialty`, `search`

---

## Doctor APIs (`/doctors`)

### POST `/doctors`
Create doctor profile (Admin/Customer Care only).
```json
{
  "userId": "user_id",
  "specialization": "Cardiology",
  "qualification": "MBBS, MD",
  "experience": 5,
  "consultationFee": 1000,
  "availableDays": ["monday", "wednesday"],
  "availableTimeSlots": ["09:00-11:00"],
  "bio": "Experienced cardiologist",
  "languages": ["English", "Hindi"]
}
```

### GET `/doctors`
List doctors with pagination and filters.

### GET `/doctors/:id`
Get doctor profile with hospital affiliations.

### PUT `/doctors/:id`
Update doctor profile (Owner or Admin).

### PUT `/doctors/:id/verify`
Verify/reject doctor profile (Admin/Customer Care).
```json
{
  "status": "verified",
  "rejectionReason": "Optional reason"
}
```

### POST `/doctors/:id/hospitals`
Add hospital affiliation.
```json
{
  "hospitalId": "hospital_id",
  "isPrimary": true
}
```

### DELETE `/doctors/:id/hospitals/:hospitalId`
Remove hospital affiliation.

---

## Doctor Availability APIs (`/doctor-availability`)

### GET `/doctor-availability/me`
Get current doctor's availability schedule.

### PUT `/doctor-availability/me`
Update doctor's availability.
```json
{
  "availableDays": ["monday", "tuesday"],
  "availableTimeSlots": ["09:00-12:00", "14:00-17:00"]
}
```

### GET `/doctor-availability/available`
Find available doctors by specialty/date (Admin/Customer Care).

### GET `/doctor-availability/:id`
View any doctor's availability (Admin).

### PUT `/doctor-availability/:id`
Update any doctor's availability (Admin).

---

## Hospital APIs (`/hospitals`)

### POST `/hospitals`
Create hospital profile (Admin/Customer Care only).
```json
{
  "userId": "user_id",
  "hospitalName": "City Hospital",
  "registrationNumber": "HOSP123",
  "hospitalType": "Private",
  "address": {
    "street": "123 Main St",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001"
  },
  "contactPerson": "Dr. Smith",
  "bedCount": 100,
  "icuCount": 20,
  "operationTheaters": 5,
  "specialties": ["Cardiology", "Neurology"],
  "facilities": ["CT Scan", "MRI"],
  "insuranceAccepted": ["ABC Insurance"],
  "website": "https://cityhospital.com",
  "description": "Leading healthcare facility"
}
```

### GET `/hospitals`
List hospitals with pagination and filters.

### GET `/hospitals/:id`
Get hospital profile with associated doctors.

### PUT `/hospitals/:id`
Update hospital profile (Owner or Admin).

### PUT `/hospitals/:id/verify`
Verify/reject hospital profile (Admin/Customer Care).
```json
{
  "status": "verified",
  "rejectionReason": "Optional reason"
}
```

---

## Lead Management APIs (`/leads`)

### POST `/leads`
Create new patient lead.
```json
{
  "patientName": "John Doe",
  "phone": "+1234567890",
  "disease": "Heart Surgery",
  "source": "marketing_agent",
  "urgency": "high",
  "additionalNotes": "Patient needs immediate attention"
}
```

### GET `/leads`
List leads with pagination and filters.

### GET `/leads/:id`
Get lead details.

### PUT `/leads/:id/status`
Update lead status (Admin/Customer Care).
```json
{
  "status": "qualified",
  "reason": "Patient meets criteria"
}
```

### PUT `/leads/:id/assign`
Assign doctor and hospital to lead (Admin/Customer Care).
```json
{
  "doctorId": "doctor_id",
  "hospitalId": "hospital_id"
}
```

### PUT `/leads/:id/screening`
Update screening notes (Admin/Customer Care).
```json
{
  "screeningNotes": "Patient screened and approved"
}
```

### POST `/leads/:id/notes`
Add notes to lead.
```json
{
  "note": "Follow-up required",
  "noteType": "internal"
}
```

### DELETE `/leads/:id`
Soft delete lead (Admin only).

### GET `/leads/statistics`
Lead statistics (Admin/Customer Care).

---

## Payment APIs (`/payments`)

### POST `/payments/create`
Create payment order (Hospital/Admin).
```json
{
  "leadId": "lead_id",
  "amount": 50000,
  "currency": "INR",
  "paymentMethod": "card"
}
```

### POST `/payments/verify`
Verify payment completion.

### POST `/payments/failure`
Handle payment failures.

### POST `/payments/refund`
Process refunds (Admin only).
```json
{
  "paymentId": "payment_id",
  "amount": 10000,
  "reason": "Patient cancelled"
}
```

### GET `/payments/statistics`
Payment statistics (Admin).

### GET `/payments`
List all payments with pagination (Admin).

### GET `/payments/lead/:leadId`
Get payments for specific lead.

### GET `/payments/:id`
Get payment details.

---

## OTP APIs (`/otp`)

### POST `/otp/generate`
Generate OTP for lead verification (Admin/Customer Care).
```json
{
  "leadId": "lead_id",
  "purpose": "surgery_verification"
}
```

### POST `/otp/verify`
Verify OTP code.
```json
{
  "otpId": "otp_id",
  "code": "123456"
}
```

### GET `/otp/statistics`
OTP usage statistics (Admin).

### GET `/otp/lead/:leadId`
Get active OTPs for lead.

### GET `/otp/:id`
Get OTP details.

### POST `/otp/:id/resend`
Resend OTP (Admin/Customer Care).

---

## Surgery APIs (`/surgeries`)

### POST `/surgeries`
Create surgery record (Admin/Customer Care).
```json
{
  "leadId": "lead_id",
  "doctorId": "doctor_id",
  "hospitalId": "hospital_id",
  "surgeryType": "Heart Bypass",
  "scheduledDate": "2024-01-15T10:00:00Z",
  "estimatedDuration": 180,
  "priority": "high"
}
```

### GET `/surgeries/upcoming`
Get upcoming surgeries.

### GET `/surgeries/statistics`
Surgery statistics (Admin).

### GET `/surgeries`
List surgeries with pagination.

### GET `/surgeries/:id`
Get surgery details.

### POST `/surgeries/:id/start`
Mark surgery as started (Doctor).

### POST `/surgeries/:id/complete`
Mark surgery as completed (Doctor).

### POST `/surgeries/:id/cancel`
Cancel surgery (Admin/Customer Care).

### POST `/surgeries/:id/verify-otp`
Verify OTP before surgery (Doctor).

### POST `/surgeries/:id/notes`
Add surgery notes.
```json
{
  "note": "Surgery completed successfully",
  "noteType": "surgical"
}
```

---

## Payout APIs (`/payouts`)

### POST `/payouts`
Create payout request (Admin).
```json
{
  "doctorId": "doctor_id",
  "hospitalId": "hospital_id",
  "surgeryId": "surgery_id",
  "amount": 25000,
  "description": "Surgery fee payout"
}
```

### GET `/payouts/statistics`
Payout statistics (Admin).

### GET `/payouts`
List payouts with pagination.

### GET `/payouts/:id`
Get payout details.

### POST `/payouts/:id/process`
Process payout (Accountant/Admin).

### POST `/payouts/:id/complete`
Mark payout as completed (Accountant/Admin).

### POST `/payouts/:id/fail`
Mark payout as failed (Accountant/Admin).

### POST `/payouts/:id/notes`
Add payout notes.
```json
{
  "note": "Payout processed via bank transfer",
  "noteType": "financial"
}
```

---

## Follow-up APIs (`/follow-ups`)

### POST `/follow-ups`
Create follow-up record (Admin/Customer Care).
```json
{
  "leadId": "lead_id",
  "followUpType": "post_surgery",
  "scheduledDate": "2024-01-20T10:00:00Z",
  "notes": "Check wound healing"
}
```

### GET `/follow-ups/pending`
Get pending follow-ups.

### GET `/follow-ups/overdue`
Get overdue follow-ups.

### GET `/follow-ups/statistics`
Follow-up statistics (Admin).

### GET `/follow-ups`
List follow-ups with pagination.

### GET `/follow-ups/:id`
Get follow-up details.

### POST `/follow-ups/:id/schedule`
Schedule follow-up (Customer Care).

### POST `/follow-ups/:id/complete`
Mark follow-up as completed (Customer Care).

### POST `/follow-ups/:id/missed`
Mark follow-up as missed (Customer Care).

### POST `/follow-ups/:id/cancel`
Cancel follow-up (Admin/Customer Care).

### POST `/follow-ups/:id/assign`
Assign follow-up to customer care (Admin).

### POST `/follow-ups/:id/notes`
Add follow-up notes.
```json
{
  "note": "Patient recovering well",
  "noteType": "medical"
}
```

---

## Dashboard APIs (`/dashboard`)

### GET `/dashboard`
Get dashboard data based on user role.

### GET `/dashboard/admin`
Admin dashboard with system overview.

### GET `/dashboard/doctor`
Doctor dashboard with personal metrics.

### GET `/dashboard/hospital`
Hospital dashboard with facility metrics.

### GET `/dashboard/customer-care`
Customer care dashboard with lead/follow-up data.

### GET `/dashboard/marketing-agent`
Marketing dashboard with lead generation metrics.

---

## Utility APIs

### Seed APIs (`/seed`)

#### POST `/seed/demo`
Seed demo data for testing.

#### GET `/seed/credentials`
Get demo user credentials.

### Onboarding APIs (`/onboarding`)

#### POST `/onboarding/submit`
Submit onboarding form (Public).

#### GET `/onboarding/token/:token`
Get onboarding data by token (Public).

#### GET `/onboarding/pending`
List pending onboardings (Admin).

#### POST `/onboarding/verify/:userId`
Verify user onboarding (Admin).

#### POST `/onboarding/generate-link`
Generate onboarding link (Admin).

#### POST `/onboarding/resend-credentials/:userId`
Resend login credentials (Admin).

### Front Page APIs (`/frontPage`)

#### POST `/frontPage/front-page`
Create front page content (Admin).

#### GET `/frontPage/getFront-pageData`
Get front page content.

#### PATCH `/frontPage/updateFront-pageData/:id`
Update front page content (Admin).

### Enquiry APIs (`/enquiry`)

#### POST `/enquiry/demo`
Submit enquiry form.

#### PATCH `/enquiry/status/:enquiryId`
Update enquiry status.

---

## Error Handling

All APIs return standardized error responses:
```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

## Success Response Format

```json
{
  "success": true,
  "data": { /* Response data */ },
  "message": "Optional success message"
}
```

## Pagination Response

```json
{
  "success": true,
  "data": {
    "items": [/* Array of items */],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 100,
      "pages": 10
    }
  }
}
```

## Rate Limiting

- API requests are rate limited by IP and user
- Standard limits: 1000 requests per hour for authenticated users
- Admin endpoints: 5000 requests per hour

## Versioning

Current API version: v1.0.0

All endpoints are prefixed with `/api/` and may include version prefixes in future updates.</content>
<filePath>API-DOCUMENTATION.md