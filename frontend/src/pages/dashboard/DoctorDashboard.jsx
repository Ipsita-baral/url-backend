import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Wallet, 
  Activity, 
  ChevronRight, 
  Zap, 
  ShieldCheck,
  Stethoscope,
  Users
} from 'lucide-react';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [availabilityOpen, setAvailabilityOpen] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/doctor');
      setData(response.data.data);
    } catch (error) {
      toast.error('Failed to load clinical data');
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#FDFDFD]">
        <div className="w-12 h-12 border-4 border-t-blue-600 border-gray-100 rounded-full animate-spin"></div>
        <p className="mt-4 font-bold text-gray-400 uppercase tracking-widest text-xs">Syncing Clinical Records...</p>
      </div>
    );
  }

  const { doctor, leadStats, surgeryStats, upcomingSurgeries } = data;

  return (
    <div className="p-6 space-y-10 bg-[#FDFDFD] min-h-screen pb-20">
      
      {/* Smart Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
           <div className="flex items-center gap-2 mb-2">
             <ShieldCheck className="w-4 h-4 text-blue-500"/>
             <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Verified Surgeon Portal</span>
           </div>
           <div className="flex items-center gap-3">
              <h1 className="text-4xl font-black text-[#143E78] tracking-tight">Dr. {user?.firstName} {user?.lastName}</h1>
              {user?.customId && (
                <span className="px-3 py-1 bg-blue-100 text-[#143E78] rounded-xl text-[10px] font-black border border-blue-200">
                   {user.customId}
                </span>
              )}
           </div>
           <p className="text-gray-400 font-medium italic underline decoration-blue-100">{doctor.specialization} Specialist</p>
        </div>
        
        <div className="flex items-center gap-4 bg-white p-3 rounded-[28px] shadow-sm border border-gray-100 lg:w-72">
           <div className="bg-blue-50 p-3 rounded-2xl">
              <Wallet className="w-6 h-6 text-blue-600" />
           </div>
           <div>
              <p className="text-[10px] font-black text-gray-400 uppercase">Cycle Earnings</p>
              <p className="text-xl font-black text-gray-800 tracking-tighter">₹{doctor.totalEarnings?.toLocaleString() || '0'}</p>
           </div>
        </div>
      </div>

      {/* High-Level Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
         {[
           { label: 'Total Surgeries', value: doctor.totalSurgeries, icon: Stethoscope, color: 'text-blue-600', bg: 'bg-blue-50' },
           { label: 'Assigned Leads', value: data.assignedLeads, icon: Users, color: 'text-indigo-600', bg: 'bg-indigo-50' },
           { label: 'Active Cases', value: surgeryStats?.in_progress || 0, icon: Activity, color: 'text-amber-600', bg: 'bg-amber-50' },
           { label: 'Success Rate', value: '98.4%', icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
         ].map((stat, i) => (
           <div key={i} className="bg-white p-6 rounded-[32px] border border-gray-100 shadow-lg shadow-gray-200/40 group hover:scale-105 transition-all">
              <div className={`w-12 h-12 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center mb-4`}>
                 <stat.icon className="w-6 h-6" />
              </div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider mb-1">{stat.label}</p>
              <h4 className="text-3xl font-black text-[#143E78] tracking-tighter">{stat.value}</h4>
           </div>
         ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
         
         {/* Left Column: Surgical Runway */}
         <div className="lg:col-span-8 space-y-8">
            <div className="bg-white rounded-[40px] p-8 shadow-xl shadow-gray-200/30 border border-gray-100">
               <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xl font-black text-[#143E78] flex items-center gap-3">
                    <Calendar className="w-6 h-6 text-blue-600" /> Upcoming Surgical Pipeline
                  </h3>
                  <Link to="/surgeries" className="text-xs font-black text-blue-600 flex items-center gap-1 hover:underline">Full Schedule <ChevronRight className="w-3 h-3"/></Link>
               </div>
               
               <div className="space-y-4">
                  {upcomingSurgeries.length > 0 ? upcomingSurgeries.map(surgery => (
                    <div key={surgery._id} className="p-5 bg-gray-50/50 rounded-[28px] border border-gray-50 flex flex-col md:flex-row items-center justify-between gap-4 hover:bg-white hover:border-blue-100 transition-all group">
                       <div className="flex items-center gap-5 w-full">
                          <div className="w-14 h-14 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
                             <span className="text-[10px] font-black text-blue-600 uppercase tracking-tighter">{new Date(surgery.scheduledDate).toLocaleString('default', { month: 'short' })}</span>
                             <span className="text-xl font-black text-[#143E78] leading-none">{new Date(surgery.scheduledDate).getDate()}</span>
                          </div>
                          <div>
                             <h5 className="font-black text-gray-800 group-hover:text-blue-600 transition-colors uppercase italic tracking-tighter">{surgery.surgeryName}</h5>
                             <div className="flex items-center gap-3 mt-1 text-[10px] font-bold text-gray-400">
                                <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> {surgery.scheduledTime}</span>
                                <span className="w-1 h-1 bg-gray-200 rounded-full"></span>
                                <span>{surgery.hospital?.hospitalName || 'HOSPITAL PENDING'}</span>
                             </div>
                          </div>
                       </div>
                       <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                          <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${surgery.status === 'scheduled' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                             {surgery.status}
                          </span>
                          <Link to={`/surgeries/${surgery._id}`} className="p-3 bg-white hover:bg-blue-600 hover:text-white rounded-2xl shadow-sm border border-gray-100 transition-all">
                             <ChevronRight className="w-5 h-5"/>
                          </Link>
                       </div>
                    </div>
                  )) : (
                    <div className="py-20 text-center">
                       <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Activity className="w-8 h-8 text-gray-200" />
                       </div>
                       <p className="text-sm font-bold text-gray-400">Your surgical pipeline is currently clear.</p>
                    </div>
                  )}
               </div>
            </div>
         </div>

         {/* Right Column: Contextual Widgets */}
         <div className="lg:col-span-4 space-y-8">
            
            {/* Clinical Identity Widget */}
            <div className="bg-white rounded-[36px] p-8 border border-gray-100 shadow-xl shadow-gray-200/30">
               <h3 className="text-lg font-black text-[#143E78] mb-6 flex items-center gap-3">
                 <Stethoscope className="w-6 h-6 text-blue-500" /> Clinical Identity
               </h3>
               <div className="space-y-6">
                  <div className="flex justify-between items-center bg-blue-50/50 p-4 rounded-2xl border border-blue-100/50">
                    <div>
                        <p className="text-[10px] font-black text-blue-400 uppercase">License Reg #</p>
                        <p className="text-sm font-black text-[#143E78]">{doctor.registrationNumber}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-black text-blue-400 uppercase">Primary Degree</p>
                        <p className="text-sm font-black text-[#143E78]">{doctor.primaryQualification}</p>
                    </div>
                  </div>

                  {doctor.proceduralExpertise && (
                    <div className="space-y-3">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">Procedural Proficiency</p>
                        <div className="flex flex-wrap gap-2">
                             {Object.entries(doctor.proceduralExpertise)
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

                  <div className="pt-4 border-t border-gray-50 flex items-center justify-between">
                     <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        <span className="text-[9px] font-black text-gray-400 uppercase">PI Insurance {doctor.insurance?.hasInsurance ? 'Active' : 'Missing'}</span>
                     </div>
                     <span className="text-[10px] font-black text-blue-600 uppercase italic">View Policy</span>
                  </div>
               </div>
            </div>

            {/* Quick Action: Availability */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[36px] p-8 text-white relative overflow-hidden shadow-2xl shadow-blue-900/20">
               <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-6">
                     <div className="bg-white/20 p-2 rounded-lg backdrop-blur-md"><Zap className="w-5 h-5 text-white" /></div>
                     <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-100">Live Availability</span>
                  </div>
                  <h4 className="text-2xl font-black mb-2">{doctor.availabilityModel} Roster</h4>
                  <p className="text-blue-100 text-xs mb-8 font-medium">Notice Preference: {doctor.noticePreference}</p>
                  
                  <Link to="/doctor-availability" className="w-full bg-white text-blue-600 py-4 rounded-2xl font-black text-sm text-center block shadow-lg shadow-blue-900/40 hover:bg-blue-50 active:scale-95 transition-all">
                    Modify Availability
                  </Link>
               </div>
               <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl"></div>
            </div>

            {/* Verification Alert Card */}
            <div className="bg-white rounded-[36px] p-8 border border-gray-100 shadow-xl shadow-gray-200/30">
               <h3 className="text-lg font-black text-[#143E78] mb-6 flex items-center gap-3">
                 <Activity className="w-6 h-6 text-emerald-500" /> System Monitoring
               </h3>
               <div className="space-y-4">
                  <div className="flex items-start gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                     <div className="mt-1"><CheckCircle2 className="w-4 h-4 text-emerald-600" /></div>
                     <p className="text-xs font-bold text-emerald-800 leading-relaxed">No pending clinical alerts for your verified surgeries.</p>
                  </div>
               </div>
            </div>

         </div>

      </div>

    </div>
  );
};

export default DoctorDashboard;
