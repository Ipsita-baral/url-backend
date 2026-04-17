# Accountant Role Implementation Plan

**Requirement:** 
Accountant handles payouts → Enter payment details + PDF proof → Close deal

## 🎯 **Step-by-Step Plan**

### 1. **Backend**
```
**User model:** 'accountant' role ✅ (enum exists)

**Payout model:** Add status: 'pending' → 'paid' + proof PDF field
**Payout controller:**
 - PUT /payouts/:id/process → Add transactionId/mode/PDF + status 'paid'
 - GET /payouts?status=pending → Accountant view

**Routes:** /api/payouts → accountant role guard
**Multer:** PDF upload for proof (multer.middleware.js)
**Seed:** accountant@healthcare.com/accountant123
```

### 2. **Frontend**
```
**AccountantDashboard.jsx** (new):
 - Pending payouts table
 - Process button → Modal (transaction ID, mode: bank/UPI, PDF upload)
 - Upload proof → API → Close deal

**PayoutDetail.jsx:** View proof PDF
```

### 3. **File Changes**
```
1. backend/src/models/Payout.js → proofUrl field
2. backend/src/controllers/payout.controller.js → processPayout
3. backend/src/routes/payout.routes.js → accountant middleware
4. frontend/src/pages/dashboard/AccountantDashboard.jsx → NEW
5. Seed accountant user
```

### 4. **Test Flow**
```
1. Admin → Create accountant user
2. accountant login → Pending payouts
3. Select payout → Enter details + PDF → Process → Status 'paid' + proof
4. Doctor/Hospital → View proof in PayoutDetail
```

**Confirm before implement?**
Approve → I'll create all files + test ✅
