import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { 
  TrendingUp, 
  Users, 
  Stethoscope, 
  Building2 as HospitalIcon, 
  Clipboard, 
  CreditCard, 
  PieChart, 
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/admin');
      setData(response.data.data);
    } catch (error) {
      toast.error('Failed to load analytical engine');
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#F8FAFC]">
        <div className="w-16 h-16 border-4 border-t-[#143E78] border-gray-200 rounded-full animate-spin mb-4"></div>
        <p className="font-black text-[#143E78] animate-pulse tracking-tighter">BOOTING ANALYTICS ENGINE...</p>
      </div>
    );
  }

  const { counts, financials, leadStats, surgeryStats, recentLeads, recentPayments } = data;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-12">
      
      {/* Upper Header: Context & Performance */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-6">
        <div>
           <div className="flex items-center gap-2 mb-1">
             <Zap className="w-4 h-4 text-amber-500 fill-amber-500"/>
             <span className="text-[10px] font-black text-amber-600 uppercase tracking-[0.2em]">Real-Time Pulse</span>
           </div>
           <h1 className="text-4xl font-black text-[#143E78] tracking-tight">System Command Center</h1>
           <p className="text-gray-400 font-medium">Healthcare workflow optimization & financial transparency.</p>
        </div>
        
        <div className="flex items-center gap-4">
           <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="bg-emerald-50 p-2 rounded-xl">
                 <TrendingUp className="w-6 h-6 text-emerald-600"/>
              </div>
              <div>
                 <p className="text-[10px] font-bold text-gray-400 uppercase">Conversion Rate</p>
                 <p className="text-xl font-black text-gray-800">22.4% <span className="text-[10px] text-emerald-500 ml-1">+4.1%</span></p>
              </div>
           </div>
        </div>
      </div>

      {/* Main Financial Health Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
         
         <div className="lg:col-span-2 bg-[#143E78] rounded-[40px] p-10 text-white relative overflow-hidden shadow-2xl shadow-blue-900/30">
            <div className="relative z-10">
               <div className="flex items-center justify-between mb-12">
                  <span className="bg-white/10 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest text-blue-200 backdrop-blur-md border border-white/5">Net Financial Position</span>
                  <div className="flex items-center gap-2">
                     <span className="text-xs font-bold opacity-60">Status:</span>
                     <span className="px-3 py-1 bg-emerald-500 rounded-full text-[10px] font-black uppercase tracking-widest">Optimized</span>
                  </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-end">
                  <div>
                     <h3 className="text-blue-200 text-sm font-bold uppercase mb-2">Total Net Profit</h3>
                     <div className="text-6xl font-black italic tracking-tighter">₹{financials.netProfit?.toLocaleString()}</div>
                     <p className="mt-4 text-blue-300 text-sm flex items-center gap-2">
                        <ArrowUpRight className="w-4 h-4" /> 18% increase from last fiscal period
                     </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                     <div className="bg-white/5 p-4 rounded-[24px] border border-white/10 backdrop-blur-sm">
                        <p className="text-[10px] uppercase font-black text-blue-300 mb-1">Gross Revenue</p>
                        <p className="text-lg font-black">₹{financials.totalRevenue?.toLocaleString()}</p>
                     </div>
                     <div className="bg-white/5 p-4 rounded-[24px] border border-white/10 backdrop-blur-sm">
                        <p className="text-[10px] uppercase font-black text-blue-300 mb-1">Total Payouts</p>
                        <p className="text-lg font-black">₹{financials.totalPayouts?.toLocaleString()}</p>
                     </div>
                  </div>
               </div>
            </div>
            
            {/* Background Aesthetic Element */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20 blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-400/10 rounded-full -ml-40 -mb-40 blur-3xl"></div>
         </div>

         <div className="bg-white rounded-[40px] p-8 shadow-xl shadow-gray-200/50 border border-gray-100">
            <h3 className="text-lg font-black text-[#143E78] mb-6 flex items-center gap-2">
               <PieChart className="w-5 h-5" /> Operation Breakdown
            </h3>
            <div className="space-y-6">
                {[
                  { label: 'Confirmed Leads', val: leadStats?.confirmed || 0, color: 'bg-blue-500', max: counts.totalLeads },
                  { label: 'Pending Payment', val: surgeryStats?.payment_pending || 0, color: 'bg-amber-500', max: counts.totalLeads },
                  { label: 'Surgery Completed', val: surgeryStats?.surgery_completed || 0, color: 'bg-emerald-500', max: counts.totalLeads },
                  { label: 'Closed Cases', val: surgeryStats?.closed || 0, color: 'bg-indigo-500', max: counts.totalLeads },
                ].map((item, i) => (
                  <div key={i} className="space-y-2">
                     <div className="flex items-center justify-between text-xs font-black uppercase text-gray-500">
                        <span>{item.label}</span>
                        <span className="text-gray-800">{item.val}</span>
                     </div>
                     <div className="w-full h-3 bg-gray-50 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${item.color} rounded-full transition-all duration-1000`}
                          style={{ width: `${(item.val / (item.max || 1)) * 100}%` }}
                        ></div>
                     </div>
                  </div>
                ))}
            </div>
            <div className="mt-8 pt-6 border-t border-gray-50">
               <p className="text-[10px] font-black text-gray-400 uppercase mb-4 tracking-widest text-center italic">Conversion Efficiency Profile</p>
               <div className="flex items-center justify-between gap-2">
                  <div className="text-center flex-1">
                     <p className="text-lg font-black text-[#143E78]">{Math.round(financials.disbursementRate)}%</p>
                     <p className="text-[8px] font-bold text-gray-400 uppercase">Payout Ratio</p>
                  </div>
                  <div className="w-[1px] h-8 bg-gray-100"></div>
                  <div className="text-center flex-1">
                     <p className="text-lg font-black text-emerald-500">+{counts.totalLeads}</p>
                     <p className="text-[8px] font-bold text-gray-400 uppercase">Growth Index</p>
                  </div>
               </div>
            </div>
         </div>

      </div>

      {/* Grid: Assets & Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8 mb-12">
         {[
           { title: 'Registered Doctors', value: counts.totalDoctors, icon: Stethoscope, color: 'text-blue-600', bg: 'bg-blue-50', link: '/doctors' },
           { title: 'Core Hospitals', value: counts.totalHospitals, icon: HospitalIcon, color: 'text-indigo-600', bg: 'bg-indigo-50', link: '/hospitals' },
           { title: 'Active Leads', value: counts.totalLeads, icon: Clipboard, color: 'text-amber-600', bg: 'bg-amber-50', link: '/leads' },
           { title: 'Team Capacity', value: counts.totalUsers, icon: Users, color: 'text-purple-600', bg: 'bg-purple-50', link: '/users' },
         ].map((stat, i) => (
           <Link to={stat.link} key={i} className="bg-white p-6 rounded-[32px] shadow-lg shadow-gray-200/40 border border-gray-100 group hover:-translate-y-2 transition-all duration-300">
              <div className={`w-14 h-14 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                 <stat.icon className="w-8 h-8" />
              </div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{stat.title}</p>
              <h4 className="text-4xl font-black text-[#143E78] tracking-tighter">{stat.value}</h4>
           </Link>
         ))}
      </div>

      {/* Bottom Layout: Feed and Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
         
         {/* Financial Feed */}
         <div className="bg-white rounded-[40px] p-10 shadow-xl shadow-gray-200/50 border border-gray-100">
            <div className="flex items-center justify-between mb-8">
               <h3 className="text-xl font-black text-[#143E78] flex items-center gap-2">
                 <CreditCard className="w-6 h-6" /> Transaction Ledger
               </h3>
               <Link to="/payments" className="text-xs font-black text-blue-600 hover:underline">View All</Link>
            </div>
            <div className="space-y-4">
               {recentPayments.map(payment => (
                  <div key={payment._id} className="p-5 bg-gray-50 rounded-[24px] border border-gray-50 flex items-center justify-between group hover:bg-white hover:border-gray-200 transition-all cursor-default">
                     <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-emerald-500/10 text-emerald-600 rounded-full flex items-center justify-center font-black">₹</div>
                        <div>
                           <p className="text-sm font-black text-gray-800">{payment.lead?.patientName || 'Patient'}</p>
                           <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{new Date(payment.createdAt).toLocaleDateString()}</p>
                        </div>
                     </div>
                     <div className="text-right">
                        <p className="text-sm font-black text-emerald-600">+₹{payment.amount?.toLocaleString()}</p>
                        <span className="text-[8px] font-black text-white px-2 py-0.5 bg-emerald-500 rounded-full uppercase">Verified</span>
                     </div>
                  </div>
               ))}
            </div>
         </div>

         {/* Recent Lead Pipeline */}
         <div className="bg-white rounded-[40px] p-10 shadow-xl shadow-gray-200/50 border border-gray-100">
            <div className="flex items-center justify-between mb-8">
               <h3 className="text-xl font-black text-[#143E78] flex items-center gap-2">
                 <Activity className="w-6 h-6" /> Conversion Feed
               </h3>
               <Link to="/leads" className="text-xs font-black text-blue-600 hover:underline">Full Pipeline</Link>
            </div>
            <div className="space-y-6">
               {recentLeads.map(lead => (
                  <div key={lead._id} className="flex items-start gap-4 relative">
                     <div className="mt-1">
                        {lead.status === 'confirmed' ? (
                          <div className="bg-emerald-500 p-1.5 rounded-lg"><CheckCircle2 className="w-4 h-4 text-white" /></div>
                        ) : (
                          <div className="bg-amber-100 p-1.5 rounded-lg"><AlertCircle className="w-4 h-4 text-amber-600" /></div>
                        )}
                     </div>
                     <div className="flex-1 pb-6 border-b border-gray-50 last:border-0">
                        <div className="flex items-center justify-between mb-1">
                           <h5 className="text-sm font-black text-gray-800">{lead.patientName}</h5>
                           <span className="text-[8px] font-black uppercase text-gray-400">{new Date(lead.createdAt).getHours()}:{new Date(lead.createdAt).getMinutes()} AM</span>
                        </div>
                        <p className="text-xs text-gray-500 font-medium italic underline decoration-blue-100">{lead.disease || 'General Consultation'}</p>
                        <div className="mt-2 flex items-center gap-2">
                           <span className={`px-2 py-0.5 text-[9px] font-black rounded-md uppercase ${lead.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                             {lead.status}
                           </span>
                           <span className="text-[9px] font-bold text-gray-400">Created by: {lead.createdBy?.firstName}</span>
                        </div>
                     </div>
                  </div>
               ))}
            </div>
         </div>

      </div>

    </div>
  );
};

export default AdminDashboard;
