import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

const MarketingAgentDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalLeads: 0,
    newLeads: 0,
    contactedLeads: 0,
    confirmedLeads: 0,
    completedLeads: 0
  });
  const [recentLeads, setRecentLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const leadsRes = await api.get('/leads?limit=10');
      const leads = leadsRes.data.data.leads || [];

      setStats({
        totalLeads: leads.length,
        newLeads: leads.filter((l) => l.status === 'new').length,
        contactedLeads: leads.filter((l) => l.status === 'contacted').length,
        confirmedLeads: leads.filter((l) => l.status === 'confirmed').length,
        completedLeads: leads.filter((l) => l.status === 'completed').length
      });

      setRecentLeads(leads.slice(0, 5));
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
        <h1 className="text-2xl font-bold text-gray-900">Marketing Agent Dashboard</h1>
        <p className="text-gray-600">Welcome, {user?.firstName}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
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
          title="Contacted"
          value={stats.contactedLeads}
          icon="📞"
          color="border-yellow-500"
        />
        <StatCard
          title="Confirmed"
          value={stats.confirmedLeads}
          icon="✅"
          color="border-purple-500"
        />
        <StatCard
          title="Completed"
          value={stats.completedLeads}
          icon="🎉"
          color="border-pink-500"
        />
      </div>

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
                  <p className="text-xs text-gray-500">{lead.patientPhone}</p>
                </div>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    lead.status === 'new'
                      ? 'bg-blue-100 text-blue-800'
                      : lead.status === 'contacted'
                      ? 'bg-yellow-100 text-yellow-800'
                      : lead.status === 'confirmed'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {lead.status}
                </span>
              </div>
            ))
          ) : (
            <p className="text-gray-600 text-center py-4">No recent leads</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default MarketingAgentDashboard;
