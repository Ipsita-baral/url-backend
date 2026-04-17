# Healthcare Workflow System - API Testing Guide

## 📋 Overview

This document provides comprehensive API testing instructions for the Healthcare Workflow Management System. All APIs are RESTful endpoints that follow standard HTTP methods and JSON responses.

## 🌐 Base URL
```
http://localhost:5000/api/
```

## 🔐 Authentication

### JWT Token Authentication
All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

### Test Users Credentials

| Role | Email | Password | Token Variable |
|------|-------|----------|----------------|
| **Admin** | `admin@healthcare.com` | `admin123` | `$ADMIN_TOKEN` |
| **Customer Care** | `care@healthcare.com` | `care123` | `$CARE_TOKEN` |
| **Doctor** | `doctor@healthcare.com` | `doctor123` | `$DOCTOR_TOKEN` |
| **Hospital** | `hospital@healthcare.com` | `hospital123` | `$HOSPITAL_TOKEN` |
| **Marketing Agent** | `marketing@healthcare.com` | `marketing123` | `$MARKETING_TOKEN` |

---

## 🧪 Testing Setup

### 1. Start Backend Server
```bash
cd backend
npm start
```

### 2. Seed Demo Data (One-time setup)
```bash
cd backend
npm run seed
```

### 3. Get Authentication Token
```bash
# Login and save token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@healthcare.com","password":"admin123"}'
```

---

## 🔑 Authentication APIs

### POST `/auth/login`
**Test Case: Successful Login**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@healthcare.com",
    "password": "admin123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "...",
      "firstName": "Admin",
      "lastName": "User",
      "email": "admin@healthcare.com",
      "role": "admin",
      "isVerified": true
    },
    "token": "jwt_token_here",
    "refreshToken": "refresh_token_here"
  }
}
```

### POST `/auth/refresh-token`
**Test Case: Refresh Token**
```bash
curl -X POST http://localhost:5000/api/auth/refresh-token \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "your_refresh_token_here"
  }'
```

### GET `/auth/profile`
**Test Case: Get User Profile**
```bash
curl -X GET http://localhost:5000/api/auth/profile \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 👥 User Management APIs

### GET `/users` (Admin Only)
**Test Case: List All Users**
```bash
curl -X GET "http://localhost:5000/api/users?page=1&limit=10&role=doctor" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### GET `/users/:id` (Admin Only)
**Test Case: Get User Details**
```bash
# First get a user ID from the list above
curl -X GET http://localhost:5000/api/users/{user_id} \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### PUT `/users/:id` (Admin Only)
**Test Case: Update User**
```bash
curl -X PUT http://localhost:5000/api/users/{user_id} \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Updated",
    "isActive": true
  }'
```

### GET `/users/doctors/list`
**Test Case: List Verified Doctors**
```bash
curl -X GET "http://localhost:5000/api/users/doctors/list?page=1&limit=10&specialization=Cardiology" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 👨‍⚕️ Doctor APIs

### POST `/doctors` (Admin/Customer Care)
**Test Case: Create Doctor Profile**
```bash
# First create a doctor user via register, then:
curl -X POST http://localhost:5000/api/doctors \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "{doctor_user_id}",
    "specialization": "Neurology",
    "qualification": "MBBS, MD",
    "experience": 8,
    "registrationNumber": "DOC456789",
    "consultationFee": 800
  }'
```

### GET `/doctors`
**Test Case: List Doctors**
```bash
curl -X GET "http://localhost:5000/api/doctors?page=1&limit=10&verificationStatus=verified" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### PUT `/doctors/:id/verify` (Admin/Customer Care)
**Test Case: Verify Doctor**
```bash
curl -X PUT http://localhost:5000/api/doctors/{doctor_id}/verify \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "verified"
  }'
```

---

## 🏥 Hospital APIs

### POST `/hospitals` (Admin/Customer Care)
**Test Case: Create Hospital Profile**
```bash
curl -X POST http://localhost:5000/api/hospitals \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "{hospital_user_id}",
    "hospitalName": "Apollo Hospital",
    "registrationNumber": "HOSP456789",
    "hospitalType": "private",
    "address": {
      "street": "456 Medical Avenue",
      "city": "Delhi",
      "state": "Delhi",
      "pincode": "110001"
    },
    "contactPerson": {
      "name": "Dr. Manager",
      "phone": "9876543210"
    },
    "bedCount": 150,
    "specialties": ["Cardiology", "Neurology"]
  }'
```

