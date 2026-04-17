import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { 
    User, Briefcase, FileText, CheckCircle, Upload, ArrowRight, Shield, 
    CreditCard, Calendar, Clock, MapPin, ChevronRight, ChevronLeft, 
    Stethoscope, Activity, FileCheck, AlertCircle, Info, Download
} from 'lucide-react';
import toast from 'react-hot-toast';

// const DOCTOR_STEPS = [
//     { id: 1, name: 'Personal Profile', icon: User },
//     { id: 2, name: 'Medical Qualifications', icon: Stethoscope },
//     { id: 3, name: 'Professional Registration', icon: FileCheck },
//     { id: 4, name: 'Clinical Expertise', icon: Activity },
//     { id: 5, name: 'Availability & Roster', icon: Calendar },
//     { id: 6, name: 'Financial & Insurance', icon: CreditCard },
//     { id: 7, name: 'Mandatory Documents', icon: Upload },
//     { id: 8, name: 'Policies & Declaration', icon: Shield }
// ];

const DOCTOR_STEPS = [
    { id: 1, name: 'Personal Profile', icon: User },
    { id: 2, name: 'Medical Qualifications', icon: Stethoscope },
    { id: 3, name: 'Professional Registration', icon: FileCheck },
    { id: 4, name: 'Clinical Expertise', icon: Activity },
    { id: 5, name: 'Insurance Coverage', icon: CreditCard },
    { id: 6, name: 'Mandatory Documents', icon: Upload },
    { id: 7, name: 'Policies & Declaration', icon: Shield }
];

const HOSPITAL_STEPS = [
    { id: 1, name: 'Basic Entity Info', icon: Briefcase },
    { id: 2, name: 'Address & Location', icon: MapPin },
    { id: 3, name: 'Infrastructure Details', icon: Activity },
    { id: 4, name: 'Financial & KYC', icon: CreditCard },
    { id: 5, name: 'Mandatory Documents', icon: Upload },
    { id: 6, name: 'Policies & Declaration', icon: Shield }
];

