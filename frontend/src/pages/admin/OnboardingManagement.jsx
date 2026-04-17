import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const OnboardingManagement = () => {
  const [onboardings, setOnboardings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedOnboarding, setSelectedOnboarding] = useState(null);
  const [generateForm, setGenerateForm] = useState({
    role: 'doctor',
    email: ''
  });

  useEffect(() => {
    fetchOnboardings();
  }, [filter]);

  const fetchOnboardings = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? { role: filter } : {};
      const response = await api.get('/onboarding/pending', { params });
      setOnboardings(response.data.data.onboardings);
    } catch (error) {
      toast.error('Failed to fetch onboardings');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateLink = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/onboarding/generate-link', generateForm);
      if (response.data.success) {
        toast.success('Onboarding link generated!');
        navigator.clipboard.writeText(response.data.data.onboardingLink);
        toast.success('Link copied to clipboard!');
        setShowGenerateModal(false);
        setGenerateForm({ role: 'doctor', email: '' });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate link');
    }
  };

  const handleVerify = async (userId, status, rejectionReason = '') => {
    try {
      const response = await api.post(`/onboarding/verify/${userId}`, {
        status,
        rejectionReason
      });
      if (response.data.success) {
        toast.success(`Onboarding ${status} successfully!`);
        if (status === 'verified') {
          toast.success('Credentials generated and sent to the user via email.');
        }
        fetchOnboardings();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to verify onboarding');
    }
  };

  const handleResendCredentials = async (userId) => {
    try {
      const response = await api.post(`/onboarding/resend-credentials/${userId}`);
      if (response.data.success) {
        toast.success('Credentials resent successfully!');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to resend credentials');
    }
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      doctor: 'bg-blue-100 text-blue-800',
      hospital: 'bg-green-100 text-green-800',
      marketing_agent: 'bg-purple-100 text-purple-800'
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  const getStatusBadgeColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      verified: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Onboarding Management</h1>
        <button
          onClick={() => setShowGenerateModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Generate Onboarding Link
        </button>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-2">
        {['all', 'doctor', 'hospital', 'marketing_agent'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg transition-colors ${
              filter === f
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1).replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Onboardings Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan="6" className="px-6 py-4 text-center">
                  Loading...
                </td>
              </tr>
            ) : onboardings.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                  No pending onboardings
                </td>
              </tr>
            ) : (
              onboardings.map((onboarding) => (
                <tr key={onboarding._id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {onboarding.firstName} {onboarding.lastName}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{onboarding.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded-full ${getRoleBadgeColor(onboarding.role)}`}>
                      {onboarding.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadgeColor(onboarding.onboardingStatus)}`}>
                      {onboarding.onboardingStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(onboarding.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => {
                        setSelectedOnboarding(onboarding);
                        setShowDetailsModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      View
                    </button>
                    {onboarding.onboardingStatus === 'pending' && (
                      <>
                        <button
                          onClick={() => handleVerify(onboarding._id, 'verified')}
                          className="text-green-600 hover:text-green-900 mr-3"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => {
                            const reason = prompt('Rejection reason:');
                            if (reason) handleVerify(onboarding._id, 'rejected', reason);
                          }}
                          className="text-red-600 hover:text-red-900"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {onboarding.onboardingStatus === 'verified' && (
                      <button
                        onClick={() => handleResendCredentials(onboarding._id)}
                        className="text-purple-600 hover:text-purple-900"
                      >
                        Resend Credentials
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Generate Link Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Generate Onboarding Link</h2>
            <form onSubmit={handleGenerateLink}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Role
                </label>
                <select
                  value={generateForm.role}
                  onChange={(e) => setGenerateForm({ ...generateForm, role: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="doctor">Doctor</option>
                  <option value="hospital">Hospital</option>
                  <option value="marketing_agent">Marketing Agent</option>
                </select>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={generateForm.email}
                  onChange={(e) => setGenerateForm({ ...generateForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Generate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedOnboarding && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Onboarding Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-500">Name</label>
                <p className="text-sm text-gray-900">
                  {selectedOnboarding.firstName} {selectedOnboarding.lastName}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500">Email</label>
                <p className="text-sm text-gray-900">{selectedOnboarding.email}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500">Phone</label>
                <p className="text-sm text-gray-900">{selectedOnboarding.phone}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500">Role</label>
                <p className="text-sm text-gray-900">{selectedOnboarding.role}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500">Status</label>
                <p className="text-sm text-gray-900">{selectedOnboarding.onboardingStatus}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500">Submitted</label>
                <p className="text-sm text-gray-900">
                  {new Date(selectedOnboarding.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
            {selectedOnboarding.onboardingData && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-500 mb-2">
                  Additional Data
                </label>
                <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto">
                  {JSON.stringify(selectedOnboarding.onboardingData, null, 2)}
                </pre>
              </div>
            )}
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OnboardingManagement;