### GET `/hospitals`
**Test Case: List Hospitals**
```bash
curl -X GET "http://localhost:5000/api/hospitals?page=1&limit=10&city=Delhi" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 📋 Lead Management APIs

### POST `/leads`
**Test Case: Create Lead (Marketing Agent)**
```bash
curl -X POST http://localhost:5000/api/leads \
  -H "Authorization: Bearer $MARKETING_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "patientName": "John Doe",
    "patientPhone": "9876543210",
    "disease": "Heart Surgery",
    "source": "marketing_agent",
    "urgency": "high",
    "additionalNotes": "Needs immediate attention"
  }'
```

### GET `/leads`
**Test Case: List Leads**
```bash
curl -X GET "http://localhost:5000/api/leads?page=1&limit=10&status=new" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### PUT `/leads/:id/status` (Admin/Customer Care)
**Test Case: Update Lead Status**
```bash
curl -X PUT http://localhost:5000/api/leads/{lead_id}/status \
  -H "Authorization: Bearer $CARE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "qualified",
    "reason": "Patient meets criteria"
  }'
```

### PUT `/leads/:id/assign` (Admin/Customer Care)
**Test Case: Assign Doctor and Hospital**
```bash
curl -X PUT http://localhost:5000/api/leads/{lead_id}/assign \
  -H "Authorization: Bearer $CARE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "doctorId": "{doctor_id}",
    "hospitalId": "{hospital_id}"
  }'
```

---

## 💳 Payment APIs

### POST `/payments/create` (Hospital/Admin)
**Test Case: Create Payment**
```bash
curl -X POST http://localhost:5000/api/payments/create \
  -H "Authorization: Bearer $HOSPITAL_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "leadId": "{lead_id}",
    "amount": 50000,
    "currency": "INR",
    "paymentMethod": "card"
  }'
```

### GET `/payments`
**Test Case: List Payments (Admin)**
```bash
curl -X GET "http://localhost:5000/api/payments?page=1&limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### POST `/payments/verify`
**Test Case: Verify Payment (Webhook)**
```bash
curl -X POST http://localhost:5000/api/payments/verify \
  -H "Content-Type: application/json" \
  -d '{
    "paymentId": "{payment_id}",
    "status": "completed",
    "transactionId": "TXN123456"
  }'
```

---

## 🔐 OTP APIs

### POST `/otp/generate` (Admin/Customer Care)
**Test Case: Generate OTP**
```bash
curl -X POST http://localhost:5000/api/otp/generate \
  -H "Authorization: Bearer $CARE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "leadId": "{lead_id}",
    "purpose": "surgery_verification"
  }'
```

### POST `/otp/verify`
**Test Case: Verify OTP**
```bash
curl -X POST http://localhost:5000/api/otp/verify \
  -H "Content-Type: application/json" \
  -d '{
    "otpId": "{otp_id}",
    "code": "123456"
  }'
```

### GET `/otp`
**Test Case: List OTPs (Admin)**
```bash
curl -X GET "http://localhost:5000/api/otp?page=1&limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 🔪 Surgery APIs

### POST `/surgeries` (Admin/Customer Care)
**Test Case: Create Surgery**
```bash
curl -X POST http://localhost:5000/api/surgeries \
  -H "Authorization: Bearer $CARE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "leadId": "{lead_id}",
    "doctorId": "{doctor_id}",
    "hospitalId": "{hospital_id}",
    "surgeryType": "Bypass Surgery",
    "scheduledDate": "2024-01-15T10:00:00Z",
    "estimatedDuration": 180,
    "priority": "high"
  }'
```

### GET `/surgeries`
**Test Case: List Surgeries**
```bash
curl -X GET "http://localhost:5000/api/surgeries?page=1&limit=10&status=scheduled" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### POST `/surgeries/:id/start` (Doctor)
**Test Case: Start Surgery**
```bash
curl -X POST http://localhost:5000/api/surgeries/{surgery_id}/start \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```

### POST `/surgeries/:id/complete` (Doctor)
**Test Case: Complete Surgery**
```bash
curl -X POST http://localhost:5000/api/surgeries/{surgery_id}/complete \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```

---

## 💰 Payout APIs

### POST `/payouts` (Admin)
**Test Case: Create Payout**
```bash
curl -X POST http://localhost:5000/api/payouts \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "doctorId": "{doctor_id}",
    "hospitalId": "{hospital_id}",
    "surgeryId": "{surgery_id}",
    "amount": 25000,
    "description": "Surgery fee payout"
  }'
```

