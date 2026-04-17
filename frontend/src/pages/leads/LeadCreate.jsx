import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { 
  UserPlus, 
  MapPin, 
  Activity, 
  Building, 
  ArrowRight, 
  ArrowLeft,
  CheckCircle, 
  Upload,
  CreditCard,
  FileText,
  XCircle,
  ClipboardList,
  Stethoscope,
  ShieldCheck,
  Eye
} from 'lucide-react';
import SearchableSelect from '../../components/common/SearchableSelect';

const LeadCreate = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hospitals, setHospitals] = useState([]);
  const [partnerProfile, setPartnerProfile] = useState(null);

  const [formData, setFormData] = useState({
    // Patient Details
    patientName: '',
    patientPhone: '',
    patientAge: '',
    patientAddress: '',
    treatmentRequired: '',
    
    // Role based setup
    leadType: '', // 'lead_only', 'surgery'
    assignedHospital: '', // Selected if doctor, auto if hospital
    
    // Eligibility
    eligibilityMode: '', // 'ayushman', 'cash', 'insurance'
    ayushmanCardImage: null,
    patientIdProof: null,
    
    // Documents
    medicalReports: [],
    
    notes: ''
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      // 1. Fetch User Profile to get Partner ID
      const profileRes = await api.get('/auth/profile');
      const profile = profileRes.data.data;
      
      let pProfile = null;
      if (user?.role === 'doctor') pProfile = profile.doctorProfile;
      else if (user?.role === 'hospital') pProfile = profile.hospitalProfile;
      else if (user?.role === 'marketing_agent') pProfile = profile.marketingProfile;
      
      setPartnerProfile(pProfile);

      // Default lead type for marketing
      if (user?.role === 'marketing_agent') {
        setFormData(prev => ({ ...prev, leadType: 'lead_only' }));
      }

      // Auto-assign hospital for Hospitals
      if (user?.role === 'hospital' && pProfile) {
        setFormData(prev => ({ ...prev, assignedHospital: pProfile._id }));
      }

      // 2. Fetch In-Panel Hospitals for Doctors
      if (user?.role === 'doctor' || user?.role === 'admin') {
        const hospRes = await api.get('/hospitals?limit=500');
        setHospitals(hospRes.data.data.hospitals || []);
      }
    } catch (error) {
       console.error("Initialization Failed:", error);
       toast.error("Failed to load environment data");
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (files, type) => {
    if (!files || files.length === 0) return;

    if (type === 'medical' && (formData.medicalReports.length + files.length > 15)) {
      toast.error('Limit: 15 reports');
      return;
    }

    const fileFormData = new FormData();
    files.forEach(f => fileFormData.append('documents', f));

    try {
      setLoading(true);
      const response = await api.post('/upload', fileFormData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const uploadedFiles = response.data.data.files;
      if (type === 'ayushman') {
        setFormData(prev => ({ ...prev, ayushmanCardImage: uploadedFiles[0].url }));
        toast.success("Ayushman Card Attached");
      } else if (type === 'id_proof') {
        setFormData(prev => ({ ...prev, patientIdProof: uploadedFiles[0].url }));
        toast.success("Identity Proof Attached");
      } else {
        const newReports = uploadedFiles.map(f => ({ url: f.url, name: f.filename }));
        setFormData(prev => ({ 
          ...prev, 
          medicalReports: [...prev.medicalReports, ...newReports]
        }));
        toast.success(`${uploadedFiles.length} Reports Added`);
      }
    } catch (e) {
      toast.error("Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    // Validation for Step 1
    if (step === 1) {
      if (!formData.patientName || !formData.patientPhone || !formData.patientAge || !formData.patientAddress || !formData.treatmentRequired) {
        toast.error('Please fill all patient details');
        return;
      }
      if (formData.patientPhone.length !== 10) {
        toast.error('Valid 10-digit mobile required');
        return;
      }
    }
    // Validation for Step 2
    if (step === 2) {
      if (user?.role === 'doctor' && !formData.assignedHospital) {
        toast.error('Please select an Operating Hospital');
        return;
      }
      if (user?.role !== 'marketing_agent' && !formData.leadType) {
        toast.error('Please select Lead/Surgery intent');
        return;
      }
    }
    if (step === 1 && user?.role === 'marketing_agent') {
      setStep(3);
    } else {
      setStep(step + 1);
    }
  };

  const handleSubmit = async () => {
    // Final Validation
    if (!formData.eligibilityMode) {
      toast.error('Please select an eligibility mode');
      return;
    }

    if (formData.eligibilityMode === 'ayushman') {
       if (!formData.ayushmanCardImage || !formData.patientIdProof) {
          toast.error('Both Ayushman Card and ID Proof (Aadhaar/PAN) are mandatory');
          return;
       }
    } else {
       if (!formData.patientIdProof) {
          toast.error('Patient Identity Proof is mandatory');
          return;
       }
    }

    setLoading(true);
    try {
      const payload = {
        patientName: formData.patientName,
        patientPhone: formData.patientPhone,
        patientAge: parseInt(formData.patientAge, 10) || null,
        patientAddress: formData.patientAddress,
        city: formData.patientAddress, // Map to city for search compatibility
        treatmentRequired: formData.treatmentRequired,
        
        // Ownership Logic
        leadGeneratedByType: user?.role === 'marketing_agent' ? 'marketing' : user?.role,
        leadGeneratedById: partnerProfile?._id || null,
        leadGeneratedByName: user?.fullName || null,
        leadType: formData.leadType || 'lead_only',
        source: user?.role === 'marketing_agent' ? 'marketing' : user?.role,
        
        // Assignments
        assignedHospital: formData.assignedHospital || null,
        
        // Eligibility
        hasAyushmanCard: formData.eligibilityMode === 'ayushman',
        paymentType: formData.eligibilityMode === 'cash' ? ['Cash'] : formData.eligibilityMode === 'insurance' ? ['Insurance'] : [],
        
        // Attachments
        documents: [
          ...(formData.ayushmanCardImage ? [{ name: 'Ayushman Card', type: 'id_proof', url: formData.ayushmanCardImage }] : []),
          ...(formData.patientIdProof ? [{ name: 'ID Proof', type: 'id_proof', url: formData.patientIdProof }] : []),
          ...formData.medicalReports.map(r => ({ name: r.name, type: 'medical_report', url: r.url }))
        ],
        
        // Clinical Flags for existing system compatibility
        isDoctorPerformingSurgery: (user?.role === 'doctor' && formData.leadType === 'surgery') ? 'Yes' : 'No',
        isDoctorOnlyProvidingLead: (user?.role === 'doctor' && formData.leadType === 'lead_only') ? 'Yes' : 'No',
        isSurgeryPerformedInTheirHospital: (user?.role === 'hospital' && formData.leadType === 'surgery') ? 'Yes' : 'No',
        isHospitalOnlyProvidingLead: (user?.role === 'hospital' && formData.leadType === 'lead_only') ? 'Yes' : 'No',
        
        createdBy: user?._id
      };

      const response = await api.post('/leads', payload);
      toast.success("Lead Generated Successfully!");
      navigate(`/leads/${response.data.data._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Internal validation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 flex flex-col items-center">
      {/* 🚀 HEADER & PROGRESS */}
      <div className="w-full max-w-4xl mb-12 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm border border-slate-100 mb-6">
          <ClipboardList className="w-4 h-4 text-indigo-600" />
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Healthcare Deal Flow</span>
        </div>
        <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-4">Patient Lead Registration</h1>
        <p className="text-slate-500 font-bold max-w-md mx-auto">Complete the diagnostic protocol to initiate a surgical requirement in the system.</p>

        {/* Stepper Grid */}
        <div className="flex justify-center gap-4 mt-10">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black transition-all ${
                step === s ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100 rotate-12 scale-110' : 
                step > s ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-50' : 'bg-slate-100 text-slate-400'
              }`}>
                {step > s ? <CheckCircle className="w-5 h-5" /> : s}
              </div>
              {s < 3 && <div className={`w-12 h-1 rounded-full ${step > s ? 'bg-emerald-500' : 'bg-slate-200'}`}></div>}
            </div>
          ))}
        </div>
      </div>

      {/* 🧩 WIZARD CONTENT */}
      <div className="w-full max-w-4xl">
        <div className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200/50 border border-slate-100 overflow-hidden min-h-[500px] flex flex-col">
          
          {/* STEP 1: PATIENT CORE */}
          {step === 1 && (
            <div className="p-8 md:p-12 animate-fadeIn flex-1">
               <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                <div className="p-3 bg-blue-50 rounded-2xl">
                  <UserPlus className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Patient Diagnostic Info</h2>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Entry Data Points</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Full Patient Name</label>
                  <input
                    type="text"
                    name="patientName"
                    value={formData.patientName}
                    onChange={handleInputChange}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Mobile Access Number</label>
                  <input
                    type="tel"
                    name="patientPhone"
                    value={formData.patientPhone}
                    onChange={handleInputChange}
                    placeholder="10-digit number"
                    maxLength={10}
                    className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-mono font-bold transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Patient Age</label>
                  <input
                    type="number"
                    name="patientAge"
                    value={formData.patientAge}
                    onChange={handleInputChange}
                    placeholder="Years"
                    className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Clinical Address / City</label>
                  <input
                    type="text"
                    name="patientAddress"
                    value={formData.patientAddress}
                    onChange={handleInputChange}
                    placeholder="City, District"
                    className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                  />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Treatment / Procedure Required</label>
                  <input
                    type="text"
                    name="treatmentRequired"
                    value={formData.treatmentRequired}
                    onChange={handleInputChange}
                    placeholder="e.g. Laparoscopic Cholecystectomy"
                    className="w-full px-5 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: ROLE BASED CHOICE */}
          {step === 2 && (
            <div className="p-8 md:p-12 animate-fadeIn flex-1">
               <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                <div className="p-3 bg-indigo-50 rounded-2xl">
                  <Stethoscope className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Intent & Facility matching</h2>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Operational Role Strategy</p>
                </div>
              </div>

              <div className="space-y-12">
                {/* DOCTOR SPECIFIC: HOSPITAL PICKER */}
                {(user?.role === 'doctor' || user?.role === 'admin') && (
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Operating Facility (Where surgery will happen?)</label>
                    <SearchableSelect
                      options={hospitals}
                      value={formData.assignedHospital}
                      onChange={(id) => setFormData({...formData, assignedHospital: id})}
                      label="Select In-panel Hospital"
                      type="hospital"
                      placeholder="Search facility name..."
                    />
                  </div>
                )}

                {/* HOSPITAL SPECIFIC: AUTO INFO */}
                {user?.role === 'hospital' && (
                  <div className="p-6 bg-emerald-50 rounded-3xl border border-emerald-100 flex items-center gap-4">
                    <div className="p-3 bg-white rounded-2xl shadow-sm">
                      <Building className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Facility Locked</p>
                      <p className="text-base font-black text-slate-800 uppercase">{partnerProfile?.hospitalName || 'Your Hospital'}</p>
                    </div>
                  </div>
                )}

                {/* INTENT CHOICE: ONLY LEAD VS SURGERY */}
                {user?.role !== 'marketing_agent' ? (
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 ml-1">Strategy & Intent Alignment</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {[
                        { 
                          id: 'lead_only', 
                          label: user?.role === 'hospital' ? 'Only Providing Lead' : 'Referring - Only Lead', 
                          desc: user?.role === 'hospital' ? 'We are referring this patient. DOXEZ should manage the full clinical journey elsewhere.' : 'I am sharing this case. DOXEZ handles the treatment and facility.', 
                          icon: Activity 
                        },
                        { 
                          id: 'surgery', 
                          label: user?.role === 'doctor' ? 'I am Performing Surgery' : 'Operating in our Hospital', 
                          desc: user?.role === 'doctor' ? 'I will be the primary operating surgeon at the selected facility.' : 'The procedure will be carried out within our clinical infrastructure.', 
                          icon: Stethoscope 
                        }
                      ].map((type) => (
                        <button
                          key={type.id}
                          onClick={() => setFormData({ ...formData, leadType: type.id })}
                          className={`p-6 rounded-3xl border-2 transition-all flex items-start gap-4 text-left ${
                            formData.leadType === type.id 
                            ? 'border-indigo-600 bg-indigo-50 ring-4 ring-indigo-50 shadow-xl' 
                            : 'border-slate-100 bg-white hover:border-slate-200'
                          }`}
                        >
                          <div className={`p-3 rounded-2xl ${formData.leadType === type.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                            <type.icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1">
                            <p className={`font-black uppercase tracking-[0.1em] text-[11px] mb-1.5 ${formData.leadType === type.id ? 'text-indigo-700' : 'text-slate-800'}`}>{type.label}</p>
                            <p className="text-[11px] font-bold text-slate-400 leading-relaxed">{type.desc}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-8 bg-blue-50 rounded-[2.5rem] border border-blue-100 flex items-center gap-6">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm">
                       <ClipboardList className="w-8 h-8 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-black text-blue-800 text-xl tracking-tight">Standard Referral Lead</h4>
                      <p className="text-xs font-bold text-blue-400 uppercase tracking-tighter mt-1">Managed diagnostic flow initiated by Marketing Partner</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: ELIGIBILITY & REPORTS */}
          {step === 3 && (
            <div className="p-8 md:p-12 animate-fadeIn flex-1 space-y-12">
               <div className="flex items-center gap-4 mb-4 pb-6 border-b border-slate-50">
                <div className="p-3 bg-emerald-50 rounded-2xl">
                  <ShieldCheck className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Diagnostic & Eligibility</h2>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Verification Protocol</p>
                </div>
              </div>

              {/* Mode Selection */}
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-6 text-center">Primary Coverage Mode</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { id: 'ayushman', label: 'Ayushman', icon: CreditCard },
                    { id: 'cash', label: 'Cash', icon: Activity },
                    { id: 'insurance', label: 'Insurance', icon: CheckCircle }
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={()=>setFormData({...formData, eligibilityMode: m.id})}
                      className={`flex items-center justify-center gap-2 p-5 rounded-2xl border-2 font-black uppercase text-[10px] tracking-widest transition-all ${
                        formData.eligibilityMode === m.id ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl rotate-2' : 'border-slate-100 bg-slate-50 text-slate-400'
                      }`}
                    >
                      <m.icon className="w-4 h-4" /> {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 🆔 SECTION 1: IDENTITY PROOF */}
              <div className="space-y-6">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-black text-xs">1</div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Identification Protocol</label>
                 </div>
                 
                 <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       {/* Ayushman Card slotted specifically if active */}
                       {formData.eligibilityMode === 'ayushman' && (
                          <div className="space-y-4">
                             <p className="text-sm font-black text-slate-700">1.1 Ayushman Card</p>
                             <div className="border-2 border-dashed border-slate-200 rounded-3xl p-6 flex flex-col items-center justify-center bg-white relative min-h-[160px] transition-all hover:border-indigo-200">
                                {formData.ayushmanCardImage ? (
                                   <div className="w-full h-full relative group">
                                      <img src={formData.ayushmanCardImage} className="w-full h-32 object-cover rounded-2xl shadow-lg border border-slate-100" alt="Ayushman Card" />
                                      <div className="absolute -top-2 -right-2 flex gap-1">
                                         <a 
                                            href={formData.ayushmanCardImage} 
                                            target="_blank" 
                                            rel="noopener noreferrer" 
                                            className="p-2 bg-indigo-600 text-white rounded-full shadow-xl hover:scale-110 transition-all"
                                         >
                                            <Eye className="w-3.5 h-3.5" />
                                         </a>
                                         <button 
                                            onClick={() => setFormData({ ...formData, ayushmanCardImage: null })} 
                                            className="p-2 bg-red-500 text-white rounded-full shadow-xl hover:scale-110 transition-all"
                                         >
                                            <XCircle className="w-3.5 h-3.5" />
                                         </button>
                                      </div>
                                   </div>
                                ) : (
                                   <>
                                      <input type="file" id="ayush-up" className="hidden" onChange={(e) => handleFileUpload(Array.from(e.target.files), 'ayushman')} accept="image/*" />
                                      <label htmlFor="ayush-up" className="flex flex-col items-center cursor-pointer group text-center">
                                         <CreditCard className="w-8 h-8 text-slate-300 mb-2 group-hover:text-indigo-400 transition-all" />
                                         <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-indigo-600 transition-all">Upload Card Image</p>
                                      </label>
                                   </>
                                )}
                             </div>
                          </div>
                       )}

                       {/* Standard Identification Proof */}
                       <div className="space-y-4">
                          <p className="text-sm font-black text-slate-700">{formData.eligibilityMode === 'ayushman' ? '1.2 ID Proof' : 'Patient ID Proof'}</p>
                          <div className="border-2 border-dashed border-slate-200 rounded-3xl p-6 flex flex-col items-center justify-center bg-white relative min-h-[160px] transition-all hover:border-indigo-200">
                             {formData.patientIdProof ? (
                                <div className="w-full h-full relative group">
                                   <img src={formData.patientIdProof} className="w-full h-32 object-cover rounded-2xl shadow-lg border border-slate-100" alt="ID Proof" />
                                   <div className="absolute -top-2 -right-2 flex gap-1">
                                      <a 
                                         href={formData.patientIdProof} 
                                         target="_blank" 
                                         rel="noopener noreferrer" 
                                         className="p-2 bg-indigo-600 text-white rounded-full shadow-xl hover:scale-110 transition-all"
                                      >
                                         <Eye className="w-3.5 h-3.5" />
                                      </a>
                                      <button 
                                         onClick={() => setFormData({ ...formData, patientIdProof: null })} 
                                         className="p-2 bg-red-500 text-white rounded-full shadow-xl hover:scale-110 transition-all"
                                      >
                                         <XCircle className="w-3.5 h-3.5" />
                                      </button>
                                   </div>
                                </div>
                             ) : (
                                <>
                                   <input type="file" id="id-up" className="hidden" onChange={(e) => handleFileUpload(Array.from(e.target.files), 'id_proof')} accept="image/*" />
                                   <label htmlFor="id-up" className="flex flex-col items-center cursor-pointer group text-center">
                                      <ShieldCheck className="w-8 h-8 text-slate-300 mb-2 group-hover:text-indigo-400 transition-all" />
                                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest group-hover:text-indigo-600 transition-all"> {formData.eligibilityMode === 'ayushman' ? 'Upload Aadhaar/PAN' : 'Upload ID Proof'} </p>
                                   </label>
                                </>
                             )}
                          </div>
                       </div>
                    </div>
                    {formData.eligibilityMode === 'ayushman' && (
                       <p className="mt-4 text-[9px] font-bold text-orange-500 uppercase tracking-widest text-center bg-orange-50 py-2 rounded-xl border border-orange-100">Both Ayushman card and identity proof are required for this scheme.</p>
                    )}
                 </div>
              </div>

              {/* 🏥 SECTION 2: MEDICAL INVESTIGATIONS */}
              <div className="space-y-6">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-black text-xs">2</div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Diagnostic Protocol</label>
                 </div>

                 <div className="p-8 bg-slate-50 rounded-[3rem] border border-slate-100">
                    <div className="flex flex-col md:flex-row gap-8">
                       <div className="md:w-1/3">
                          <p className="text-sm font-black text-slate-700 mb-1">Medical Documents</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase leading-relaxed mb-4">Upload clinical findings, surgery readiness reports, or past prescriptions.</p>
                          
                          <input type="file" multiple id="rep-up" className="hidden" onChange={(e)=>handleFileUpload(Array.from(e.target.files), 'medical')} />
                          <label htmlFor="rep-up" className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-xl shadow-indigo-100 cursor-pointer hover:bg-indigo-700 transition-all">
                             <Upload className="w-4 h-4" /> Add Medical reports
                          </label>
                       </div>

                       <div className="flex-1">
                          <div className="grid grid-cols-1 gap-3">
                             {formData.medicalReports.map((r, i) => (
                               <div key={i} className="flex items-center gap-3 p-4 bg-white border border-slate-100 rounded-2xl shadow-sm animate-fadeIn group">
                                 <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                                   <FileText className="w-4 h-4" />
                                 </div>
                                 <span className="flex-1 text-xs font-bold text-slate-600 truncate">{r.name}</span>
                                 <div className="flex items-center gap-1">
                                    <a 
                                       href={r.url} 
                                       target="_blank" 
                                       rel="noopener noreferrer" 
                                       className="p-2 text-slate-400 hover:text-indigo-600 transition-all opacity-0 group-hover:opacity-100"
                                       title="Review Document"
                                    >
                                       <Eye className="w-4 h-4" />
                                    </a>
                                    <button 
                                       onClick={()=>{
                                          const up = [...formData.medicalReports];
                                          up.splice(i,1);
                                          setFormData({...formData, medicalReports: up});
                                       }} 
                                       className="p-2 text-slate-400 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                                       title="Remove"
                                    >
                                       <XCircle className="w-4 h-4" />
                                    </button>
                                 </div>
                               </div>
                             ))}
                             {formData.medicalReports.length === 0 && (
                               <div className="h-full min-h-[140px] flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center bg-white/50">
                                  <ClipboardList className="w-8 h-8 text-slate-200 mb-2" />
                                  <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Clinical Findings Missing</p>
                               </div>
                             )}
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
            </div>
          )}

          {/* 🔘 NAVIGATION BAR */}
          <div className="bg-slate-50/50 p-8 flex items-center justify-between border-t border-slate-100">
            {step > 1 ? (
              <button 
                onClick={() => setStep(user?.role === 'marketing_agent' && step === 3 ? 1 : step - 1)} 
                className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-all"
              >
                <ArrowLeft className="w-4 h-4" /> Go Back
              </button>
            ) : <div />}
            
            <button
              onClick={step === 3 ? handleSubmit : nextStep}
              disabled={loading}
              className={`px-12 py-4 rounded-[2rem] font-black text-white text-sm uppercase tracking-widest shadow-xl transition-all flex items-center gap-3 ${
                step === 3 ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-100' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100'
              } hover:scale-105 active:scale-95`}
            >
              {loading ? 'Processing Protocol...' : step === 3 ? 'Finalize Registration' : 'Continue Diagnostic'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Audit Disclaimer */}
        <p className="text-center mt-8 text-slate-400 font-bold text-[9px] uppercase tracking-[0.2em]">
          DOXEZ CORE DEAL SYSTEM • ENCRYPTED SESSION • ROLE: {user?.role.replace('_', ' ')}
        </p>
      </div>
    </div>
  );
};

export default LeadCreate;
