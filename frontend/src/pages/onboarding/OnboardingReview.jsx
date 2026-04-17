import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { 
  FileText, CheckCircle2, XCircle, Clock, ShieldCheck, 
  ExternalLink, Mail, User, Phone, MapPin, Building,
  Stethoscope, Briefcase, Edit3, AlertCircle, PlusCircle, UploadCloud
} from 'lucide-react';

const OnboardingReview = () => {
    const [candidates, setCandidates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedCandidate, setSelectedCandidate] = useState(null);
    const [processing, setProcessing] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');

    // Manual Data Patch States
    const [editData, setEditData] = useState({});
    const [updating, setUpdating] = useState(false);
    
    // Admin Override States (Documents & Reminders)
    const [adminDoc, setAdminDoc] = useState({ name: '', url: '' });
    const [missingNote, setMissingNote] = useState('');
    const [reminding, setReminding] = useState(false);

    useEffect(() => {
        fetchCandidates();
    }, []);

    const fetchCandidates = async () => {
        setLoading(true);
        try {
            const res = await api.get('/onboarding/pending');
            setCandidates(res.data.data);
        } catch (err) {
            toast.error('Failed to load pending applications');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateCandidate = async () => {
        if (!selectedCandidate) return;
        setUpdating(true);
        try {
            await api.patch(`/onboarding/update/${selectedCandidate._id}`, {
                onboardingData: editData
            });
            toast.success('Member information updated.');
            setSelectedCandidate(prev => ({
                ...prev,
                onboardingData: { ...prev.onboardingData, ...editData }
            }));
            fetchCandidates();
        } catch (err) {
            toast.error('Failed to update candidate information.');
        } finally {
            setUpdating(false);
        }
    };

    const handleVerify = async (userId, status) => {
        if (status === 'rejected' && (!rejectionReason || rejectionReason.length < 10)) {
           toast.error('Please provide a detailed reason for rejection');
           return;
        }
        setProcessing(true);
        try {
            await api.post(`/onboarding/verify/${userId}`, {
                status,
                reason: rejectionReason
            });
            toast.success(status === 'verified' ? 'Partner activated & Credentials sent!' : 'Application Rejected');
            setSelectedCandidate(null);
            setRejectionReason('');
            fetchCandidates();
        } catch (err) {
            const errorMsg = err.response?.data?.message || 'Verification failed';
            const details = err.response?.data?.details;
            
            toast.error(errorMsg);
            if (details && Array.isArray(details)) {
                toast.error(`Required Fields Missing: ${details.join(', ')}`, { duration: 6000 });
            }
        } finally {
            setProcessing(false);
        }
    };

    const handleAdminAddDoc = async () => {
        if (!adminDoc.name || !adminDoc.url) return toast.error('Document title and URL required');
        try {
            await api.post('/onboarding/add-document', {
                userId: selectedCandidate._id,
                documentName: adminDoc.name,
                documentUrl: adminDoc.url
            });
            toast.success('Administrative File Injected Successfully');
            setAdminDoc({ name: '', url: '' });
            fetchCandidates();
            // Update local state to show the change immediately
            setSelectedCandidate({
                ...selectedCandidate,
                onboardingDocuments: [
                    ...(selectedCandidate.onboardingDocuments || []),
                    { name: adminDoc.name, url: adminDoc.url, type: 'manual_patch', status: 'verified' }
                ]
            });
        } catch (err) {
            toast.error('Injection failed');
        }
    };

    const handleSendReminder = async () => {
        if (!missingNote) return toast.error('Please specify what is missing');
        setReminding(true);
        try {
            await api.post('/onboarding/remind-missing', {
                userId: selectedCandidate._id,
                missingItems: missingNote
            });
            toast.success('Gap Remediation Link Dispatched with personalized notes.');
            setMissingNote('');
        } catch (err) {
            toast.error('Transmission failed');
        } finally {
            setReminding(false);
        }
    };

    const openCandidate = (c) => {
        setSelectedCandidate(c);
        setEditData(c.onboardingData || {});
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center p-20 space-y-4">
                <div className="w-12 h-12 border-4 border-t-[#143E78] border-gray-100 rounded-full animate-spin"></div>
                <p className="text-[10px] uppercase font-black tracking-widest text-[#143E78]">Analyzing Credentials...</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-0 sm:p-4 pb-20">
            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #E2E8F0;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #94A3B8;
                }
            `}</style>
            
            {/* Sidebar Feed */}
            <div className="bg-white rounded-[40px] shadow-xl shadow-blue-900/5 border border-gray-50 flex flex-col h-[85vh] lg:h-[80vh]">
                <div className="p-8 border-b border-gray-50 bg-[#F8FAFC]/50 rounded-t-[40px]">
                    <div className="flex items-center gap-2 mb-1">
                        <Clock className="w-4 h-4 text-blue-500 animate-pulse" />
                        <span className="text-[10px] font-black uppercase text-blue-600 tracking-[0.2em]">Application Queue</span>
                    </div>
                    <h2 className="text-2xl font-black text-[#143E78] tracking-tight">Pending Review</h2>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                    {candidates.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full opacity-30">
                            <ShieldCheck className="w-12 h-12 mb-2 text-emerald-500" />
                            <p className="text-xs font-bold uppercase tracking-widest italic">All Cleared</p>
                        </div>
                    ) : (
                        candidates.map(candidate => (
                            <button
                                key={candidate._id}
                                onClick={() => openCandidate(candidate)}
                                className={`w-full text-left p-6 rounded-[32px] transition-all border outline-none group relative overflow-hidden ${
                                    selectedCandidate?._id === candidate._id 
                                    ? 'bg-[#143E78] text-white border-blue-900 shadow-2xl shadow-blue-900/30 -translate-x-1' 
                                    : 'bg-gray-50 border-gray-100 text-gray-800 hover:bg-white hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/5'
                                }`}
                            >
                                {selectedCandidate?._id === candidate._id && (
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-white/20 rounded-full"></div>
                                )}
                                <div className="flex items-center justify-between mb-3">
                                    <span className={`px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${
                                        selectedCandidate?._id === candidate._id ? 'bg-white/20 text-blue-100' : 'bg-blue-100 text-[#143E78]'
                                    }`}>
                                        {candidate.role.replace('_', ' ')}
                                    </span>
                                    <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                                        selectedCandidate?._id === candidate._id ? 'bg-blue-400/20 text-blue-300' : 'bg-gray-200/50 text-gray-400'
                                    }`}>
                                        {candidate.onboardingStatus === 'submitted' ? 'READY' : 'PENDING'}
                                    </span>
                                </div>
                                <h4 className="font-black text-[15px] mb-1 leading-tight tracking-tight whitespace-normal">{candidate.firstName} {candidate.lastName}</h4>
                                <p className={`text-[10px] font-bold truncate opacity-60`}>{candidate.email}</p>
                            </button>
                        ))
                    )}
                </div>
            </div>

            {/* Application Detail View */}
            <div className="lg:col-span-2">
                {selectedCandidate ? (
                    <div className="bg-white rounded-[40px] shadow-2xl shadow-blue-900/10 border border-gray-50 flex flex-col h-[85vh] lg:h-[80vh] overflow-hidden animate-in fade-in duration-500">
                        {/* Detail Header - Stabilized for all resolutions */}
                        <div className="bg-[#FBFCFD] p-6 lg:p-8 xl:p-10 border-b border-gray-100 flex flex-col xl:flex-row gap-6 items-start xl:items-center justify-between flex-shrink-0">
                            <div className="flex items-center gap-4 lg:gap-6 min-w-0">
                                <div className="flex-shrink-0 w-16 h-16 lg:w-20 lg:h-20 bg-[#143E78] rounded-[24px] flex items-center justify-center text-white text-2xl lg:text-3xl font-black shadow-lg">
                                    {selectedCandidate.firstName?.charAt(0)}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h2 className="text-xl lg:text-2xl xl:text-3xl font-black text-slate-800 tracking-tighter leading-tight italic break-words">
                                        {selectedCandidate.firstName} {selectedCandidate.lastName}
                                    </h2>
                                    <div className="flex items-center gap-2 mt-2 bg-emerald-50 w-fit px-3 py-1 rounded-full border border-emerald-100">
                                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                                        <span className="text-emerald-700 font-black uppercase tracking-widest text-[8px] lg:text-[10px]">Verified Identity</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex gap-2 w-full xl:w-auto mt-2 xl:mt-0">
                                <button
                                    onClick={() => handleVerify(selectedCandidate._id, 'verified')}
                                    disabled={processing || selectedCandidate.onboardingStatus !== 'submitted'}
                                    className="flex-1 xl:flex-none px-6 lg:px-8 py-3 lg:py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-xl lg:rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-30 group whitespace-nowrap"
                                >
                                    <CheckCircle2 className="w-4 h-4 lg:w-5 lg:h-5 group-hover:scale-110 transition-transform" /> 
                                    <span className="text-[10px] lg:text-[12px] uppercase">Approve</span>
                                </button>
                                <button
                                    onClick={() => handleVerify(selectedCandidate._id, 'rejected')}
                                    disabled={processing || selectedCandidate.onboardingStatus !== 'submitted'}
                                    className="flex-1 xl:flex-none px-6 lg:px-8 py-3 lg:py-4 bg-rose-500 hover:bg-rose-600 text-white font-black rounded-xl lg:rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-rose-500/20 transition-all disabled:opacity-30 group whitespace-nowrap"
                                >
                                    <XCircle className="w-4 h-4 lg:w-5 lg:h-5 group-hover:scale-110 transition-transform" /> 
                                    <span className="text-[10px] lg:text-[12px] uppercase">Reject</span>
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 p-6 lg:p-10 space-y-10 overflow-y-auto custom-scrollbar">
                            
                            {/* Rejection Section */}
                            {selectedCandidate.onboardingStatus !== 'submitted' && (
                                <div className="bg-amber-50 p-6 rounded-3xl border border-amber-200">
                                    <p className="text-sm font-black text-amber-700 italic">Candidate has not yet submitted the form. Waiting for documents.</p>
                                </div>
                            )}

                            {selectedCandidate.onboardingStatus === 'submitted' && (
                                <>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                        <div className="space-y-6">
                                            <h3 className="text-[10px] font-black uppercase text-blue-500 tracking-[0.3em] italic mb-6">Contact Profile</h3>
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-4 group">
                                                    <div className="p-3 bg-gray-50 rounded-xl group-hover:bg-blue-50 transition-colors"><Mail className="w-4 h-4 text-[#143E78]" /></div>
                                                    <div><p className="text-[10px] font-black text-gray-400 uppercase">Primary Email</p><p className="font-bold text-gray-800">{selectedCandidate.email}</p></div>
                                                </div>
                                                <div className="flex items-center gap-4 group">
                                                    <div className="p-3 bg-gray-50 rounded-xl group-hover:bg-blue-50 transition-colors"><Phone className="w-4 h-4 text-[#143E78]" /></div>
                                                    <div><p className="text-[10px] font-black text-gray-400 uppercase">Primary Phone</p><p className="font-bold text-gray-800">{selectedCandidate.phone}</p></div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-6">
                                            <h3 className="text-[10px] font-black uppercase text-blue-500 tracking-[0.3em] italic mb-6">Internal Tracking</h3>
                                            <div className="space-y-4">
                                                <div className="flex items-center gap-4 group">
                                                    <div className="p-3 bg-gray-50 rounded-xl group-hover:bg-blue-50 transition-colors"><Briefcase className="w-4 h-4 text-[#143E78]" /></div>
                                                    <div><p className="text-[10px] font-black text-gray-400 uppercase">Assigned Role</p><p className="font-black text-gray-800 uppercase tracking-tighter">{selectedCandidate.role.replace('_', ' ')}</p></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Medical & Professional Matrix */}
                                    {selectedCandidate.role === 'doctor' && selectedCandidate.onboardingData && (
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-gray-100">
                                            <div className="space-y-6">
                                                <h3 className="text-[10px] font-black uppercase text-[#143E78] tracking-[0.3em] flex items-center gap-2">
                                                    <Stethoscope className="w-4 h-4 text-blue-500" /> Clinical Qualifications
                                                </h3>
                                                <div className="bg-blue-50/50 p-6 rounded-[32px] border border-blue-100/50 space-y-4">
                                                    <div>
                                                        <p className="text-[8px] font-black text-blue-400 uppercase mb-1">Primary Degree</p>
                                                        <p className="text-sm font-black text-slate-800">{selectedCandidate.onboardingData.primaryQualification} ({selectedCandidate.onboardingData.yearOfCompletion})</p>
                                                        <p className="text-[10px] font-bold text-slate-500 mt-1 opacity-70 italic">Verified by {selectedCandidate.onboardingData.universityName}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[8px] font-black text-blue-400 uppercase mb-1">Specialization</p>
                                                        <p className="text-sm font-black text-[#143E78]">{selectedCandidate.onboardingData.specialization} - {selectedCandidate.onboardingData.specializationBranch}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[8px] font-black text-emerald-400 uppercase mb-1">Professional License</p>
                                                        <p className="text-sm font-black text-emerald-700">{selectedCandidate.onboardingData.registrationNumber}</p>
                                                        <p className="text-[9px] font-bold text-emerald-600/50 uppercase tracking-tighter">{selectedCandidate.onboardingData.councilName}</p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="space-y-6">
                                                <h3 className="text-[10px] font-black uppercase text-[#143E78] tracking-[0.3em] flex items-center gap-2">
                                                    <Briefcase className="w-4 h-4 text-emerald-500" /> Operational Standing
                                                </h3>
                                                <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-200/50 space-y-4">
                                                    <div className="flex gap-4">
                                                        <div className="flex-1">
                                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Total Exp</p>
                                                            <p className="text-lg font-black text-slate-800">{selectedCandidate.onboardingData.totalExperience}Y</p>
                                                        </div>
                                                        <div className="flex-1">
                                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Notice</p>
                                                            <p className="text-sm font-black text-slate-800 uppercase tracking-tighter">{selectedCandidate.onboardingData.noticePreference}</p>
                                                        </div>
                                                    </div>
                                                    <div className="pt-3 border-t border-slate-200/50">
                                                        <p className="text-[8px] font-black text-emerald-400 uppercase mb-1">Financial Model</p>
                                                        <p className="text-sm font-black text-emerald-700">₹{selectedCandidate.onboardingData.financials?.expectedChargesPerCase} / Case</p>
                                                        <p className="text-[9px] font-bold text-slate-400 uppercase">Emergency Service: ₹{selectedCandidate.onboardingData.financials?.emergencyCharges}</p>
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            {/* Procedural Matrix for Anaesthesia */}
                                            {selectedCandidate.onboardingData.proceduralExpertise && (
                                                <div className="col-span-full pt-4">
                                                    <h3 className="text-[10px] font-black uppercase text-indigo-500 tracking-[0.3em] mb-4">Procedural Proficiency</h3>
                                                    <div className="flex flex-wrap gap-2">
                                                        {Object.entries(selectedCandidate.onboardingData.proceduralExpertise)
                                                            .filter(([_, val]) => val)
                                                            .map(([key, _]) => (
                                                                <span key={key} className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[9px] font-black uppercase border border-indigo-100">
                                                                    {key.replace(/([A-Z])/g, ' $1').trim()}
                                                                </span>
                                                            ))
                                                        }
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Advanced Framework Editor (Admin Manual Override) */}
                                    <div className="bg-[#FFF9EB] p-8 md:p-12 rounded-[48px] border border-amber-200/50 mt-12 mb-8 relative overflow-hidden shadow-2xl shadow-amber-900/5">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-200/10 rounded-full -mr-16 -mt-16"></div>
                                        
                                        <div className="flex items-center justify-between mb-8">
                                            <div className="flex items-center gap-3">
                                                <div className="bg-amber-100 p-2 rounded-xl text-amber-600"><Edit3 className="w-5 h-5" /></div>
                                                <div>
                                                    <h4 className="text-sm font-black uppercase text-amber-800 tracking-widest italic">Full Matrix Overrider</h4>
                                                    <p className="text-[9px] font-black text-amber-500 uppercase tracking-widest">Co-Fill Member Profile Logic v4.0</p>
                                                </div>
                                            </div>
                                            <button 
                                                onClick={handleUpdateCandidate}
                                                disabled={updating}
                                                className="bg-amber-600 hover:bg-amber-700 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-lg shadow-amber-600/20 disabled:opacity-50"
                                            >
                                                {updating ? 'Processing...' : 'Flash-Save Profile'}
                                            </button>
                                        </div>

                                        <div className="space-y-10">
                                            {/* Segment: Clinical Credentials */}
                                            <div>
                                                <p className="text-[10px] font-black text-amber-600/50 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                                                    <span className="w-8 h-px bg-amber-200 inline-block"></span> Clinical Credentials
                                                </p>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Primary Degree</label>
                                                        <select 
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14"
                                                            value={editData.primaryQualification || ''}
                                                            onChange={(e) => setEditData({...editData, primaryQualification: e.target.value})}
                                                        >
                                                            {['MBBS', 'BDS', 'BAMS', 'BHMS', 'BUMS', 'BNYS'].map(q => <option key={q} value={q}>{q}</option>)}
                                                        </select>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Specialization</label>
                                                        <input 
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14"
                                                            placeholder="e.g. Anaesthesiology"
                                                            value={editData.specialization || ''}
                                                            onChange={(e) => setEditData({...editData, specialization: e.target.value})}
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Reg Number (KMC/PMC)</label>
                                                        <input 
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] focus:ring-2 focus:ring-amber-400 outline-none h-14"
                                                            placeholder="State License #"
                                                            value={editData.registrationNumber || ''}
                                                            onChange={(e) => setEditData({...editData, registrationNumber: e.target.value})}
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Segment: Financial Matrix */}
                                            <div>
                                                <p className="text-[10px] font-black text-amber-600/50 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                                                    <span className="w-8 h-px bg-amber-200 inline-block"></span> Financial Configuration
                                                </p>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Case Charge (₹)</label>
                                                        <input 
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14"
                                                            value={editData.financials?.expectedChargesPerCase || ''}
                                                            onChange={(e) => setEditData({
                                                                ...editData, 
                                                                financials: { ...(editData.financials || {}), expectedChargesPerCase: e.target.value }
                                                            })}
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Bank Name</label>
                                                        <input 
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14"
                                                            value={editData.financials?.bankName || ''}
                                                            onChange={(e) => setEditData({
                                                                ...editData, 
                                                                financials: { ...(editData.financials || {}), bankName: e.target.value }
                                                            })}
                                                        />
                                                    </div>
                                                    <div className="space-y-1 lg:col-span-2">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Account Number & IFSC</label>
                                                        <div className="flex gap-2">
                                                            <input 
                                                                className="flex-[2] bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14"
                                                                placeholder="A/C Number"
                                                                value={editData.financials?.accountNumber || ''}
                                                                onChange={(e) => setEditData({
                                                                    ...editData, 
                                                                    financials: { ...(editData.financials || {}), accountNumber: e.target.value }
                                                                })}
                                                            />
                                                            <input 
                                                                className="flex-1 bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14 uppercase"
                                                                placeholder="IFSC"
                                                                value={editData.financials?.ifscCode || ''}
                                                                onChange={(e) => setEditData({
                                                                    ...editData, 
                                                                    financials: { ...(editData.financials || {}), ifscCode: e.target.value }
                                                                })}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Segment: Professional Matrix */}
                                            <div>
                                                <p className="text-[10px] font-black text-amber-600/50 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                                                    <span className="w-8 h-px bg-amber-200 inline-block"></span> Professional Identity
                                                </p>
                                                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Gender</label>
                                                        <select 
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14"
                                                            value={editData.gender || ''}
                                                            onChange={(e) => setEditData({...editData, gender: e.target.value})}
                                                        >
                                                            {['Male', 'Female', 'Other'].map(g => <option key={g} value={g}>{g}</option>)}
                                                        </select>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Total Exp (Y)</label>
                                                        <input 
                                                            type="number"
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14"
                                                            value={editData.totalExperience || ''}
                                                            onChange={(e) => setEditData({...editData, totalExperience: e.target.value})}
                                                        />
                                                    </div>
                                                    <div className="space-y-1 lg:col-span-2">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Roster City</label>
                                                        <input 
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14"
                                                            value={editData.city || ''}
                                                            onChange={(e) => setEditData({...editData, city: e.target.value})}
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Segment: Supporting Evidence & Compliance */}
                                            <div>
                                                <p className="text-[10px] font-black text-amber-600/50 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
                                                    <span className="w-8 h-px bg-amber-200 inline-block"></span> Supporting Evidence & Compliance
                                                </p>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Professional Indemnity Policy #</label>
                                                        <input 
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-amber-900 outline-none h-14"
                                                            placeholder="Policy ID / Ref"
                                                            value={editData.indemnityPolicyNumber || ''}
                                                            onChange={(e) => setEditData({...editData, indemnityPolicyNumber: e.target.value})}
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-[10px] font-black text-amber-700 uppercase pl-1">Emergency Contact Data</label>
                                                        <input 
                                                            className="w-full bg-white border border-amber-200 rounded-2xl px-5 py-4 text-xs font-bold text-[#143E78] outline-none h-14"
                                                            placeholder="Contact Relation & Phone"
                                                            value={editData.emergencyContact || ''}
                                                            onChange={(e) => setEditData({...editData, emergencyContact: e.target.value})}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Documentary Review */}
                                    <div className="space-y-6 pt-10 border-t border-gray-100">
                                        <h3 className="text-[10px] font-black uppercase text-[#143E78] tracking-[0.3em] flex items-center gap-2">
                                            <FileText className="w-4 h-4" /> Supporting Evidence & Data
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                            {selectedCandidate.onboardingDocuments?.map((doc, idx) => (
                                                <a key={idx} href={doc.url} target="_blank" rel="noreferrer" className="p-5 bg-white border border-gray-100 rounded-3xl hover:border-blue-300 hover:shadow-xl hover:shadow-blue-900/5 transition-all text-left flex flex-col group">
                                                    <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center mb-3 group-hover:bg-blue-100 transition-colors"><FileText className="w-5 h-5 text-[#143E78]" /></div>
                                                    <span className="text-[8px] font-black text-blue-400 uppercase mb-1">{doc.type.replace(/_/g, ' ')}</span>
                                                    <p className="text-xs font-black text-gray-700 truncate mb-4 italic">"{doc.name}"</p>
                                                    <div className="mt-auto flex items-center text-blue-600 font-black text-[10px] gap-1 shadow-sm">VIEW DOCUMENT <ExternalLink className="w-3 h-3" /></div>
                                                </a>
                                            ))}
                                            
                                            {/* Administrative File Injection (NEW) */}
                                            <div className="p-5 bg-blue-50/50 border border-dashed border-blue-200 rounded-3xl flex flex-col justify-center items-center gap-3 group hover:bg-blue-100/50 transition-all">
                                                <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm"><PlusCircle className="w-6 h-6 text-blue-500" /></div>
                                                <div className="text-center">
                                                    <p className="text-[10px] font-black text-blue-900 uppercase">Manual File Injection</p>
                                                    <p className="text-[8px] font-bold text-blue-400 uppercase tracking-tighter">Add URL from WhatsApp/Chat</p>
                                                </div>
                                                <div className="w-full space-y-2">
                                                    <input 
                                                        className="w-full bg-white border border-blue-100 rounded-xl px-4 py-2 text-[10px] font-black text-[#143E78] outline-none"
                                                        placeholder="Document Title"
                                                        value={adminDoc.name}
                                                        onChange={(e) => setAdminDoc({...adminDoc, name: e.target.value})}
                                                    />
                                                    <input 
                                                        className="w-full bg-white border border-blue-100 rounded-xl px-4 py-2 text-[10px] font-black text-[#143E78] outline-none"
                                                        placeholder="File Link (URL)"
                                                        value={adminDoc.url}
                                                        onChange={(e) => setAdminDoc({...adminDoc, url: e.target.value})}
                                                    />
                                                    <button 
                                                        onClick={handleAdminAddDoc}
                                                        className="w-full bg-[#143E78] text-white py-2 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all flex items-center justify-center gap-1"
                                                    >
                                                        <UploadCloud className="w-4 h-4" /> Inject File
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Missing Data Remediation Hub (NEW) */}
                                    <div className="bg-[#FFF1F2] p-8 md:p-12 rounded-[48px] border border-rose-200 mt-12 mb-8 relative overflow-hidden shadow-2xl shadow-rose-900/5">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="bg-rose-100 p-2 rounded-xl text-rose-600"><AlertCircle className="w-5 h-5" /></div>
                                            <div>
                                                <h4 className="text-sm font-black uppercase text-rose-800 tracking-widest italic">Gap Remediation Hub</h4>
                                                <p className="text-[9px] font-black text-rose-500 uppercase tracking-widest">Enrollment Outreach v2.2</p>
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-rose-700 uppercase pl-1 tracking-widest">Items Missing for Approval</label>
                                            <textarea 
                                                className="w-full bg-white border border-rose-200 rounded-3xl p-6 text-xs font-bold text-rose-900 outline-none h-32 focus:ring-4 focus:ring-rose-200"
                                                placeholder="e.g. KMC Certificate is blurred, missing Roster City details, or Bank Passbook needs clearing."
                                                value={missingNote}
                                                onChange={(e) => setMissingNote(e.target.value)}
                                            ></textarea>
                                            <button 
                                                disabled={reminding || !missingNote}
                                                onClick={handleSendReminder}
                                                className="w-full bg-rose-600 hover:bg-rose-700 text-white py-5 rounded-[28px] text-[11px] font-black uppercase tracking-[0.3em] transition-all transform hover:scale-[1.02] active:scale-95 shadow-xl shadow-rose-600/20 disabled:opacity-50"
                                            >
                                                {reminding ? 'Transmitting Gap Record...' : 'Dispatch Remediation Link'}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Action Guard for Rejection */}
                                    <div className="pt-10 border-t border-gray-100">
                                        <div className="bg-red-50 p-8 rounded-[32px] border border-red-100/50">
                                            <label className="block text-[10px] font-black text-red-600 uppercase tracking-widest mb-4">Rejection Rationale (Internal Use Only)</label>
                                            <textarea
                                                placeholder="Explain why this application is below standard (Experience, Missing Docs, etc)..."
                                                className="w-full bg-white border border-red-100 rounded-2xl p-6 text-sm font-bold text-red-900 focus:ring-4 focus:ring-red-500/10 outline-none min-h-[120px] transition-all"
                                                value={rejectionReason}
                                                onChange={(e) => setRejectionReason(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                    </div>
                ) : (
                    <div className="bg-white rounded-[40px] border border-dashed border-gray-200 h-[80vh] flex flex-col items-center justify-center text-gray-300">
                        <User className="w-16 h-16 opacity-30 mb-4" />
                        <p className="text-sm font-black uppercase tracking-widest">Select an identity to review</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default OnboardingReview;