const OnboardingForm = () => {
    const { token } = useParams();
    const [searchParams] = useSearchParams();
    const [currentStep, setCurrentStep] = useState(1);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [candidate, setCandidate] = useState(null);

    const roleParam = searchParams.get('role');
    const role = candidate?.role || roleParam || 'doctor';
    const isHospital = role === 'hospital';
    const activeSteps = isHospital ? HOSPITAL_STEPS : DOCTOR_STEPS;

    const [formData, setFormData] = useState({
        // Step 1: Personal
        firstName: '',
        lastName: '',
        phone: '',
        email: '',
        dob: '',
        gender: '',
        city: '',
        currentAddress: '',
        emergencyContact: '',

        // Step 2: Qualification
        doctorType: '',
        workingHospital: '',
        primaryQualification: 'MBBS',
        universityName: '',
        yearOfCompletion: '',
        specialization: 'MD',
        specializationBranch: '',
        specializationUniversity: '',
        specializationYear: '',

        // Step 3: Registration
        councilName: '',
        registrationNumber: '',
        registrationValidity: '',
        totalExperience: '',
        postSpecializationExperience: '',
        employmentStatus: 'Freelance',
        currentHospitalAttachments: '',

        // Step 4: Expertise
        proceduralExpertise: {
            generalAnesthesia: false,
            spinalAnesthesia: false,
            epidural: false,
            nerveBlocks: false,
            traumaCases: false,
            neuroanaesthesia: false,
            highRiskCases: false,
            icuHandling: false,
            emergencyOT: false,
            acls_bls: false
        },
        optionalExpertise: '',

        // Step 5: Roster
        workingWindow: { startTime: '07:30', endTime: '20:00' },
        availabilityModel: '3 Days',
        noticePreference: '2 Hours',
        emergencyOnCall: { isAvailable: false, scheduleNote: '' },

        // Step 6: Financials
        financials: {
            expectedChargesPerCase: '',
            emergencyCharges: '',
            minGuaranteeRequirement: false,
            bankName: '',
            accountNumber: '',
            ifscCode: '',
            upiId: ''
        },
        insurance: {
            hasInsurance: false,
            provider: '',
            policyNumber: '',
            validTill: ''
        },

        // Step 8: Accepted Policies
        acceptedTerms: false,

        // HOSPITAL SPECIFIC FIELDS
        hospitalName: '',
        hospitalType: 'Sole Proprietorship',
        entityContactName: '',
        issuingAuthority: '',
        licenseValidity: '',
        district: '',
        googleMapLocation: '',
        mailId: '',
        websiteUrl: '',
        totalBeds: '',
        icuBeds: '',
        otRooms: '',
        emergencyServices: false,
        nabhAccredited: false,
        ayushmanBharatEmpanelled: false,
        panNumber: '',
        gstNumber: '',
        gstBillingName: '',
        bankDetails: {
            accountName: '',
            accountNumber: '',
            bankName: '',
            ifscCode: ''
        }
    });

    const [documents, setDocuments] = useState([]);
    const [partnerHospitals, setPartnerHospitals] = useState([]);
    const [isOtherHospital, setIsOtherHospital] = useState(false);

    useEffect(() => {
        fetchCandidate();
        fetchHospitals();
    }, [token]);

    const fetchHospitals = async () => {
        try {
            const res = await api.get('/hospitals?limit=100');
            // Assuming the structure is result.data.data.hospitals
            const list = res.data.data.hospitals || res.data.data || [];
            setPartnerHospitals(list);
        } catch (err) {
            console.error('Failed to load partner hospitals');
        }
    };

    const fetchCandidate = async () => {
        try {
            const res = await api.get(`/onboarding/token/${token}`);
            const data = res.data.data;
            setCandidate(data);
            setFormData(prev => ({
                ...prev,
                ...(data.onboardingData || {}),
                firstName: data.firstName || '',
                lastName: data.lastName || '',
                email: data.email || '',
                phone: data.phone || '',
                alternativePhone: data.alternativePhone || ''
            }));
            
            // Pre-populate documents if they exist 
            if (data.onboardingDocuments) {
                setDocuments(data.onboardingDocuments);
            }
        } catch (err) {
            toast.error('Onboarding link is invalid or expired.');
        } finally {
            setLoading(false);
        }
    };

    const handleNext = () => setCurrentStep(prev => Math.min(prev + 1, activeSteps.length));
    const handlePrev = () => setCurrentStep(prev => Math.max(prev - 1, 1));

    const handleInputChange = (step, field, value) => {
        if (step === 'root') {
            setFormData(prev => ({ ...prev, [field]: value }));
        } else {
            setFormData(prev => ({
                ...prev,
                [step]: { ...prev[step], [field]: value }
            }));
        }
    };

    const handleFileUpload = async (e, type) => {
        const file = e.target.files[0];
        if (!file) return;

        const uploadLoadId = toast.loading(`Uploading ${type.replace('_', ' ')}...`);
        
        try {
            // Forward directly to Universal Cloudinary Route
            const upData = new FormData();
            upData.append('documents', file);
            
            const response = await api.post('/upload', upData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            if (response.data.data && response.data.data.files) {
                const cloudAsset = response.data.data.files[0];
                const newDoc = {
                    name: cloudAsset.filename || file.name,
                    type: type,
                    url: cloudAsset.url,
                    publicId: cloudAsset.filename
                };

                setDocuments(prev => {
                    const filtered = prev.filter(d => d.type !== type);
                    return [...filtered, newDoc];
                });
                toast.success('Document securely synced to Cloudinary', { id: uploadLoadId });
            }
        } catch (err) {
            toast.error('Upload failed. Please ensure file is <5MB.', { id: uploadLoadId });
        }
    };

    const handleSubmit = async () => {
        // Framework Validation
        if (!isHospital) {
            const mandatoryDoctorFields = ['primaryQualification', 'registrationNumber', 'councilName', 'doctorType', 'workingHospital'];
            const missing = mandatoryDoctorFields.filter(f => !formData[f]);
            if (missing.length > 0) {
                toast.error(`Mandatory Clinical Data Missing: ${missing.join(', ').replace(/([A-Z])/g, ' $1')}`);
                return;
            }
        } else {
            const mandatoryHospitalFields = ['hospitalName', 'hospitalType', 'registrationNumber', 'panNumber'];
            const missing = mandatoryHospitalFields.filter(f => !formData[f]);
            if (missing.length > 0) {
                toast.error(`Mandatory Institutional Data Missing: ${missing.join(', ').replace(/([A-Z])/g, ' $1')}`);
                return;
            }
        }

        if (!formData.acceptedTerms) {
            toast.error('You must accept the policies and legal declaration to proceed.');
            return;
        }

        setSubmitting(true);
        try {
            await api.post('/onboarding/submit', {
                token,
                formData,
                documents: documents.map(d => ({ name: d.name, type: d.type, url: d.url }))
            });
            toast.success('Your Doxez Onboarding profile has been submitted for review.');
            setCurrentStep(activeSteps.length + 1); // Success state
        } catch (err) {
            toast.error(err.response?.data?.message || 'Submission failed. Please check your data formatting.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><Activity className="w-10 h-10 animate-spin text-blue-600" /></div>;

    if (currentStep === activeSteps.length + 1) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center p-6">
                <div className="max-w-md w-full text-center space-y-6">
                    <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto shadow-inner">
                        <CheckCircle className="w-12 h-12 text-emerald-500" />
                    </div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Application Submitted!</h1>
                    <p className="text-slate-500 leading-relaxed">
                        Hi <strong>{formData.firstName}</strong>, your professional profile is now being reviewed by the DOXEZ compliance team. 
                        Once verified, you'll receive an email with your credentials and roster settings.
                    </p>
                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Reference ID</p>
                        <p className="font-mono text-blue-600 font-bold">{token.slice(0, 12).toUpperCase()}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] pb-40">
            {/* DOXEZ Elite Header */}
            <div className="bg-[#143E78] py-20 px-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[140px] -mr-64 -mt-64"></div>
                <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[100px] -ml-40 -mb-40"></div>
                
                <div className="max-w-7xl mx-auto flex flex-col xl:flex-row items-center justify-between relative z-10 gap-12">
                    <div className="text-center xl:text-left">
                        <div className="inline-flex items-center gap-3 bg-white/10 px-6 py-2.5 rounded-full border border-white/20 backdrop-blur-xl mb-8 animate-in fade-in slide-in-from-left-4 duration-700">
                            <Shield className="w-5 h-5 text-blue-300" />
                            <span className="text-[11px] font-black text-blue-100 uppercase tracking-[0.3em]">Institutional Credentialing Matrix</span>
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black text-white italic tracking-tighter mb-4 italic leading-[0.9]">Member <span className="text-blue-400">Onboarding</span></h1>
                        <div className="flex items-center justify-center xl:justify-start gap-4">
                            <div className="w-12 h-0.5 bg-blue-500/50"></div>
                            <p className="text-blue-200/50 text-xs font-black uppercase tracking-[0.4em]">{role?.replace('_', ' ')} Registration Protocol</p>
                        </div>
                    </div>

                    {/* Progress Scoreboard */}
                    <div className="grid grid-cols-4 md:grid-cols-8 gap-4 md:gap-6">
                         {activeSteps.map((s) => {
                            const Icon = s.icon;
                            const isActive = currentStep === s.id;
                            const isCompleted = currentStep > s.id;
                            return (
                                <div key={s.id} className="flex flex-col items-center gap-4 group">
                                    <div className={`
                                        w-14 h-14 md:w-16 md:h-16 rounded-[28px] flex items-center justify-center transition-all duration-700 relative
                                        ${isActive ? 'bg-white shadow-[0_20px_50px_rgba(30,58,138,0.5)] scale-110 z-10' : isCompleted ? 'bg-emerald-500 shadow-emerald-500/20' : 'bg-white/5 border border-white/10 opacity-30 group-hover:opacity-60'}
                                    `}>
                                        <Icon className={`w-6 h-6 md:w-7 md:h-7 ${isActive ? 'text-[#143E78]' : 'text-white'}`} />
                                        {isCompleted && (
                                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center border-2 border-emerald-500">
                                                <CheckCircle className="w-3 h-3 text-emerald-500" />
                                            </div>
                                        )}
                                    </div>
                                    <div className={`w-2 h-2 rounded-full transition-all duration-1000 ${isActive ? 'bg-blue-400 scale-150 shadow-[0_0_15px_rgba(96,165,250,1)]' : 'bg-white/10'}`}></div>
                                </div>
                            );
                         })}
                    </div>
                </div>
            </div>

            {/* Matrix Form Interface */}
            <div className="max-w-5xl mx-auto -mt-24 px-6 relative z-20">
                <div className="bg-white rounded-[64px] shadow-2xl shadow-blue-900/10 p-10 md:p-20 border border-gray-50/50">
                    
                    <div className="flex flex-col md:flex-row items-center justify-between mb-16 pb-12 border-b border-gray-100/80 gap-8">
                        <div className="flex items-center gap-6">
                            <div className="w-20 h-20 bg-blue-50/50 rounded-[32px] flex items-center justify-center text-[#143E78] shadow-inner">
                                {React.createElement(activeSteps[currentStep-1].icon, { className: "w-9 h-9" })}
                            </div>
                            <div>
                                <h3 className="text-3xl font-black text-[#143E78] tracking-tighter italic">{activeSteps[currentStep-1].name}</h3>
                                <p className="text-[11px] text-gray-400 font-black uppercase tracking-[0.2em] mt-1 flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span> Section {currentStep} Identification
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 bg-[#F8FAFC] px-8 py-5 rounded-[32px] border border-gray-100">
                             <div className="text-4xl font-black text-[#143E78] italic leading-none">{Math.round((currentStep / activeSteps.length) * 100)}<span className="text-blue-400 text-lg">%</span></div>
                             <div className="h-8 w-px bg-gray-200 mx-2"></div>
                             <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-tight">Verification<br/>Readiness</p>
                        </div>
                    </div>

                    <form className="space-y-16">
                        {/* DOCTOR ONBOARDING STEPS */}
                        {!isHospital && currentStep === 1 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Name (As per Registration)</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-100 focus:ring-4 focus:ring-blue-100 outline-none transition-all font-bold text-slate-700"
                                            value={`${formData.firstName} ${formData.lastName}`}
                                            readOnly
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Primary Phone (OTP Verified)</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-100 outline-none font-bold text-slate-700"
                                            value={formData.phone}
                                            readOnly
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Alternative Phone (WhatsApp)</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/10 rounded-2xl border border-blue-50 focus:ring-4 focus:ring-blue-100 outline-none font-bold text-slate-800 placeholder:text-gray-300"
                                            placeholder="Enter secondary contact#"
                                            value={formData.alternativePhone || ''}
                                            onChange={(e) => handleInputChange('root', 'alternativePhone', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Date of Birth</label>
                                        <input 
                                            type="date" 
                                            required
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 focus:ring-4 focus:ring-blue-100 outline-none transition-all font-bold text-slate-800"
                                            value={formData.dob}
                                            onChange={(e) => handleInputChange('root', 'dob', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Gender</label>
                                        <select 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 focus:ring-4 focus:ring-blue-100 outline-none transition-all font-bold text-slate-800"
                                            value={formData.gender}
                                            onChange={(e) => handleInputChange('root', 'gender', e.target.value)}
                                        >
                                            <option value="">Select Gender</option>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Current City</label>
                                        <input 
                                            type="text" 
                                            placeholder="E.g. Mumbai, Bangalore"
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 focus:ring-4 focus:ring-blue-100 outline-none transition-all font-bold text-slate-800"
                                            value={formData.city}
                                            onChange={(e) => handleInputChange('root', 'city', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Emergency Contact Person</label>
                                        <input 
                                            type="text" 
                                            placeholder="Name & Relationship (Optional)"
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 focus:ring-4 focus:ring-blue-100 outline-none transition-all font-bold text-slate-800"
                                            value={formData.emergencyContact}
                                            onChange={(e) => handleInputChange('root', 'emergencyContact', e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {!isHospital && currentStep === 2 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <h3 className="text-xl font-black text-slate-800 border-l-4 border-blue-600 pl-4">Qualification & Role Details</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Doctor Primary Role</label>
                                        <select 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 focus:ring-4 focus:ring-blue-100 outline-none transition-all font-bold text-slate-800"
                                            value={formData.doctorType || ''}
                                            onChange={(e) => handleInputChange('root', 'doctorType', e.target.value)}
                                        >
                                            <option value="">Select Primary Role</option>
                                            <option value="Surgeon">Surgeon</option>
                                            <option value="Anesthetist">Anesthetist</option>
                                        </select>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Primary Qualification</label>
                                        <select 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.primaryQualification}
                                            onChange={(e) => handleInputChange('root', 'primaryQualification', e.target.value)}
                                        >
                                            <option value="MBBS">MBBS</option>
                                            <option value="BDS">BDS</option>
                                            <option value="BAMS">BAMS</option>
                                            <option value="BHMS">BHMS</option>
                                            <option value="BUMS">BUMS</option>
                                            <option value="BNYS">BNYS</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                         <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Currently Working Hospital</label>
                                         <select 
                                             className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 focus:ring-4 focus:ring-blue-100 outline-none transition-all font-bold text-slate-800"
                                             value={isOtherHospital ? 'OTHER' : (formData.workingHospital || '')}
                                             onChange={(e) => {
                                                 const val = e.target.value;
                                                 if (val === 'OTHER') {
                                                     setIsOtherHospital(true);
                                                     handleInputChange('root', 'workingHospital', '');
                                                 } else {
                                                     setIsOtherHospital(false);
                                                     handleInputChange('root', 'workingHospital', val);
                                                 }
                                             }}
                                         >
                                             <option value="">Select Hospital</option>
                                             <optgroup label="Network Partner Hospitals">
                                                 {partnerHospitals.map(h => (
                                                     <option key={h._id} value={h.hospitalName}>{h.hospitalName}</option>
                                                 ))}
                                             </optgroup>
                                             <option value="OTHER">➕ Other / Not in List</option>
                                         </select>
                                     </div>

                                     {isOtherHospital && (
                                         <div className="space-y-2 col-span-full animate-in fade-in slide-in-from-top-2 duration-300">
                                             <label className="text-xs font-black text-blue-600 uppercase tracking-widest pl-1">Hospital Name (Manual Entry)</label>
                                             <input 
                                                 type="text" 
                                                 placeholder="Enter your hospital's full name"
                                                 className="w-full px-6 py-4 bg-white rounded-2xl border-2 border-blue-100 focus:border-blue-500 outline-none transition-all font-bold text-slate-800"
                                                 value={formData.workingHospital || ''}
                                                 onChange={(e) => handleInputChange('root', 'workingHospital', e.target.value)}
                                             />
                                         </div>
                                     )}
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">University Name</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.universityName}
                                            onChange={(e) => handleInputChange('root', 'universityName', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Year of Completion</label>
                                        <input 
                                            type="number" 
                                            placeholder="YYYY"
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.yearOfCompletion}
                                            onChange={(e) => handleInputChange('root', 'yearOfCompletion', e.target.value)}
                                        />
                                    </div>
                                    <div className="col-span-full pt-4 border-t border-slate-100">
                                        <h4 className="text-sm font-black text-slate-400 mb-6 uppercase tracking-[0.2em]">Post Graduation / Specialization</h4>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Degree (MD/MS/MCh/DNB/etc)</label>
                                        <input 
                                            type="text" 
                                            placeholder="E.g. MD, MS, DNB"
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.specialization}
                                            onChange={(e) => handleInputChange('root', 'specialization', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Specialization Branch</label>
                                        <input 
                                            type="text" 
                                            placeholder="E.g. Cardiology, Anaesthesiology"
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.specializationBranch}
                                            onChange={(e) => handleInputChange('root', 'specializationBranch', e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {!isHospital && currentStep === 3 && (
                            <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="space-y-8">
                                    <h3 className="text-xl font-black text-slate-800 border-l-4 border-emerald-500 pl-4 uppercase tracking-tight">Registration Matrix</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Council Name (State/AYUSH)</label>
                                            <input 
                                                type="text" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.councilName}
                                                onChange={(e) => handleInputChange('root', 'councilName', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Registration Number</label>
                                            <input 
                                                type="text" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.registrationNumber}
                                                onChange={(e) => handleInputChange('root', 'registrationNumber', e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-8 pt-8 border-t border-slate-100">
                                    <h3 className="text-xl font-black text-slate-800 border-l-4 border-blue-500 pl-4 uppercase tracking-tight">Professional Standing</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Total Experience (Years)</label>
                                            <input 
                                                type="number" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.totalExperience}
                                                onChange={(e) => handleInputChange('root', 'totalExperience', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Post-Specialization (Years)</label>
                                            <input 
                                                type="number" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.postSpecializationExperience}
                                                onChange={(e) => handleInputChange('root', 'postSpecializationExperience', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Employment Status</label>
                                            <select 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.employmentStatus}
                                                onChange={(e) => handleInputChange('root', 'employmentStatus', e.target.value)}
                                            >
                                                <option value="Full-time">Full-time</option>
                                                <option value="Visiting Consultant">Visiting Consultant</option>
                                                <option value="Freelance">Freelance</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {!isHospital && currentStep === 4 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <h3 className="text-xl font-black text-slate-800 border-l-4 border-indigo-500 pl-4 uppercase tracking-tight">Clinical & Procedural Expertise</h3>
                                
                                {formData.specializationBranch?.toLowerCase().includes('anaesthesia') ? (
                                    <div className="bg-indigo-50/50 p-8 rounded-3xl border border-indigo-100">
                                        <p className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-6 flex items-center gap-2">
                                            <AlertCircle className="w-4 h-4" /> Procedural Checklist (Anaesthesiology)
                                        </p>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {Object.keys(formData.proceduralExpertise).map(key => (
                                                <label key={key} className="flex items-center gap-4 group cursor-pointer">
                                                    <div className={`
                                                        w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all
                                                        ${formData.proceduralExpertise[key] ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-indigo-200 group-hover:border-indigo-400'}
                                                    `}>
                                                        {formData.proceduralExpertise[key] && <CheckCircle className="w-4 h-4 text-white" />}
                                                    </div>
                                                    <input 
                                                        type="checkbox" 
                                                        className="hidden" 
                                                        checked={formData.proceduralExpertise[key]}
                                                        onChange={(e) => {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                proceduralExpertise: { ...prev.proceduralExpertise, [key]: e.target.checked }
                                                            }));
                                                        }}
                                                    />
                                                    <span className="text-sm font-bold text-slate-700 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 flex items-center gap-4">
                                        <Info className="w-5 h-5 text-blue-500" />
                                        <p className="text-sm font-bold text-slate-500">Custom procedural metrics will be available for {formData.specializationBranch || 'your branch'} soon.</p>
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Optional Expertise / Summary</label>
                                    <textarea 
                                        rows="5"
                                        placeholder="Describe your core strengths, expertise, preferred case types, and procedural comfort level."
                                        className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800 resize-none"
                                        value={formData.optionalExpertise}
                                        onChange={(e) => handleInputChange('root', 'optionalExpertise', e.target.value)}
                                    />
                                </div>
                            </div>
                        )}

                        {/* 
                        {!isHospital && currentStep === 5 && (
                            <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="bg-[#143E78] text-white p-8 rounded-[40px] flex items-center justify-between">
                                    <div className="space-y-1">
                                        <h3 className="text-lg font-black tracking-tight">Roster Settings</h3>
                                        <p className="text-blue-100 text-xs">Standard Working Window: 7:30 AM to 8:00 PM</p>
                                    </div>
                                    <Calendar className="w-10 h-10 opacity-50" />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                    <div className="space-y-6">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Availability Model</label>
                                            <div className="flex gap-4">
                                                {['3 Days', '7 Days', 'Custom'].map(m => (
                                                    <button 
                                                        key={m}
                                                        type="button"
                                                        onClick={() => handleInputChange('root', 'availabilityModel', m)}
                                                        className={`
                                                            flex-1 py-4 rounded-2xl font-black text-sm transition-all
                                                            ${formData.availabilityModel === m ? 'bg-[#143E78] text-white shadow-lg' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}
                                                        `}
                                                    >
                                                        {m}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Notice Time Preference</label>
                                            <select 
                                                className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-100 outline-none font-bold"
                                                value={formData.noticePreference}
                                                onChange={(e) => handleInputChange('root', 'noticePreference', e.target.value)}
                                            >
                                                <option value="2 Hours">2 Hours</option>
                                                <option value="4 Hours">4 Hours</option>
                                                <option value="12 Hours">12 Hours</option>
                                                <option value="24 Hours">24 Hours</option>
                                                <option value="Open for Any time">Open for Any time</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="bg-red-50/50 p-8 rounded-3xl border border-red-100 space-y-6">
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-sm font-black text-red-600 uppercase tracking-widest">Emergency On-Call</h4>
                                            <button 
                                                type="button"
                                                onClick={() => handleInputChange('emergencyOnCall', 'isAvailable', !formData.emergencyOnCall.isAvailable)}
                                                className={`
                                                    w-12 h-6 rounded-full p-1 transition-all duration-300
                                                    ${formData.emergencyOnCall.isAvailable ? 'bg-red-600' : 'bg-slate-300'}
                                                `}
                                            >
                                                <div className={`w-4 h-4 bg-white rounded-full transition-all ${formData.emergencyOnCall.isAvailable ? 'translate-x-6' : 'translate-x-0'}`} />
                                            </button>
                                        </div>
                                        <p className="text-[10px] font-bold text-red-400 uppercase leading-relaxed">Enabling this makes you visible for critical cases from 8 PM to 8 AM with Dynamic Pricing options.</p>
                                        {formData.emergencyOnCall.isAvailable && (
                                            <textarea 
                                                placeholder="Mention upcoming 3-7 days availability for on-call (Optional)"
                                                className="w-full p-4 bg-white rounded-xl border border-red-100 outline-none text-sm font-bold text-red-700"
                                                value={formData.emergencyOnCall.scheduleNote}
                                                onChange={(e) => handleInputChange('emergencyOnCall', 'scheduleNote', e.target.value)}
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                        */}

                        {/* {!isHospital && currentStep === 6 && ( */}
                        {!isHospital && currentStep === 5 && (
                            <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                {/* 
                                <div className="space-y-8">
                                    <h3 className="text-xl font-black text-slate-800 border-l-4 border-emerald-500 pl-4 uppercase tracking-tight">Financial Model</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Expected Charges (Per Case)</label>
                                            <input 
                                                type="number" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.financials.expectedChargesPerCase}
                                                onChange={(e) => handleInputChange('financials', 'expectedChargesPerCase', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Emergency Service Charges</label>
                                            <input 
                                                type="number" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.financials.emergencyCharges}
                                                onChange={(e) => handleInputChange('financials', 'emergencyCharges', e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>
                                */}

                                <div className="space-y-8">
                                    <h3 className="text-xl font-black text-slate-800 border-l-4 border-blue-500 pl-4 uppercase tracking-tight">Insurance & PI Coverage</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="col-span-full">
                                            <label className="flex items-center gap-4 cursor-pointer p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                                <input 
                                                    type="checkbox" 
                                                    className="w-6 h-6 rounded-lg text-blue-600"
                                                    checked={formData.insurance.hasInsurance}
                                                    onChange={(e) => handleInputChange('insurance', 'hasInsurance', e.target.checked)}
                                                />
                                                <span className="text-sm font-bold text-slate-700">Do you have Professional Indemnity (PI) Insurance?</span>
                                            </label>
                                        </div>
                                        {formData.insurance.hasInsurance && (
                                            <>
                                                <div className="space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Insurance Provider</label>
                                                    <input 
                                                        type="text" 
                                                        className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-100 outline-none font-bold"
                                                        value={formData.insurance.provider}
                                                        onChange={(e) => handleInputChange('insurance', 'provider', e.target.value)}
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Policy Valid Till</label>
                                                    <input 
                                                        type="date" 
                                                        className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-100 outline-none font-bold"
                                                        value={formData.insurance.validTill}
                                                        onChange={(e) => handleInputChange('insurance', 'validTill', e.target.value)}
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* {!isHospital && currentStep === 7 && ( */}
                        {!isHospital && currentStep === 6 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="bg-blue-600 text-white p-8 rounded-[40px] flex items-center justify-between shadow-2xl shadow-blue-500/20">
                                    <div className="space-y-1">
                                        <h3 className="text-lg font-black tracking-tight">Mandatory Document Stack</h3>
                                        <p className="text-blue-100 text-xs">High quality scans/photos required for verification.</p>
                                    </div>
                                    <Upload className="w-10 h-10 opacity-50" />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {[
                                        { type: 'REGISTRATION_CERTIFICATE', label: 'Medical Registration' },
                                        { type: 'MBBS_DEGREE', label: 'Primary Degree (MBBS)' },
                                        { type: 'PG_DEGREE', label: 'Post-Grad Degree' },
                                        { type: 'GOVT_ID', label: 'ID Proof (Aadhaar/PAN)' },
                                        { type: 'CANCELLED_CHEQUE', label: 'Bank Proof / Cheque' },
                                        { type: 'PHOTO', label: 'Passport Size Photo' }
                                    ].map((doc) => {
                                        const isDisabled = doc.type === 'PG_DEGREE' && (!formData.specialization || formData.specialization.trim() === '');
                                        return (
                                            <div key={doc.type} className={`group relative ${isDisabled ? 'opacity-40 cursor-not-allowed' : ''}`}>
                                            <div className={`
                                                    relative border-2 border-dashed rounded-[32px] p-8 text-center transition-all duration-300
                                                    ${documents.some(d => d.type === doc.type) ? 'bg-emerald-50 border-emerald-500/30' : 'bg-slate-50 border-slate-200 hover:border-blue-500 hover:bg-blue-50/50'}
                                                    ${isDisabled ? 'bg-gray-100 border-gray-200' : ''}
                                                `}>
                                                <input 
                                                    type="file" 
                                                    className={`absolute inset-0 w-full h-full opacity-0 z-10 ${isDisabled ? 'cursor-not-allowed pointer-events-none' : 'cursor-pointer'}`} 
                                                    onChange={(e) => !isDisabled && handleFileUpload(e, doc.type)}
                                                    disabled={isDisabled}
                                                />
                                                <div className="space-y-4">
                                                    <div className={`
                                                        w-12 h-12 rounded-2xl flex items-center justify-center mx-auto transition-all shadow-inner
                                                        ${documents.some(d => d.type === doc.type) ? 'bg-emerald-500 text-white' : 'bg-white text-slate-400'}
                                                    `}>
                                                        {documents.some(d => d.type === doc.type) ? <CheckCircle className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
                                                    </div>
                                                        <div>
                                                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">
                                                                {doc.label} {isDisabled && <span className="text-red-400 ml-1 font-bold">(Requires Degree Input)</span>}
                                                            </p>
                                                            <p className="text-sm font-black text-slate-800">
                                                                {documents.find(d => d.type === doc.type)?.name || (isDisabled ? 'Enter Degree in Step 2' : 'Tap to Upload')}
                                                            </p>
                                                        </div>
                                                </div>
                                            </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                         {/* {!isHospital && currentStep === 8 && ( */}
                        {!isHospital && currentStep === 7 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="space-y-8">
                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Legal Declaration</h3>
                                    
                                    <div className="grid grid-cols-1 gap-6 max-h-[400px] overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-slate-200">
                                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                                            <h4 className="font-black text-xs uppercase text-blue-600 tracking-widest">1. Non-Bypass & Direct Billing</h4>
                                            <p className="text-xs font-bold text-slate-500 leading-relaxed">
                                                I confirm that all hospitals introduced through the DOXEZ platform are protected clients. 
                                                I shall not directly contract or accept direct payments from these entities for 12 months. 
                                                All payments must flow through the platform only.
                                            </p>
                                        </div>
                                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                                            <h4 className="font-black text-xs uppercase text-emerald-600 tracking-widest">2. Cancellation Policy Compliance</h4>
                                            <p className="text-xs font-bold text-slate-500 leading-relaxed">
                                                I accept the standardized cancellation policy. No-shows or cancellations within 6 hours of the OT 
                                                may lead to immediate suspension or penalties as per the operational manual.
                                            </p>
                                        </div>
                                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                                            <h4 className="font-black text-xs uppercase text-red-600 tracking-widest">3. Professional Liability</h4>
                                            <p className="text-xs font-bold text-slate-500 leading-relaxed">
                                                Hedena Healthcare Pvt Ltd acts as a staffing facilitation engine only. 
                                                Primary clinical responsibility and medico-legal liability rest with me or the host hospital.
                                            </p>
                                        </div>
                                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-2 text-center text-[10px] font-bold text-slate-400">
                                            Operated by Hedena Healthcare Pvt Ltd • All Rights Reserved
                                        </div>
                                    </div>

                                    <div className="pt-8 border-t border-slate-100">
                                        <label className="flex items-center gap-6 cursor-pointer group">
                                            <div className={`
                                                w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-300
                                                ${formData.acceptedTerms ? 'bg-[#143E78] text-white shadow-xl rotate-0' : 'bg-slate-100 text-transparent border-2 border-slate-200 rotate-12'}
                                            `}>
                                                <CheckCircle className="w-5 h-5" />
                                            </div>
                                            <input 
                                                type="checkbox" 
                                                className="hidden" 
                                                checked={formData.acceptedTerms}
                                                onChange={(e) => handleInputChange('root', 'acceptedTerms', e.target.checked)}
                                            />
                                            <div className="flex-1">
                                                <p className="text-sm font-black text-slate-800">I ACCEPT THE TERMS & DECLARATION</p>
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">I confirm all documents provided are authentic and valid.</p>
                                            </div>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        )}
                        {/* HOSPITAL ONBOARDING STEPS */}
                        {isHospital && currentStep === 1 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Hospital Name (As per License)</label>
                                        <input 
                                            type="text" 
                                            placeholder="Enter Legal Hospital Name"
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.hospitalName}
                                            onChange={(e) => handleInputChange('root', 'hospitalName', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Type of Entity</label>
                                        <select 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.hospitalType}
                                            onChange={(e) => handleInputChange('root', 'hospitalType', e.target.value)}
                                        >
                                            <option value="Sole Proprietorship">Sole Proprietorship</option>
                                            <option value="Partnership">Partnership</option>
                                            <option value="Private Limited">Private Limited</option>
                                            <option value="LLP">LLP</option>
                                            <option value="Trust">Trust</option>
                                            <option value="Others">Others</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Entity Contact Name (Director/Partner/Proprietor)</label>
                                        <input 
                                            type="text" 
                                            placeholder="Enter Responsible Person Name"
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.entityContactName}
                                            onChange={(e) => handleInputChange('root', 'entityContactName', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Hospital Registration Number</label>
                                        <input 
                                            type="text" 
                                            placeholder="Clinical Establishment Reg Number"
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.registrationNumber}
                                            onChange={(e) => handleInputChange('root', 'registrationNumber', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Issuing Authority</label>
                                        <input 
                                            type="text" 
                                            placeholder="E.g. Chief Medical Officer, District"
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.issuingAuthority}
                                            onChange={(e) => handleInputChange('root', 'issuingAuthority', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">License Expiry Date</label>
                                        <input 
                                            type="date" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.licenseValidity}
                                            onChange={(e) => handleInputChange('root', 'licenseValidity', e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {isHospital && currentStep === 2 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <h3 className="text-xl font-black text-slate-800 border-l-4 border-emerald-500 pl-4 uppercase tracking-tight">Facility Address</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="col-span-full space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Full Address</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.currentAddress}
                                            onChange={(e) => handleInputChange('root', 'currentAddress', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">City</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.city}
                                            onChange={(e) => handleInputChange('root', 'city', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">District</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.district}
                                            onChange={(e) => handleInputChange('root', 'district', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">State</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.state || ''}
                                            onChange={(e) => handleInputChange('root', 'state', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">PIN Code</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.pincode || ''}
                                            onChange={(e) => handleInputChange('root', 'pincode', e.target.value)}
                                        />
                                    </div>
                                </div>
                                <h3 className="text-xl font-black text-slate-800 border-l-4 border-blue-500 pl-4 uppercase tracking-tight mt-8">Digital Presence (Optional)</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Google Maps Location Link</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.googleMapLocation}
                                            onChange={(e) => handleInputChange('root', 'googleMapLocation', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Website URL</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.websiteUrl}
                                            onChange={(e) => handleInputChange('root', 'websiteUrl', e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {isHospital && currentStep === 3 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <h3 className="text-xl font-black text-slate-800 border-l-4 border-indigo-500 pl-4 uppercase tracking-tight">Infrastructure Details</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Total Beds</label>
                                        <input 
                                            type="number" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.totalBeds}
                                            onChange={(e) => handleInputChange('root', 'totalBeds', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">ICU Beds</label>
                                        <input 
                                            type="number" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.icuBeds}
                                            onChange={(e) => handleInputChange('root', 'icuBeds', e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">OT Rooms</label>
                                        <input 
                                            type="number" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.otRooms}
                                            onChange={(e) => handleInputChange('root', 'otRooms', e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="mt-8 space-y-4">
                                    <p className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1 mb-4 flex items-center gap-2">
                                        <AlertCircle className="w-4 h-4" /> Capabilities & Empanelment
                                    </p>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {['emergencyServices', 'nabhAccredited', 'ayushmanBharatEmpanelled'].map(key => (
                                            <label key={key} className="flex items-center gap-4 group cursor-pointer p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                                                <div className={`
                                                    w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all
                                                    ${formData[key] ? 'bg-indigo-600 border-indigo-600' : 'bg-white border-indigo-200 group-hover:border-indigo-400'}
                                                `}>
                                                    {formData[key] && <CheckCircle className="w-4 h-4 text-white" />}
                                                </div>
                                                <input 
                                                    type="checkbox" 
                                                    className="hidden" 
                                                    checked={formData[key]}
                                                    onChange={(e) => handleInputChange('root', key, e.target.checked)}
                                                />
                                                <span className="text-sm font-bold text-slate-700 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {isHospital && currentStep === 4 && (
                            <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <h3 className="text-xl font-black text-slate-800 border-l-4 border-emerald-500 pl-4 uppercase tracking-tight">Financial & KYC</h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Company PAN (Mandatory)</label>
                                        <input 
                                            type="text" 
                                            placeholder="ABCDE1234F"
                                            className="w-full px-6 py-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 outline-none font-bold text-emerald-900"
                                            value={formData.panNumber}
                                            onChange={(e) => handleInputChange('root', 'panNumber', e.target.value.toUpperCase())}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">GSTIN Number (Optional)</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.gstNumber}
                                            onChange={(e) => handleInputChange('root', 'gstNumber', e.target.value.toUpperCase())}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Billing Name as per GST</label>
                                        <input 
                                            type="text" 
                                            className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                            value={formData.gstBillingName}
                                            onChange={(e) => handleInputChange('root', 'gstBillingName', e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-8 pt-8 border-t border-slate-100">
                                    <h4 className="text-sm font-black text-slate-400 mb-6 uppercase tracking-[0.2em]">Bank Verification (For Settlements)</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Account Name</label>
                                            <input 
                                                type="text" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.bankDetails.accountName}
                                                onChange={(e) => handleInputChange('bankDetails', 'accountName', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Account Number</label>
                                            <input 
                                                type="text" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.bankDetails.accountNumber}
                                                onChange={(e) => handleInputChange('bankDetails', 'accountNumber', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">Bank Name</label>
                                            <input 
                                                type="text" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.bankDetails.bankName}
                                                onChange={(e) => handleInputChange('bankDetails', 'bankName', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-xs font-black text-[#143E78] uppercase tracking-widest pl-1">IFSC Code</label>
                                            <input 
                                                type="text" 
                                                className="w-full px-6 py-4 bg-blue-50/30 rounded-2xl border border-blue-100 outline-none font-bold text-slate-800"
                                                value={formData.bankDetails.ifscCode}
                                                onChange={(e) => handleInputChange('bankDetails', 'ifscCode', e.target.value.toUpperCase())}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {isHospital && currentStep === 5 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="bg-blue-600 text-white p-8 rounded-[40px] flex items-center justify-between shadow-2xl shadow-blue-500/20">
                                    <div className="space-y-1">
                                        <h3 className="text-lg font-black tracking-tight">Institutional Document Stack</h3>
                                        <p className="text-blue-100 text-xs">Clear scans required for speedy verification.</p>
                                    </div>
                                    <Upload className="w-10 h-10 opacity-50" />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {[
                                        { type: 'HOSPITAL_REGISTRATION', label: 'Clinical Establishment Reg' },
                                        { type: 'PAN_CARD', label: 'PAN Card (Company/Proprietor)' },
                                        { type: 'GST_CERTIFICATE', label: 'GST Certificate (If Applicable)' },
                                        { type: 'CANCELLED_CHEQUE', label: 'Cancelled Cheque' },
                                        { type: 'ACCREDITATION', label: 'Accreditation (NABH) Optional' }
                                    ].map((doc) => (
                                        <div key={doc.type} className="group relative">
                                            <div className={`
                                                relative border-2 border-dashed rounded-[32px] p-8 text-center transition-all duration-300
                                                ${documents.some(d => d.type === doc.type) ? 'bg-emerald-50 border-emerald-500/30' : 'bg-slate-50 border-slate-200 hover:border-blue-500 hover:bg-blue-50/50'}
                                            `}>
                                                <input 
                                                    type="file" 
                                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                                                    onChange={(e) => handleFileUpload(e, doc.type)}
                                                />
                                                <div className="space-y-4">
                                                    <div className={`
                                                        w-12 h-12 rounded-2xl flex items-center justify-center mx-auto transition-all shadow-inner
                                                        ${documents.some(d => d.type === doc.type) ? 'bg-emerald-500 text-white' : 'bg-white text-slate-400'}
                                                    `}>
                                                        {documents.some(d => d.type === doc.type) ? <CheckCircle className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">{doc.label}</p>
                                                        <p className="text-sm font-black text-slate-800">
                                                            {documents.find(d => d.type === doc.type)?.name || 'Tap to Upload'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {isHospital && currentStep === 6 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="space-y-8">
                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Corporate Declaration</h3>
                                    
                                    <div className="grid grid-cols-1 gap-6 max-h-[400px] overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-slate-200">
                                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                                            <h4 className="font-black text-xs uppercase text-blue-600 tracking-widest">1. Institutional Non-Bypass & Direct Hiring</h4>
                                            <p className="text-xs font-bold text-slate-500 leading-relaxed">
                                                We confirm that all medical professionals introduced through DOXEZ are protected clinical partners. 
                                                We shall not engage in direct contractual agreements or employment offers bypassing the platform for 12 months.
                                            </p>
                                        </div>
                                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-4">
                                            <h4 className="font-black text-xs uppercase text-emerald-600 tracking-widest">2. Compliance & Medico-Legal Framework</h4>
                                            <p className="text-xs font-bold text-slate-500 leading-relaxed">
                                                We acknowledge the host hospital bears the primary responsibility for safe clinical environments, functioning medical equipment, 
                                                and valid ICU setup as portrayed. Liability for equipment failure causing clinical complications rests with the institution.
                                            </p>
                                        </div>
                                        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-2 text-center text-[10px] font-bold text-slate-400">
                                            Operated by Hedena Healthcare Pvt Ltd • All Rights Reserved
                                        </div>
                                    </div>

                                    <div className="pt-8 border-t border-slate-100">
                                        <label className="flex items-center gap-6 cursor-pointer group">
                                            <div className={`
                                                w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-300
                                                ${formData.acceptedTerms ? 'bg-[#143E78] text-white shadow-xl rotate-0' : 'bg-slate-100 text-transparent border-2 border-slate-200 rotate-12'}
                                            `}>
                                                <CheckCircle className="w-5 h-5" />
                                            </div>
                                            <input 
                                                type="checkbox" 
                                                className="hidden" 
                                                checked={formData.acceptedTerms}
                                                onChange={(e) => handleInputChange('root', 'acceptedTerms', e.target.checked)}
                                            />
                                            <div className="flex-1">
                                                <p className="text-sm font-black text-slate-800">AUTHORIZED ACCEPTANCE & DECLARATION</p>
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">I confirm all credentials and disclosures are active and valid.</p>
                                            </div>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* NAV ACTIONS */}
                    </form>
                </div>
            </div>

            {/* Persistent Control Bar (Sticky Glassmorphism) */}
            <div className="fixed bottom-0 left-0 w-full p-6 md:p-10 z-[100] pointer-events-none">
                <div className="max-w-5xl mx-auto flex items-center justify-between bg-white/70 backdrop-blur-3xl border border-white/40 shadow-[0_20px_50px_rgba(0,0,0,0.1)] p-5 md:p-8 rounded-[40px] pointer-events-auto">
                    <button 
                        type="button"
                        disabled={currentStep === 1 || submitting}
                        onClick={handlePrev}
                        className={`
                            px-10 py-5 rounded-[28px] font-black text-xs uppercase tracking-widest flex items-center gap-3 transition-all
                            ${currentStep === 1 ? 'opacity-0 pointer-events-none' : 'bg-white text-gray-400 hover:bg-gray-100 border border-gray-100 shadow-sm'}
                        `}
                    >
                        <ChevronLeft className="w-5 h-5" /> Previous Matrix
                    </button>

                    <div className="hidden md:flex flex-col items-center">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">Institutional Enrollment</p>
                        <div className="flex gap-1 mt-1">
                            {activeSteps.map(s => (
                                <div key={s.id} className={`w-3 h-1 rounded-full ${currentStep === s.id ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
                            ))}
                        </div>
                    </div>

                    {currentStep < activeSteps.length ? (
                        <button 
                            type="button"
                            onClick={handleNext}
                            className="group px-12 py-5 bg-[#143E78] hover:bg-[#0c2a52] text-white rounded-[28px] font-black text-xs uppercase tracking-widest flex items-center gap-4 transition-all transform hover:scale-105 shadow-2xl shadow-blue-900/40"
                        >
                            Execute Next Step <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </button>
                    ) : (
                        <button 
                            type="button"
                            disabled={submitting}
                            onClick={handleSubmit}
                            className="px-14 py-5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-[28px] font-black text-xs uppercase tracking-widest flex items-center gap-4 transition-all transform hover:scale-105 shadow-2xl shadow-emerald-500/30 disabled:opacity-50"
                        >
                            {submitting ? <Activity className="w-6 h-6 animate-spin" /> : <Shield className="w-6 h-6" />}
                            {submitting ? 'Certifying Data...' : 'Finalize & Submit Application'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OnboardingForm;
