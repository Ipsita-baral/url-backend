# Database Schema Documentation

## Overview

This document describes the complete database structure for the Medical Surgery Management Platform. The application uses MongoDB with Mongoose ODM for data persistence.

## Database Architecture

- **Technology**: MongoDB (NoSQL Document Database)
- **ODM**: Mongoose
- **Environment**: Node.js Backend
- **Authentication**: JWT with role-based access control

## Core Collections

### 1. Users Collection
**Purpose**: Stores all user accounts (admin, doctors, hospitals, staff, etc.)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| firstName | String | Yes | User's first name (max 50 chars) |
| lastName | String | Yes | User's last name (max 50 chars) |
| email | String | Yes | Unique email address (lowercase) |
| phone | String | Yes | 10-digit phone number |
| password | String | Yes | Hashed password |
| role | String | Yes | User role: admin, customer_care, doctor, hospital, marketing_agent, accountant |
| isActive | Boolean | No | Account active status (default: true) |
| isVerified | Boolean | No | Email verification status (default: false) |
| avatar | String | No | Profile picture URL |
| address | Object | No | Complete address information |
| lastLogin | Date | No | Last login timestamp |
| createdAt | Date | Auto | Account creation timestamp |
| updatedAt | Date | Auto | Last update timestamp |

**Indexes**: email (unique), role, phone

---

### 2. Doctors Collection
**Purpose**: Extended profile for doctor users

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| user | ObjectId | Yes | Reference to Users collection (unique) |
| specialization | String | Yes | Doctor's medical specialty |
| qualification | String | Yes | Medical qualifications |
| experience | Number | Yes | Years of experience |
| registrationNumber | String | Yes | Medical council registration number |
| hospitals | Array | No | Affiliated hospitals with primary status |
| consultationFee | Number | Yes | Fee per consultation |
| availableDays | Array | No | Working days of the week |
| availableTimeSlots | Array | No | Time slots for each day |
| documents | Array | No | Uploaded certificates and documents |
| verificationStatus | String | No | pending, verified, rejected |
| totalSurgeries | Number | No | Completed surgeries count |
| totalEarnings | Number | No | Total earnings from surgeries |
| rating | Number | No | Average patient rating (0-5) |
| bio | String | No | Doctor's biography |
| isActive | Boolean | No | Profile active status |

**Relationships**: Belongs to User, Affiliated with Hospitals

---

### 3. Hospitals Collection
**Purpose**: Extended profile for hospital users

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| user | ObjectId | Yes | Reference to Users collection (unique) |
| hospitalName | String | Yes | Official hospital name |
| registrationNumber | String | Yes | Hospital registration number |
| hospitalType | String | Yes | government, private, trust, charitable |
| address | Object | Yes | Complete hospital address |
| contactPerson | Object | Yes | Primary contact information |
| bedCount | Number | No | Total bed capacity |
| icuCount | Number | No | ICU bed count |
| operationTheaters | Number | No | Number of OT rooms |
| specialties | Array | No | Medical specialties offered |
| documents | Array | No | Registration and license documents |
| verificationStatus | String | No | pending, verified, rejected |
| bankDetails | Object | No | Bank account for payouts |
| totalSurgeries | Number | No | Surgeries performed |
| totalRevenue | Number | No | Total revenue generated |
| totalPatients | Number | No | Total patients served |
| facilities | Array | No | Available facilities |
| website | String | No | Hospital website URL |

**Relationships**: Belongs to User, Affiliated Doctors

---

### 4. Leads Collection
**Purpose**: Patient inquiries and surgery requests

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| patientName | String | Yes | Patient's full name |
| patientPhone | String | Yes | Patient's phone number |
| patientEmail | String | No | Patient's email address |
| patientAge | Number | No | Patient's age |
| patientGender | String | No | male, female, other |
| disease | String | Yes | Medical condition/requirement |
| description | String | No | Detailed description |
| medicalHistory | String | No | Patient's medical history |
| preferredLocation | Object | No | Preferred city/state |
| source | String | Yes | Lead source: doctor, hospital, website, etc. |
| createdBy | ObjectId | Yes | User who created the lead |
| assignedDoctor | ObjectId | No | Assigned doctor |
| assignedHospital | ObjectId | No | Assigned hospital |
| status | String | No | new, contacted, screened, confirmed, paid, surgery, completed |
| estimatedCost | Number | No | Estimated surgery cost |
| actualCost | Number | No | Actual surgery cost |
| priority | String | No | low, medium, high, urgent |
| notes | Array | No | Internal notes and comments |
| documents | Array | No | Medical reports and documents |

**Status Flow**: new → contacted → screened → confirmed → payment_pending → paid → surgery → completed

---

