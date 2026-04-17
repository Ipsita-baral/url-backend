import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { 
  Building2, 
  Calendar, 
  Users, 
  ShieldCheck, 
  Zap, 
  Clock, 
  ArrowRight,
  Stethoscope,
  Heart
} from 'lucide-react';

const HospitalDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/hospital');
      setData(response.data.data);
    } catch (error) {
      toast.error('Failed to load facility analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#F8FAFC]">
        <div className="w-12 h-12 border-4 border-t-emerald-600 border-gray-100 rounded-full animate-spin"></div>
        <p className="mt-4 font-black text-emerald-600 uppercase tracking-widest text-[10px]">Optimizing Hospital Matrix...</p>
      </div>
    );
  }

  const { hospital, leadStats, surgeryStats, upcomingSurgeries } = data;

  return (
    <div className="p-6 space-y-10 bg-[#F8FAFC] min-h-screen pb-20">
      
      {/* Facility Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex items-center gap-6">
           <div className="w-20 h-20 bg-emerald-600 rounded-3xl flex items-center justify-center shadow-lg shadow-emerald-900/20">
              <Building2 className="w-10 h-10 text-white" />
           </div>
           <div>
              <div className="flex items-center gap-2 mb-1">
                 <ShieldCheck className="w-4 h-4 text-emerald-500" />
                 <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Certified Health Partner</span>
              </div>
              <h1 className="text-4xl font-black text-[#143E78] tracking-tight">{hospital.hospitalName}</h1>
              <p className="text-gray-400 font-medium">Facility Management & Surgical Logistics Hub</p>
           </div>
        </div>
        
        <div className="bg-white p-4 rounded-[32px] border border-gray-100 shadow-sm flex items-center gap-4">
           <div className="bg-emerald-50 p-2 rounded-xl"><Zap className="w-5 h-5 text-emerald-600" /></div>
           <div>
              <p className="text-[10px] font-black text-gray-400 uppercase">Operational Revenue</p>
              <p className="text-xl font-black text-gray-800">₹{hospital.totalRevenue?.toLocaleString() || '0'}</p>
           </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
         {[
           { label: 'Total Admissions', value: hospital.totalPatients || 0, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
           { label: 'Total Procedures', value: hospital.totalSurgeries || 0, icon: Stethoscope, color: 'text-indigo-600', bg: 'bg-indigo-50' },
           { label: 'Assigned Leads', value: data.assignedLeads || 0, icon: Heart, color: 'text-emerald-600', bg: 'bg-emerald-50' },
           { label: 'Pending Payouts', value: data.payouts || 0, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
         ].map((stat, i) => (
           <div key={i} className="bg-white p-8 rounded-[40px] shadow-xl shadow-gray-200/40 border border-gray-100 group hover:-translate-y-2 transition-all">
              <div className={`w-14 h-14 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center mb-6`}>
                 <stat.icon className="w-8 h-8" />
              </div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{stat.label}</p>
              <h4 className="text-4xl font-black text-[#143E78] tracking-tighter">{stat.value}</h4>
           </div>
         ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
         
         {/* Theater Schedule */}
         <div className="lg:col-span-8">
            <div className="bg-white rounded-[45px] p-10 shadow-2xl shadow-gray-200/50 border border-gray-100 overflow-hidden relative">
               <div className="flex items-center justify-between mb-10">
                  <h3 className="text-2xl font-black text-[#143E78] flex items-center gap-3">
                    <Calendar className="w-8 h-8 text-emerald-600" /> Operational Calendar
                  </h3>
                  <Link to="/surgeries" className="px-5 py-2 bg-emerald-50 text-emerald-700 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100">Live Feed</Link>
               </div>
               
               <div className="space-y-4">
                  {upcomingSurgeries.length > 0 ? upcomingSurgeries.map(surgery => (
                    <div key={surgery._id} className="p-6 bg-gray-50/50 rounded-[32px] border border-gray-50 flex items-center justify-between group hover:bg-white hover:border-emerald-100 transition-all">
                       <div className="flex items-center gap-6">
                          <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
                             <span className="text-[10px] font-black text-emerald-600 uppercase italic leading-none mb-1">{new Date(surgery.scheduledDate).toLocaleDateString('default', { weekday: 'short' })}</span>
                             <span className="text-2xl font-black text-[#143E78] leading-none">{new Date(surgery.scheduledDate).getDate()}</span>
                          </div>
                          <div>
                             <h4 className="text-lg font-black text-gray-800 uppercase tracking-tighter">{surgery.surgeryName}</h4>
                             <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{surgery.lead?.patientName || 'Patient'}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-8">
                          <div className="text-right hidden md:block">
                             <p className="text-sm font-black text-[#143E78] italic uppercase tracking-tighter">{surgery.scheduledTime}</p>
                             <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Theatre A1</p>
                          </div>
                          <Link to={`/surgeries/${surgery._id}`} className="bg-[#143E78] text-white p-4 rounded-2xl shadow-lg shadow-blue-900/30 group-hover:scale-110 transition-transform">
                             <ArrowRight className="w-5 h-5"/>
                          </Link>
                       </div>
                    </div>
                  )) : (
                    <div className="py-20 text-center font-bold text-gray-300">Theater schedule is currently empty.</div>
                  )}
               </div>
               
               {/* Aesthetic Background */}
               <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full -mr-16 -mt-16 -z-0"></div>
            </div>
         </div>

         {/* Facility Widgets */}
         <div className="lg:col-span-4 space-y-8">
            <div className="bg-[#143E78] rounded-[45px] p-10 text-white shadow-2xl shadow-blue-900/40 relative overflow-hidden">
               <div className="relative z-10">
                  <Zap className="w-8 h-8 text-amber-500 mb-6 fill-amber-500"/>
                  <h4 className="text-3xl font-black mb-2 leading-none">Workflow Accelerator</h4>
                  <p className="text-blue-200 text-sm mb-10 font-medium tracking-tight leading-relaxed">Instantly verify procedure completion OTPs to trigger final payment cycles.</p>
                  <Link to="/otp" className="block w-full bg-emerald-500 py-5 rounded-2xl text-center font-black text-sm shadow-xl shadow-emerald-900/40 hover:bg-emerald-600 transition-all">
                    Verification Center
                  </Link>
               </div>
               <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl"></div>
            </div>

            <div className="bg-white rounded-[45px] p-10 border border-gray-100 shadow-xl shadow-gray-200/50">
               <h3 className="text-xl font-black text-[#143E78] mb-6">Patient Flow</h3>
               <div className="space-y-6">
                  {[
                    { label: 'Confirmed', val: leadStats?.confirmed || 0, color: 'text-emerald-500' },
                    { label: 'Screened', val: leadStats?.screened || 0, color: 'text-blue-500' },
                    { label: 'Follow-ups', val: leadStats?.contacted || 0, color: 'text-amber-500' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between">
                       <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{item.label}</span>
                       <span className={`text-xl font-black ${item.color}`}>{item.val}</span>
                    </div>
                  ))}
               </div>
            </div>
         </div>

      </div>

    </div>
  );
};

export default HospitalDashboard;
