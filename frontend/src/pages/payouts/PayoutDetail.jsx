import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

const PayoutDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [payout, setPayout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [transactionMode, setTransactionMode] = useState('bank_transfer');

  useEffect(() => {
    fetchPayout();
  }, [id]);

  const fetchPayout = async () => {
    try {
      const response = await api.get(`/payouts/${id}`);
      setPayout(response.data.data);
    } catch (error) {
      toast.error('Failed to load payout');
      navigate('/payouts');
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async () => {
    if (!transactionId) {
      toast.error('Please enter transaction ID');
      return;
    }

    setUpdating(true);
    try {
      await api.post(`/payouts/${id}/process`, {
        transactionId,
        transactionMode
      });
      toast.success('Payout processing started!');
      setShowProcessModal(false);
      setTransactionId('');
      setTransactionMode('bank_transfer');
      fetchPayout();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to process payout');
    } finally {
      setUpdating(false);
    }
  };

  const handleComplete = async () => {
    if (!window.confirm('Are you sure you want to mark this payout as completed?')) {
      return;
    }

    setUpdating(true);
    try {
      await api.post(`/payouts/${id}/complete`);
      toast.success('Payout completed successfully!');
      fetchPayout();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to complete payout');
    } finally {
      setUpdating(false);
    }
  };

  const handleFail = async () => {
    const reason = prompt('Please enter the reason for failure:');
    if (!reason) return;

    setUpdating(true);
    try {
      await api.post(`/payouts/${id}/fail`, { reason });
      toast.success('Payout marked as failed!');
      fetchPayout();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to mark payout as failed');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800'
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

  if (!payout) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Payout not found</p>
        <Link to="/payouts" className="text-primary-600 hover:text-primary-700">
          Back to payouts
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/payouts')}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            ←
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Payout Details</h1>
        </div>
        <div className="flex space-x-2">
          {user?.role === 'admin' && payout.status === 'pending' && (
            <button
              onClick={() => setShowProcessModal(true)}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              Process Payout
            </button>
          )}
          {user?.role === 'admin' && payout.status === 'processing' && (
            <>
              <button
                onClick={handleFail}
                disabled={updating}
                className="px-4 py-2 border border-red-600 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50"
              >
                Mark Failed
              </button>
              <button
                onClick={handleComplete}
                disabled={updating}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                Mark Completed
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Payout Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Amount</p>
                <p className="text-2xl font-bold text-gray-900">₹{payout.amount?.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Currency</p>
                <p className="font-medium">{payout.currency}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Payout Type</p>
                <p className="font-medium capitalize">{payout.payoutType}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(payout.status)}`}>
                  {payout.status}
                </span>
              </div>
            </div>
          </div>

          {payout.doctorShare && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Doctor's Share</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Amount</p>
                  <p className="font-medium">₹{payout.doctorShare.amount?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Percentage</p>
                  <p className="font-medium">{payout.doctorShare.percentage}%</p>
                </div>
              </div>
            </div>
          )}

          {payout.hospitalShare && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Hospital's Share</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Amount</p>
                  <p className="font-medium">₹{payout.hospitalShare.amount?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Percentage</p>
                  <p className="font-medium">{payout.hospitalShare.percentage}%</p>
                </div>
              </div>
            </div>
          )}

          {payout.transactionId && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Transaction Details</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Transaction ID</p>
                  <p className="font-medium font-mono text-sm">{payout.transactionId}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Transaction Mode</p>
                  <p className="font-medium capitalize">{payout.transactionMode}</p>
                </div>
                {payout.transactionDate && (
                  <div>
                    <p className="text-sm text-gray-600">Transaction Date</p>
                    <p className="font-medium">{new Date(payout.transactionDate).toLocaleString()}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {payout.description && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Description</h2>
              <p className="text-gray-700">{payout.description}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Patient</h2>
            <p className="font-medium">{payout.lead?.patientName}</p>
            <p className="text-sm text-gray-600">{payout.lead?.patientPhone}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Doctor</h2>
            <p className="font-medium">
              Dr. {payout.doctor?.user?.firstName} {payout.doctor?.user?.lastName}
            </p>
            <p className="text-sm text-gray-600">{payout.doctor?.specialization}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Hospital</h2>
            <p className="font-medium">{payout.hospital?.hospitalName}</p>
            <p className="text-sm text-gray-600">
              {payout.hospital?.address?.city}, {payout.hospital?.address?.state}
            </p>
          </div>

          {payout.processedBy && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Processing</h2>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-gray-600">Processed By</p>
                  <p className="font-medium">
                    {payout.processedBy?.firstName} {payout.processedBy?.lastName}
                  </p>
                </div>
                {payout.processedAt && (
                  <div>
                    <p className="text-sm text-gray-600">Processed At</p>
                    <p className="font-medium">{new Date(payout.processedAt).toLocaleString()}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {payout.isVerified && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Verification</h2>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-gray-600">Verified</p>
                  <p className="font-medium">Yes</p>
                </div>
                {payout.verifiedBy && (
                  <div>
                    <p className="text-sm text-gray-600">Verified By</p>
                    <p className="font-medium">
                      {payout.verifiedBy?.firstName} {payout.verifiedBy?.lastName}
                    </p>
                  </div>
                )}
                {payout.verifiedAt && (
                  <div>
                    <p className="text-sm text-gray-600">Verified At</p>
                    <p className="font-medium">{new Date(payout.verifiedAt).toLocaleString()}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Timeline</h2>
            <div className="space-y-2">
              <div>
                <p className="text-sm text-gray-600">Created</p>
                <p className="font-medium">{new Date(payout.createdAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Last Updated</p>
                <p className="font-medium">{new Date(payout.updatedAt).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Process Modal */}
      {showProcessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">Process Payout</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Transaction ID</label>
                <input
                  type="text"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Enter transaction ID"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Transaction Mode</label>
                <select
                  value={transactionMode}
                  onChange={(e) => setTransactionMode(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi">UPI</option>
                  <option value="cheque">Cheque</option>
                  <option value="cash">Cash</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end space-x-4 mt-6">
              <button
                onClick={() => setShowProcessModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleProcess}
                disabled={updating}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                {updating ? 'Processing...' : 'Process'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayoutDetail;