### 5. Surgeries Collection
**Purpose**: Surgery appointments and procedures

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| lead | ObjectId | Yes | Reference to Leads collection (unique) |
| doctor | ObjectId | Yes | Assigned doctor |
| hospital | ObjectId | Yes | Assigned hospital |
| surgeryType | String | Yes | Type of surgery |
| surgeryName | String | Yes | Specific surgery procedure |
| description | String | No | Surgery description |
| scheduledDate | Date | Yes | Surgery date |
| scheduledTime | String | Yes | Surgery time |
| estimatedDuration | Number | No | Expected duration in minutes |
| location | Object | No | OT location details |
| status | String | No | scheduled, in_progress, completed, cancelled |
| otpVerified | Boolean | No | OTP verification status |
| startTime | Date | No | Actual start time |
| endTime | Date | No | Actual end time |
| actualDuration | Number | No | Actual duration in minutes |
| medicalTeam | Array | No | Surgery team members |
| preOperativeNotes | String | No | Pre-surgery notes |
| postOperativeNotes | String | No | Post-surgery notes |
| complications | String | No | Any complications |
| outcome | String | No | successful, partially_successful, unsuccessful |
| surgeryCost | Number | No | Final surgery cost |
| documents | Array | No | Surgery-related documents |

**OTP Verification**: Required before starting surgery for security

---

### 6. Payments Collection
**Purpose**: Payment transactions for surgeries

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| lead | ObjectId | Yes | Reference to Leads collection |
| amount | Number | Yes | Payment amount |
| currency | String | No | INR, USD (default: INR) |
| razorpayOrderId | String | No | Razorpay order ID |
| razorpayPaymentId | String | No | Razorpay payment ID |
| status | String | No | pending, processing, completed, failed |
| paymentMethod | String | No | card, netbanking, upi, wallet |
| paidBy | ObjectId | Yes | User who made the payment |
| paidByRole | String | Yes | hospital, doctor, patient |
| paymentLink | String | No | Payment link URL |
| transactionId | String | No | Bank transaction ID |
| refundId | String | No | Refund transaction ID |
| refundAmount | Number | No | Refund amount |
| refundReason | String | No | Reason for refund |
| isVerified | Boolean | No | Payment verification status |

**Payment Flow**: pending → processing → completed/failed

---

### 7. FollowUps Collection
**Purpose**: Post-surgery patient follow-ups

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| lead | ObjectId | Yes | Reference to Leads collection |
| surgery | ObjectId | Yes | Reference to Surgeries collection |
| doctor | ObjectId | Yes | Follow-up doctor |
| patientName | String | Yes | Patient's name |
| patientPhone | String | Yes | Patient's phone |
| followUpNumber | Number | Yes | Follow-up sequence number |
| scheduledDate | Date | Yes | Follow-up date |
| scheduledTime | String | Yes | Follow-up time |
| status | String | No | pending, scheduled, completed, missed |
| followUpType | String | No | phone_call, video_call, in_person |
| assignedTo | ObjectId | No | Customer care staff assigned |
| feedback | String | No | Patient feedback |
| patientCondition | String | No | excellent, good, fair, poor, critical |
| complications | String | No | Any complications observed |
| recommendations | String | No | Doctor's recommendations |
| nextFollowUpDate | Date | No | Next follow-up date |
| completedAt | Date | No | Completion timestamp |
| notes | Array | No | Follow-up notes |

**Follow-up Types**: Phone calls, video calls, in-person visits

---

### 8. Payouts Collection
**Purpose**: Payments to doctors and hospitals

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| lead | ObjectId | Yes | Reference to Leads collection |
| doctor | ObjectId | Yes | Doctor to be paid |
| hospital | ObjectId | Yes | Hospital to be paid |
| amount | Number | Yes | Total payout amount |
| payoutType | String | Yes | doctor, hospital, both |
| doctorShare | Object | No | Doctor's share amount/percentage |
| hospitalShare | Object | No | Hospital's share amount/percentage |
| status | String | No | pending, processing, completed, failed |
| transactionId | String | No | Bank transaction ID |
| transactionMode | String | No | bank_transfer, upi, cheque, cash |
| doctorBankDetails | Object | No | Doctor's bank account |
| hospitalBankDetails | Object | No | Hospital's bank account |
| processedBy | ObjectId | No | Admin who processed payout |
| isVerified | Boolean | No | Payout verification status |

**Revenue Sharing**: Configurable percentage split between doctor and hospital

---