### POST `/payouts/:id/process` (Accountant)
**Test Case: Process Payout**
```bash
curl -X POST http://localhost:5000/api/payouts/{payout_id}/process \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "transactionId": "TXN789012",
    "transactionMode": "bank_transfer"
  }'
```

### GET `/payouts`
**Test Case: List Payouts**
```bash
curl -X GET "http://localhost:5000/api/payouts?page=1&limit=10&status=pending" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 📞 Follow-up APIs

### POST `/follow-ups` (Admin/Customer Care)
**Test Case: Create Follow-up**
```bash
curl -X POST http://localhost:5000/api/follow-ups \
  -H "Authorization: Bearer $CARE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "leadId": "{lead_id}",
    "followUpType": "post_surgery",
    "scheduledDate": "2024-01-20T10:00:00Z",
    "notes": "Check wound healing"
  }'
```

### GET `/follow-ups/pending`
**Test Case: Get Pending Follow-ups**
```bash
curl -X GET http://localhost:5000/api/follow-ups/pending \
  -H "Authorization: Bearer $CARE_TOKEN"
```

### POST `/follow-ups/:id/complete` (Customer Care)
**Test Case: Complete Follow-up**
```bash
curl -X POST http://localhost:5000/api/follow-ups/{followup_id}/complete \
  -H "Authorization: Bearer $CARE_TOKEN"
```

---

## 📊 Dashboard APIs

### GET `/dashboard/admin` (Admin)
**Test Case: Get Admin Dashboard**
```bash
curl -X GET http://localhost:5000/api/dashboard/admin \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalUsers": 5,
      "totalDoctors": 1,
      "totalHospitals": 1,
      "totalLeads": 5,
      "totalSurgeries": 2,
      "totalPayments": 1,
      "totalPayouts": 1,
      "totalFollowUps": 3
    },
    "recentLeads": [...],
    "recentSurgeries": [...]
  }
}
```

### GET `/dashboard/doctor` (Doctor)
**Test Case: Get Doctor Dashboard**
```bash
curl -X GET http://localhost:5000/api/dashboard/doctor \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```

---

## 📅 Doctor Availability APIs

### PUT `/doctor-availability/me` (Doctor)
**Test Case: Update Availability**
```bash
curl -X PUT http://localhost:5000/api/doctor-availability/me \
  -H "Authorization: Bearer $DOCTOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "availableDays": ["monday", "tuesday", "wednesday"],
    "availableTimeSlots": ["09:00-12:00", "14:00-17:00"]
  }'
```

### GET `/doctor-availability/me` (Doctor)
**Test Case: Get My Availability**
```bash
curl -X GET http://localhost:5000/api/doctor-availability/me \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```

---

## 🌱 Seed APIs

### POST `/seed/demo`
**Test Case: Seed Demo Data**
```bash
curl -X POST http://localhost:5000/api/seed/demo
```

### GET `/seed/credentials`
**Test Case: Get Demo Credentials**
```bash
curl -X GET http://localhost:5000/api/seed/credentials
```

---

## 📧 Enquiry APIs

### POST `/enquiry/demo`
**Test Case: Submit Enquiry**
```bash
curl -X POST http://localhost:5000/api/enquiry/demo \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Smith",
    "email": "john@example.com",
    "phone": "9876543210",
    "message": "I need information about heart surgery",
    "enquiryType": "general"
  }'
```

---

## 🧪 Error Testing

### 401 Unauthorized
**Test Case: Missing Token**
```bash
curl -X GET http://localhost:5000/api/auth/profile
```
**Expected Response:**
```json
{
  "success": false,
  "message": "Access denied. No token provided."
}
```

### 403 Forbidden
**Test Case: Wrong Role Access**
```bash
# Try to access admin-only endpoint with doctor token
curl -X GET http://localhost:5000/api/users \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```
**Expected Response:**
```json
{
  "success": false,
  "message": "Access denied. Insufficient permissions."
}
```

### 404 Not Found
**Test Case: Invalid Endpoint**
```bash
curl -X GET http://localhost:5000/api/nonexistent \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

### 400 Validation Error
**Test Case: Invalid Data**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"invalid-email","password":""}'
```

---

## 🔄 Complete Workflow Testing

### **End-to-End Lead to Surgery Flow:**

1. **Login as Marketing Agent**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"marketing@healthcare.com","password":"marketing123"}'
```

2. **Create Lead**
```bash
curl -X POST http://localhost:5000/api/leads \
  -H "Authorization: Bearer $MARKETING_TOKEN" \
  -d '{"patientName":"Test Patient","phone":"9999999999","disease":"Test Surgery","source":"marketing_agent"}'
