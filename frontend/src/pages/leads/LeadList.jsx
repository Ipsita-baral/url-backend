import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useSocket } from '../../hooks/useSocket';
import { ChevronRight, MapPin, LayoutGrid, Search, Filter, Calendar, Phone, CheckCircle, Clock, ArrowRight } from 'lucide-react';

const LeadList = () => {
  const { user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    source: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });
  const [pendingLeads, setPendingLeads] = useState([]);
  const [loadingPending, setLoadingPending] = useState(false);

  const { socket } = useSocket();

  useEffect(() => {
    fetchLeads();
    fetchPendingLeads();
  }, [pagination.page, filters]);

  // REAL-TIME AUTO-REFRESH
  useEffect(() => {
    if (!socket) return;

    const handleRealTimeUpdate = (data) => {
      // Refresh list if ANY lead event happens, but only for lead-related events
      if (data.entityType === 'lead') {
        console.log('🔄 Lead list auto-refreshing...');
        fetchLeads();
        fetchPendingLeads();
      }
    };

    socket.on('lead_updated', handleRealTimeUpdate);
    socket.on('personal_notification', handleRealTimeUpdate);

    return () => {
      socket.off('lead_updated', handleRealTimeUpdate);
      socket.off('personal_notification', handleRealTimeUpdate);
    };
  }, [socket]);

  const fetchLeads = async () => {
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...(filters.status && { status: filters.status }),
        ...(filters.source && { source: filters.source }),
        ...(filters.search && { search: filters.search })
      });

      const response = await api.get(`/leads?${params}`);
      if (response.data?.success) {
        setLeads(response.data.data.leads || []);
        setPagination((prev) => ({
          ...prev,
          total: response.data.data.pagination.total || 0,
          pages: response.data.data.pagination.pages || 0
        }));
      }
    } catch (error) {
      toast.error('Failed to load leads');
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingLeads = async () => {
    try {
      setLoadingPending(true);
      const response = await api.get('/leads?registrationPending=true&limit=20');
      if (response.data?.success) {
        setPendingLeads(response.data.data.leads || []);
      }
    } catch (error) {
      console.error('Failed to load pending leads:', error);
    } finally {
      setLoadingPending(false);
    }
  };

  const handleRegisterCallClick = () => {
    // Clear all registration session storage to ensure a fresh start
    Object.keys(sessionStorage).forEach(key => {
      if (key.startsWith('leadReg_')) {
        sessionStorage.removeItem(key);
      }
    });
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const getStatusColor = (status) => {
    const colors = {
      new: 'bg-blue-100 text-blue-800',
      screening: 'bg-yellow-100 text-yellow-800',
      doc_verification: 'bg-purple-100 text-purple-800',
      clinical_approval: 'bg-indigo-100 text-indigo-800',
      hospital_assignment: 'bg-indigo-200 text-indigo-900',
      scheduling: 'bg-violet-100 text-violet-800',
      payment_pending: 'bg-orange-100 text-orange-800',
      paid: 'bg-teal-100 text-teal-800',
      surgery: 'bg-pink-100 text-pink-800',
      closure: 'bg-green-100 text-green-800',
      payout_processing: 'bg-slate-100 text-slate-800',
      not_interested: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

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
        <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
        <div className="flex gap-4">
          {(user?.role === 'admin' || user?.role === 'customer_care') && (
            <Link
              to="/leads/register-cc"
              onClick={handleRegisterCallClick}
              className="px-6 py-2.5 bg-indigo-600 text-white font-black text-sm rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-100 flex items-center gap-2"
            >
              <Phone className="w-4 h-4" /> Register (Call)
            </Link>
          )}
          {(user?.role === 'admin' || user?.role === 'customer_care' || user?.role === 'marketing_agent' || user?.role === 'doctor' || user?.role === 'hospital') && (
            <Link
              to="/leads/create"
              className="px-6 py-2.5 bg-white border-2 border-slate-200 text-slate-600 font-black text-sm rounded-xl hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2"
            >
              Create Lead
            </Link>
          )}
        </div>
      </div>

      {/* 🔍 BUSINESS INTELLIGENCE FILTERS */}
      <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Search Patient / Phone</label>
            <input
              type="text"
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="e.g. Rahul Sharma..."
              className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-[#143E78] focus:bg-white rounded-2xl outline-none font-bold transition-all text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Acquisition Source</label>
            <select
              name="source"
              value={filters.source}
              onChange={handleFilterChange}
              className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-[#143E78] focus:bg-white rounded-2xl outline-none font-black transition-all text-sm"
            >
              <option value="">All Channels</option>
              <option value="DOXEZ">Internal / DOXEZ</option>
              <option value="doctor">Doctor Network</option>
              <option value="hospital">Hospital Partners</option>
              <option value="marketing_agent">Marketing / Ads</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Pipeline Stage</label>
            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent focus:border-[#143E78] focus:bg-white rounded-2xl outline-none font-black transition-all text-sm text-[#143E78]"
            >
              <option value="">Full Pipeline View</option>
              <option value="new">Gate 1: Intake / New</option>
              <option value="screening">Gate 2: Pre-Screening</option>
              <option value="doc_verification">Gate 3: Clinical Portfolio</option>
              <option value="clinical_approval">Gate 4: Surgeon Protocol</option>
              <option value="hospital_assignment">Gate 5: Team Deployment</option>
              <option value="scheduling">Gate 6: OT Scheduling</option>
              <option value="payment_pending">Gate 7: Payment Links</option>
              <option value="paid">Gate 8: Paid / Confirmed</option>
              <option value="surgery">Gate 9: Live Surgery</option>
              <option value="closure">Gate 10: Post-Op Care</option>
              <option value="payout_processing">Gate 11: Final Settlements</option>
              <option value="not_interested">Terminal: Closed / Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* 📋 PENDING FORMS SECTION */}
      {pendingLeads.length > 0 && (
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/40 border border-slate-100 p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-50 rounded-xl">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-800">Pending Call-Center Logins</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 italic">Incomplete Patient Registrations</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingLeads.map((lead) => (
              <div key={lead._id} className="p-5 bg-slate-50 border border-slate-200 rounded-2xl hover:border-indigo-300 transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-black text-slate-800 text-sm">{lead.patientName}</h4>
                    <p className="text-[11px] font-bold text-slate-400 font-mono">{lead.patientPhone}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-black text-indigo-600 uppercase tracking-tighter shadow-sm">
                      Step {lead.registrationStep} / 5
                    </div>
                    {lead.documents?.length > 0 && (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[8px] font-black uppercase tracking-widest rounded-md animate-pulse">
                        Submission Received
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-200/60">
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Added</span>
                    <span className="text-[10px] font-bold text-slate-600 uppercase">{new Date(lead.createdAt).toLocaleDateString()}</span>
                  </div>
                  <Link
                    to={`/leads/register-cc/${lead._id}${lead.documents?.length > 0 ? '?submission=true' : ''}`}
                    className="px-4 py-2 bg-indigo-600 text-white text-[10px] font-black rounded-lg hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-sm"
                  >
                    {lead.documents?.length > 0 ? 'Verify & Finalize' : 'Resume Now'} <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 📊 DEAL PIPELINE TABLE */}
      <div className="bg-white rounded-[2rem] shadow-2xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
        <table className="min-w-full">
          <thead>
            <tr className="bg-[#143E78] text-white">
              <th className="px-8 py-5 text-left text-[11px] font-black uppercase tracking-[0.2em] opacity-80">Patient Identity</th>
              <th className="px-8 py-5 text-left text-[11px] font-black uppercase tracking-[0.2em] opacity-80">Medical Need</th>
              <th className="px-8 py-5 text-left text-[11px] font-black uppercase tracking-[0.2em] opacity-80">Source</th>
              <th className="px-8 py-5 text-left text-[11px] font-black uppercase tracking-[0.2em] opacity-80">Current Stage</th>
              <th className="px-8 py-5 text-right text-[11px] font-black uppercase tracking-[0.2em] opacity-80">Action Center</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leads.length > 0 ? (
              leads.map((lead) => (
                <tr key={lead._id} className="hover:bg-blue-50/50 transition-all group">
                  <td className="px-8 py-6">
                    <div className="flex flex-col">
                      <span className="text-base font-black text-slate-800 group-hover:text-[#143E78] transition-colors">{lead.patientName}</span>
                      <span className="text-xs font-bold text-slate-400 font-mono mt-1">{lead.patientPhone}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-700">{lead.treatmentRequired || 'General Consultation'}</span>
                      <span className="text-[10px] font-black text-indigo-500 uppercase flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" /> {lead.city || 'Regional'}
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-4 py-1.5 text-[9px] font-black rounded-lg border tracking-widest uppercase ${lead.source === 'doctor' ? 'bg-indigo-50 text-indigo-700 border-indigo-100' :
                      lead.source === 'hospital' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                        lead.source === 'marketing_agent' ? 'bg-orange-50 text-orange-700 border-orange-100' :
                          'bg-slate-50 text-slate-600 border-slate-100'
                      }`}>
                      {lead.source || 'INTERNAL'}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full ${lead.status === 'not_interested' ? 'bg-red-500' : lead.nextFollowUpDate && new Date(lead.nextFollowUpDate) <= new Date() ? 'bg-red-500 animate-ping' : 'bg-indigo-500 animate-pulse'}`}></div>
                        <span className={`text-xs font-black uppercase tracking-tighter ${lead.status === 'not_interested' ? 'text-red-600' : 'text-[#143E78]'}`}>
                          {lead.status === 'not_interested' ? 'DEAL CLOSED / NOT INTERESTED' : lead.status?.replace(/_/g, ' ') || 'NEW'}
                        </span>
                        {/* {lead.registrationStep && lead.registrationStep < 5 && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[8px] font-black uppercase rounded shadow-sm border border-amber-200">
                            Draft
                          </span>
                        )} */}
                      </div>
                      {lead.nextFollowUpDate && lead.status !== 'not_interested' && (
                        <div className={`text-[10px] font-black px-2 py-0.5 rounded-md w-fit flex items-center gap-1 ${new Date(lead.nextFollowUpDate) <= new Date() ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>
                          <Calendar className="w-3 h-3" />
                          FOLLOW-UP: {new Date(lead.nextFollowUpDate).toLocaleDateString()}
                        </div>
                      )}
                      {lead.status === 'not_interested' && (
                        <div className="text-[9px] font-bold text-slate-400 italic mt-0.5 uppercase tracking-widest bg-slate-50 px-2 py-0.5 rounded w-fit">
                          Archived Deal
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        to={`/leads/${lead._id}`}
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-white border-2 border-slate-200 text-slate-600 font-black text-xs rounded-xl hover:border-[#143E78] hover:text-[#143E78] transition-all shadow-sm hover:shadow-md"
                      >
                        View Protocol <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="px-8 py-16 text-center">
                  <div className="flex flex-col items-center gap-3 opacity-30">
                    <LayoutGrid className="w-12 h-12" />
                    <p className="font-black text-lg uppercase tracking-widest">No matching deals found</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} results
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
              className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Previous
            </button>
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={`px-3 py-1 border rounded-lg ${pagination.page === page
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'border-gray-300 hover:bg-gray-50'
                  }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page === pagination.pages}
              className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeadList;