### 9. OTP Collection
**Purpose**: One-time passwords for verification

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| lead | ObjectId | Yes | Reference to Leads collection |
| code | String | Yes | 6-digit OTP code |
| recipientType | String | Yes | doctor or hospital |
| recipientId | ObjectId | Yes | Doctor or hospital user ID |
| recipientPhone | String | Yes | Phone number to send OTP |
| status | String | No | pending, verified, expired |
| expiresAt | Date | Yes | OTP expiry timestamp |
| verifiedAt | Date | No | Verification timestamp |
| attempts | Number | No | Failed attempts count (max 3) |
| purpose | String | No | surgery_verification, payment_confirmation |

**Security**: TTL index automatically deletes expired OTPs

---

### 10. ActivityLogs Collection
**Purpose**: Audit trail for all system activities

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| user | ObjectId | Yes | User who performed the action |
| action | String | Yes | Action type (user_registered, surgery_created, etc.) |
| description | String | Yes | Human-readable description |
| entityType | String | Yes | Type of entity affected |
| entityId | ObjectId | Yes | ID of affected entity |
| previousValue | Mixed | No | Old value (for updates) |
| newValue | Mixed | No | New value (for updates) |
| status | String | No | success, failed, pending |
| ipAddress | String | No | User's IP address |
| userAgent | String | No | Browser/device info |

**Audit Trail**: Complete activity logging for compliance

---

### 11. Enquiries Collection
**Purpose**: General customer inquiries

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| name | String | Yes | Customer name |
| email | String | Yes | Customer email |
| message | String | Yes | Inquiry message |
| phoneNumber | String | Yes | Customer phone |
| companyName | String | No | Company name |
| status | String | No | pending, in_process, number_busy, demo_approved |
| countryCode | String | Yes | Country code for phone |

---

### 12. Roles Collection
**Purpose**: User roles and permissions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| role_name | String | Yes | Role name (unique) |
| description | String | Yes | Role description |
| permissions | Array | No | Array of permission IDs |

---

### 13. Permissions Collection
**Purpose**: Individual system permissions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| name | String | Yes | Permission name (unique) |
| description | String | No | Permission description |

---

### 14. FrontPage Collection
**Purpose**: CMS content for website frontpage

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| title | String | Yes | Content title |
| description | String | Yes | Content description |
| imageUrl | String | No | Image URL |
| videoUrl | String | No | Video URL |

---

### 15. DoctorAvailability Collection
**Purpose**: Doctor scheduling and availability

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| doctor | ObjectId | Yes | Reference to Doctors collection (unique) |
| weeklySchedule | Array | No | Weekly availability schedule |
| isComplete | Boolean | No | Schedule completion status |
| completedAt | Date | No | Schedule completion timestamp |
| reminderSent | Array | No | Reminder notifications sent |

## Key Relationships

```
Users (1) ──── (1) Doctors
Users (1) ──── (1) Hospitals
Users (1) ──── (M) Leads (created by)
Users (1) ──── (M) ActivityLogs

Leads (1) ──── (1) Surgeries
Leads (1) ──── (1) Payments
Leads (1) ──── (1) Payouts
Leads (1) ──── (M) FollowUps
Leads (1) ──── (M) OTPs

Doctors (M) ──── (M) Hospitals (affiliation)
Doctors (1) ──── (M) Surgeries
Doctors (1) ──── (M) FollowUps
Doctors (1) ──── (1) DoctorAvailability

Surgeries (1) ──── (M) FollowUps
```

## Business Workflow

1. **Lead Creation** → Marketing agent/doctor creates patient lead
2. **Assignment** → Lead assigned to doctor and hospital
3. **Screening** → Customer care screens and confirms details
4. **Payment** → Patient makes payment via Razorpay integration
5. **Surgery Scheduling** → Surgery scheduled with OTP verification
6. **Surgery Execution** → OTP verification → surgery → completion
7. **Follow-up** → Post-surgery follow-ups scheduled and tracked
8. **Payout** → Revenue distributed to doctor and hospital

## Security Features

- **Authentication**: JWT tokens with refresh mechanism
- **Authorization**: Role-based access control (RBAC)
- **Encryption**: Passwords hashed with bcrypt (12 rounds)
- **Verification**: OTP for critical operations
- **Audit**: Complete activity logging
- **Validation**: Input sanitization and validation

## Performance Optimizations

- **Indexes**: Strategic indexes on frequently queried fields
- **TTL Indexes**: Automatic cleanup of expired data
- **Virtuals**: Efficient data population
- **Aggregation**: Optimized reporting queries
- **Caching**: Frequently accessed data caching

## Data Integrity

- **Unique Constraints**: Email, phone, registration numbers
- **Required Fields**: Critical business data validation
- **Status Tracking**: Complete status history for all entities
- **Referential Integrity**: Proper foreign key relationships

---

*This database schema supports a complete medical surgery management platform with proper data relationships, security, and scalability.*