```

3. **Login as Customer Care**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"care@healthcare.com","password":"care123"}'
```

4. **Assign Doctor and Hospital**
```bash
curl -X PUT http://localhost:5000/api/leads/{lead_id}/assign \
  -H "Authorization: Bearer $CARE_TOKEN" \
  -d '{"doctorId":"{doctor_id}","hospitalId":"{hospital_id}"}'
```

5. **Create Surgery**
```bash
curl -X POST http://localhost:5000/api/surgeries \
  -H "Authorization: Bearer $CARE_TOKEN" \
  -d '{"leadId":"{lead_id}","doctorId":"{doctor_id}","hospitalId":"{hospital_id}","surgeryType":"Test Surgery","scheduledDate":"2024-01-15T10:00:00Z"}'
```

6. **Create Payment**
```bash
curl -X POST http://localhost:5000/api/payments/create \
  -H "Authorization: Bearer $HOSPITAL_TOKEN" \
  -d '{"leadId":"{lead_id}","amount":10000}'
```

7. **Verify Payment**
```bash
curl -X POST http://localhost:5000/api/payments/verify \
  -d '{"paymentId":"{payment_id}","status":"completed"}'
```

8. **Generate OTP**
```bash
curl -X POST http://localhost:5000/api/otp/generate \
  -H "Authorization: Bearer $CARE_TOKEN" \
  -d '{"leadId":"{lead_id}","purpose":"surgery_verification"}'
```

9. **Start Surgery**
```bash
curl -X POST http://localhost:5000/api/surgeries/{surgery_id}/start \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```

10. **Complete Surgery**
```bash
curl -X POST http://localhost:5000/api/surgeries/{surgery_id}/complete \
  -H "Authorization: Bearer $DOCTOR_TOKEN"
```

11. **Create Payout**
```bash
curl -X POST http://localhost:5000/api/payouts \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"doctorId":"{doctor_id}","hospitalId":"{hospital_id}","surgeryId":"{surgery_id}","amount":5000}'
```

12. **Process Payout**
```bash
curl -X POST http://localhost:5000/api/payouts/{payout_id}/process \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"transactionId":"TXN123","transactionMode":"bank_transfer"}'
```

13. **Create Follow-up**
```bash
curl -X POST http://localhost:5000/api/follow-ups \
  -H "Authorization: Bearer $CARE_TOKEN" \
  -d '{"leadId":"{lead_id}","followUpType":"post_surgery","scheduledDate":"2024-01-20T10:00:00Z"}'
```

---

## 📈 Performance Testing

### Load Testing
```bash
# Test concurrent requests
ab -n 1000 -c 10 -T "application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  http://localhost:5000/api/dashboard/admin
```

### Rate Limiting Test
```bash
# Test API rate limits
for i in {1..150}; do
  curl -X GET http://localhost:5000/api/users \
    -H "Authorization: Bearer $ADMIN_TOKEN" &
done
```

---

## 🐛 Troubleshooting

### Common Issues:

1. **401 Unauthorized**
   - Check if token is valid and not expired
   - Verify token format: `Bearer {token}`

2. **403 Forbidden**
   - Check user role permissions
   - Ensure endpoint allows the user's role

3. **400 Bad Request**
   - Validate request data format
   - Check required fields

4. **500 Internal Server Error**
   - Check server logs
   - Verify database connection
   - Ensure all dependencies are installed

### Debug Commands:
```bash
# Check server status
curl http://localhost:5000/health

# Check database connection
cd backend && npm run seed

# View server logs
cd backend && npm start 2>&1 | tee server.log
```

---

## 📝 Testing Checklist

- [ ] Authentication (login, refresh, logout)
- [ ] User management (CRUD operations)
- [ ] Role-based access control
- [ ] Lead creation and management
- [ ] Doctor and hospital profiles
- [ ] Surgery lifecycle management
- [ ] Payment processing
- [ ] OTP generation and verification
- [ ] Payout management
- [ ] Follow-up scheduling
- [ ] Dashboard data retrieval
- [ ] Error handling and validation
- [ ] End-to-end workflow testing
- [ ] Performance and load testing

---

## 📞 Support

For API testing issues or questions:
1. Check the API documentation in `API-DOCUMENTATION.md`
2. Review server logs for detailed error messages
3. Verify test data exists using seed endpoints
4. Test with different user roles to isolate permission issues

**Happy Testing! 🚀**</content>
<filePath>API-TESTING-GUIDE.md