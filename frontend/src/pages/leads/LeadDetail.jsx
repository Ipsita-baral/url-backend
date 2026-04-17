import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Phone, FileText, CheckCircle, MessageSquare, Upload, Calendar, Search, ArrowLeft, Activity, Mail, Send, Copy, Image, ExternalLink, Share2, AlertCircle, LayoutGrid, ChevronRight, Share, MapPin, PhoneCall, Bed, CheckCircle2, AlertTriangle, HelpCircle, Building2, UserPlus, Stethoscope, Trash2, X, XCircle, RefreshCcw, Download, Lock, Unlock } from 'lucide-react';
import SearchableSelect from '../../components/common/SearchableSelect';
import { useSocket } from '../../hooks/useSocket';

const LeadDetail = () => {
   const { id } = useParams();
   const navigate = useNavigate();
   const { user } = useAuth();
   const canManagePipeline = ["admin", "customer_care"].includes(user?.role);

   const [lead, setLead] = useState(null);
   const [loading, setLoading] = useState(true);
   const [updating, setUpdating] = useState(false);
   const [stakeholderNote, setStakeholderNote] = useState('');
   const [addingNote, setAddingNote] = useState(false);

   const handleAddNote = async () => {
      if (!stakeholderNote.trim()) return;
      setAddingNote(true);
      try {
         const response = await api.post(`/leads/${id}/notes`, { content: stakeholderNote });
         setLead(response.data.data);
         setStakeholderNote('');
         toast.success('Note added to timeline');
      } catch (error) {
         toast.error('Failed to add note');
      } finally {
         setAddingNote(false);
      }
   };

   // Dynamic Form States for 10-Stage Pipeline
   const [screeningForm, setScreeningForm] = useState({
      eligibility: true, conditionSuitable: true, complications: '', patientWilling: true, timeline: 'Immediate', followUpDate: '', followUpNotes: ''
   });
   const [clinicalForm, setClinicalForm] = useState({
      doctorReviewDone: true,
      surgeryFeasible: true,
      anaesthesiaClearance: true,
      riskLevel: 'Low',
      isFit: true,
      reviewingDoctorId: ''
   });
   const [assignmentForm, setAssignmentForm] = useState({ assignedSurgeon: '', assignedAnesthetist: '', assignedHospital: '' });
   const [schedulingForm, setSchedulingForm] = useState({ surgeryDate: '', otSlot: '', surgeonConfirmed: true, anaesthetistConfirmed: true });
   const [intakeStep, setIntakeStep] = useState(1);
   const [intakeForm, setIntakeForm] = useState({
      insurance: { hasAyushmanCard: 'No' },
      reportType: '',
      readinessDate: '',
      medicalDetails: {
         history: { currentIllness: '', pastDiseases: '', previousSurgeries: '', familyHistory: '' },
         medications: { currentMedicines: '', bloodThinners: '', steroids: '', otherTreatments: '' },
         allergies: { drugAllergy: '', foodAllergy: '', anesthesiaAllergy: '' },
         vitals: { bp: '', sugarLevel: '', weight: '', height: '', oxygenLevel: '', heartCondition: '' }
      }
   });

   // Lookups
   const [doctors, setDoctors] = useState([]);
   const [hospitals, setHospitals] = useState([]);
   const [selectedFiles, setSelectedFiles] = useState([]);
   const fileInputRef = useRef(null);

   // Follow-up system state
   const [notInterestedReason, setNotInterestedReason] = useState('');
   const [showNotInterestedModal, setShowNotInterestedModal] = useState(false);
   const [showRevertModal, setShowRevertModal] = useState(false);
   const [followUpAction, setFollowUpAction] = useState(null); // 'not_ready'
   const [rescheduleDate, setRescheduleDate] = useState('');
   const [rescheduleNotes, setRescheduleNotes] = useState('');
   const [showReadyModal, setShowReadyModal] = useState(false);
   const [readyFormData, setReadyFormData] = useState({ readinessDate: '', notes: '', confirmed: false, hasAyushmanCard: 'No' });
   const [ayushmanFile, setAyushmanFile] = useState(null);
   const [shareForm, setShareForm] = useState({ email: '', whatsapp: '' });
   const [callStatus, setCallStatus] = useState('initial'); // 'initial', 'documents_yes', 'documents_no'
   const [sharingChannel, setSharingChannel] = useState(null); // 'patient', 'hospital'
   const [hospitalProcess, setHospitalProcess] = useState('assignment'); // 'assignment', 'bed_check', 'tests_ongoing'
   const [showHospitalChange, setShowHospitalChange] = useState(false);
   const [previewFile, setPreviewFile] = useState(null);
   const intakeRef = useRef(null);

   const { socket } = useSocket();

   useEffect(() => {
      fetchLead();
      if (user?.role === 'admin' || user?.role === 'customer_care') {
         fetchDoctorsAndHospitals();
      }
   }, [id]);

   // 📡 REAL-TIME: Listen for patient document submissions
   useEffect(() => {
      if (!socket || !id) return;

      socket.on('lead_updated', (data) => {
         console.log('Lead Detail Socket Event:', data);
         if (data.leadId === id) {
            toast.success(`Submission Received: ${data.patientName} uploaded documents!`, {
               duration: 5000,
               icon: '✅'
            });

            // Refresh the lead data to show new documents
            fetchLead();

            // If this is a document submission update
            if (data.type === 'document_uploaded' || data.documentCount !== undefined) {
               setIntakeStep(6);
               toast.success(`Documents Received: ${data.patientName} uploaded reports!`);
            }

            // If this is a doctor review submission
            if (data.type === 'doctor_review_submitted') {
               toast.success(`Doctor Review: ${data.patientName} is ${data.reviewDecision}!`, {
                  duration: 6000,
                  icon: data.reviewDecision === 'Surgery Possible' ? '✅' : '⚠️'
               });
            }
         }
      });

      return () => {
         socket.off('lead_updated');
      };
   }, [socket, id]);

   useEffect(() => {
      if (lead) {
         setAssignmentForm({
            assignedSurgeon: lead.assignedSurgeon?._id || lead.assignedSurgeon || lead.leadProviderDoctorId?._id || lead.leadProviderDoctorId || '',
            assignedAnesthetist: lead.assignedAnesthetist?._id || lead.assignedAnesthetist || '',
            assignedHospital: lead.assignedHospital?._id || lead.assignedHospital || lead.leadProviderHospitalId?._id || lead.leadProviderHospitalId || ''
         });
         setSchedulingForm({
            surgeryDate: lead.schedulingData?.surgeryDate ? new Date(lead.schedulingData.surgeryDate).toISOString().split('T')[0] : '',
            otSlot: lead.schedulingData?.otSlot || '',
            surgeonConfirmed: true,
            anaesthetistConfirmed: true
         });
         const hId = lead.assignedHospital?._id || lead.assignedHospital ||
            lead.leadProviderHospitalId?._id || lead.leadProviderHospitalId ||
            (lead.leadGeneratedByType === 'hospital' ? lead.leadGeneratedById : null);

         if (hId) {
            setHospitalProcess('bed_check');
         }

         // 🔄 PERSISTENCE Part A: Resume from last saved intake step if applicable
         if (lead.registrationStep && intakeStep === 1) {
            setIntakeStep(lead.registrationStep);
         }

         // 🔄 PERSISTENCE Part B: Load saved form data into local state
         if (lead.clinicalIntake) {
            setIntakeForm(prev => ({
               ...prev,
               ...lead.clinicalIntake,
               medicalDetails: {
                  ...prev.medicalDetails,
                  ...(lead.clinicalIntake.medicalDetails || {})
               },
               insurance: {
                  ...prev.insurance,
                  ...(lead.clinicalIntake.insurance || {})
               }
            }));
         }
      }
   }, [lead]);

   // 💾 PERSISTENCE: Save progress and form data whenever intake step changes
   useEffect(() => {
      const saveProgress = async () => {
         // Don't save if step is still 1 (unless it was already something else) or matches current server state
         if (!lead || !intakeStep || intakeStep === lead.registrationStep) return;

         try {
            await api.patch(`/leads/${id}`, {
               registrationStep: intakeStep,
               clinicalIntake: {
                  ...lead.clinicalIntake,
                  ...intakeForm
               }
            });
            console.log(`Workflow progress saved: Step ${intakeStep}`);
         } catch (error) {
            console.error('Failed to sync workflow progress:', error);
         }
      };

      // Delay slightly to ensure states are settled
      const timer = setTimeout(saveProgress, 500);
      return () => clearTimeout(timer);
   }, [intakeStep, id, intakeForm, lead?.registrationStep]);

   const fetchLead = async () => {
      try {
         const response = await api.get(`/leads/${id}`);
         setLead(response.data.data);
      } catch (error) {
         toast.error('Failed to load lead details');
         navigate('/leads');
      } finally {
         setLoading(false);
      }
   };

   // 🏥 RESOLVE ASSIGNED HOSPITAL
   const resolvedHospital = useMemo(() => {
      if (!lead) return null;

      // ✅ PRIORITY 1: Backend already populated the hospital object with hospitalName
      if (lead.assignedHospital?.hospitalName) return lead.assignedHospital;
      if (lead.leadProviderHospitalId?.hospitalName) return lead.leadProviderHospitalId;

      // ✅ PRIORITY 2: Resolve from local hospitals list using IDs
      const hId = (lead.assignedHospital?._id || lead.assignedHospital ||
         lead.leadProviderHospitalId?._id || lead.leadProviderHospitalId ||
         (lead.leadGeneratedByType === 'hospital' ? lead.leadGeneratedById : null));

      if (!hId || !hospitals.length) return null;

      return hospitals.find(h =>
         h._id?.toString() === hId?.toString() ||
         h.id?.toString() === hId?.toString() ||
         h._id?.toString() === hId?.$oid?.toString()
      ) || null;
   }, [lead, hospitals]);

   useEffect(() => {
      if (resolvedHospital) {
         setHospitalProcess('bed_check');
      }
   }, [resolvedHospital]);

   const fetchDoctorsAndHospitals = async () => {
      try {
         const [doctorsRes, hospitalsRes] = await Promise.all([
            api.get('/doctors?limit=100'),
            api.get('/hospitals?limit=100')
         ]);
         setDoctors(doctorsRes.data.data.doctors || []);
         setHospitals(hospitalsRes.data.data.hospitals || []);
      } catch (error) {
         console.error('Failed to load doctors and hospitals');
      }
   };

   const handleStageTransition = async (nextStatus, payload) => {
      setUpdating(true);
      try {
         await api.put(`/leads/${id}/status`, {
            status: nextStatus,
            payload
         });
         toast.success(`Pipeline advanced to: ${nextStatus.replace(/_/g, ' ')}`);
         fetchLead();
      } catch (err) {
         toast.error(err.response?.data?.message || 'Transition Fault: Please check checklist items.');
      } finally {
         setUpdating(false);
      }
   };

   const onFileSelect = (e, customTag = 'medical_report') => {
      const files = Array.from(e.target.files);
      if (files.length === 0) return;

      if (selectedFiles.length + files.length > 10) {
         return toast.error('Upload Limit: Maximum 10 documents per stage allowed.');
      }

      const taggedFiles = files.map(file => {
         // Create a unique identifier for the file to handle tagging
         file.customTag = customTag;
         return file;
      });

      setSelectedFiles(prev => [...prev, ...taggedFiles]);
      toast.success(`${files.length} documents added to staging (${customTag.replace(/_/g, ' ')})`);
      e.target.value = '';
   };

   const handleFilePreview = (file) => {
      if (file instanceof File) {
         const url = URL.createObjectURL(file);
         setPreviewFile({
            url,
            name: file.name,
            type: file.type,
            isPDF: file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
         });
      } else {
         setPreviewFile({
            ...file,
            isPDF: file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf') || file.url?.toLowerCase().endsWith('.pdf')
         });
      }
   };

   const handleClinicalUpload = async () => {
      // Stage 4 Validation: require Identity Proof + (Medical Doc OR Ayushman)
      const currentDocs = lead.documents || [];
      const idProofs = currentDocs.filter(d => d.type === 'id_proof');
      const medicalReports = currentDocs.filter(d => d.type === 'medical_report');
      const hasAyushman = lead.clinicalIntake?.insurance?.hasAyushmanCard === 'Yes' &&
         (currentDocs.some(d => d.type === 'ayushman_card') || selectedFiles.some(f => f.customTag === 'ayushman_card'));

      const stagedId = selectedFiles.filter(f => f.customTag === 'id_proof');
      const stagedMedical = selectedFiles.filter(f => f.customTag === 'medical_report');

      // Global Compliance Check for final verification (Step 6)
      if (intakeStep === 6) {
         if (!intakeForm.readinessDate && !lead.clinicalIntake?.readinessDate) {
            return toast.error('Compliance Block: Surgery Readiness Date is mandatory for clearance.');
         }

         const hasIdDocs = idProofs.length > 0 || stagedId.length > 0;
         const hasMedicalDocs = medicalReports.length > 0 || stagedMedical.length > 0 || hasAyushman;

         if (!hasIdDocs) {
            return toast.error('Compliance Block: At least 1 Identity Proof required.');
         }
         if (!hasMedicalDocs) {
            return toast.error('Compliance Block: At least 1 Medical Report or Ayushman Card required.');
         }
      }

      setUpdating(true);
      try {
         let newDocs = [];
         if (selectedFiles.length > 0) {
            const formData = new FormData();
            selectedFiles.forEach(file => formData.append('documents', file));
            const uploadRes = await api.post('/upload', formData, {
               headers: {
                  'Content-Type': 'multipart/form-data',
                  'Authorization': `Bearer ${localStorage.getItem('token')}`
               }
            });
            newDocs = uploadRes.data.data.files.map((f, i) => ({
               name: selectedFiles[i].name,
               type: selectedFiles[i].customTag || 'medical_report',
               url: f.url,
               source: 'CC'
            }));
         }

         const payload = {
            documents: newDocs,
            clinicalIntake: {
               ...intakeForm,
               insurance: {
                  ...intakeForm.insurance,
                  hasAyushmanCard: lead.clinicalIntake?.insurance?.hasAyushmanCard || intakeForm.insurance?.hasAyushmanCard
               },
               hospitalProcessStatus: hospitalProcess === 'tests_ongoing' ? 'completed' : 'pending'
            }
         };

         await api.put(`/leads/${id}/status`, {
            status: 'doc_verification',
            payload
         });

         toast.success('Clinical Intake Verified & Pipeline Advanced');
         setSelectedFiles([]);
         setIntakeStep(1); // Reset step for next use if any
         fetchLead();
      } catch (err) {
         toast.error(err.response?.data?.message || 'Verification Protocol failed.');
      } finally {
         setUpdating(false);
      }
   };

   const handleSendClinicalLink = async (channel) => {
      if (channel === 'email' && !shareForm.email) return toast.error('Enter email address');
      if (channel === 'whatsapp' && !shareForm.whatsapp) return toast.error('Enter WhatsApp number');

      setUpdating(true);
      try {
         const basePath = sharingChannel === 'hospital' ? '/hospital-submit-reports' : '/submit-reports';
         const shareUrl = `${window.location.origin}${basePath}/${id}`;
         await api.post(`/leads/${id}/notify-clinical-link`, {
            channel,
            shareUrl,
            alternativeEmail: shareForm.email,
            alternativePhone: shareForm.whatsapp
         });
         toast.success(`Submission link shared via ${channel}`);
      } catch (err) {
         toast.error(err.response?.data?.message || 'Sharing failed.');
      } finally {
         setUpdating(false);
      }
   };

   const handleSendDoctorReviewLink = async () => {
      if (!clinicalForm.reviewingDoctorId) return toast.error('Please select a doctor first');

      setUpdating(true);
      try {
         await api.post(`/leads/${id}/notify-doctor-review`, {
            doctorId: clinicalForm.reviewingDoctorId
         });
         toast.success('Surgical review link sent to doctor via WhatsApp & Email');
         fetchLead();
      } catch (err) {
         toast.error(err.response?.data?.message || 'Failed to send review link');
      } finally {
         setUpdating(false);
      }
   };

   const handleToggleClosure = async () => {
      setUpdating(true);
      try {
         // If it is already closed, use the reopen endpoint to restore status
         if (lead.isGloballyClosed || lead.status === 'not_interested') {
            const response = await api.put(`/leads/${id}/reopen`);
            setLead(response.data.data);
            toast.success('Lead resumed at previous stage');
         } else {
            const response = await api.put(`/leads/${id}/toggle-closure`);
            setLead(response.data.data);
            toast.success('Lead archived/closed');
         }
      } catch (err) {
         toast.error('Failed to update lead status');
      } finally {
         setUpdating(false);
      }
   };

   const handleReopenLead = async (isReverting = false) => {
      setUpdating(true);
      try {
         const response = await api.put(`/leads/${id}/reopen`, { revertToScreening: isReverting });
         setLead(response.data.data);
         toast.success(isReverting ? 'Lead reverted to Follow-up queue' : 'Lead reopened at previous stage');
         setShowRevertModal(false); // 🛡️ Fix: Close modal after success
         fetchLead();
      } catch (err) {
         toast.error('Failed to reopen lead');
      } finally {
         setUpdating(false);
      }
   };

   const handleMarkNotInterested = async () => {
      if (!notInterestedReason.trim()) return toast.error('Please provide a reason.');
      setUpdating(true);
      try {
         await api.post(`/leads/${id}/not-interested`, { reason: notInterestedReason });
         toast.success('Lead marked as not interested');
         setShowNotInterestedModal(false);
         fetchLead();
      } catch (err) {
         toast.error('Failed to update stage');
      } finally {
         setUpdating(false);
      }
   };

   // Existing handleRevertLead is at line 442

   const handleFollowUpAction = async (action) => {
      if (action === 'ready') {
         setShowReadyModal(true);
         return;
      }
      if (action === 'not_ready' && !rescheduleDate) return toast.error('Set follow-up date first');
      if (action === 'not_interested' && !notInterestedReason) return toast.error('Select closure reason');

      setUpdating(true);
      try {
         await api.post(`/leads/${id}/follow-up-action`, {
            action,
            newDate: rescheduleDate,
            newNotes: rescheduleNotes,
            reason: notInterestedReason
         });
         toast.success('Follow-up Status Updated');
         setFollowUpAction(null);
         setRescheduleDate('');
         setRescheduleNotes('');
         setNotInterestedReason('');
         fetchLead();
      } catch (err) {
         toast.error(err.response?.data?.message || 'Action Protocol Failed');
      } finally {
         setUpdating(false);
      }
   };

   const handleConfirmReady = async () => {
      if (!readyFormData.readinessDate) return toast.error('Readiness date is required');
      if (!readyFormData.confirmed) return toast.error('Please confirm patient readiness');

      setUpdating(true);
      try {
         let ayushmanDoc = [];
         if (readyFormData.hasAyushmanCard === 'Yes' && ayushmanFile) {
            const formData = new FormData();
            formData.append('documents', ayushmanFile);
            const uploadRes = await api.post('/upload', formData, {
               headers: { 'Content-Type': 'multipart/form-data', 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            ayushmanDoc = uploadRes.data.data.files.map((f, i) => ({
               name: ayushmanFile.name,
               type: 'ayushman_card',
               url: f.url,
               source: 'CC'
            }));
         }

         await api.put(`/leads/${id}/status`, {
            status: 'patient_ready',
            payload: {
               readinessDate: readyFormData.readinessDate,
               notes: readyFormData.notes,
               documents: ayushmanDoc,
               clinicalIntake: {
                  insurance: { hasAyushmanCard: readyFormData.hasAyushmanCard }
               },
               ...(lead.status === 'new' && { screeningData: screeningForm })
            }
         });
         toast.success('Patient Ready: Moving to Clinical Intake');
         setShowReadyModal(false);
         setAyushmanFile(null);
         await fetchLead();
         setIntakeStep(1); // 🚀 Protocol: Immediately reset UI to CC Call stage
         // Smooth scroll to intake form
         setTimeout(() => {
            intakeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
         }, 500);
      } catch (err) {
         toast.error(err.response?.data?.message || 'Transition Failed');
      } finally {
         setUpdating(false);
      }
   };

   const handleSendPaymentLink = async () => {
      setUpdating(true);
      try {
         await api.post(`/leads/${id}/notify-payment`);
         toast.success('Payment link dispatched');
      } catch (err) {
         toast.error('Failed to send payment link');
      } finally {
         setUpdating(false);
      }
   };

   const getStatusColor = (status) => {
      const colors = {
         new: 'bg-blue-50 text-blue-600 border-blue-100',
         screening: 'bg-yellow-50 text-yellow-600 border-yellow-100',
         patient_ready: 'bg-emerald-50 text-emerald-600 border-emerald-100',
         doc_verification: 'bg-purple-50 text-purple-600 border-purple-100',
         clinical_approval: 'bg-indigo-50 text-indigo-600 border-indigo-100',
         hospital_assignment: 'bg-blue-50 text-blue-700 border-blue-200',
         scheduling: 'bg-violet-50 text-violet-600 border-violet-100',
         payment_pending: 'bg-orange-50 text-orange-600 border-orange-100',
         paid: 'bg-emerald-50 text-emerald-600 border-emerald-100',
         surgery: 'bg-pink-50 text-pink-600 border-pink-100',
         closure: 'bg-slate-50 text-slate-600 border-slate-200',
         payout_processing: 'bg-slate-100 text-slate-800 border-slate-200',
         not_interested: 'bg-red-50 text-red-600 border-red-100'
      };
      return colors[status] || 'bg-gray-50 text-gray-600 border-gray-100';
   };

   const pipelineStages = [
      { key: 'new', label: 'Intake' },
      { key: 'screening', label: 'Screening' },
      { key: 'patient_ready', label: 'Readiness' },
      { key: 'doc_verification', label: 'Clinical Portfolio' },
      { key: 'clinical_approval', label: 'Surgeon Protocol' },
      { key: 'hospital_assignment', label: 'Team Deployment' },
      { key: 'scheduling', label: 'OT Scheduling' },
      { key: 'payment_pending', label: 'Payment Links' },
      { key: 'paid', label: 'Paid / Confirmed' },
      { key: 'surgery', label: 'Live Surgery' },
      { key: 'closure', label: 'Post-Op' },
      { key: 'payout_processing', label: 'Payout' }
   ];

   const currentStageIndex = pipelineStages.findIndex(s => s.key === lead?.status);

   if (loading) return (
      <div className="flex items-center justify-center min-h-[400px]">
         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#143E78]"></div>
      </div>
   );
   if (!lead) return <div className="p-8 text-center bg-white rounded-xl shadow-sm border border-red-100 text-red-500 font-bold">Error: Lead Not Found</div>;

   return (
      <div className="space-y-4 sm:space-y-6 lg:space-y-8 animate-fadeIn">

         {/* 🏅 PREMIUM PIPELINE NAVIGATOR */}
         <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-xl shadow-slate-200/50 border border-slate-100 border-t-8 border-t-[#143E78]">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8 sm:mb-10">
               <div className="flex items-center gap-4">
                  <Link to="/leads" className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl transition-all border border-slate-100 shadow-sm">
                     <ArrowLeft className="w-5 h-5 text-[#143E78]" />
                  </Link>
                  <div>
                     <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">Stage Discovery: {lead.patientName}</h1>
                     <p className="text-xs font-black text-slate-400 uppercase tracking-widest mt-0.5">Pipeline Identity: {lead.leadId || id.slice(-8).toUpperCase()}</p>
                  </div>
               </div>
               <div className="flex items-center gap-3">
                  {/* Close Lead Toggle Button */}
                  {canManagePipeline && (
                     <button
                        onClick={handleToggleClosure}
                        className={`flex items-center gap-2 px-4 py-2 border rounded-full font-black text-[10px] uppercase tracking-widest transition-all ${lead.isGloballyClosed
                           ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-100'
                           : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                           }`}
                     >
                        {lead.isGloballyClosed ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        {lead.isGloballyClosed ? 'Re-open Lead' : 'Close Lead'}
                     </button>
                  )}

                  <div className={`hidden sm:flex px-3 sm:px-5 py-2 ${lead.status === 'not_interested' ? 'bg-red-50 border-red-100' : 'bg-indigo-50 border-indigo-100'} border rounded-full items-center gap-3`}>
                     <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${lead.status === 'not_interested' ? 'text-red-600' : 'text-indigo-600'}`}>
                        {lead.status === 'not_interested' ? 'DEAL CLOSED / ARCHIVED' : lead.status?.replace(/_/g, ' ')}
                     </span>
                     <div className={`w-2 h-2 rounded-full ${lead.status === 'not_interested' ? 'bg-red-500' : 'bg-indigo-500 animate-pulse'}`}></div>
                  </div>
               </div>
            </div>

            <div className="overflow-x-auto pb-2">
               <div className="relative min-w-[700px] px-2">
                  <div className={`absolute top-[30px] left-12 right-12 h-1 ${lead.status === 'not_interested' ? 'bg-red-100' : 'bg-slate-100'} rounded-full`}>
                     <div className={`absolute top-0 left-0 h-1 ${lead.status === 'not_interested' ? 'bg-red-600' : 'bg-indigo-600'} rounded-full transition-all duration-1000`} style={{ width: `${lead.status === 'not_interested' ? 100 : Math.max(0, (currentStageIndex / (pipelineStages.length - 1)) * 100)}%` }}></div>
                  </div>

                  <div className="flex justify-between relative">
                     {pipelineStages.map((stage, idx) => {
                        const isPassed = lead.status === 'not_interested' ? false : idx < currentStageIndex;
                        const isCurrent = lead.status === 'not_interested' ? false : idx === currentStageIndex;
                        const isClosed = lead.status === 'not_interested';
                        return (
                           <div key={stage.key} className="flex flex-col items-center group cursor-pointer">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-4 transition-all duration-500 z-10 ${isClosed ? 'bg-red-50 border-red-200 text-red-300' : isPassed ? 'bg-[#143E78] border-[#143E78] text-white' : isCurrent ? 'bg-white border-[#143E78] text-[#143E78] scale-125 shadow-xl ring-4 ring-blue-50' : 'bg-white border-slate-100 text-slate-200'}`}>
                                 {isClosed ? <XCircle className="w-4 h-4" /> : isPassed ? <CheckCircle className="w-4 h-4" /> : <span className="text-[8px] font-black">{idx + 1}</span>}
                              </div>
                              <span className={`text-[8px] font-black uppercase tracking-tight mt-3 text-center w-12 transition-all ${isClosed ? 'text-red-300' : isCurrent ? 'text-indigo-600 scale-110' : 'text-slate-400 opacity-40'}`}>
                                 {stage.label}
                              </span>
                           </div>
                        );
                     })}
                  </div>
               </div>
            </div>
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* LEFT COMPONENT */}
            <div className="lg:col-span-1 space-y-6">
               <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <h2 className="text-[16px] font-bold text-gray-800 border-b pb-2 mb-4">Patient Dossier</h2>
                  <div className="space-y-3">
                     <div><p className="text-xs text-gray-500 uppercase font-semibold">Name</p><p className="font-bold text-lg">{lead.patientName}</p></div>
                     <div><p className="text-xs text-gray-500 uppercase font-semibold">Phone</p><p className="font-semibold">{lead.patientPhone}</p></div>
                     <div><p className="text-xs text-gray-500 uppercase font-semibold">Med. Need</p><p className="font-medium text-blue-700 bg-blue-50 py-1.5 px-3 rounded-md mt-1 inline-block border border-blue-100">{lead.disease || lead.treatmentRequired}</p></div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-slate-100">
                     <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Patient Compliance Vault</h3>

                     {lead.documents && lead.documents.length > 0 ? (
                        <div className="space-y-6">
                           {/* 🛡️ GROUP DOCUMENTS BY TYPE */}
                           {[
                              { type: 'ayushman_card', label: 'Ayushman Card', color: 'green', icon: <Activity className="w-3.5 h-3.5" /> },
                              { type: 'id_proof', label: 'Identity Proof', color: 'blue', icon: <UserPlus className="w-3.5 h-3.5" /> },
                              { type: 'medical_report', label: 'Medical Documents', color: 'purple', icon: <FileText className="w-3.5 h-3.5" /> }
                           ].map(category => {
                              const categoryDocs = lead.documents.filter(d => d.type === category.type);
                              if (categoryDocs.length === 0) return null;

                              return (
                                 <div key={category.type} className="space-y-2.5">
                                    <div className={`flex items-center gap-2 text-${category.color}-600`}>
                                       {category.icon}
                                       <span className="text-[10px] font-black uppercase tracking-widest">{category.label}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                       {categoryDocs.map((doc, idx) => (
                                          <button
                                             key={idx}
                                             onClick={() => handleFilePreview(doc)}
                                             className={`group relative aspect-[4/3] bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center p-3 hover:border-${category.color}-500 hover:shadow-lg transition-all overflow-hidden`}
                                          >
                                             <div className={`absolute top-2 right-2 w-4 h-4 bg-${category.color}-50 text-${category.color}-600 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity`}>
                                                <ExternalLink className="w-2.5 h-2.5" />
                                             </div>
                                             {doc.url?.toLowerCase().endsWith('.pdf') ? (
                                                <FileText className="w-6 h-6 text-red-500 mb-1" />
                                             ) : (
                                                <Image className={`w-6 h-6 text-${category.color}-500 mb-1`} />
                                             )}
                                             <span className="text-[8px] font-black text-slate-500 truncate w-full text-center px-2">
                                                {doc.name || `View File`}
                                             </span>
                                          </button>
                                       ))}
                                    </div>
                                 </div>
                              );
                           })}

                           {/* 📁 OTHER DOCUMENTS (FALLBACK) */}
                           {lead.documents.filter(d => !['ayushman_card', 'id_proof', 'medical_report'].includes(d.type)).length > 0 && (
                              <div className="space-y-2.5">
                                 <div className="flex items-center gap-2 text-slate-400">
                                    <LayoutGrid className="w-3.5 h-3.5" />
                                    <span className="text-[10px] font-black uppercase tracking-widest">Additional Vault</span>
                                 </div>
                                 <div className="grid grid-cols-2 gap-2">
                                    {lead.documents.filter(d => !['ayushman_card', 'id_proof', 'medical_report'].includes(d.type)).map((doc, idx) => (
                                       <button key={idx} onClick={() => handleFilePreview(doc)} className="aspect-[4/3] bg-slate-50 border border-slate-200 rounded-2xl flex flex-col items-center justify-center p-2 hover:bg-slate-100 transition-all overflow-hidden">
                                          {doc.url?.toLowerCase().endsWith('.pdf') ? <FileText className="w-5 h-5 text-red-500" /> : <Image className="text-blue-500 w-5 h-5" />}
                                          <span className="text-[8px] font-black text-slate-400 truncate w-full text-center mt-1 px-1">{doc.name || 'Other File'}</span>
                                       </button>
                                    ))}
                                 </div>
                              </div>
                           )}
                        </div>
                     ) : (
                        <div className="flex flex-col items-center justify-center py-10 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                           <LayoutGrid className="w-8 h-8 text-slate-200 mb-2" />
                           <p className="text-[10px] uppercase font-black text-slate-300 tracking-[0.2em]">No Documents Found</p>
                        </div>
                     )}
                  </div>
               </div>

               <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <h2 className="text-[14px] font-bold text-gray-800 mb-3 border-b pb-2">Audit Trail</h2>
                  <div className="space-y-4 max-h-[200px] overflow-y-auto pr-2">
                     {lead.statusHistory?.map((log, idx) => (
                        <div key={idx} className="relative pl-4 border-l-2 border-gray-200 text-xs">
                           <p className="font-semibold text-gray-800 capitalize">{log.status?.replace(/_/g, ' ')}</p>
                           <p className="text-gray-500">{new Date(log.changedAt).toLocaleString()}</p>
                        </div>
                     ))}
                  </div>
               </div>

               <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
                  <h2 className="text-[14px] font-bold text-gray-800 mb-4 border-b pb-2 flex items-center gap-2">
                     <MessageSquare className="w-4 h-4 text-blue-500" /> Stakeholder Discussion
                  </h2>
                  <div className="space-y-4 mb-6 max-h-[300px] overflow-y-auto pr-2">
                     {lead.notes?.map((note, idx) => (
                        <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1">
                           <div className="flex justify-between text-[10px] font-bold text-slate-400">
                              <span>{note.addedBy?.role?.toUpperCase()}</span>
                              <span>{new Date(note.addedAt).toLocaleTimeString()}</span>
                           </div>
                           <p className="text-sm font-medium text-gray-700">{note.content}</p>
                        </div>
                     ))}
                  </div>
                  <div className="space-y-2">
                     <textarea className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white transition-all" rows={3} placeholder="Add a note..." value={stakeholderNote} onChange={(e) => setStakeholderNote(e.target.value)} />
                     <button onClick={handleAddNote} disabled={addingNote || !stakeholderNote.trim()} className="w-full py-2 bg-[#143E78] text-white font-black rounded-lg text-xs uppercase disabled:opacity-50">Post Note</button>
                  </div>
               </div>
            </div>

            {/* RIGHT COMPONENT */}
            <div className="lg:col-span-2">
               <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200 min-h-[500px]">
                  <h2 className="text-lg font-bold text-[#143E78] mb-6 border-b pb-3 flex items-center gap-2">
                     <CheckCircle className="text-emerald-600 w-5 h-5" /> Workflow Action Center
                  </h2>

                  {/* 🔒 UNIFIED CLOSURE MASK (Global Closure or Not Interested) */}
                  {(lead.isGloballyClosed || lead.status === 'not_interested') && (
                     <div className={`p-10 border-2 rounded-[3.5rem] text-center space-y-6 animate-fadeIn shadow-2xl mb-8 ${lead.status === 'not_interested' ? 'bg-red-50 border-red-100' : 'bg-slate-50 border-slate-100'}`}>
                        <div className="text-center space-y-4">
                           {lead.status === 'not_interested' ? <XCircle className="w-16 h-16 text-red-400 mx-auto" /> : <Lock className="w-16 h-16 text-slate-400 mx-auto" />}
                           <div className="space-y-1">
                              <h2 className={`text-3xl font-black uppercase tracking-tighter ${lead.status === 'not_interested' ? 'text-red-700' : 'text-slate-800'}`}>
                                 {lead.status === 'not_interested' ? 'Workflow Stopped' : 'Workflow Locked'}
                              </h2>
                              <p className={`text-[12px] font-bold uppercase tracking-[0.3em] ${lead.status === 'not_interested' ? 'text-red-400' : 'text-slate-400'}`}>
                                 {lead.status === 'not_interested' ? 'Lead has exited the surgical pipeline' : 'Lead is currently archived/closed'}
                              </p>
                           </div>

                           {(lead.closedReason || lead.notes?.find(n => n.content.includes('Reason:'))) && (
                              <div className={`p-6 rounded-[2rem] border-2 inline-block max-w-[80%] ${lead.status === 'not_interested' ? 'bg-white/80 border-red-100 shadow-sm' : 'bg-white border-slate-100 shadow-sm'}`}>
                                 <p className={`text-sm font-bold italic leading-relaxed ${lead.status === 'not_interested' ? 'text-red-600' : 'text-slate-600'}`}>
                                    " {lead.closedReason || 'Manual Closure recorded'} "
                                 </p>
                              </div>
                           )}

                           <div className="pt-4">
                              <button
                                 onClick={handleReopenLead} // Uses the status-preserving reopen endpoint
                                 className={`px-10 py-4 font-black rounded-3xl uppercase text-[10px] tracking-[0.2em] shadow-2xl hover:scale-[1.05] active:scale-95 transition-all flex items-center gap-3 mx-auto ${lead.status === 'not_interested' ? 'bg-red-600 text-white shadow-red-200' : 'bg-[#143E78] text-white shadow-blue-200'
                                    }`}
                              >
                                 <RefreshCcw className="w-4 h-4" /> Resume Case & Stage
                              </button>
                           </div>
                        </div>
                     </div>
                  )}

                  {!canManagePipeline && (
                     <div className="mb-8 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-start gap-4">
                        <AlertCircle className="w-6 h-6 text-[#143E78]" />
                        <div>
                           <h4 className="text-sm font-black text-[#143E78] uppercase tracking-widest">Pipeline Control Restriction</h4>
                           <p className="text-[11px] font-bold text-slate-500">Only Customer Care or Admin can change the stage and control the pipeline. You have view permission.</p>
                        </div>
                     </div>
                  )}

                  <div className="space-y-6">
                     {lead.status !== 'not_interested' && (
                        <>
                           {/* 🏃 ACTIVE FOLLOW-UP MANAGEMENT (Global Hook) */}
                           {lead.nextFollowUpDate && (
                              <div className="bg-indigo-900 text-white p-6 rounded-3xl border border-indigo-800 shadow-2xl relative overflow-hidden group mb-6">
                                 <div className="absolute -right-10 -top-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl group-hover:bg-indigo-500/20 transition-all"></div>
                                 <div className="relative z-10 space-y-5">
                                    <div className="flex justify-between items-start">
                                       <div className="space-y-1">
                                          <h3 className="font-black text-[10px] uppercase tracking-[0.2em] text-indigo-300">Scheduled Follow-up</h3>
                                          <p className="text-xl font-black flex items-center gap-2">
                                             <Calendar className="w-5 h-5 text-indigo-400" />
                                             {new Date(lead.nextFollowUpDate).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                                          </p>
                                       </div>
                                       <div className="px-3 py-1 bg-indigo-500/20 border border-indigo-400/20 rounded-full text-[10px] font-black uppercase tracking-widest text-indigo-200">
                                          Due {new Date(lead.nextFollowUpDate) < new Date() ? 'Now' : 'Soon'}
                                       </div>
                                    </div>

                                    {!followUpAction ? (
                                       <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                          <button onClick={() => handleFollowUpAction('ready')} className="py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-xl text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-emerald-900/40">Patient Ready (YES)</button>
                                          <button onClick={() => setFollowUpAction('not_ready')} className="py-3 bg-indigo-700 hover:bg-indigo-600 text-white font-black rounded-xl text-[10px] uppercase tracking-widest transition-all">Reschedule</button>
                                          <button onClick={() => setFollowUpAction('not_interested')} className="py-3 bg-red-900/40 hover:bg-red-900/60 text-white font-black border border-red-500/30 rounded-xl text-[10px] uppercase tracking-widest transition-all">Not Interested (NO)</button>
                                       </div>
                                    ) : (
                                       <div className="bg-indigo-950/50 p-5 rounded-2xl border border-indigo-500/20 space-y-4 animate-fadeIn">
                                          <div className="flex justify-between items-center">
                                             <h4 className="font-black text-[10px] uppercase tracking-widest text-indigo-300">
                                                {followUpAction === 'not_ready' ? 'Set New Follow-up' : 'Confirm Cancellation'}
                                             </h4>
                                             <button onClick={() => setFollowUpAction(null)} className="text-[10px] font-black uppercase text-indigo-400 hover:text-white transition-all">Cancel</button>
                                          </div>

                                          {followUpAction === 'not_ready' ? (
                                             <div className="space-y-4">
                                                <input type="date" className="w-full p-4 bg-indigo-900 border border-indigo-700 rounded-xl text-white font-bold outline-none uppercase" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} />
                                                <textarea className="w-full p-4 bg-indigo-900 border border-indigo-700 rounded-xl text-white text-sm outline-none placeholder:text-indigo-400/50" placeholder="Why were they not ready? Add context..." value={rescheduleNotes} onChange={(e) => setRescheduleNotes(e.target.value)} rows={2} />
                                                <button onClick={() => handleFollowUpAction('not_ready')} disabled={updating || !rescheduleDate} className="w-full py-4 bg-indigo-500 text-white font-black rounded-xl text-xs uppercase tracking-widest disabled:opacity-50">Schedule Next Call</button>
                                             </div>
                                          ) : (
                                             <div className="space-y-4 text-center">
                                                <select className="w-full p-4 bg-red-900/20 border border-red-900/50 rounded-xl text-white font-bold outline-none" value={notInterestedReason} onChange={(e) => setNotInterestedReason(e.target.value)}>
                                                   <option value="">Select Reason for Closure</option>
                                                   <option value="Not Interested">Not Interested</option>
                                                   <option value="Delayed">Delayed Indefinitely</option>
                                                   <option value="Financial">Financial Constraints</option>
                                                   <option value="Other">Other</option>
                                                </select>
                                                <button onClick={() => handleFollowUpAction('not_interested')} disabled={updating || !notInterestedReason} className="w-full py-4 bg-red-600 text-white font-black rounded-xl text-xs uppercase tracking-widest shadow-lg shadow-red-900/50 disabled:opacity-50">Confirm Close Deal</button>
                                             </div>
                                          )}
                                       </div>
                                    )}
                                 </div>
                              </div>
                           )}

                           {/* 🛡️ PATIENT READY STATUS CARD */}
                           {lead.status === 'patient_ready' && (
                              <div className="bg-emerald-900 text-white p-6 rounded-3xl border border-emerald-800 shadow-2xl relative overflow-hidden group mb-6">
                                 <div className="absolute -right-10 -top-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl"></div>
                                 <div className="relative z-10 space-y-5">
                                    <div className="flex justify-between items-center">
                                       <div className="space-y-1">
                                          <h3 className="font-black text-[10px] uppercase tracking-[0.2em] text-emerald-300">Readiness Confirmed</h3>
                                          <p className="text-xl font-black flex items-center gap-2">
                                             <CheckCircle className="w-5 h-5 text-emerald-400" />
                                             Ready by {new Date(lead.clinicalIntake?.readinessDate).toLocaleDateString()}
                                          </p>
                                       </div>
                                       <button onClick={() => {
                                          setReadyFormData({
                                             readinessDate: lead.clinicalIntake?.readinessDate?.split('T')[0] || '',
                                             notes: lead.clinicalIntake?.readinessNotes || '',
                                             confirmed: true
                                          });
                                          setShowReadyModal(true);
                                       }} className="px-4 py-2 bg-emerald-500/20 hover:bg-emerald-500/40 border border-emerald-400/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Edit Date</button>
                                    </div>

                                    <div className="p-4 bg-emerald-950/40 rounded-2xl border border-emerald-500/20">
                                       <p className="text-[11px] font-medium text-emerald-100/80 italic">"{lead.clinicalIntake?.readinessNotes || 'No notes provided.'}"</p>
                                    </div>

                                    <button onClick={() => setShowRevertModal(true)} className="w-full py-3 text-[10px] font-black uppercase text-emerald-400 hover:text-white transition-all border-t border-emerald-800/50 mt-2">Revert to Follow-up Stage</button>
                                 </div>
                              </div>
                           )}

                           {/* 🛡️ READY FOR SURGERY CONFIRMATION MODAL */}
                           {showReadyModal && (
                              <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                                 <div className="bg-white rounded-[2rem] w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 flex flex-col">
                                    <div className="bg-[#143E78] p-8 text-white">
                                       <h3 className="text-xl font-black uppercase tracking-widest">Confirm Readiness</h3>
                                       <p className="text-blue-100 text-[10px] font-bold mt-1 uppercase tracking-widest leading-relaxed">Ensure the patient is fully committed before initiating clinical intake.</p>
                                    </div>
                                    <div className="p-8 space-y-6">
                                       <div className="space-y-4">
                                          <div className="space-y-2">
                                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Earliest Surgery Date</label>
                                             <input type="date" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl font-bold outline-none focus:ring-2 focus:ring-blue-500/20" value={readyFormData.readinessDate} onChange={(e) => setReadyFormData({ ...readyFormData, readinessDate: e.target.value })} />
                                          </div>

                                          <div className="space-y-3 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
                                             <p className="text-[10px] font-black text-indigo-800 uppercase tracking-widest">Insurance Status</p>
                                             <div className="flex items-center justify-between">
                                                <label className="text-[11px] font-bold text-indigo-900">Patient has Ayushman Card?</label>
                                                <div className="flex gap-2">
                                                   {['Yes', 'No'].map(opt => (
                                                      <button key={opt} onClick={() => setReadyFormData({ ...readyFormData, hasAyushmanCard: opt })} className={`px-4 py-1.5 rounded-full text-[10px] font-black transition-all ${readyFormData.hasAyushmanCard === opt ? 'bg-[#143E78] text-white' : 'bg-white text-[#143E78]'}`}>{opt}</button>
                                                   ))}
                                                </div>
                                             </div>
                                             {readyFormData.hasAyushmanCard === 'Yes' && (
                                                <div className="pt-2 animate-fadeIn">
                                                   <div className="flex items-center gap-3">
                                                      <input type="file" id="ayushman-up" hidden onChange={(e) => setAyushmanFile(e.target.files[0])} />
                                                      <label htmlFor="ayushman-up" className="flex-1 py-3 bg-white border-2 border-dashed border-indigo-200 rounded-xl flex items-center justify-center gap-2 cursor-pointer hover:border-indigo-400 transition-all text-[10px] font-black text-indigo-400 uppercase">
                                                         <Upload className="w-4 h-4" /> {ayushmanFile ? ayushmanFile.name : 'Upload Ayushman Card'}
                                                      </label>
                                                   </div>
                                                </div>
                                             )}
                                          </div>

                                          <div className="space-y-2">
                                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Consultation Notes</label>
                                             <textarea className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500/20" rows={3} placeholder="Any specific requirements or patient preferences?" value={readyFormData.notes} onChange={(e) => setReadyFormData({ ...readyFormData, notes: e.target.value })} />
                                          </div>
                                          <label className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl cursor-pointer group transition-all">
                                             <input type="checkbox" className="w-5 h-5 rounded-lg border-emerald-300 text-emerald-600 focus:ring-emerald-500" checked={readyFormData.confirmed} onChange={(e) => setReadyFormData({ ...readyFormData, confirmed: e.target.checked })} />
                                             <span className="text-xs font-black text-emerald-800 uppercase tracking-widest">Patient confirmed for surgery</span>
                                          </label>
                                       </div>

                                       <div className="flex flex-col gap-3 pt-4">
                                          <button onClick={handleConfirmReady} disabled={updating || !readyFormData.readinessDate || !readyFormData.confirmed} className="w-full py-5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl shadow-lg shadow-emerald-200 uppercase text-xs tracking-[0.2em] transition-all disabled:opacity-50">Confirm & Proceed</button>
                                          <button onClick={() => setShowReadyModal(false)} className="w-full py-4 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-slate-600 transition-all">Cancel</button>
                                       </div>
                                    </div>
                                 </div>
                              </div>
                           )}

                           {/* Stage 1 */}
                           {lead.status === 'new' && (
                              <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 space-y-5">
                                 <h3 className="font-black text-amber-800 uppercase text-xs tracking-widest">Stage 1: Clinical Pre-Screening</h3>
                                 <div className="grid grid-cols-2 gap-3">
                                    <label className="flex items-center gap-3 p-4 bg-white rounded-xl border border-amber-100 text-sm font-bold">
                                       <input type="checkbox" checked={screeningForm.eligibility} onChange={(e) => setScreeningForm({ ...screeningForm, eligibility: e.target.checked })} /> Patient Eligible
                                    </label>
                                    <label className="flex items-center gap-3 p-4 bg-white rounded-xl border border-amber-100 text-sm font-bold">
                                       <input type="checkbox" checked={screeningForm.conditionSuitable} onChange={(e) => setScreeningForm({ ...screeningForm, conditionSuitable: e.target.checked })} /> Suitable
                                    </label>
                                 </div>
                                 <div className="grid grid-cols-2 gap-3">
                                    <button type="button" onClick={() => {
                                       setScreeningForm({ ...screeningForm, timeline: 'Immediate' });
                                       setShowReadyModal(true);
                                    }} className={`py-4 rounded-xl font-black text-xs uppercase transition-all ${screeningForm.timeline === 'Immediate' ? 'bg-amber-600 text-white shadow-lg shadow-amber-200/50' : 'bg-white text-amber-700 border border-amber-200'}`}>⚡ Immediate</button>
                                    <button type="button" onClick={() => setScreeningForm({ ...screeningForm, timeline: 'Later' })} className={`py-4 rounded-xl font-black text-xs uppercase transition-all ${screeningForm.timeline === 'Later' ? 'bg-blue-600 text-white shadow-lg shadow-blue-200/50' : 'bg-white text-blue-700 border border-blue-200'}`}>📅 Later</button>
                                 </div>

                                 {screeningForm.timeline === 'Later' && (
                                    <div className="space-y-4 animate-fadeIn">
                                       <div className="bg-white p-4 rounded-xl border border-amber-100 flex flex-col gap-2">
                                          <label className="text-[10px] font-black text-amber-800 uppercase tracking-widest">Follow-up Date</label>
                                          <input type="date" className="w-full p-2 bg-slate-50 border border-slate-100 rounded-lg font-bold" value={screeningForm.followUpDate} onChange={(e) => setScreeningForm({ ...screeningForm, followUpDate: e.target.value })} />
                                          <textarea className="w-full p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs font-medium" placeholder="Triage notes for follow-up queue..." value={screeningForm.followUpNotes} onChange={(e) => setScreeningForm({ ...screeningForm, followUpNotes: e.target.value })} rows={2} />
                                       </div>
                                    </div>
                                 )}

                                 <button onClick={() => handleStageTransition('screening', screeningForm)} disabled={!canManagePipeline || updating} className="w-full bg-[#143E78] text-white font-black py-4 rounded-xl shadow-lg uppercase text-xs tracking-widest disabled:opacity-50">Advance Stage</button>
                              </div>
                           )}

                           {/* Stage 2: REAL CC CALL WORKFLOW */}
                           {(lead.status === 'patient_ready' || lead.status === 'screening') && (
                              <div className="space-y-6" ref={intakeRef}>
                                 {/* 📊 INTAKE PROGRESS TRACKER */}
                                 <div className="flex justify-between items-center px-6 py-4 bg-white rounded-3xl border border-slate-100 shadow-sm mb-6">
                                    {[
                                       { s: 1, label: 'CC Call' },
                                       { s: 2, label: 'Reports' },
                                       { s: 3, label: 'Vitals' },
                                       { s: 4, label: 'Hospital' },
                                       { s: 5, label: 'Docs' },
                                       { s: 6, label: 'Verify' }
                                    ].map((step) => (
                                       <div key={step.s} className="flex items-center gap-2">
                                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black transition-all ${intakeStep >= step.s ? 'bg-[#143E78] text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>
                                             {intakeStep > step.s ? <CheckCircle2 className="w-4 h-4" /> : step.s}
                                          </div>
                                          <span className={`text-[9px] font-black uppercase tracking-tight hidden sm:block ${intakeStep >= step.s ? 'text-[#143E78]' : 'text-slate-300'}`}>{step.label}</span>
                                          {step.s < 6 && <div className={`h-1 w-3 sm:w-6 rounded-full ${intakeStep > step.s ? 'bg-[#143E78]' : 'bg-slate-100'}`}></div>}
                                       </div>
                                    ))}
                                 </div>

                                 {/* STEP 1: CC CALL & INITIAL TRIAGE */}
                                 {intakeStep === 1 && (
                                    <div className="space-y-6 animate-fadeIn">
                                       <div className="bg-indigo-50 p-8 rounded-[2.5rem] border border-indigo-100 text-center space-y-6">
                                          <div className="w-16 h-16 bg-white rounded-2xl shadow-xl flex items-center justify-center mx-auto">
                                             <PhoneCall className="w-8 h-8 text-[#143E78]" />
                                          </div>
                                          <div className="space-y-2">
                                             <h3 className="text-xl font-black text-[#143E78] uppercase tracking-tighter">Clinical Discovery Call</h3>
                                             <p className="text-sm font-bold text-slate-500 italic">"Hello {lead.patientName}, do you have current medical reports available with you?"</p>
                                          </div>

                                          <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                                             <button onClick={() => {
                                                setCallStatus('documents_yes');
                                                setIntakeStep(2);
                                             }} className="p-6 bg-white border-2 border-emerald-100 hover:border-emerald-500 hover:bg-emerald-50 rounded-3xl flex flex-col items-center gap-3 transition-all group shadow-sm text-center">
                                                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                                                <span className="font-black text-xs uppercase tracking-widest text-emerald-700">Yes, I Have</span>
                                             </button>
                                             <button onClick={() => {
                                                setCallStatus('documents_no');
                                                setIntakeForm({ ...intakeForm, reportType: 'None' });
                                                setIntakeStep(3);
                                             }} className="p-6 bg-white border-2 border-amber-100 hover:border-amber-500 hover:bg-amber-50 rounded-3xl flex flex-col items-center gap-3 transition-all group shadow-sm text-center">
                                                <HelpCircle className="w-6 h-6 text-amber-500 mx-auto" />
                                                <span className="font-black text-xs uppercase tracking-widest text-amber-700">No Reports</span>
                                             </button>
                                          </div>
                                       </div>
                                    </div>
                                 )}

                                 {/* STEP 2: REPORT OPTIONS */}
                                 {intakeStep === 2 && (
                                    <div className="space-y-6 animate-fadeIn">
                                       <div className="bg-white p-8 rounded-[2.5rem] border-2 border-[#143E78]/10 shadow-xl space-y-8">
                                          <div className="flex items-center gap-4">
                                             <FileText className="w-10 h-10 text-blue-600 bg-blue-50 p-2 rounded-2xl" />
                                             <div>
                                                <h3 className="text-lg font-black text-[#143E78] uppercase tracking-widest leading-none">Report Selection</h3>
                                                <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">What type of reports are available?</p>
                                             </div>
                                          </div>

                                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                             {['Complete', 'Partial', 'Old Reports'].map((type) => (
                                                <button
                                                   key={type}
                                                   onClick={() => setIntakeForm({ ...intakeForm, reportType: type })}
                                                   className={`p-6 rounded-3xl border-2 flex flex-col items-center gap-3 transition-all ${intakeForm.reportType === type ? 'bg-[#143E78] border-[#143E78] text-white' : 'bg-white border-slate-100 text-slate-600 hover:border-blue-200'}`}
                                                >
                                                   <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${intakeForm.reportType === type ? 'bg-white/20' : 'bg-blue-50'}`}>
                                                      <FileText className={`w-5 h-5 ${intakeForm.reportType === type ? 'text-white' : 'text-blue-600'}`} />
                                                   </div>
                                                   <span className="font-black text-xs uppercase tracking-widest">{type}</span>
                                                </button>
                                             ))}
                                          </div>

                                          <div className="flex gap-4">
                                             <button onClick={() => setIntakeStep(1)} className="flex-1 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl uppercase tracking-widest text-center">Back</button>
                                             <button
                                                onClick={() => setIntakeStep(3)}
                                                disabled={!intakeForm.reportType}
                                                className="flex-[2] py-4 bg-[#143E78] text-white font-black rounded-2xl shadow-xl uppercase tracking-widest transition-all hover:scale-[1.02] text-center disabled:opacity-50"
                                             >
                                                Next: Vitals & History
                                             </button>
                                          </div>
                                       </div>
                                    </div>
                                 )}

                                 {/* STEP 3: VITALS & HISTORY */}
                                 {intakeStep === 3 && (
                                    <div className="space-y-6 animate-fadeIn">
                                       <div className="bg-white p-8 rounded-[2.5rem] border-2 border-[#143E78]/10 shadow-xl space-y-8">
                                          <div className="flex items-center gap-4">
                                             <Activity className="w-10 h-10 text-purple-600 bg-purple-50 p-2 rounded-2xl" />
                                             <div>
                                                <h3 className="text-lg font-black text-[#143E78] uppercase tracking-widest leading-none">Vitals & History</h3>
                                                <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Capture parameters for surgical feasibility</p>
                                             </div>
                                          </div>

                                          <div className="p-6 bg-indigo-50/50 rounded-3xl border border-indigo-100 flex items-center justify-between group hover:border-[#143E78]/30 transition-all">
                                             <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                                                   <Calendar className="w-6 h-6 text-[#143E78]" />
                                                </div>
                                                <div>
                                                   <p className="text-[10px] font-black text-[#143E78] uppercase tracking-[0.2em]">Mandatory Milestone</p>
                                                   <h4 className="text-sm font-black text-[#143E78]">Target Surgery Readiness</h4>
                                                </div>
                                             </div>
                                             <input
                                                type="date"
                                                className="px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-xs outline-none focus:ring-2 focus:ring-[#143E78]/20"
                                                value={intakeForm.readinessDate || lead.clinicalIntake?.readinessDate?.split('T')[0] || ''}
                                                onChange={(e) => setIntakeForm({ ...intakeForm, readinessDate: e.target.value })}
                                             />
                                          </div>

                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                             <div className="space-y-4">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">A. Medical History</p>
                                                <input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="Current Illness" value={intakeForm.medicalDetails.history.currentIllness} onChange={(e) => setIntakeForm({ ...intakeForm, medicalDetails: { ...intakeForm.medicalDetails, history: { ...intakeForm.medicalDetails.history, currentIllness: e.target.value } } })} />
                                                <input className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="Past Illness" value={intakeForm.medicalDetails.history.pastDiseases} onChange={(e) => setIntakeForm({ ...intakeForm, medicalDetails: { ...intakeForm.medicalDetails, history: { ...intakeForm.medicalDetails.history, pastDiseases: e.target.value } } })} />
                                             </div>
                                             <div className="space-y-4">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">B. Surgical History</p>
                                                <textarea className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold" rows={3} placeholder="Previous Surgical History" value={intakeForm.medicalDetails.history.previousSurgeries} onChange={(e) => setIntakeForm({ ...intakeForm, medicalDetails: { ...intakeForm.medicalDetails, history: { ...intakeForm.medicalDetails.history, previousSurgeries: e.target.value } } })} />
                                             </div>
                                          </div>

                                          <div className="flex gap-4">
                                             <button onClick={() => setIntakeStep(callStatus === 'documents_yes' ? 2 : 1)} className="flex-1 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl uppercase tracking-widest text-center">Back</button>
                                             <button onClick={() => setIntakeStep(4)} className="flex-[2] py-4 bg-[#143E78] text-white font-black rounded-2xl shadow-xl uppercase tracking-widest transition-all hover:scale-[1.02] text-center">Next: Hospital Assignment</button>
                                          </div>
                                       </div>
                                    </div>
                                 )}

                                 {/* STEP 4: HOSPITAL ASSIGNMENT */}
                                 {intakeStep === 4 && (
                                    <div className="space-y-6 animate-fadeIn">
                                       <div className="bg-white p-8 rounded-[2.5rem] border-2 border-amber-600/10 shadow-xl space-y-8">
                                          <div className="flex justify-between items-start">
                                             <div className="flex items-center gap-4">
                                                <Building2 className="w-10 h-10 text-amber-600 bg-amber-50 p-2 rounded-2xl" />
                                                <div>
                                                   <h3 className="text-lg font-black text-[#143E78] uppercase tracking-widest leading-none">Diagnostic Assignment</h3>
                                                   <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Select center for clinical evaluation</p>
                                                </div>
                                             </div>
                                             {(lead.assignedHospital || lead.leadProviderHospitalId) && (
                                                <div className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-black uppercase ring-1 ring-emerald-200">System Detected</div>
                                             )}
                                          </div>

                                          <div className="p-6 bg-slate-50 rounded-3xl border border-slate-200 space-y-6">
                                             {resolvedHospital ? (
                                                <div className="space-y-6">
                                                   <div className="flex items-center gap-4">
                                                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-md">
                                                         <MapPin className="text-amber-600 w-6 h-6" />
                                                      </div>
                                                      <div>
                                                         <p className="text-[10px] font-black text-slate-400 tracking-widest uppercase">Target Hospital</p>
                                                         <p className="text-lg font-black text-[#143E78]">{resolvedHospital.hospitalName}</p>
                                                      </div>
                                                   </div>

                                                   <div className="grid grid-cols-2 gap-4">
                                                      <button onClick={() => {
                                                         setHospitalProcess('bed_check');
                                                         toast.success('Bed Availability Confirmed');
                                                      }} className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all text-center ${hospitalProcess !== 'assignment' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-white border-slate-100 text-slate-400'}`}>
                                                         <Bed className="w-6 h-6" />
                                                         <span className="text-[9px] font-black uppercase">Check Bed</span>
                                                      </button>
                                                      <button onClick={() => setShowHospitalChange(true)} className="p-4 bg-white border-2 border-slate-100 rounded-2xl flex flex-col items-center gap-2 hover:border-amber-500 transition-all text-slate-400 hover:text-amber-600 text-center">
                                                         <UserPlus className="w-6 h-6" />
                                                         <span className="text-[9px] font-black uppercase">Change Center</span>
                                                      </button>
                                                   </div>
                                                </div>
                                             ) : (
                                                <div className="text-center py-6 space-y-4">
                                                   <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
                                                   {lead.leadGeneratedByName && (
                                                      <div className="bg-slate-100 px-4 py-2 rounded-xl inline-flex items-center gap-2">
                                                         <Stethoscope className="w-3.5 h-3.5 text-slate-500" />
                                                         <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                                                            {lead.leadGeneratedByType === 'doctor' ? 'Dr. ' : ''}{lead.leadGeneratedByName}
                                                         </span>
                                                      </div>
                                                   )}
                                                   <p className="text-xs font-bold text-slate-600 px-8">No diagnostic center linked to this lead source.</p>
                                                   <button
                                                      onClick={() => setShowHospitalChange(true)}
                                                      className="px-6 py-3 bg-[#143E78] text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 mx-auto shadow-lg"
                                                   >
                                                      <MapPin className="w-4 h-4" /> Select Hospital Partner
                                                   </button>
                                                </div>
                                             )}
                                          </div>

                                          {hospitalProcess === 'bed_check' && (
                                             <div className="bg-indigo-900 p-8 rounded-3xl text-white space-y-4 animate-fadeIn">
                                                <h4 className="text-xs font-black uppercase tracking-widest text-indigo-300">Test Initiation Phase</h4>
                                                <p className="text-sm font-medium opacity-80 leading-relaxed text-center">"The hospital has confirmed bed availability. Proceed to initiate patient diagnostic tests."</p>
                                                <button onClick={() => {
                                                   setHospitalProcess('tests_ongoing');
                                                   toast.success('Patient dispatched for tests at center');
                                                   setIntakeStep(5);
                                                }} className="w-full py-4 bg-white text-[#143E78] font-black rounded-2xl uppercase tracking-widest shadow-xl text-center">Start Clinical Testing</button>
                                             </div>
                                          )}

                                          <div className="flex gap-4">
                                             <button onClick={() => setIntakeStep(3)} className="flex-1 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl uppercase tracking-widest text-center">Back</button>
                                             {hospitalProcess === 'tests_ongoing' && (
                                                <button onClick={() => setIntakeStep(5)} className="flex-[2] py-4 bg-[#143E78] text-white font-black rounded-2xl shadow-xl uppercase tracking-widest transition-all hover:scale-[1.02] text-center">Next: Medical Reports</button>
                                             )}
                                          </div>
                                       </div>
                                    </div>
                                 )}

                                 {/* STEP 5: DOCUMENT COLLECTION (PATIENT OR HOSPITAL) */}
                                 {intakeStep === 5 && (
                                    <div className="space-y-6 animate-fadeIn">
                                       <div className="bg-white p-8 rounded-[2.5rem] border-2 border-[#143E78]/10 shadow-xl space-y-8">
                                          <div className="flex justify-between items-center sm:flex-row flex-col gap-4">
                                             <div className="flex items-center gap-4">
                                                <FileText className="w-10 h-10 text-[#143E78] bg-indigo-50 p-2 rounded-2xl" />
                                                <div>
                                                   <h3 className="text-lg font-black text-[#143E78] uppercase tracking-widest leading-none">Document Repository</h3>
                                                   <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Collecting reports from {callStatus === 'documents_no' ? 'Diagnostic Center' : 'Patient/Stakeholder'}</p>
                                                </div>
                                             </div>
                                             <div className="flex gap-2">
                                                <button onClick={() => setSharingChannel('patient')} className={`px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${sharingChannel === 'patient' ? 'bg-[#143E78] text-white' : 'bg-slate-100 text-slate-500'}`}>Contact Patient</button>
                                                <button onClick={() => setSharingChannel('hospital')} className={`px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest transition-all ${sharingChannel === 'hospital' ? 'bg-amber-600 text-white shadow-lg shadow-amber-200' : 'bg-slate-100 text-slate-500'}`}>Contact Hospital</button>
                                             </div>
                                          </div>

                                          {/* ── PATIENT CONTACT PANEL ── */}
                                          {sharingChannel === 'patient' && (
                                             <div className="bg-slate-50 p-6 rounded-[2rem] border-2 border-dashed border-indigo-200 space-y-5 animate-fadeIn">
                                                {/* Patient Info Card */}
                                                <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm">
                                                   <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest mb-3">Patient Contact Details</p>
                                                   <div className="grid grid-cols-2 gap-3">
                                                      <div className="flex items-center gap-3 p-3 bg-indigo-50 rounded-xl">
                                                         <PhoneCall className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                                                         <div>
                                                            <p className="text-[8px] font-black text-slate-400 uppercase">Phone / WhatsApp</p>
                                                            <p className="text-sm font-black text-slate-800">{lead.patientPhone || '—'}</p>
                                                         </div>
                                                      </div>
                                                      <div className="flex items-center gap-3 p-3 bg-indigo-50 rounded-xl">
                                                         <Mail className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                                                         <div>
                                                            <p className="text-[8px] font-black text-slate-400 uppercase">Email</p>
                                                            <p className="text-xs font-bold text-slate-800 truncate max-w-[140px]">{lead.patientEmail || '—'}</p>
                                                         </div>
                                                      </div>
                                                   </div>
                                                </div>

                                                {/* Sharing Form */}
                                                <div className="space-y-3">
                                                   <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Send Report Upload Link To Patient</label>
                                                   <div className="grid grid-cols-2 gap-2">
                                                      <div className="relative">
                                                         <input className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold pr-16" placeholder="WhatsApp No." value={shareForm.whatsapp} onChange={(e) => setShareForm({ ...shareForm, whatsapp: e.target.value })} />
                                                         {lead.patientPhone && (
                                                            <button onClick={() => setShareForm({ ...shareForm, whatsapp: lead.patientPhone })} className="absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-black text-indigo-500 bg-indigo-50 px-2 py-1 rounded-lg hover:bg-indigo-100 transition-all uppercase">Auto</button>
                                                         )}
                                                      </div>
                                                      <div className="relative">
                                                         <input className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold pr-16" placeholder="Email Address" value={shareForm.email} onChange={(e) => setShareForm({ ...shareForm, email: e.target.value })} />
                                                         {lead.patientEmail && (
                                                            <button onClick={() => setShareForm({ ...shareForm, email: lead.patientEmail })} className="absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-black text-indigo-500 bg-indigo-50 px-2 py-1 rounded-lg hover:bg-indigo-100 transition-all uppercase">Auto</button>
                                                         )}
                                                      </div>
                                                   </div>
                                                   <div className="grid grid-cols-2 gap-3">
                                                      <a
                                                         href={shareForm.whatsapp ? `https://wa.me/${shareForm.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${lead.patientName}, please use this secure link to upload your medical documents: ${window.location.origin}/submit-reports/${id}\n\nRegards,\nDOXEZ Clinical Team`)}` : '#'}
                                                         target="_blank" rel="noopener noreferrer"
                                                         onClick={(e) => { if (!shareForm.whatsapp) { e.preventDefault(); toast.error('Enter WhatsApp number first'); } }}
                                                         className="p-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-all text-center"
                                                      >
                                                         <MessageSquare className="w-4 h-4" />
                                                         <span className="text-[9px] font-black uppercase tracking-widest">WhatsApp</span>
                                                      </a>
                                                      <button onClick={() => handleSendClinicalLink('email')} disabled={updating} className="p-4 bg-[#143E78] hover:bg-blue-900 text-white rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-all text-center disabled:opacity-50">
                                                         <Mail className="w-4 h-4" />
                                                         <span className="text-[9px] font-black uppercase tracking-widest">Email Link</span>
                                                      </button>
                                                   </div>
                                                </div>
                                                <p className="text-[9px] font-bold text-slate-400 italic text-center uppercase tracking-widest">Patient uploads via secure portal — docs auto-sync to this lead</p>
                                             </div>
                                          )}

                                          {/* ── HOSPITAL CONTACT PANEL ── */}
                                          {sharingChannel === 'hospital' && (
                                             <div className="bg-amber-50 p-6 rounded-[2rem] border-2 border-dashed border-amber-200 space-y-5 animate-fadeIn">
                                                {/* Hospital Info Card */}
                                                <div className="bg-white p-5 rounded-2xl border border-amber-100 shadow-sm">
                                                   <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest mb-3">Hospital Contact Details</p>
                                                   {resolvedHospital ? (
                                                      <div className="space-y-3">
                                                         <div className="flex items-center gap-3 mb-3">
                                                            <Building2 className="w-5 h-5 text-amber-600" />
                                                            <p className="text-sm font-black text-[#143E78]">{resolvedHospital.hospitalName}</p>
                                                         </div>
                                                         <div className="grid grid-cols-2 gap-3">
                                                            <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl">
                                                               <PhoneCall className="w-4 h-4 text-amber-600 flex-shrink-0" />
                                                               <div>
                                                                  <p className="text-[8px] font-black text-slate-400 uppercase">Contact Phone</p>
                                                                  <p className="text-sm font-black text-slate-800">{resolvedHospital.contactPerson?.phone || '—'}</p>
                                                               </div>
                                                            </div>
                                                            <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl">
                                                               <Mail className="w-4 h-4 text-amber-600 flex-shrink-0" />
                                                               <div>
                                                                  <p className="text-[8px] font-black text-slate-400 uppercase">Contact Email</p>
                                                                  <p className="text-xs font-bold text-slate-800 truncate max-w-[130px]">{resolvedHospital.contactPerson?.email || resolvedHospital.mailId || '—'}</p>
                                                               </div>
                                                            </div>
                                                         </div>
                                                         {resolvedHospital.contactPerson?.name && (
                                                            <p className="text-[10px] font-bold text-slate-500 pl-1">Contact Person: <span className="text-slate-700 font-black">{resolvedHospital.contactPerson.name}</span>{resolvedHospital.contactPerson.designation ? ` · ${resolvedHospital.contactPerson.designation}` : ''}</p>
                                                         )}
                                                      </div>
                                                   ) : (
                                                      <div className="text-center py-4">
                                                         <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                                                         <p className="text-xs font-bold text-slate-500">No hospital assigned yet. Assign a hospital first.</p>
                                                      </div>
                                                   )}
                                                </div>

                                                {/* Hospital Upload Link */}
                                                <div className="space-y-3">
                                                   <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Send Report Upload Link To Hospital</label>
                                                   <div className="grid grid-cols-2 gap-2">
                                                      <div className="relative">
                                                         <input className="w-full p-3 bg-white border border-amber-200 rounded-xl text-xs font-bold pr-16" placeholder="Hospital WhatsApp" value={shareForm.whatsapp} onChange={(e) => setShareForm({ ...shareForm, whatsapp: e.target.value })} />
                                                         {resolvedHospital?.contactPerson?.phone && (
                                                            <button onClick={() => setShareForm({ ...shareForm, whatsapp: resolvedHospital.contactPerson.phone })} className="absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-black text-amber-600 bg-amber-50 px-2 py-1 rounded-lg hover:bg-amber-100 transition-all uppercase">Auto</button>
                                                         )}
                                                      </div>
                                                      <div className="relative">
                                                         <input className="w-full p-3 bg-white border border-amber-200 rounded-xl text-xs font-bold pr-16" placeholder="Hospital Email" value={shareForm.email} onChange={(e) => setShareForm({ ...shareForm, email: e.target.value })} />
                                                         {(resolvedHospital?.contactPerson?.email || resolvedHospital?.mailId) && (
                                                            <button onClick={() => setShareForm({ ...shareForm, email: resolvedHospital.contactPerson?.email || resolvedHospital.mailId })} className="absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-black text-amber-600 bg-amber-50 px-2 py-1 rounded-lg hover:bg-amber-100 transition-all uppercase">Auto</button>
                                                         )}
                                                      </div>
                                                   </div>
                                                   <div className="grid grid-cols-2 gap-3">
                                                      <a
                                                         href={shareForm.whatsapp ? `https://wa.me/${shareForm.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Dear ${resolvedHospital?.contactPerson?.name || 'Hospital Team'},\n\nPlease upload the medical reports for patient ${lead.patientName} via this secure link:\n${window.location.origin}/hospital-submit-reports/${id}\n\nRegards,\nDOXEZ Clinical Team`)}` : '#'}
                                                         target="_blank" rel="noopener noreferrer"
                                                         onClick={(e) => { if (!shareForm.whatsapp) { e.preventDefault(); toast.error('Enter hospital WhatsApp number first'); } }}
                                                         className="p-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-all text-center"
                                                      >
                                                         <MessageSquare className="w-4 h-4" />
                                                         <span className="text-[9px] font-black uppercase tracking-widest">WhatsApp</span>
                                                      </a>
                                                      <button onClick={() => handleSendClinicalLink('email')} disabled={updating} className="p-4 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-all text-center disabled:opacity-50">
                                                         <Mail className="w-4 h-4" />
                                                         <span className="text-[9px] font-black uppercase tracking-widest">Email Link</span>
                                                      </button>
                                                   </div>
                                                </div>
                                                <p className="text-[9px] font-bold text-amber-600 italic text-center uppercase tracking-widest">Hospital uploads via secure portal — docs auto-sync to this lead</p>
                                             </div>
                                          )}

                                          <div className="space-y-4">
                                             <div className="flex items-center gap-2">
                                                <Upload className="w-4 h-4 text-[#143E78]" />
                                                <p className="text-[10px] font-black text-[#143E78] uppercase tracking-widest">CC Manual Upload</p>
                                                <span className="text-[8px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">Upload on behalf of patient/hospital</span>
                                             </div>
                                             <div className="grid grid-cols-1 gap-4">
                                                <div className="p-5 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl space-y-3">
                                                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em]">Add Medical Report</p>
                                                   <button onClick={() => {
                                                      const input = document.createElement('input');
                                                      input.type = 'file';
                                                      input.multiple = true;
                                                      input.onchange = (e) => onFileSelect(e, 'medical_report');
                                                      input.click();
                                                   }} className="w-full py-3 bg-white border border-slate-200 rounded-xl text-[10px] font-black text-slate-400 hover:border-[#143E78] hover:text-[#143E78] transition-all uppercase flex items-center justify-center gap-2">
                                                      <Upload className="w-3.5 h-3.5" /> Scan / PDF / Image
                                                   </button>
                                                </div>
                                             </div>
                                          </div>

                                          {/* 🏁 STAGED DOCUMENTS PREVIEW */}
                                          {selectedFiles.length > 0 && (
                                             <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 animate-fadeIn">
                                                <div className="flex justify-between items-center mb-4">
                                                   <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-800">Files Staged for Verification ({selectedFiles.length}/10)</h4>
                                                   <button onClick={() => setSelectedFiles([])} className="text-emerald-800 font-bold text-[9px] uppercase">Clear All</button>
                                                </div>
                                                <div className="space-y-2">
                                                   {selectedFiles.map((f, i) => (
                                                      <div key={i} className="bg-white p-3 rounded-xl border border-emerald-200 flex justify-between items-center">
                                                         <div className="flex items-center gap-2">
                                                            <FileText className="w-4 h-4 text-emerald-600" />
                                                            <div>
                                                               <span className="text-[11px] font-bold text-slate-700 truncate max-w-[150px] block">{f.name}</span>
                                                               <span className="text-[8px] font-bold text-slate-400 uppercase">{f.customTag?.replace(/_/g, ' ')}</span>
                                                            </div>
                                                         </div>
                                                         <div className="flex items-center gap-2">
                                                            <button onClick={() => handleFilePreview(f)} className="p-1.5 hover:bg-emerald-100 rounded-lg text-emerald-600 transition-all">
                                                               <Image className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button onClick={() => setSelectedFiles(prev => prev.filter((_, idx) => idx !== i))} className="p-1.5 hover:bg-red-100 rounded-lg text-red-400 transition-all">
                                                               <X className="w-3.5 h-3.5" />
                                                            </button>
                                                            <span className="text-[8px] font-black bg-emerald-100 px-2 py-0.5 rounded uppercase">CC Sync</span>
                                                         </div>
                                                      </div>
                                                   ))}
                                                </div>
                                             </div>
                                          )}

                                          <div className="flex gap-4">
                                             <button onClick={() => setIntakeStep(4)} className="flex-1 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl uppercase tracking-widest text-center">Back</button>
                                             <button onClick={() => setIntakeStep(6)} className="flex-[2] py-4 bg-emerald-600 text-white font-black rounded-2xl shadow-xl uppercase tracking-widest transition-all hover:scale-[1.02] text-center">Proceed to Verification</button>
                                          </div>
                                       </div>
                                    </div>
                                 )}

                                 {/* STEP 6: FINAL COMPLIANCE VERIFICATION */}
                                 {intakeStep === 6 && (
                                    <div className="space-y-6 animate-fadeIn">
                                       <div className="bg-white p-8 rounded-[2.5rem] border-2 border-emerald-600/10 shadow-xl space-y-8">
                                          <div className="text-center space-y-3">
                                             <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto">
                                                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                                             </div>
                                             <h3 className="text-lg font-black text-[#143E78] uppercase tracking-widest">Compliance Verification</h3>
                                             <p className="text-[11px] font-bold text-slate-400 uppercase">Review all captured data before advancing the deal</p>
                                          </div>

                                          <div className="grid grid-cols-1 gap-4">
                                             <div className={`p-5 rounded-2xl border flex items-center justify-between ${(lead.documents?.filter(d => d.type === 'medical_report').length > 0 || selectedFiles.some(f => f.customTag === 'medical_report') || lead.clinicalIntake?.insurance?.hasAyushmanCard === 'Yes') ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'}`}>
                                                <div className="space-y-1">
                                                   <p className="text-[9px] font-black uppercase text-slate-400">Clinical Checks</p>
                                                   <p className="text-xs font-black text-slate-700">
                                                      {(lead.documents?.filter(d => d.type === 'medical_report').length || 0) + selectedFiles.filter(f => f.customTag === 'medical_report').length} Reports Collected
                                                      {lead.clinicalIntake?.insurance?.hasAyushmanCard === 'Yes' && " (+ Ayushman)"}
                                                   </p>
                                                </div>
                                                {(lead.documents?.filter(d => d.type === 'medical_report').length > 0 || selectedFiles.some(f => f.customTag === 'medical_report') || lead.clinicalIntake?.insurance?.hasAyushmanCard === 'Yes') ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <AlertTriangle className="w-5 h-5 text-red-500" />}
                                             </div>
                                          </div>

                                          <div className="p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-4">
                                             <div className="flex justify-between items-center px-1">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Review All Documents</p>
                                                <button onClick={() => setIntakeStep(5)} className="text-[10px] font-black text-emerald-600 uppercase hover:underline">Add More</button>
                                             </div>
                                             <div className="grid grid-cols-1 gap-2 max-h-[160px] overflow-y-auto pr-1">
                                                {/* Existing Docs */}
                                                {lead.documents?.map((doc, idx) => (
                                                   <div key={`old-${idx}`} className="bg-white p-3 rounded-xl border border-slate-100 flex justify-between items-center group hover:border-[#143E78]/30 transition-all">
                                                      <div className="flex items-center gap-3">
                                                         <div className={`p-2 rounded-xl ${doc.type === 'id_proof' ? 'bg-blue-50' : 'bg-emerald-50'}`}>
                                                            {doc.type === 'id_proof' ? <UserPlus className="w-4 h-4 text-blue-500" /> : <FileText className="w-4 h-4 text-emerald-500" />}
                                                         </div>
                                                         <div>
                                                            <span className="text-[11px] font-black text-slate-700 truncate max-w-[140px] block">{doc.name || `Document ${idx + 1}`}</span>
                                                            <div className="flex gap-2 mt-0.5">
                                                               <span className="text-[8px] font-black text-slate-400 border border-slate-100 px-1.5 py-0.5 rounded uppercase">{doc.type?.replace(/_/g, ' ')}</span>
                                                               <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${doc.source === 'Patient' ? 'bg-indigo-50 text-indigo-500' : 'bg-amber-50 text-amber-600'}`}>
                                                                  Source: {doc.source || 'Legacy'}
                                                               </span>
                                                            </div>
                                                         </div>
                                                      </div>
                                                      <button onClick={() => handleFilePreview(doc)} className="p-2 hover:bg-[#143E78] hover:text-white text-[#143E78] rounded-xl transition-all shadow-sm">
                                                         <Image className="w-4 h-4" />
                                                      </button>
                                                   </div>
                                                ))}
                                                {/* Staged Docs */}
                                                {selectedFiles.map((file, idx) => (
                                                   <div key={`new-${idx}`} className="bg-emerald-50/30 p-3 rounded-xl border border-dashed border-emerald-200 flex justify-between items-center">
                                                      <div className="flex items-center gap-3">
                                                         <div className="p-2 bg-white rounded-xl shadow-sm border border-emerald-100">
                                                            {file.customTag === 'id_proof' ? <UserPlus className="w-4 h-4 text-blue-500" /> : <FileText className="w-4 h-4 text-emerald-500" />}
                                                         </div>
                                                         <div>
                                                            <span className="text-[11px] font-black text-slate-800 truncate max-w-[140px] block">{file.name}</span>
                                                            <div className="flex gap-2 mt-0.5">
                                                               <span className="text-[8px] font-black text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded uppercase">Staged (Unsaved)</span>
                                                               <span className="text-[8px] font-black text-slate-400 bg-white px-1.5 py-0.5 rounded border border-slate-100 uppercase">{file.customTag?.replace(/_/g, ' ')}</span>
                                                            </div>
                                                         </div>
                                                      </div>
                                                      <div className="flex items-center gap-2">
                                                         <button onClick={() => handleFilePreview(file)} className="p-2 hover:bg-emerald-600 hover:text-white text-emerald-600 rounded-xl transition-all bg-white border border-emerald-100 shadow-sm">
                                                            <Image className="w-4 h-4" />
                                                         </button>
                                                      </div>
                                                   </div>
                                                ))}
                                                {lead.documents?.length === 0 && selectedFiles.length === 0 && (
                                                   <div className="py-4 text-center">
                                                      <AlertCircle className="w-8 h-8 text-slate-200 mx-auto" />
                                                      <p className="text-[10px] font-bold text-slate-400 uppercase mt-2">No documents found for review</p>
                                                   </div>
                                                )}
                                             </div>
                                          </div>

                                          <div className="p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-4">
                                             <div className="flex justify-between items-start">
                                                <div>
                                                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ayushman Coverage Status</p>
                                                   <div className="flex items-center gap-2 mt-2">
                                                      <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase ${lead.clinicalIntake?.insurance?.hasAyushmanCard === 'Yes' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                                                         Card Available: {lead.clinicalIntake?.insurance?.hasAyushmanCard || 'No'}
                                                      </span>
                                                      {lead.clinicalIntake?.insurance?.hasAyushmanCard === 'Yes' && (
                                                         <button onClick={() => {
                                                            const cardDoc = lead.documents?.find(d => d.type === 'ayushman_card') || selectedFiles.find(f => f.customTag === 'ayushman_card');
                                                            if (cardDoc) handleFilePreview(cardDoc);
                                                            else toast.error('Ayushman card document not found in files');
                                                         }} className="p-1 px-3 bg-[#143E78] text-white rounded-lg text-[9px] font-black uppercase tracking-widest">Review Card</button>
                                                      )}
                                                   </div>
                                                </div>
                                             </div>
                                          </div>

                                          <div className="p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-4">
                                             <div className="flex justify-between items-start">
                                                <div>
                                                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Patient History Summary</p>
                                                   <p className="text-xs font-bold text-slate-700 mt-1">{intakeForm.medicalDetails.history.currentIllness || "No illness history captured"}</p>
                                                </div>
                                                <button onClick={() => setIntakeStep(3)} className="text-xs font-black text-[#143E78] underline">Edit</button>
                                             </div>
                                          </div>

                                          <div className="flex gap-4">
                                             <button onClick={() => setIntakeStep(5)} className="flex-1 py-4 bg-slate-100 text-slate-500 font-black rounded-2xl uppercase tracking-widest text-center">Back</button>
                                             <button onClick={handleClinicalUpload} disabled={updating} className="flex-[3] py-5 bg-[#143E78] text-white font-black rounded-2xl shadow-[0_20px_50px_rgba(20,62,120,0.3)] uppercase text-xs tracking-[0.2em] transition-all hover:scale-[1.02] text-center">Verify & Proceed to Team Assignment</button>
                                          </div>
                                       </div>
                                    </div>
                                 )}
                                 <input type="file" hidden ref={fileInputRef} onChange={onFileSelect} multiple />
                              </div>
                           )}

                           {/* Stage 3 */}
                           {lead.status === 'doc_verification' && (
                              <div className="bg-indigo-50 p-6 rounded-2xl border border-indigo-100 space-y-4">
                                 <div className="flex justify-between items-center bg-white/40 p-4 rounded-xl border border-white">
                                    <div>
                                       <p className="text-[10px] font-black text-indigo-800 uppercase tracking-widest">Stage 4: Surgical Review</p>
                                       <p className="text-[11px] font-bold text-slate-500 mt-0.5">Authorize clinical readiness for surgery</p>
                                    </div>
                                    <div className="p-2 bg-indigo-100 rounded-lg">
                                       <Stethoscope className="w-5 h-5 text-indigo-600" />
                                    </div>
                                 </div>

                                 <div className="p-4 bg-white rounded-xl border space-y-4 shadow-sm">
                                    <SearchableSelect
                                       label="Reviewing Doctor"
                                       options={doctors}
                                       value={clinicalForm.reviewingDoctorId || lead.clinicalData?.reviewingDoctorId || ''}
                                       onChange={(v) => setClinicalForm({ ...clinicalForm, reviewingDoctorId: v })}
                                       placeholder="Select Doctor for Review"
                                    />

                                    {lead.clinicalData?.reviewToken ? (
                                       <div className="p-4 bg-slate-50 rounded-xl border space-y-3">
                                          <div className="flex justify-between items-center">
                                             <span className="text-[10px] font-black uppercase text-slate-400">Review Status</span>
                                             {lead.clinicalData?.doctorReviewDone ? (
                                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${lead.clinicalData?.reviewDecision === 'Surgery Possible' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                                   {lead.clinicalData?.reviewDecision}
                                                </span>
                                             ) : (
                                                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[9px] font-black uppercase anime-pulse">
                                                   Awaiting Review
                                                </span>
                                             )}
                                          </div>
                                          <div className="space-y-1.5">
                                             <p className="text-[10px] font-bold text-slate-500">Sent: {new Date(lead.clinicalData.reviewLinkSentAt).toLocaleString()}</p>
                                             {lead.clinicalData.reviewOpenedAt && <p className="text-[10px] font-bold text-indigo-500 italic">Link Opened: {new Date(lead.clinicalData.reviewOpenedAt).toLocaleString()}</p>}
                                             {lead.clinicalData.reviewRemarks && (
                                                <div className="mt-2 text-[11px] bg-white p-2 rounded-lg border italic text-slate-600">
                                                   "{lead.clinicalData.reviewRemarks}"
                                                </div>
                                             )}
                                          </div>
                                          {!lead.clinicalData?.doctorReviewDone && (
                                             <button
                                                onClick={handleSendDoctorReviewLink}
                                                disabled={updating}
                                                className="w-full py-2 border-2 border-dashed border-indigo-200 text-indigo-600 rounded-lg text-[9px] font-black uppercase hover:bg-indigo-50 transition-all"
                                             >
                                                Resend Link
                                             </button>
                                          )}
                                       </div>
                                    ) : (
                                       <button
                                          onClick={handleSendDoctorReviewLink}
                                          disabled={!clinicalForm.reviewingDoctorId || updating}
                                          className="w-full py-4 bg-indigo-100 text-indigo-700 font-black rounded-xl text-[10px] uppercase tracking-widest hover:bg-indigo-200 disabled:opacity-30 transition-all flex items-center justify-center gap-2"
                                       >
                                          <Send className="w-4 h-4" /> Send Review Link to Doctor
                                       </button>
                                    )}

                                    <label className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border text-sm font-bold cursor-pointer hover:bg-slate-100 transition-all">
                                       <input
                                          type="checkbox"
                                          checked={clinicalForm.doctorReviewDone || lead.clinicalData?.doctorReviewDone}
                                          onChange={(e) => setClinicalForm({ ...clinicalForm, doctorReviewDone: e.target.checked })}
                                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                       />
                                       Manual Clearance Override
                                    </label>
                                 </div>

                                 <button
                                    onClick={() => {
                                       const isReady = clinicalForm.doctorReviewDone || lead.clinicalData?.doctorReviewDone;
                                       if (!isReady) return toast.error('Clearance Required: Doctor must approve or CC must override.');

                                       const p = {
                                          ...clinicalForm,
                                          doctorReviewDone: true,
                                          isFit: lead.clinicalData?.reviewDecision === 'Surgery Possible' || clinicalForm.doctorReviewDone
                                       };
                                       handleStageTransition("clinical_approval", p);
                                    }}
                                    disabled={!canManagePipeline || updating || (!clinicalForm.doctorReviewDone && !lead.clinicalData?.doctorReviewDone)}
                                    className="w-full bg-[#143E78] text-white font-black py-4 rounded-2xl shadow-xl uppercase text-xs tracking-[0.2em] disabled:opacity-50 hover:scale-[1.02] active:scale-95 transition-all"
                                 >
                                    Grant Surgical Clearance
                                 </button>
                              </div>
                           )}

                           {/* Stage 4 */}
                           {lead.status === 'clinical_approval' && (
                              <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 space-y-4">
                                 <div className="flex justify-between items-center bg-white/40 p-4 rounded-xl border border-white">
                                    <div>
                                       <p className="text-[10px] font-black text-blue-800 uppercase tracking-widest">Stage 5: Team Assignment</p>
                                       <p className="text-[11px] font-bold text-slate-500 mt-0.5">Match surgeon and anesthetist to facility</p>
                                    </div>
                                    <div className="p-2 bg-blue-100 rounded-lg">
                                       <UserPlus className="w-5 h-5 text-blue-600" />
                                    </div>
                                 </div>

                                 <div className="p-4 bg-white rounded-xl border space-y-4 shadow-sm">
                                    <SearchableSelect
                                       label="Main Surgeon"
                                       options={doctors}
                                       value={assignmentForm.assignedSurgeon}
                                       onChange={(v) => setAssignmentForm({ ...assignmentForm, assignedSurgeon: v })}
                                       placeholder="Select Surgeon"
                                    />
                                    <SearchableSelect
                                       label="Anesthetist"
                                       options={doctors}
                                       value={assignmentForm.assignedAnesthetist}
                                       onChange={(v) => setAssignmentForm({ ...assignmentForm, assignedAnesthetist: v })}
                                       placeholder="Select Anesthetist"
                                    />
                                    <SearchableSelect
                                       label="Surgical Hospital"
                                       type="hospital"
                                       options={hospitals}
                                       value={assignmentForm.assignedHospital}
                                       onChange={(v) => setAssignmentForm({ ...assignmentForm, assignedHospital: v })}
                                       placeholder="Select Facility"
                                    />
                                 </div>

                                 <button
                                    onClick={async () => {
                                       if (!assignmentForm.assignedSurgeon || !assignmentForm.assignedHospital) {
                                          return toast.error('Incomplete Team: Surgeon and Hospital are mandatory.');
                                       }

                                       const oldHospitalId = lead.assignedHospital?._id || lead.assignedHospital || lead.leadProviderHospitalId?._id || lead.leadProviderHospitalId;
                                       const isHospitalChanged = assignmentForm.assignedHospital !== oldHospitalId;

                                       await handleStageTransition("hospital_assignment", assignmentForm);

                                       if (isHospitalChanged) {
                                          const newHospital = hospitals.find(h => h._id === assignmentForm.assignedHospital);
                                          if (newHospital) {
                                             try {
                                                await api.post(`/leads/${id}/notify-hospital-change`, {
                                                   hospitalName: newHospital.hospitalName,
                                                   location: newHospital.address?.city || 'N/A'
                                                });
                                             } catch (e) { console.error("Notification failed", e); }
                                          }
                                       }
                                    }}
                                    disabled={!canManagePipeline || updating}
                                    className="w-full bg-[#143E78] text-white font-black py-4 rounded-2xl shadow-xl uppercase text-xs tracking-[0.2em] disabled:opacity-50 hover:scale-[1.02] active:scale-95 transition-all"
                                 >
                                    Lock Assignment & Finalize Team
                                 </button>
                              </div>
                           )}

                           {/* Stage 5 */}
                           {lead.status === 'hospital_assignment' && (
                              <div className="bg-violet-50 p-6 rounded-2xl border border-violet-100 space-y-4">
                                 <h3 className="font-black text-violet-800 uppercase text-xs tracking-widest">Stage 6: OT Scheduling</h3>
                                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div className="space-y-2 text-left">
                                       <label className="text-[10px] font-black text-violet-400 uppercase tracking-widest ml-1">Surgery Date</label>
                                       <input type="date" className="w-full p-4 rounded-xl border-2 border-slate-100 font-bold focus:border-violet-500 outline-none transition-all" value={schedulingForm.surgeryDate} onChange={(e) => setSchedulingForm({ ...schedulingForm, surgeryDate: e.target.value })} />
                                    </div>
                                    <div className="space-y-2 text-left">
                                       <label className="text-[10px] font-black text-violet-400 uppercase tracking-widest ml-1">OT Slot</label>
                                       <select className="w-full p-4 rounded-xl border-2 border-slate-100 font-bold focus:border-violet-500 outline-none transition-all appearance-none bg-white" value={schedulingForm.slotType || ''} onChange={(e) => setSchedulingForm({ ...schedulingForm, slotType: e.target.value })}>
                                          <option value="">Select Slot</option>
                                          <option value="Morning">Morning Slot</option>
                                          <option value="Afternoon">Afternoon Slot</option>
                                          <option value="Evening">Evening Slot</option>
                                          <option value="Emergency">Emergency OT</option>
                                       </select>
                                    </div>
                                    <div className="space-y-2 text-left">
                                       <label className="text-[10px] font-black text-violet-400 uppercase tracking-widest ml-1">Specific Time</label>
                                       <input type="time" className="w-full p-4 rounded-xl border-2 border-slate-100 font-bold focus:border-violet-500 outline-none transition-all" value={schedulingForm.specificTime || ''} onChange={(e) => setSchedulingForm({ ...schedulingForm, specificTime: e.target.value })} />
                                    </div>
                                 </div>
                                 <button
                                    onClick={() => {
                                       const combinedPayload = {
                                          ...schedulingForm,
                                          otSlot: `${schedulingForm.slotType} @ ${schedulingForm.specificTime}`
                                       };
                                       handleStageTransition("scheduling", combinedPayload);
                                    }}
                                    disabled={!canManagePipeline || updating || !schedulingForm.surgeryDate || !schedulingForm.slotType || !schedulingForm.specificTime}
                                    className="w-full bg-violet-700 hover:bg-violet-800 text-white font-black py-4 rounded-xl shadow-lg shadow-violet-200 uppercase text-xs tracking-widest transition-all disabled:opacity-50"
                                 >
                                    Confirm Schedule
                                 </button>
                              </div>
                           )}

                           {/* Stage 7 */}
                           {lead.status === 'payment_pending' && (
                              <div className="bg-emerald-50 p-8 rounded-3xl border border-emerald-100 space-y-6 text-center">
                                 <Activity className="w-12 h-12 text-emerald-500 mx-auto" />
                                 <h3 className="font-black text-emerald-800 uppercase text-xs tracking-widest">Awaiting Strategic Settlement</h3>
                                 <button onClick={handleSendPaymentLink} disabled={!canManagePipeline || updating} className="w-full py-4 bg-emerald-600 text-white font-black rounded-2xl shadow-xl shadow-emerald-200 text-xs uppercase tracking-widest disabled:opacity-50">Resend Payment Link</button>
                              </div>
                           )}

                           {/* Default Fallback for late stages */}
                           {['paid', 'surgery', 'closure', 'payout_processing'].includes(lead.status) && (
                              <div className="py-20 text-center">
                                 <LayoutGrid className="text-blue-500 w-12 h-12 mx-auto mb-4 opacity-30" />
                                 <h3 className="font-black text-gray-800 uppercase text-sm tracking-widest">Operations Finalized</h3>
                                 <p className="text-xs text-gray-400 mt-2">This lead is currently in the {lead.status.replace(/_/g, ' ')} stage.</p>
                              </div>
                           )}
                        </>
                     )}
                  </div>
               </div>
            </div>

            {/* 🖼️ DOCUMENT PREVIEW MODAL */}
            {previewFile && (
               <div onClick={() => setPreviewFile(null)} className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-[150] flex items-center justify-center p-4">
                  <div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-4xl rounded-[3rem] overflow-hidden shadow-2xl animate-zoomIn flex flex-col max-h-[90vh]">
                     <div className="p-6 border-b flex justify-between items-center bg-white sticky top-0 z-10">
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 bg-[#143E78]/5 rounded-2xl flex items-center justify-center text-[#143E78]">
                              {previewFile.isPDF ? <FileText className="w-6 h-6" /> : <Image className="w-6 h-6" />}
                           </div>
                           <div>
                              <h3 className="text-lg font-black text-[#143E78] uppercase tracking-tighter">Document Preview</h3>
                              <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5 max-w-[300px] truncate">{previewFile.name}</p>
                           </div>
                        </div>
                        <button onClick={() => setPreviewFile(null)} className="p-3 bg-slate-100 hover:bg-red-50 hover:text-red-500 rounded-2xl transition-all group">
                           <X className="w-6 h-6 group-hover:rotate-90 transition-transform" />
                        </button>
                     </div>
                     <div className="flex-1 overflow-auto p-4 sm:p-8 bg-slate-50 flex items-center justify-center min-h-[400px]">
                        {previewFile.isPDF ? (
                           <iframe src={`${previewFile.url}#toolbar=0`} className="w-full h-full min-h-[500px] sm:min-h-[600px] rounded-2xl border-none" title="PDF Preview" />
                        ) : (
                           <div className="relative group">
                              <img src={previewFile.url} alt="Preview" className="max-w-full h-auto rounded-2xl shadow-2xl border-4 border-white" />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-all rounded-2xl pointer-events-none" />
                           </div>
                        )}
                     </div>
                     <div className="p-6 border-t bg-white flex flex-col sm:flex-row justify-between items-center gap-4">
                        <div className="flex items-center gap-2">
                           <span className="text-[10px] font-black text-slate-400 uppercase">File Info:</span>
                           <span className="text-[10px] font-bold text-[#143E78] bg-blue-50 px-2 py-1 rounded">
                              {previewFile.type || (previewFile.url?.endsWith('.pdf') ? 'application/pdf' : 'image/generic')}
                           </span>
                        </div>
                        <button onClick={() => {
                           const link = document.createElement('a');
                           link.href = previewFile.url;
                           link.download = previewFile.name || 'document';
                           document.body.appendChild(link);
                           link.click();
                           document.body.removeChild(link);
                        }} className="w-full sm:w-auto px-8 py-3 bg-[#143E78] text-white font-black rounded-2xl shadow-xl shadow-blue-900/20 uppercase text-[10px] tracking-widest flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all">
                           <Download className="w-4 h-4" /> Download Original File
                        </button>
                     </div>
                  </div>
               </div>
            )}

            {/* 🔄 REVERT / RE-OPEN CONFIRMATION MODAL */}
            {showRevertModal && (
               <div className="fixed inset-0 bg-[#143E78]/40 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                  <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-slideUp">
                     <div className="bg-amber-500 p-8 text-white flex flex-col items-center text-center gap-4">
                        <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                           <RefreshCcw className="w-8 h-8 text-white" />
                        </div>
                        <div>
                           <h2 className="text-xl font-black uppercase tracking-tighter">Confirm Lead Reversion</h2>
                           <p className="text-[10px] font-bold text-amber-100 uppercase tracking-widest mt-1">This will move the lead back to the Follow-up queue</p>
                        </div>
                     </div>
                     <div className="p-8 space-y-6">
                        <p className="text-sm font-bold text-slate-500 text-center leading-relaxed">
                           Are you sure you want to re-open this deal? Existing readiness data or closure reasons will be archived and the lead will appear in the Pre-Screening dashboard.
                        </p>
                        <div className="flex flex-col gap-3">
                           <button onClick={() => handleReopenLead(true)} disabled={updating} className="w-full py-5 bg-amber-600 text-white font-black rounded-2xl shadow-lg shadow-amber-200 uppercase text-xs tracking-[0.2em] transition-all hover:scale-[1.02]">
                              Yes, Re-open Lead
                           </button>
                           <button onClick={() => setShowRevertModal(false)} className="w-full py-4 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-slate-600 transition-all">
                              Cancel
                           </button>
                        </div>
                     </div>
                  </div>
               </div>
            )}

            {/* 🏥 HOSPITAL CHANGE MODAL */}
            {showHospitalChange && (
               <div className="fixed inset-0 bg-[#143E78]/40 backdrop-blur-md z-[60] flex items-center justify-center p-4">
                  <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-slideUp">
                     <div className="bg-[#143E78] p-8 text-white flex justify-between items-center">
                        <div>
                           <h2 className="text-xl font-black uppercase tracking-tighter">Assign Diagnostic Partner</h2>
                           <p className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest mt-1">Select hospital for clinical evaluation</p>
                        </div>
                        <button onClick={() => setShowHospitalChange(false)} className="p-2 hover:bg-white/10 rounded-full transition-all">
                           <X className="w-6 h-6" />
                        </button>
                     </div>
                     <div className="p-8 space-y-6">
                        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                           {hospitals.map((h) => (
                              <button
                                 key={h._id}
                                 onClick={async () => {
                                    try {
                                       setUpdating(true);
                                       await api.patch(`/leads/${id}`, { assignedHospital: h._id });

                                       const isChange = lead.assignedHospital && (lead.assignedHospital._id || lead.assignedHospital) !== h._id;
                                       const updatedLead = { ...lead, assignedHospital: h };
                                       setLead(updatedLead);
                                       setHospitalProcess('bed_check');
                                       setShowHospitalChange(false);

                                       if (isChange) {
                                          try {
                                             await api.post(`/leads/${id}/notify-hospital-change`, {
                                                hospitalName: h.hospitalName,
                                                location: h.address?.city || 'Primary Center'
                                             });
                                             toast.success(`Hospital updated and patient notified: ${h.hospitalName}`);
                                          } catch (err) {
                                             console.error("Notification failed", err);
                                          }
                                       } else {
                                          toast.success(`Assigned to ${h.hospitalName}`);
                                       }
                                    } catch (error) {
                                       toast.error('Failed to assign hospital. Please try again.');
                                    } finally {
                                       setUpdating(false);
                                    }
                                 }}
                                 className={`w-full p-4 rounded-2xl border-2 flex items-center justify-between transition-all ${lead.assignedHospital?._id === h._id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-50 hover:border-[#143E78]'}`}
                              >
                                 <div className="flex items-center gap-4 text-left">
                                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                       <Building2 className="w-5 h-5 text-slate-400" />
                                    </div>
                                    <div>
                                       <p className="text-xs font-black text-[#143E78]">{h.hospitalName}</p>
                                       <p className="text-[9px] font-bold text-slate-400 uppercase">{h.address?.city || 'Primary Center'}</p>
                                    </div>
                                 </div>
                                 {lead.assignedHospital?._id === h._id && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                              </button>
                           ))}
                        </div>
                        <button onClick={() => setShowHospitalChange(false)} className="w-full py-4 bg-slate-100 text-slate-500 font-black rounded-2xl uppercase tracking-widest">Close</button>
                     </div>
                  </div>
               </div>
            )}
         </div>
      </div>

   );
};

export default LeadDetail;