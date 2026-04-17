# User Onboarding to Deal Closure - Brief Step-by-Step

## 🎯 **Hospital, Doctor, Marketing Agent Flow**

### **Phase 1: Onboarding (Customer Care)**
```
1. Customer Care → CustomerCareDashboard → "Onboard New User"
2. Fill form → Name/Email/Phone/Role (doctor/hospital/marketing_agent)
3. Backend → Create user + temp password + EMAIL SENT
4. User receives email → Login (temp creds) → Change password → Dashboard
```

### **Phase 2: Role-Specific Setup**
**Doctor:**
```
Dashboard → Set availability (weekly form) → Save
```

**Hospital:**
```
Dashboard → View assigned surgeries/payouts
```

**Marketing:**
```
Dashboard → LeadCreate → Patient details/disease → Submit
```

### **Phase 3: Deal Creation → Closure**
```
1. **Marketing** → Create Lead (patientName/disease/source)
2. **Customer Care** → LeadList → Assign doctor + hospital (single each)
3. **Payment** → PaymentList → Patient pays → Surgery scheduled
4. **Surgery** → SurgeryList → Complete surgery
5. **Accountant** → PayoutList → Process doctor/hospital payment + PDF proof
6. **FollowUp** → FollowUpList → Post-op care
7. **Deal Closed** → Status 'completed'
```

## 📊 **Visual Flow**
```
Onboard (Customer Care) → Role Setup → Lead → Assign → Payment → Surgery → Payout → FollowUp → DONE
```

## 🧪 **Demo (30 seconds)**
```
1. care@healthcare.com/care123 → Onboard doctor
2. doctor@healthcare.com/doctor123 → Set availability
3. care → Create/assign lead to doctor
4. accountant → Process payout + PDF
5. Deal CLOSED ✅
```

**All roles covered - From onboarding to payout closure!** 🚀
