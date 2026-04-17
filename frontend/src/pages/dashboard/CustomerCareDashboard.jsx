import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Calendar, Phone, CheckCircle, Clock, ArrowRight } from 'lucide-react';
import { useSocket } from '../../hooks/useSocket';

const CustomerCareDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalLeads: 0,
    newLeads: 0,
    contactedLeads: 0,
    screenedLeads: 0,
    totalFollowUps: 0,
    pendingFollowUps: 0
  });
  const [recentLeads, setRecentLeads] = useState([]);
  const [pendingFollowUps, setPendingFollowUps] = useState([]);
  const [activePreOpFollowUps, setActivePreOpFollowUps] = useState([]);
  const [loading, setLoading] = useState(true);

  const { socket } = useSocket();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // REAL-TIME AUTO-REFRESH
  useEffect(() => {
    if (!socket) return;

    const handleRealTimeUpdate = (data) => {
      // Refresh dashboard if any lead or surgery event occurs
      if (data.entityType === 'lead' || data.entityType === 'surgery') {
        console.log('🔄 Real-time update detected. Refreshing dashboard...');
        fetchDashboardData();
      }
    };

    socket.on('personal_notification', handleRealTimeUpdate);
    socket.on('system_activity', handleRealTimeUpdate);
    socket.on('lead_updated', handleRealTimeUpdate);

    return () => {
      socket.off('personal_notification', handleRealTimeUpdate);
      socket.off('system_activity', handleRealTimeUpdate);
      socket.off('lead_updated', handleRealTimeUpdate);
    };
  }, [socket]);

  const isDue = (date) => {
    if (!date) return false;
    const d = new Date(date);
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return d <= endOfToday;
  };

  const fetchDashboardData = async () => {
    try {
      const [leadsRes, followUpsRes, preOpFollowUpsRes] = await Promise.all([
        api.get('/leads?limit=10'),
        api.get('/follow-ups?status=pending&limit=5'),
        api.get('/leads?hasFollowUp=true&limit=100')
      ]);

      const leads = leadsRes.data.data.leads || [];
      const followUps = followUpsRes.data.data.followUps || [];
      const allPreOpFollowUps = preOpFollowUpsRes.data.data.leads || [];

      // Sort: Due first, then by date
      const sortedFollowUps = allPreOpFollowUps.sort((a, b) => {
        return new Date(a.nextFollowUpDate) - new Date(b.nextFollowUpDate);
      });

      const dueCount = allPreOpFollowUps.filter(l => isDue(l.nextFollowUpDate)).length;

      setStats({
        totalLeads: leads.length,
        newLeads: leads.filter((l) => l.status === 'new').length,
        contactedLeads: leads.filter((l) => l.status === 'contacted').length,
        screenedLeads: leads.filter((l) => l.status === 'screened').length,
        totalFollowUps: followUps.length + allPreOpFollowUps.length,
        pendingFollowUps: followUps.filter((f) => f.status === 'pending').length + dueCount
      });

      setRecentLeads(leads.slice(0, 5));
      setPendingFollowUps(followUps);
      setActivePreOpFollowUps(sortedFollowUps);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon, color }) => (
    <div className={`bg-white rounded-lg shadow p-6 border-l-4 ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <div className="text-4xl">{icon}</div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Customer Care Dashboard</h1>
        <p className="text-gray-600">Welcome, {user?.firstName}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard
          title="Total Leads"
          value={stats.totalLeads}
          icon="📋"
          color="border-blue-500"
        />
        <StatCard
          title="New Leads"
          value={stats.newLeads}
          icon="🆕"
          color="border-green-500"
        />
        <StatCard
          title="Contacted Leads"
          value={stats.contactedLeads}
          icon="📞"
          color="border-yellow-500"
        />
        <StatCard
          title="Screened Leads"
          value={stats.screenedLeads}
          icon="✅"
          color="border-purple-500"
        />
        <StatCard
          title="Pending Follow-ups"
          value={stats.pendingFollowUps}
          icon="⏳"
          color="border-red-500"
        />
      </div>

      {/* Recent Leads and Pending Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Leads */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Leads</h2>
            <Link to="/leads" className="text-sm text-primary-600 hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {recentLeads.length > 0 ? (
              recentLeads.map((lead) => (
                <div
                  key={lead._id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-gray-900">{lead.patientName}</p>
                    <p className="text-sm text-gray-600">{lead.disease}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {lead.status === 'new' && lead.registrationStep > 1 && (
                      <Link
                        to={`/leads/register-cc/${lead._id}`}
                        className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all"
                        title="Resume Registration"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        lead.status === 'new'
                          ? 'bg-blue-100 text-blue-800'
                          : lead.status === 'contacted'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {lead.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-600 text-center py-4">No recent leads</p>
            )}
          </div>
        </div>

        {/* 📋 CLINICAL DEAL FOLLOW-UPS (Stage 1) */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Clinical Lead Follow-ups</h2>
            <Link to="/leads" className="text-sm text-primary-600 hover:text-primary-700">
              Pipeline View
            </Link>
          </div>
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
             {activePreOpFollowUps.length > 0 ? (
               activePreOpFollowUps.map((lead) => {
                 const due = isDue(lead.nextFollowUpDate);
                 return (
                   <div key={lead._id} className={`flex items-center justify-between p-4 ${due ? 'bg-amber-50 border-amber-100' : 'bg-slate-50 border-slate-100'} rounded-2xl border transition-all`}>
                      <div className="space-y-1">
                         <div className="flex items-center gap-2">
                            <p className="font-black text-slate-800 text-sm">{lead.patientName}</p>
                            <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${due ? 'bg-amber-200 text-amber-800 animate-pulse' : 'bg-blue-100 text-blue-600'}`}>
                               {due ? 'Due Now' : 'Upcoming'}
                            </span>
                         </div>
                         <p className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-1 ${due ? 'text-amber-800' : 'text-slate-400'}`}>
                            <Calendar className="w-3 h-3" /> {new Date(lead.nextFollowUpDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                         </p>
                      </div>
                      <Link to={`/leads/${lead._id}`} className={`px-4 py-2 ${due ? 'bg-amber-600' : 'bg-[#143E78]'} text-white text-[10px] font-black rounded-lg uppercase tracking-widest shadow-sm hover:shadow-md transition-all`}>
                         {due ? 'Call Now' : 'View Protocol'}
                      </Link>
                   </div>
                 );
               })
             ) : (
               <p className="text-gray-400 text-sm italic text-center py-10 font-medium">No clinical follow-ups scheduled</p>
             )}
          </div>
        </div>

        {/* Pending Follow-ups (Post-Op) */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Post-Op Follow-ups</h2>
            <Link to="/follow-ups" className="text-sm text-primary-600 hover:text-primary-700">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {pendingFollowUps.length > 0 ? (
              pendingFollowUps.map((followUp) => (
                <div
                  key={followUp._id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-gray-900">{followUp.patientName}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(followUp.scheduledDate).toLocaleDateString()}
                    </p>
                  </div>
                  <Link
                    to={`/follow-ups/${followUp._id}`}
                    className="px-3 py-1 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
                  >
                    View
                  </Link>
                </div>
              ))
            ) : (
              <p className="text-gray-600 text-center py-4">No pending follow-ups</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerCareDashboard;
