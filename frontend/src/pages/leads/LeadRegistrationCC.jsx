import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../hooks/useSocket';
import {
  UserPlus,
  Phone,
  User,
  MapPin,
  Activity,
  CreditCard,
  FileText,
  Upload,
  CheckCircle,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Search,
  Check,
  ClipboardList,
  Eye,
  ShieldCheck,
  Send,
  Mail,
  MessageSquare,
  Share2,
  Stethoscope,
  Building2,
  Building
} from 'lucide-react';
import SearchableSelect from '../../components/common/SearchableSelect';

const LeadRegistrationCC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  const { socket } = useSocket();
  const [step, setStep] = useState(() => {
    const saved = sessionStorage.getItem('leadReg_step');
    return saved ? parseInt(saved, 10) : 1;
  });
  const [loading, setLoading] = useState(false);
  const [validatingGenerator, setValidatingGenerator] = useState(false);

  // Lead Generator State
  const [generatorMobile, setGeneratorMobile] = useState(() => sessionStorage.getItem('leadReg_generatorMobile') || '');
  const [generatorType, setGeneratorType] = useState(() => sessionStorage.getItem('leadReg_generatorType') || 'doctor');
  const [validatedGenerator, setValidatedGenerator] = useState(() => {
    const saved = sessionStorage.getItem('leadReg_generator');
    return saved ? JSON.parse(saved) : null;
  });
  const [remoteLead, setRemoteLead] = useState(() => {
    const saved = sessionStorage.getItem('leadReg_remoteLead');
    return saved ? JSON.parse(saved) : null;
  });
  const [sendingEmail, setSendingEmail] = useState(false);
  const [hospitals, setHospitals] = useState([]);

  // 📡 REAL-TIME: Listen for patient submissions
  useEffect(() => {
    if (!socket || !remoteLead) return;

    socket.on('lead_updated', (data) => {
      console.log('Socket Event Received:', data);
      if (data.leadId === remoteLead._id) {
        toast.success(`Submission Received: ${data.patientName} has uploaded documents!`, {
          duration: 6000,
          icon: '✅'
        });

        // Update the remoteLead state with new documents and status
        setRemoteLead(prev => ({
          ...prev,
          documents: data.documents || prev.documents,
          updatedAt: new Date().toISOString()
        }));

        // 🚀 AUTOMATIC NAVIGATION: Move to Step 5 (Audit) instead of Pipeline
        if (data.type === 'medical_report') {
          setTimeout(() => {
            toast.success('Protocols Received! Moving to Audit Stage...', { icon: '📊' });
            setStep(5);
          }, 2000);
        }
      }
    });

    return () => {
      socket.off('lead_updated');
    };
  }, [socket, remoteLead]);

  // Form State
  const [formData, setFormData] = useState(() => {
    const saved = sessionStorage.getItem('leadReg_formData');
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        alternativeCC: '',
        linkExpiry: '30',
        leadType: '',
        assignedHospital: '',
        ...parsed
      };
    }
    return {
      patientName: '',
      patientPhone: '',
      patientAge: '',
      patientAddress: '',
      treatmentRequired: '',
      eligibilityMode: '',
      ayushmanCardImage: null,
      patientIdProof: null,
      medicalReports: [],
      notes: '',
      remoteIntake: false,
      alternativePhone: '',
      alternativeEmail: '',
      alternativeCC: '',
      linkExpiry: '30',
      leadType: '',
      assignedHospital: ''
    };
  });

  // Keep Session Storage in sync with React State
  useEffect(() => {
    sessionStorage.setItem('leadReg_step', step.toString());
    sessionStorage.setItem('leadReg_generatorMobile', generatorMobile);
    sessionStorage.setItem('leadReg_generatorType', generatorType);
    if (validatedGenerator) sessionStorage.setItem('leadReg_generator', JSON.stringify(validatedGenerator));
    else sessionStorage.removeItem('leadReg_generator');

    if (remoteLead) sessionStorage.setItem('leadReg_remoteLead', JSON.stringify(remoteLead));
    else sessionStorage.removeItem('leadReg_remoteLead');

    sessionStorage.setItem('leadReg_formData', JSON.stringify(formData));
  }, [step, generatorMobile, generatorType, validatedGenerator, remoteLead, formData]);

  // 🛡️ RE-ENFORCEMENT: Never allow Step 3 (Intent) for Marketing Agents
  useEffect(() => {
    if (step === 3 && validatedGenerator?.type === 'marketing') {
      setStep(4);
    }
  }, [step, validatedGenerator]);

  // 🛑 NAVIGATION GUARD: Jump to Finalized Audit if documents exist and we are on Step 4
  useEffect(() => {
    const hasDocs = (remoteLead?.documents?.length > 0) || (formData?.medicalReports?.length > 0);
    if (step === 4 && hasDocs) {
      setStep(5);
    }
  }, [step, remoteLead, formData]);

  // 🔄 RESUMPTION & RESET LOGIC: Load existing lead if ID is provided, else RESET
  useEffect(() => {
    const handleInit = async () => {
      if (!id) {
        // 🚀 FRESH START: Clear all session storage and local state
        Object.keys(sessionStorage).forEach(key => {
          if (key.startsWith('leadReg_')) sessionStorage.removeItem(key);
        });
        setStep(1);
        setGeneratorMobile('');
        setValidatedGenerator(null);
        setRemoteLead(null);
        setFormData({
          patientName: '',
          patientPhone: '',
          patientAge: '',
          patientAddress: '',
          treatmentRequired: '',
          eligibilityMode: '',
          ayushmanCardImage: null,
          patientIdProof: null,
          medicalReports: [],
          notes: '',
          remoteIntake: false,
          alternativePhone: '',
          alternativeEmail: '',
          alternativeCC: '',
          linkExpiry: '30',
          leadType: '',
          assignedHospital: ''
        });
        return;
      }

      setLoading(true);
      try {
        const response = await api.get(`/leads/${id}`);
        const lead = response.data.data;

        // 1. Set Remote Lead
        setRemoteLead(lead);

        // 2. Set Step
        const queryParams = new URLSearchParams(window.location.search);
        const forceAudit = queryParams.get('submission') === 'true';

        if (forceAudit || (lead.documents && lead.documents.length > 0)) {
          setStep(5);
        } else if (lead.registrationStep) {
          setStep(lead.registrationStep);
        }

        // 3. Populate Generator Info
        setValidatedGenerator({
          id: lead.leadGeneratedById,
          name: lead.leadGeneratedByName,
          type: lead.leadGeneratedByType,
          mobile: lead.patientPhone, // Hack: source info might not have mobile, but we can assume CC has it
          email: lead.patientEmail
        });
        setGeneratorType(lead.leadGeneratedByType || 'doctor');
        setGeneratorMobile(lead.patientPhone || ''); // Pre-fill generator mobile if possible

        // 4. Populate Form Data
        setFormData(prev => ({
          ...prev,
          patientName: lead.patientName || '',
          patientPhone: lead.patientPhone || '',
          patientAge: lead.patientAge || '',
          patientAddress: lead.patientAddress || '',
          treatmentRequired: lead.treatmentRequired || '',
          eligibilityMode: lead.hasAyushmanCard ? 'ayushman' : (lead.paymentType?.includes('Insurance') ? 'insurance' : 'cash'),
          ayushmanCardImage: lead.documents?.find(d => d.type === 'ayushman')?.url || lead.documents?.find(d => d.name === 'Ayushman Card')?.url || null,
          patientIdProof: lead.documents?.find(d => d.type === 'id_proof')?.url || lead.documents?.find(d => d.name === 'ID Proof')?.url || null,
          medicalReports: lead.documents?.filter(d => d.type === 'medical_report').map(d => ({ url: d.url, name: d.name })) || [],
          notes: lead.notes?.[0]?.content || '',
          assignedHospital: lead.assignedHospital?._id || lead.assignedHospital || '',
          leadType: lead.leadType || ''
        }));

        toast.success(`Resuming registration for ${lead.patientName}`);
      } catch (error) {
        console.error('Failed to fetch lead for resumption:', error);
        toast.error('Failed to load lead progress');
      } finally {
        setLoading(false);
      }
    };

    handleInit();
  }, [id]);

  // 🏥 NEW: Fetch Hospitals for Doctor Selection
  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        const response = await api.get('/hospitals?limit=500');
        setHospitals(response.data.data.hospitals || []);
      } catch (error) {
        console.error('Failed to fetch hospitals:', error);
      }
    };
    fetchHospitals();
  }, []);

  // 💾 SYNC LOGIC: Persist progress to backend
  const syncProgress = async (nextStep, customPayload = {}) => {
    if (!remoteLead && nextStep <= 2) {
      setStep(nextStep);
      return;
    }

    // Validation logic for specific steps
    if (step === 3 && nextStep === 4) {
      if ((validatedGenerator?.type === 'doctor' || validatedGenerator?.type === 'admin') && !formData.assignedHospital) {
        toast.error("Please select a Target Operating Facility for this doctor's lead.");
        return;
      }
    }

    // Prepare payload for auto-save
    const payload = {
      patientName: formData.patientName,
      patientPhone: formData.patientPhone,
      patientAge: (formData.patientAge && !isNaN(parseInt(formData.patientAge))) ? parseInt(formData.patientAge, 10) : null,
      patientAddress: formData.patientAddress,
      treatmentRequired: formData.treatmentRequired,
      registrationStep: nextStep,
      assignedHospital: formData.assignedHospital || null,
      leadType: formData.leadType || 'lead_only',
      // Clinical Intent Flags
      isDoctorPerformingSurgery: (validatedGenerator?.type === 'doctor' && (formData.leadType === 'surgery' || customPayload?.leadType === 'surgery')) ? 'Yes' : 'No',
      isDoctorOnlyProvidingLead: (validatedGenerator?.type === 'doctor' && (formData.leadType === 'lead_only' || customPayload?.leadType === 'lead_only')) ? 'Yes' : 'No',
      isSurgeryPerformedInTheirHospital: (validatedGenerator?.type === 'hospital' && (formData.leadType === 'surgery' || customPayload?.leadType === 'surgery')) ? 'Yes' : 'No',
      isHospitalOnlyProvidingLead: (validatedGenerator?.type === 'hospital' && (formData.leadType === 'lead_only' || customPayload?.leadType === 'lead_only')) ? 'Yes' : 'No',
      ...customPayload
    };

    try {
      if (remoteLead) {
        await api.patch(`/leads/${remoteLead._id}`, payload);
      } else {
        // Create initial lead if moving from step 2 to 3
        const createPayload = {
          ...payload,
          leadGeneratedByType: validatedGenerator?.type || 'marketing',
          leadGeneratedById: validatedGenerator?.id || validatedGenerator?._id,
          leadGeneratedByName: validatedGenerator?.name,
          source: validatedGenerator?.type || 'marketing',
          createdBy: user._id
        };
        console.log('Creating Lead with Payload:', createPayload);
        const response = await api.post('/leads', createPayload);
        setRemoteLead(response.data.data);
      }
      setStep(nextStep);
    } catch (error) {
      console.error('Failed to sync progress:', error.response?.data || error.message);
      toast.error('Failed to save progress, but moving to next step...');
      setStep(nextStep);
    }
  };



  // Step 1: Validate Generator
  const handleValidateGenerator = async () => {
    if (!generatorMobile || generatorMobile.length < 10) {
      toast.error('Enter a valid 10-digit mobile number');
      return;
    }

    setValidatingGenerator(true);
    try {
      const response = await api.get(`/partners/validate-generator?mobile=${generatorMobile}&type=${generatorType}`);
      const result = response.data.data;

      if (result.registered) {
        setValidatedGenerator(result);

        // AUTO-ASSIGN: If it's a hospital lead, set the assignedHospital immediately
        if (result.type === 'hospital') {
          setFormData(prev => ({ ...prev, assignedHospital: result.id }));
        }

        toast.success(`Validated: ${result.name}`);
        // 🚀 Step 1 (Source) always goes to Step 2 (Patient) now
        setStep(2);
      } else {
        setValidatedGenerator(null);
        toast.error('Lead Generator not registered. Please register them first.');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Validation failed');
    } finally {
      setValidatingGenerator(false);
    }
  };

  const handlePatientContinue = async () => {
    // Basic validation
    if (!formData.patientName || !formData.patientPhone) {
      toast.error('Patient name and phone are required');
      return;
    }

    // 🚀 Decide next step after Patient Details
    if (validatedGenerator?.type === 'marketing') {
      await syncProgress(4); // Skip Step 3 (Intent) -> Go to Step 4 (Medical)
    } else {
      await syncProgress(3); // Go to Step 3 (Intent)
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      if (name === 'paymentType') {
        const updatedPayment = [...formData.paymentType];
        if (checked) {
          updatedPayment.push(value);
        } else {
          const index = updatedPayment.indexOf(value);
          if (index > -1) updatedPayment.splice(index, 1);
        }
        setFormData({ ...formData, paymentType: updatedPayment });
      } else {
        setFormData({ ...formData, [name]: checked });
      }
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleFileUpload = async (files, type) => {
    if (!files || files.length === 0) return;

    // Limit check for medical
    if (type === 'medical' && (formData.medicalReports.length + files.length > 15)) {
      toast.error('Maximum 15 reports allowed');
      return;
    }

    const fileFormData = new FormData();
    files.forEach(file => {
      fileFormData.append('documents', file);
    });

    try {
      setLoading(true);
      const response = await api.post('/upload', fileFormData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const uploadedFiles = response.data.data.files;
      if (!uploadedFiles || uploadedFiles.length === 0) {
        throw new Error('No files returned from server');
      }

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
    } catch (error) {
      toast.error('Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const initiateRemoteProtocol = async () => {
    if (!formData.patientName || !formData.patientPhone) {
      toast.error('Patient Name and Phone are required for protocol');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        patientName: formData.patientName,
        patientPhone: formData.patientPhone,
        patientAge: formData.patientAge ? parseInt(formData.patientAge, 10) : null,
        patientAddress: formData.patientAddress,
        treatmentRequired: formData.treatmentRequired,
        city: formData.patientAddress,
        hasAyushmanCard: formData.eligibilityMode === 'ayushman',
        paymentType: formData.eligibilityMode === 'cash' ? ['Cash'] : formData.eligibilityMode === 'insurance' ? ['Insurance'] : [],
        leadGeneratedByType: validatedGenerator.type,
        leadGeneratedById: validatedGenerator.id,
        leadGeneratedByName: validatedGenerator.name,
        source: validatedGenerator.type,
        notes: formData.notes,
        createdBy: user._id,
        status: 'new' // Initial status
      };

      const response = await api.post('/leads', payload);
      setRemoteLead(response.data.data);
      toast.success('Protocol ID Generated. Launch channels below.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Protocol failed');
    } finally {
      setLoading(false);
    }
  };

  const sendEmailProtocol = async () => {
    if (!remoteLead) return;

    const targetEmail = formData.alternativeEmail || validatedGenerator?.email;
    if (!targetEmail) {
      toast.error('Recipient email address missing. Please enter an alternative email.');
      return;
    }

    setSendingEmail(true);
    try {
      const shareUrl = `${window.location.origin}/clinical-intake/${remoteLead._id}`;
      await api.post(`/leads/${remoteLead._id}/notify-clinical-link`, {
        channel: 'email',
        shareUrl,
        alternativeEmail: targetEmail,
        ccEmail: formData.alternativeCC,
        expiryTime: formData.linkExpiry,
        generatorName: validatedGenerator?.name,
        generatorPhone: validatedGenerator?.mobile,
        generatorEmail: validatedGenerator?.email
      });
      toast.success('Protocol Email dispatched via SMTP');
    } catch (error) {
      console.error('SMTP Protocol Failure:', error);
      toast.error(error.response?.data?.message || 'Failed to dispatch SMTP mail');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSubmit = async () => {
    // Validation
    if (!formData.patientName || !formData.patientPhone || !formData.patientAge || !formData.patientAddress || !formData.treatmentRequired) {
      toast.error('Please fill all required patient details');
      return;
    }

    // Strict Validation is waived if relying on Remote Intake Protocol
    if (!formData.remoteIntake) {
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
    }

    setLoading(true);
    try {
      // Create a clean payload with only the fields we want to save
      const payload = {
        patientName: formData.patientName,
        patientPhone: formData.patientPhone,
        patientAge: formData.patientAge ? parseInt(formData.patientAge, 10) : null,
        patientAddress: formData.patientAddress,
        treatmentRequired: formData.treatmentRequired,
        city: formData.patientAddress,

        // Map eligibility to existing fields
        hasAyushmanCard: formData.eligibilityMode === 'ayushman',
        paymentType: formData.eligibilityMode === 'cash' ? ['Cash'] : formData.eligibilityMode === 'insurance' ? ['Insurance'] : [],

        // Lead Generator Info
        leadGeneratedByType: validatedGenerator.type,
        leadGeneratedById: validatedGenerator.id,
        leadGeneratedByName: validatedGenerator.name,
        source: validatedGenerator.type,

        // Call Notes
        notes: formData.notes,
        createdBy: user._id,
        registrationStep: 5
      };

      // Add documents if any
      const documents = [];
      if (formData.ayushmanCardImage) {
        documents.push({ name: 'Ayushman Card', type: 'id_proof', url: formData.ayushmanCardImage });
      }
      if (formData.patientIdProof) {
        documents.push({ name: 'ID Proof', type: 'id_proof', url: formData.patientIdProof });
      }
      if (formData.medicalReports && formData.medicalReports.length > 0) {
        formData.medicalReports.forEach(rep => {
          documents.push({ name: rep.name || 'Medical Report', type: 'medical_report', url: rep.url });
        });
      }
      if (documents.length > 0) {
        payload.documents = documents;
      }

      const response = remoteLead
        ? await api.patch(`/leads/${remoteLead._id}`, payload)
        : await api.post('/leads', payload);

      const leadId = response.data.data._id;

      // 🏁 Include clinical flags in final verification
      await api.patch(`/leads/${leadId}`, {
        leadType: formData.leadType || 'lead_only',
        assignedHospital: formData.assignedHospital || null,
        isDoctorPerformingSurgery: (validatedGenerator.type === 'doctor' && formData.leadType === 'surgery') ? 'Yes' : 'No',
        isDoctorOnlyProvidingLead: (validatedGenerator.type === 'doctor' && formData.leadType === 'lead_only') ? 'Yes' : 'No',
        isSurgeryPerformedInTheirHospital: (validatedGenerator.type === 'hospital' && formData.leadType === 'surgery') ? 'Yes' : 'No',
        isHospitalOnlyProvidingLead: (validatedGenerator.type === 'hospital' && formData.leadType === 'lead_only') ? 'Yes' : 'No',
      });

      // If Remote Intake is active, trigger the notification (Server side backup)
      if (formData.remoteIntake) {
        try {
          const shareUrl = `${window.location.origin}/clinical-intake/${leadId}`;
          await api.post(`/leads/${leadId}/notify-clinical-link`, {
            channel: 'whatsapp',
            shareUrl,
            alternativePhone: formData.alternativePhone,
            alternativeEmail: formData.alternativeEmail
          });
          toast.success("Lead Saved & Protocols Dispatched!");
        } catch (notifyError) {
          console.error("Link notification failed:", notifyError);
          toast.success("Lead created. Please use manual protocols if needed.");
        }
      } else {
        toast.success('Lead Registered Successfully!');
      }

      // Clear Session Storage Locks after successful completion
      sessionStorage.removeItem('leadReg_step');
      sessionStorage.removeItem('leadReg_generatorMobile');
      sessionStorage.removeItem('leadReg_generatorType');
      sessionStorage.removeItem('leadReg_generator');
      sessionStorage.removeItem('leadReg_remoteLead');
      sessionStorage.removeItem('leadReg_formData');

      navigate(`/leads/${leadId}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">

        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200 mb-4">
            <ClipboardList className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Internal Lead Registration</h1>
          <p className="text-slate-500 font-medium">DOXEZ Surgical CRM • Command Center Flow</p>
        </div>

        {/* Progress Stepper */}
        <div className="flex items-center justify-between mb-12 relative px-4">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-200 -translate-y-1/2 z-0"></div>
          <div className={`absolute top-1/2 left-0 h-1 bg-indigo-600 -translate-y-1/2 z-0 transition-all duration-500`} style={{ width: `${((step - 1) / 3) * 100}%` }}></div>

          {[1, 2, 3, 4, 5].map((s) => {
            // Hide Step 2 visually for Marketing
            if (s === 2 && validatedGenerator?.type === 'marketing') return null;

            return (
              <div key={s} className="relative z-10 flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${step >= s ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-white text-slate-400 border-2 border-slate-200'
                  }`}>
                  {step > s ? <Check className="w-5 h-5" /> : s}
                </div>
                <span className={`text-[10px] font-black uppercase tracking-widest mt-2 ${step >= s ? 'text-indigo-600' : 'text-slate-400'}`}>
                  {s === 1 ? 'Source' : s === 2 ? 'Patient' : s === 3 ? 'Intent' : s === 4 ? 'Medical' : 'Confirm'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Form Container */}
        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/60 border border-slate-100 overflow-hidden">

          {/* STEP 1: VALIDATE GENERATOR */}
          {step === 1 && (
            <div className="p-8 md:p-12 animate-fadeIn">
              <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                <div className="p-3 bg-blue-50 rounded-2xl">
                  <UserPlus className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Identify Lead Generator</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Step 1: Partner Authentication</p>
                </div>
              </div>

              <div className="space-y-8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 ml-1">Who provided this lead?</label>
                  <div className="grid grid-cols-3 gap-4">
                    {['doctor', 'hospital', 'marketing'].map((type) => (
                      <button
                        key={type}
                        onClick={() => setGeneratorType(prev => prev === type ? '' : type)}
                        className={`py-4 rounded-2xl font-black text-sm uppercase tracking-wide transition-all border-2 ${generatorType === type
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100'
                            : 'bg-slate-50 border-transparent text-slate-500 hover:bg-slate-100'
                          }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 ml-1">Generator Mobile Number</label>
                  <div className="flex gap-4">
                    <div className="relative flex-1">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        type="tel"
                        value={generatorMobile}
                        onChange={(e) => setGeneratorMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="Enter 10-digit mobile"
                        className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-bold transition-all text-lg"
                      />
                    </div>
                    <button
                      onClick={handleValidateGenerator}
                      disabled={validatingGenerator || generatorMobile.length < 10}
                      className="px-8 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white font-black rounded-2xl transition-all flex items-center gap-2 shadow-lg shadow-indigo-100"
                    >
                      {validatingGenerator ? 'Searching...' : 'Validate'}
                      <Search className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 border-dashed">
                  <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                    <span className="text-indigo-600 font-black">Note:</span> Lead Generator must be registered in the system before you can proceed. If verification fails, ask CC support to register the partner first.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PATIENT DETAILS (Moved from 3) */}
          {step === 2 && (
            <div className="p-8 md:p-12 animate-fadeIn">
              <div className="flex items-center justify-between mb-10 pb-6 border-b border-slate-50">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-50 rounded-2xl">
                    <User className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">Patient Identity</h2>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Step 2: Core Patient Parameters</p>
                  </div>
                </div>
                {validatedGenerator && (
                  <div className="hidden md:flex flex-col items-end">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Generated By</span>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 rounded-full border border-indigo-100">
                        <div className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></div>
                        <span className="text-xs font-bold text-indigo-700">{validatedGenerator.name}</span>
                      </div>
                      <div className="flex items-center gap-3 pr-1">
                        <span className="text-[10px] font-bold text-slate-400 font-mono">{validatedGenerator.mobile}</span>
                        <span className="text-[10px] font-bold text-slate-300">•</span>
                        <span className="text-[10px] font-bold text-slate-400 truncate max-w-[150px]">{validatedGenerator.email}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Patient Full Name</label>
                  <input
                    type="text"
                    name="patientName"
                    value={formData.patientName}
                    onChange={handleInputChange}
                    placeholder="Full name as per ID"
                    className="w-full px-4 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Mobile Number</label>
                  <input
                    type="tel"
                    name="patientPhone"
                    value={formData.patientPhone}
                    onChange={handleInputChange}
                    placeholder="10-digit mobile"
                    className="w-full px-4 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-mono font-bold transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Age</label>
                  <input
                    type="number"
                    name="patientAge"
                    value={formData.patientAge}
                    onChange={handleInputChange}
                    placeholder="e.g. 45"
                    className="w-full px-4 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Treatment Required</label>
                  <input
                    type="text"
                    name="treatmentRequired"
                    value={formData.treatmentRequired}
                    onChange={handleInputChange}
                    placeholder="e.g. Laparoscopic Cholecystectomy"
                    className="w-full px-4 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                  />
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Detailed Address / City</label>
                  <textarea
                    name="patientAddress"
                    value={formData.patientAddress}
                    onChange={handleInputChange}
                    rows="3"
                    placeholder="Complete address for clinical matching"
                    className="w-full px-4 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-600 focus:bg-white rounded-2xl outline-none font-bold transition-all resize-none"
                  ></textarea>
                </div>
              </div>

              <div className="flex justify-between mt-12">
                <button
                  onClick={() => setStep(1)}
                  className="px-8 py-4 bg-white border-2 border-slate-200 text-slate-600 font-black rounded-2xl hover:bg-slate-50 transition-all flex items-center gap-2"
                >
                  <ArrowLeft className="w-5 h-5" /> Back to Source
                </button>
                <button
                  onClick={handlePatientContinue}
                  className="px-10 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2"
                >
                  Continue <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: STRATEGY & INTENT (Restored) */}
          {step === 3 && (
            <div className="p-8 md:p-12 animate-fadeIn flex-1">
              <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                <div className="p-3 bg-indigo-50 rounded-2xl">
                  <Stethoscope className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Strategy & Intent Alignment</h2>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Protocol Phase 3 for {validatedGenerator?.name}</p>
                </div>
              </div>

              <div className="space-y-12">
                {/* DOCTOR SPECIFIC: HOSPITAL PICKER */}
                {(validatedGenerator?.type === 'doctor' || validatedGenerator?.type === 'admin') && (
                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Target Operating Facility (Doctor's Choice)</label>
                    <SearchableSelect
                      options={hospitals}
                      value={formData.assignedHospital}
                      onChange={(id) => setFormData({ ...formData, assignedHospital: id })}
                      label="Select In-panel Hospital"
                      type="hospital"
                      placeholder="Search facility name..."
                    />
                  </div>
                )}

                {/* HOSPITAL SPECIFIC: INFO */}
                {validatedGenerator?.type === 'hospital' && (
                  <div className="p-8 bg-emerald-50 rounded-[2.5rem] border border-emerald-100 flex items-center gap-6">
                    <div className="w-16 h-16 bg-white rounded-3xl shadow-sm flex items-center justify-center">
                      <Building className="w-8 h-8 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Facility Ownership Detect</p>
                      <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight">{validatedGenerator?.name || 'Assigned Partner'}</h4>
                      <p className="text-xs font-bold text-slate-400">"Surgical operations will be audited for this facility."</p>
                    </div>
                  </div>
                )}

                {/* INTENT CHOICE: ONLY LEAD VS SURGERY */}
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 ml-1">Engagement Intent (As per Partner)</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[
                      {
                        id: 'lead_only',
                        label: validatedGenerator?.type === 'hospital' ? 'Providing Lead Only' : 'Referring - Lead Only',
                        desc: validatedGenerator?.type === 'hospital' ? 'Referral mode. Treatment elsewhere.' : 'Sharing case. DOXEZ handles facility.',
                        icon: Activity
                      },
                      {
                        id: 'surgery',
                        label: validatedGenerator?.type === 'doctor' ? 'Performing Surgery' : 'Operating in our Hospital',
                        desc: validatedGenerator?.type === 'doctor' ? 'Partner is the primary surgeon.' : 'Surgical procedure in-house.',
                        icon: Stethoscope
                      }
                    ].map((type) => (
                      <button
                        key={type.id}
                        onClick={() => setFormData({ ...formData, leadType: formData.leadType === type.id ? '' : type.id })}
                        className={`p-6 rounded-3xl border-2 transition-all flex items-start gap-4 text-left ${formData.leadType === type.id
                            ? 'border-indigo-600 bg-indigo-50 ring-4 ring-indigo-50 shadow-xl'
                            : 'border-slate-100 bg-white hover:border-slate-200'
                          }`}
                      >
                        <div className={`p-3 rounded-2xl ${formData.leadType === type.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                          <type.icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className={`font-black uppercase tracking-widest text-[11px] mb-1 ${formData.leadType === type.id ? 'text-indigo-700' : 'text-slate-700'}`}>{type.label}</p>
                          <p className="text-[10px] font-bold text-slate-400 leading-relaxed">{type.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-between mt-12 pt-8 border-t border-slate-50">
                <button
                  onClick={() => setStep(2)}
                  className="px-8 py-4 text-xs font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to Patient
                </button>
                <button
                  onClick={() => {
                    if (validatedGenerator?.type === 'doctor' && formData.leadType === 'surgery' && !formData.assignedHospital) {
                      return toast.error('Selection Required: Please select the operating hospital for this surgery.');
                    }
                    if (!formData.leadType) {
                      return toast.error('Strategy Missing: Please select the partner intent.');
                    }
                    // syncProgress(4);
                    const hasDocs = (remoteLead?.documents?.length > 0) || (formData?.medicalReports?.length > 0);
                    syncProgress(hasDocs ? 5 : 4);
                  }}
                  className="px-12 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 hover:scale-[1.02] flex items-center gap-3 transition-all"
                >
                  {/* Continue to Protocols <ArrowRight className="w-5 h-5" /> */}
                  {((remoteLead?.documents?.length > 0) || (formData?.medicalReports?.length > 0)) ? 'Continue to Audit' : 'Continue to Protocols'} <ArrowRight className="w-5 h-5" />

                </button>
              </div>
            </div>
          )}

          {/* STEP 4: MEDICAL & AYUSHMAN */}
          {step === 4 && (
            <div className="p-8 md:p-12 animate-fadeIn">
              <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                <div className="p-3 bg-indigo-50 rounded-2xl">
                  <Activity className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Clinical & Eligibility</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Step 4: Protocols and Schemes</p>
                </div>
              </div>

              <div className="space-y-10">
                {/* Eligibility Mode Selection */}
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-6 ml-1 text-center">Select Primary Eligibility Mode</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                      { id: 'ayushman', label: 'Ayushman Card', icon: CreditCard, color: 'indigo' },
                      { id: 'cash', label: 'Cash Payment', icon: Activity, color: 'emerald' },
                      { id: 'insurance', label: 'Private Insurance', icon: CheckCircle, color: 'blue' }
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        onClick={() => setFormData({ ...formData, eligibilityMode: formData.eligibilityMode === mode.id ? '' : mode.id })}
                        className={`p-8 rounded-[2.5rem] border-2 transition-all flex flex-col items-center gap-4 group ${formData.eligibilityMode === mode.id
                            ? `bg-white border-${mode.color}-600 ring-4 ring-${mode.color}-50 shadow-xl shadow-${mode.color}-100`
                            : 'bg-slate-50 border-transparent hover:bg-slate-100 opacity-60 hover:opacity-100'
                          }`}
                      >
                        <div className={`p-4 rounded-2xl transition-transform group-hover:scale-110 ${formData.eligibilityMode === mode.id ? `bg-${mode.color}-600 text-white` : 'bg-slate-200 text-slate-500'
                          }`}>
                          <mode.icon className="w-6 h-6" />
                        </div>
                        <span className={`text-sm font-black uppercase tracking-widest ${formData.eligibilityMode === mode.id ? `text-${mode.color}-700` : 'text-slate-500'
                          }`}>{mode.label}</span>
                        {formData.eligibilityMode === mode.id && <div className="p-1 bg-indigo-600 rounded-full text-white"><Check className="w-3 h-3" /></div>}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 🔗 REMOTE DOCUMENT PROTOCOL */}
                <div className="relative">
                  <div className={`p-8 rounded-[3rem] border-2 transition-all duration-500 ${formData.remoteIntake
                      ? 'bg-[#143E78] border-[#143E78] shadow-2xl shadow-blue-200 text-white'
                      : 'bg-white border-slate-100'
                    }`}>
                    <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                      <div className="flex items-center gap-4">
                        <div className={`p-4 rounded-2xl ${formData.remoteIntake ? 'bg-white/10 text-white' : 'bg-indigo-50 text-indigo-600'}`}>
                          <Share2 className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className={`text-xl font-black tracking-tight ${formData.remoteIntake ? 'text-white' : 'text-slate-800'}`}>Remote Document Protocol</h3>
                          <p className={`text-[10px] font-bold uppercase tracking-widest ${formData.remoteIntake ? 'text-blue-200' : 'text-slate-400'}`}>
                            {formData.remoteIntake ? 'Protocol Active: Collection Link will be generated' : 'Collect documents via secure external link'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setFormData({ ...formData, remoteIntake: !formData.remoteIntake })}
                        className={`px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${formData.remoteIntake
                            ? 'bg-white text-[#143E78] shadow-lg hover:scale-105'
                            : 'bg-slate-900 text-white hover:bg-black'
                          }`}
                      >
                        {formData.remoteIntake ? 'Cancel Remote' : 'Initiate Remote'}
                      </button>
                    </div>

                    {formData.remoteIntake && (
                      <div className="mt-8 pt-8 border-t border-white/10 animate-slideDown space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Generator Info */}
                          <div className="p-6 bg-white/5 rounded-3xl border border-white/10">
                            <p className="text-[10px] font-black text-blue-200 uppercase tracking-widest mb-4">Primary Recipient (Generator)</p>
                            <div className="space-y-3">
                              <div className="flex items-center gap-3">
                                <User className="w-4 h-4 text-white/60" />
                                <span className="text-sm font-bold">{validatedGenerator?.name}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <MessageSquare className="w-4 h-4 text-white/60" />
                                <span className="text-sm font-mono">{validatedGenerator?.mobile || 'N/A'}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <Mail className="w-4 h-4 text-white/60" />
                                <span className="text-sm font-bold truncate">{validatedGenerator?.email || 'N/A'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Alternative Input */}
                          <div className="p-6 bg-white/5 rounded-3xl border border-white/10">
                            <p className="text-[10px] font-black text-blue-200 uppercase tracking-widest mb-4">Alternative Protocol (Optional)</p>
                            <div className="space-y-4">
                              <div className="relative">
                                <MessageSquare className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                                <input
                                  type="text"
                                  placeholder="Alternative WhatsApp No."
                                  value={formData.alternativePhone}
                                  onChange={(e) => setFormData({ ...formData, alternativePhone: e.target.value })}
                                  className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-white/40 text-sm font-bold placeholder:text-white/20"
                                />
                              </div>
                              <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                                <input
                                  type="email"
                                  placeholder="CC Email Address."
                                  value={formData.alternativeCC}
                                  onChange={(e) => setFormData({ ...formData, alternativeCC: e.target.value })}
                                  className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-white/40 text-sm font-bold placeholder:text-white/20"
                                />
                              </div>
                              <div className="relative">
                                <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                                <select
                                  value={formData.linkExpiry}
                                  onChange={(e) => setFormData({ ...formData, linkExpiry: e.target.value })}
                                  className="w-full pl-12 pr-4 py-3 bg-white/10 border border-white/10 rounded-xl outline-none focus:border-white/40 text-sm font-bold appearance-none text-white/80"
                                >
                                  <option value="30" className="text-slate-900">Expires in 30 Mins</option>
                                  <option value="60" className="text-slate-900">Expires in 1 Hour</option>
                                  <option value="360" className="text-slate-900">Expires in 6 Hours</option>
                                  <option value="1440" className="text-slate-900">Expires in 24 Hours</option>
                                  <option value="10080" className="text-slate-900">Expires in 7 Days</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Quick Targets */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <button
                            onClick={() => setFormData({ ...formData, alternativePhone: validatedGenerator?.mobile || '' })}
                            className="text-[10px] font-black uppercase tracking-widest py-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all"
                          >
                            Use Generator Phone
                          </button>
                          <button
                            onClick={() => setFormData({ ...formData, alternativeEmail: validatedGenerator?.email || '' })}
                            className="text-[10px] font-black uppercase tracking-widest py-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all"
                          >
                            Use Generator Email
                          </button>
                          <button
                            onClick={() => setFormData({ ...formData, alternativePhone: '' })}
                            className="text-[10px] font-black uppercase tracking-widest py-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all"
                          >
                            Clear Phone
                          </button>
                          <button
                            onClick={() => setFormData({ ...formData, alternativeEmail: '' })}
                            className="text-[10px] font-black uppercase tracking-widest py-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all"
                          >
                            Clear Email
                          </button>
                        </div>
                        <div className="flex items-center gap-3 p-4 bg-blue-400/10 rounded-2xl border border-blue-400/20">
                          <Send className="w-4 h-4 text-blue-300" />
                          <p className="text-[10px] font-bold text-blue-100 uppercase tracking-wider">
                            {!remoteLead ? "Lead must be initialized to generate secure protocols." : "Protocol Active: Launch your preferred communication channel below."}
                          </p>
                        </div>

                        {remoteLead && remoteLead.documents?.length > 0 && (
                          <div className="space-y-4">
                            <div className="p-5 bg-emerald-500/20 border border-emerald-500/30 rounded-[24px] flex items-center justify-between animate-pulse">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                                  <CheckCircle className="w-6 h-6" />
                                </div>
                                <div>
                                  <h4 className="text-sm font-black text-white uppercase tracking-tight italic">Submission Received</h4>
                                  <p className="text-[10px] font-bold text-emerald-200 uppercase tracking-widest">
                                    {remoteLead.documents.length} Clinical Protocols Secured
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mb-1">Time Reflect</p>
                                <p className="text-xs font-mono font-bold text-white">{new Date(remoteLead.updatedAt).toLocaleTimeString()}</p>
                              </div>
                            </div>

                            {/* Render Actual Files for Visibility */}
                            <div className="space-y-2 max-h-[140px] overflow-y-auto pr-2 custom-scrollbar">
                              {remoteLead.documents.map((doc, idx) => (
                                <div key={idx} className="flex items-center justify-between bg-white/5 p-3 rounded-2xl border border-white/10">
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                                      <FileText className="w-4 h-4" />
                                    </div>
                                    <div>
                                      <p className="text-xs font-bold text-white truncate max-w-[150px]">{doc.name || 'Clinical Document'}</p>
                                      <p className="text-[9px] uppercase font-black text-white/40 tracking-widest leading-none mt-0.5">{doc.type}</p>
                                    </div>
                                  </div>
                                  <a
                                    href={doc.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 bg-white/10 text-white rounded-md hover:bg-white/20 transition-all"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </a>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {!remoteLead ? (
                          <button
                            onClick={initiateRemoteProtocol}
                            disabled={loading}
                            className="w-full py-4 bg-white text-[#143E78] rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50"
                          >
                            {loading ? 'Initializing Protocol...' : 'Initialize & Generate Link'}
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-4 animate-fadeIn">
                            <a
                              href={`https://wa.me/${formData.alternativePhone || validatedGenerator?.mobile}?text=${encodeURIComponent(`Hello ${formData.patientName}, please use this secure link to upload your medical documents: ${window.location.origin}/clinical-intake/${remoteLead._id}\n\nNote: Link expires in ${formData.linkExpiry === '30' ? '30 mins' : formData.linkExpiry === '60' ? '1 hour' : formData.linkExpiry === '1440' ? '24 hours' : formData.linkExpiry === '10080' ? '7 days' : formData.linkExpiry + ' mins'}.\n\nRegards,\nDOXEZ Clinical Team`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-center gap-2 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-emerald-900/20"
                            >
                              <MessageSquare className="w-4 h-4" /> WhatsApp Protocol
                            </a>
                            <button
                              onClick={sendEmailProtocol}
                              disabled={sendingEmail}
                              className="flex items-center justify-center gap-2 py-4 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-blue-900/20 disabled:opacity-50"
                            >
                              <Mail className="w-4 h-4" /> {sendingEmail ? 'Dispatching...' : 'Email Protocol'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {!formData.remoteIntake && (
                  <>
                    {/* 🆔 SECTION 1: IDENTITY PROOF */}
                    <div className="space-y-6">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-lg shadow-indigo-100 italic">ID</div>
                        <div>
                          <h3 className="font-black text-slate-800 tracking-tight leading-none mb-1">Identification Protocol</h3>
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Document verification phase 1</label>
                        </div>
                      </div>

                      <div className="p-8 bg-slate-50/50 rounded-[2.5rem] border border-slate-100">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          {/* Ayushman Card slotted specifically if active */}
                          {formData.eligibilityMode === 'ayushman' && (
                            <div className="space-y-4">
                              <p className="text-sm font-black text-slate-700">1.1 Ayushman Card</p>
                              <div className="border-2 border-dashed border-indigo-200 rounded-3xl p-6 flex flex-col items-center justify-center bg-white relative min-h-[180px] transition-all hover:bg-slate-50">
                                {formData.ayushmanCardImage ? (
                                  <div className="w-full h-full relative group">
                                    <img src={formData.ayushmanCardImage} className="w-full h-36 object-cover rounded-2xl shadow-xl border-4 border-white" alt="Ayushman Card" />
                                    <div className="absolute -top-3 -right-3 flex gap-2">
                                      <a
                                        href={formData.ayushmanCardImage}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-2.5 bg-indigo-600 text-white rounded-full shadow-xl hover:scale-110 transition-all border-2 border-white"
                                      >
                                        <Eye className="w-4 h-4" />
                                      </a>
                                      <button
                                        onClick={() => setFormData({ ...formData, ayushmanCardImage: null })}
                                        className="p-2.5 bg-red-500 text-white rounded-full shadow-xl hover:scale-110 transition-all border-2 border-white"
                                      >
                                        <XCircle className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    <input type="file" id="ayush-up" className="hidden" onChange={(e) => handleFileUpload(Array.from(e.target.files), 'ayushman')} accept="image/*" />
                                    <label htmlFor="ayush-up" className="flex flex-col items-center cursor-pointer group text-center">
                                      <CreditCard className="w-10 h-10 text-indigo-200 mb-3 group-hover:text-indigo-400 transition-all" />
                                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-indigo-600 transition-all">Select Card Image</p>
                                    </label>
                                  </>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Standard Identification Proof */}
                          <div className="space-y-4">
                            <p className="text-sm font-black text-slate-700">{formData.eligibilityMode === 'ayushman' ? '1.2 ID Proof' : 'Patient ID Proof'}</p>
                            <div className="border-2 border-dashed border-indigo-200 rounded-3xl p-6 flex flex-col items-center justify-center bg-white relative min-h-[180px] transition-all hover:bg-slate-50">
                              {formData.patientIdProof ? (
                                <div className="w-full h-full relative group">
                                  <img src={formData.patientIdProof} className="w-full h-36 object-cover rounded-2xl shadow-xl border-4 border-white" alt="ID Proof" />
                                  <div className="absolute -top-3 -right-3 flex gap-2">
                                    <a
                                      href={formData.patientIdProof}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-2.5 bg-indigo-600 text-white rounded-full shadow-xl hover:scale-110 transition-all border-2 border-white"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </a>
                                    <button
                                      onClick={() => setFormData({ ...formData, patientIdProof: null })}
                                      className="p-2.5 bg-red-500 text-white rounded-full shadow-xl hover:scale-110 transition-all border-2 border-white"
                                    >
                                      <XCircle className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <input type="file" id="id-up" className="hidden" onChange={(e) => handleFileUpload(Array.from(e.target.files), 'id_proof')} accept="image/*" />
                                  <label htmlFor="id-up" className="flex flex-col items-center cursor-pointer group text-center">
                                    <ShieldCheck className="w-10 h-10 text-indigo-200 mb-3 group-hover:text-indigo-400 transition-all" />
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-indigo-600 transition-all"> {formData.eligibilityMode === 'ayushman' ? 'Aadhaar / Voter ID' : 'Attach Identity Proof'} </p>
                                  </label>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        {formData.eligibilityMode === 'ayushman' && (
                          <p className="mt-6 text-[10px] font-black text-indigo-600 uppercase tracking-widest text-center bg-indigo-50 py-3 rounded-2xl border border-indigo-200 italic">Double-document protocol enforced for Ayushman leads</p>
                        )}
                      </div>
                    </div>

                    {/* 🏥 SECTION 2: MEDICAL INVESTIGATIONS */}
                    <div className="space-y-6">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm shadow-lg shadow-emerald-100 italic">MD</div>
                        <div>
                          <h3 className="font-black text-slate-800 tracking-tight leading-none mb-1">Diagnostic Protocol</h3>
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Medical documents & findings</label>
                        </div>
                      </div>

                      <div className="p-8 bg-slate-50/50 rounded-[2.5rem] border border-slate-100">
                        <div className="flex flex-col md:flex-row gap-8">
                          <div className="md:w-1/3">
                            <p className="text-sm font-black text-slate-700 mb-2">Clinical Reports</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase leading-relaxed mb-6 italic">Securely attach all patient clinical history for internal review.</p>

                            <input type="file" multiple id="rep-up" className="hidden" onChange={(e) => handleFileUpload(Array.from(e.target.files), 'medical')} />
                            <label htmlFor="rep-up" className="w-full flex items-center justify-center gap-2 px-6 py-5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase shadow-xl shadow-indigo-100 cursor-pointer hover:bg-indigo-700 transition-all group">
                              <Upload className="w-4 h-4 group-hover:-translate-y-1 transition-transform" /> Add findings ({formData.medicalReports.length}/15)
                            </label>
                          </div>

                          <div className="flex-1">
                            <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                              {formData.medicalReports.map((r, i) => (
                                <div key={i} className="flex items-center gap-4 p-4 bg-white border border-slate-100 rounded-2xl shadow-sm animate-fadeIn group">
                                  <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                                    <FileText className="w-5 h-5" />
                                  </div>
                                  <div className="flex-1 overflow-hidden">
                                    <p className="text-xs font-black text-slate-700 truncate">{r.name}</p>
                                    <p className="text-[9px] font-bold text-slate-400 uppercase">Verification Ready</p>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <a
                                      href={r.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-2 text-slate-400 hover:text-indigo-600 transition-all opacity-0 group-hover:opacity-100"
                                      title="Review Document"
                                    >
                                      <Eye className="w-5 h-5" />
                                    </a>
                                    <button
                                      onClick={() => {
                                        const up = [...formData.medicalReports];
                                        up.splice(i, 1);
                                        setFormData({ ...formData, medicalReports: up });
                                      }}
                                      className="p-2 text-slate-400 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                                      title="Remove"
                                    >
                                      <XCircle className="w-5 h-5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                              {formData.medicalReports.length === 0 && (
                                <div className="h-full min-h-[180px] flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center bg-white">
                                  <ClipboardList className="w-10 h-10 text-slate-100 mb-3" />
                                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest italic">Clinical documentation queue is empty</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <div className="flex justify-between mt-12">
                  <button
                    onClick={() => {
                      // const hasDocs = (remoteLead?.documents?.length > 0) || (formData?.medicalReports?.length > 0);
                      // setStep(hasDocs ? 3 : 4);
                      setStep(2);
                    }}
                    className="px-8 py-4 bg-white border-2 border-slate-200 text-slate-600 font-black rounded-2xl hover:bg-slate-50 transition-all flex items-center gap-2"
                  >
                    <ArrowLeft className="w-5 h-5" /> Back
                  </button>

                  {((remoteLead && remoteLead.documents?.length > 0) || formData.medicalReports.length > 0) && (
                    <button
                      onClick={() => syncProgress(5)}
                      className="px-10 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2"
                    >
                      Review Summary <ArrowRight className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW & CONFIRM */}
          {step === 5 && (
            <div className="p-8 md:p-12 animate-fadeIn">
              <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                <div className="p-3 bg-indigo-50 rounded-2xl">
                  <CheckCircle className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Finalized Audit</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Review Strategy Protocol before saving</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Summary Cards */}
                  <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Lead Source</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-bold">Generator:</span>
                        <span className="text-slate-900 font-black">{validatedGenerator.name}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-bold">Type:</span>
                        <span className="text-indigo-600 font-black uppercase text-xs">{validatedGenerator.type}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Patient Profile</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-bold">Patient:</span>
                        <span className="text-slate-900 font-black truncate ml-2">{formData.patientName}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-bold">Contact:</span>
                        <span className="text-slate-900 font-mono font-bold ml-2">{formData.patientPhone}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Strategy Alignment</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-bold">Intent:</span>
                        <span className="text-emerald-600 font-black uppercase text-xs">{formData.leadType === 'surgery' ? 'Surgery' : 'Lead Only'}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500 font-bold">Hospital:</span>
                        <span className="text-slate-900 font-black truncate ml-2">
                          {formData.assignedHospital
                            ? (hospitals.find(h => h._id === formData.assignedHospital)?.hospitalName || 'Target Site Selected')
                            : (validatedGenerator.type === 'hospital' ? validatedGenerator.name : 'TBD')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {(() => {
                    const compiledDocs = [];
                    if (formData.patientIdProof) compiledDocs.push({ name: 'Primary ID Proof', type: 'id_proof', url: formData.patientIdProof });
                    if (formData.ayushmanCardImage) compiledDocs.push({ name: 'Ayushman Card', type: 'ayushman_card', url: formData.ayushmanCardImage });
                    formData.medicalReports.forEach((r, i) => compiledDocs.push({ name: r.name || `Medical Report ${i + 1}`, type: 'medical_report', url: r.url }));
                    if (remoteLead?.documents) {
                      remoteLead.documents.forEach(d => compiledDocs.push(d));
                    }

                    return (
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 md:col-span-2">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Documents Compiled ({compiledDocs.length})</h3>
                        {compiledDocs.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {compiledDocs.map((doc, idx) => (
                              <a key={idx} href={doc.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 transition-all group">
                                <FileText className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                                <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]" title={doc.name}>{doc.name}</span>
                              </a>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs font-bold text-slate-400 italic">No documents attached to this protocol.</p>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="p-8 bg-[#143E78] text-white rounded-[2.5rem] shadow-xl shadow-blue-900/20">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div>
                      <p className="text-[10px] font-black text-blue-200 uppercase tracking-widest mb-2">Internal Auditor</p>
                      <p className="text-sm font-black">{user.firstName} {user.lastName} (CC/Admin)</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-blue-200 uppercase tracking-widest mb-2">Protocol Status</p>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#10b981]"></div>
                        <p className="text-sm font-black">All Checks Validated</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-blue-200 uppercase tracking-widest mb-2">Registration ID</p>
                      <p className="text-sm font-black uppercase text-blue-300">AUTO_GENERATE_SEQ</p>
                    </div>
                  </div>
                </div>

                <div className="p-8 border-2 border-slate-100 rounded-3xl">
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Clinical Notes for Case Opening</h3>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Enter any additional call notes, patient concerns or surgery timing expectations..."
                    className="w-full px-0 bg-transparent border-none focus:ring-0 font-bold text-slate-700 placeholder:text-slate-300 min-h-[100px] resize-none"
                  ></textarea>
                </div>
              </div>

              <div className="flex justify-between mt-12">
                <button
                  onClick={() => {
                    // setStep(4)
                    const hasDocs = (remoteLead?.documents?.length > 0) || (formData?.medicalReports?.length > 0);
                    setStep(hasDocs ? 3 : 4);
                  }}
                  className="px-8 py-4 bg-white border-2 border-slate-200 text-slate-600 font-black rounded-2xl hover:bg-slate-50 transition-all flex items-center gap-2"
                >
                  <ArrowLeft className="w-5 h-5" /> {((remoteLead?.documents?.length > 0) || (formData?.medicalReports?.length > 0)) ? 'Adjust Strategy' : 'Adjust Details'}
                </button>

                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="px-12 py-4 bg-emerald-500 text-white font-black rounded-2xl shadow-xl shadow-emerald-200 hover:bg-emerald-600 transition-all flex items-center justify-center gap-3"
                >
                  {loading ? (
                    'Initiating Pipeline...'
                  ) : (
                    <>
                      Confirm & Create Lead
                      <CheckCircle className="w-6 h-6" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Info */}
        <p className="text-center text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mt-8">
          DOXEZ INTERNAL SYSTEMS v2.4 • SYSTEM TIMESTAMP: {new Date().toLocaleTimeString()}
        </p>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideDown {
          from { opacity: 0; max-height: 0; }
          to { opacity: 1; max-height: 500px; }
        }
        .animate-fadeIn { animation: fadeIn 0.5s ease-out forwards; }
        .animate-slideDown { animation: slideDown 0.4s cubic-bezier(0, 1, 0, 1) forwards; overflow: hidden; }
      `}</style>
    </div>
  );
};

export default LeadRegistrationCC;
