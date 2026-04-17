import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Upload, FileText, CheckCircle, Activity, X, Building2, PhoneCall, Mail, MapPin } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const MedicalSubmission = () => {
  const { id } = useParams();
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [medicalReports, setMedicalReports] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const medicInputRef = useRef(null);

  useEffect(() => {
    const fetchLead = async () => {
      try {
        const res = await axios.get(`${API_URL}/leads/public/${id}`);
        setLead(res.data.data);
      } catch (err) {
        toast.error('This link is invalid or expired.');
      } finally {
        setLoading(false);
      }
    };
    fetchLead();
  }, [id]);

  const handleMedicalSelect = (e) => {
    const files = Array.from(e.target.files);
    setMedicalReports(prev => [...prev, ...files]);
    e.target.value = '';
  };

  const removeMedical = (idx) => setMedicalReports(prev => prev.filter((_, i) => i !== idx));

  const handleSubmit = async () => {
    if (medicalReports.length === 0) return toast.error('Please select at least one diagnostic report.');

    setUploading(true);
    try {
      const medFormData = new FormData();
      medicalReports.forEach(file => medFormData.append('documents', file));
      
      await axios.post(`${API_URL}/upload/public/${id}?type=medical_report`, medFormData);
      setCompleted(true);
      toast.success('Clinical reports submitted successfully');
    } catch (err) {
      toast.error('Submission failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center"><Activity className="w-12 h-12 animate-spin text-[#143E78]" /></div>;
  if (!lead) return <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center"><p className="text-red-500 font-black uppercase tracking-widest bg-red-50 p-6 rounded-3xl border border-red-100">Invalid or Expired Link</p></div>;
  if (completed) return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6 text-center">
       <div className="max-w-md w-full bg-white p-12 rounded-[3rem] shadow-[0_20px_60px_rgba(20,62,120,0.08)] border border-slate-100 animate-fadeIn">
          <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
             <CheckCircle className="w-12 h-12 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-black text-[#143E78] uppercase italic tracking-tighter">Vault Secured</h2>
          <p className="text-slate-500 font-bold mt-4">Thank you, {lead.patientName}.</p>
          <p className="text-[10px] text-slate-400 mt-4 font-black uppercase tracking-[0.2em] px-4 leading-loose">Your medical records have been securely routed to the designated clinical faculty.</p>
       </div>
    </div>
  );

  const hospital = lead.assignedHospital || lead.leadProviderHospitalId;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-[3rem] shadow-[0_20px_60px_rgba(20,62,120,0.08)] border border-slate-100 overflow-hidden transform transition-all">
        <div className="bg-[#143E78] p-10 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-blue-600/10 opacity-50 blur-xl"></div>
          <div className="relative z-10">
            <span className="inline-block px-4 py-1.5 bg-white/10 text-blue-100 text-[9px] font-black rounded-full uppercase tracking-widest mb-4 border border-white/20">Clinical Diagnostics Portal</span>
            <h1 className="text-3xl font-black text-white italic tracking-tighter mb-2">Hello, {lead.patientName}</h1>
            <p className="text-blue-100/80 font-bold text-xs uppercase tracking-widest">Medical Documentation Transfer Request</p>
          </div>
        </div>
        
        <div className="p-8 sm:p-12 space-y-10">
          
          {hospital && (
            <div className="bg-slate-50 border border-slate-100 rounded-[2rem] p-6 space-y-4 shadow-sm relative overflow-hidden">
               <div className="absolute -right-10 -top-10 text-slate-200/50 w-40 h-40">
                 <Building2 className="w-full h-full" />
               </div>
               <div className="relative z-10">
                 <h3 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                   <CheckCircle className="w-4 h-4" /> Destination Facility Confirmed
                 </h3>
                 <div className="space-y-4">
                    <div>
                       <p className="text-sm font-black text-slate-800">{hospital.hospitalName || 'Designated Hospital'}</p>
                       {(hospital.address?.city || hospital.address?.state) && (
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 mt-1">
                            <MapPin className="w-3 h-3" /> {hospital.address.city}{hospital.address.state ? `, ${hospital.address.state}` : ''}
                         </p>
                       )}
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-slate-200">
                       {(hospital.contactPerson?.phone || hospital.phone) && (
                         <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                              <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
                            </div>
                            <span className="text-[11px] font-bold text-slate-600">{hospital.contactPerson?.phone || hospital.phone}</span>
                         </div>
                       )}
                       {(hospital.contactPerson?.email || hospital.mailId || hospital.email) && (
                         <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center">
                              <Mail className="w-3.5 h-3.5 text-indigo-600" />
                            </div>
                            <span className="text-[11px] font-bold text-slate-600 truncate max-w-[150px]">{hospital.contactPerson?.email || hospital.mailId || hospital.email}</span>
                         </div>
                       )}
                    </div>
                 </div>
               </div>
            </div>
          )}

          <div className="space-y-6">
             <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs italic shadow-lg shadow-emerald-200">MD</div>
                   <div>
                     <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest">Diagnostic Evidence</h3>
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Upload your medical reports (PDF/JPG)</p>
                   </div>
                </div>
             </div>
             
             <div 
                onClick={() => medicInputRef.current.click()} 
                className="min-h-[220px] bg-slate-50 border-2 border-dashed rounded-[2.5rem] flex flex-col items-center justify-center p-8 cursor-pointer hover:bg-emerald-50/50 hover:border-emerald-200 transition-all border-slate-200 text-slate-400 group"
             >
                {medicalReports.length > 0 ? (
                  <div className="w-full space-y-3" onClick={(e) => e.stopPropagation()}>
                     {medicalReports.map((file, idx) => (
                        <div key={idx} className="flex justify-between items-center p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                           <div className="flex items-center gap-3 overflow-hidden">
                             <FileText className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                             <span className="truncate max-w-[180px] text-[11px] font-black text-slate-700">{file.name}</span>
                           </div>
                           <button onClick={(e) => {e.stopPropagation(); removeMedical(idx);}} className="p-2 bg-red-50 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-xl transition-all">
                              <X className="w-4 h-4" />
                           </button>
                        </div>
                     ))}
                     <button onClick={(e) => {e.stopPropagation(); medicInputRef.current.click();}} className="w-full py-4 text-[10px] font-black text-[#143E78] uppercase tracking-widest bg-white rounded-2xl border-2 border-dashed border-blue-100 hover:border-blue-300 transition-all mt-4">
                       + Add More Documents
                     </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4 group-hover:scale-110 transition-transform">
                       <Upload className="w-6 h-6 text-[#143E78]" />
                    </div>
                    <p className="font-black uppercase text-[11px] tracking-widest text-slate-700">Select Clinical Reports</p>
                    <p className="font-bold text-[9px] tracking-widest text-slate-400 mt-2 uppercase">Max size: 10MB per file</p>
                  </div>
                )}
             </div>
             <input type="file" hidden ref={medicInputRef} onChange={handleMedicalSelect} multiple accept="image/*,.pdf" />
          </div>

          <button onClick={handleSubmit} disabled={uploading || medicalReports.length === 0} className="w-full py-6 bg-[#143E78] text-white rounded-[2rem] font-black uppercase text-xs tracking-[0.2em] shadow-[0_20px_50px_rgba(20,62,120,0.2)] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100">
             {uploading ? 'Transmitting Data securely...' : 'Submit Records to Hospital'}
          </button>
          
          <div className="flex items-center justify-center gap-2 pt-6">
             <Activity className="w-3.5 h-3.5 text-blue-200" />
             <span className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-300">DOXEZ Secure Infrastructure</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MedicalSubmission;
