import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

const SurgeryDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [surgery, setSurgery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [postOperativeNotes, setPostOperativeNotes] = useState('');
  const [outcome, setOutcome] = useState('successful');

  useEffect(() => {
    fetchSurgery();
  }, [id]);

  const fetchSurgery = async () => {
    try {
      const response = await api.get(`/surgeries/${id}`);
      setSurgery(response.data.data);
    } catch (error) {
      toast.error('Failed to load surgery');
      navigate('/surgeries');
    } finally {
      setLoading(false);
    }
  };

  const handleStartSurgery = async () => {
    setUpdating(true);
    try {
      await api.post(`/surgeries/${id}/start`);
      toast.success('Surgery started successfully!');
      fetchSurgery();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to start surgery');
    } finally {
      setUpdating(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!otpCode) {
      toast.error('Please enter OTP code');
      return;
    }

    setUpdating(true);
    try {
      await api.post(`/surgeries/${id}/verify-otp`, { code: otpCode });
      toast.success('OTP verified successfully!');
      setShowOTPModal(false);
      setOtpCode('');
      fetchSurgery();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to verify OTP');
    } finally {
      setUpdating(false);
    }
  };

  const handleCompleteSurgery = async () => {
    setUpdating(true);
    try {
      await api.post(`/surgeries/${id}/complete`, {
        postOperativeNotes,
        outcome
      });
      toast.success('Surgery completed successfully!');
      setShowCompleteModal(false);
      setPostOperativeNotes('');
      setOutcome('successful');
      fetchSurgery();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to complete surgery');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelSurgery = async () => {
    if (!window.confirm('Are you sure you want to cancel this surgery?')) {
      return;
    }

    setUpdating(true);
    try {
      await api.post(`/surgeries/${id}/cancel`, { reason: 'Cancelled by user' });
      toast.success('Surgery cancelled successfully!');
      fetchSurgery();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel surgery');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      scheduled: 'bg-blue-100 text-blue-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      postponed: 'bg-gray-100 text-gray-800'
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

  if (!surgery) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Surgery not found</p>
        <Link to="/surgeries" className="text-primary-600 hover:text-primary-700">
          Back to surgeries
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/surgeries')}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            ←
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Surgery Details</h1>
        </div>
        <div className="flex space-x-2">
          {user?.role === 'doctor' && surgery.status === 'scheduled' && !surgery.otpVerified && (
            <button
              onClick={() => setShowOTPModal(true)}
              className="px-4 py-2 border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50"
            >
              Verify OTP
            </button>
          )}
          {user?.role === 'doctor' && surgery.status === 'scheduled' && surgery.otpVerified && (
            <button
              onClick={handleStartSurgery}
              disabled={updating}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {updating ? 'Starting...' : 'Start Surgery'}
            </button>
          )}
          {user?.role === 'doctor' && surgery.status === 'in_progress' && (
            <button
              onClick={() => setShowCompleteModal(true)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Complete Surgery
            </button>
          )}
          {(user?.role === 'admin' || user?.role === 'customer_care') &&
            (surgery.status === 'scheduled' || surgery.status === 'in_progress') && (
              <button
                onClick={handleCancelSurgery}
                disabled={updating}
                className="px-4 py-2 border border-red-600 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50"
              >
                Cancel Surgery
              </button>
            )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Surgery Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Surgery Name</p>
                <p className="font-medium">{surgery.surgeryName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Surgery Type</p>
                <p className="font-medium">{surgery.surgeryType}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Scheduled Date</p>
                <p className="font-medium">{new Date(surgery.scheduledDate).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Scheduled Time</p>
                <p className="font-medium">{surgery.scheduledTime}</p>
              </div>
              {surgery.estimatedDuration && (
                <div>
                  <p className="text-sm text-gray-600">Estimated Duration</p>
                  <p className="font-medium">{surgery.estimatedDuration} minutes</p>
                </div>
              )}
              {surgery.surgeryCost && (
                <div>
                  <p className="text-sm text-gray-600">Surgery Cost</p>
                  <p className="font-medium">₹{surgery.surgeryCost.toLocaleString()}</p>
                </div>
              )}
            </div>
            {surgery.description && (
              <div className="mt-4">
                <p className="text-sm text-gray-600">Description</p>
                <p className="font-medium">{surgery.description}</p>
              </div>
            )}
          </div>

          {surgery.preOperativeNotes && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Pre-operative Notes</h2>
              <p className="text-gray-700">{surgery.preOperativeNotes}</p>
            </div>
          )}

          {surgery.postOperativeNotes && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Post-operative Notes</h2>
              <p className="text-gray-700">{surgery.postOperativeNotes}</p>
            </div>
          )}

          {surgery.complications && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Complications</h2>
              <p className="text-gray-700">{surgery.complications}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Status</h2>
            <span className={`px-3 py-1 text-sm rounded-full ${getStatusColor(surgery.status)}`}>
              {surgery.status}
            </span>
            {surgery.otpVerified && (
              <div className="mt-2">
                <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
                  OTP Verified
                </span>
              </div>
            )}
            {surgery.outcome && (
              <div className="mt-4">
                <p className="text-sm text-gray-600">Outcome</p>
                <p className="font-medium capitalize">{surgery.outcome}</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Patient</h2>
            <p className="font-medium">{surgery.lead?.patientName}</p>
            <p className="text-sm text-gray-600">{surgery.lead?.patientPhone}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Doctor</h2>
            <p className="font-medium">
              Dr. {surgery.doctor?.user?.firstName} {surgery.doctor?.user?.lastName}
            </p>
            <p className="text-sm text-gray-600">{surgery.doctor?.specialization}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Hospital</h2>
            <p className="font-medium">{surgery.hospital?.hospitalName}</p>
            <p className="text-sm text-gray-600">
              {surgery.hospital?.address?.city}, {surgery.hospital?.address?.state}
            </p>
          </div>

          {surgery.startTime && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Timing</h2>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-gray-600">Start Time</p>
                  <p className="font-medium">{new Date(surgery.startTime).toLocaleString()}</p>
                </div>
                {surgery.endTime && (
                  <div>
                    <p className="text-sm text-gray-600">End Time</p>
                    <p className="font-medium">{new Date(surgery.endTime).toLocaleString()}</p>
                  </div>
                )}
                {surgery.actualDuration && (
                  <div>
                    <p className="text-sm text-gray-600">Actual Duration</p>
                    <p className="font-medium">{surgery.actualDuration} minutes</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* OTP Verification Modal */}
      {showOTPModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">Verify OTP</h2>
            <p className="text-sm text-gray-600 mb-4">
              Enter the OTP sent to the hospital to verify your presence.
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">OTP Code</label>
              <input
                type="text"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="Enter 6-digit OTP"
                maxLength="6"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="flex justify-end space-x-4 mt-6">
              <button
                onClick={() => setShowOTPModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleVerifyOTP}
                disabled={updating}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                {updating ? 'Verifying...' : 'Verify OTP'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete Surgery Modal */}
      {showCompleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">Complete Surgery</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Outcome</label>
                <select
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="successful">Successful</option>
                  <option value="partially_successful">Partially Successful</option>
                  <option value="unsuccessful">Unsuccessful</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Post-operative Notes
                </label>
                <textarea
                  value={postOperativeNotes}
                  onChange={(e) => setPostOperativeNotes(e.target.value)}
                  rows="4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4 mt-6">
              <button
                onClick={() => setShowCompleteModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteSurgery}
                disabled={updating}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {updating ? 'Completing...' : 'Complete Surgery'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SurgeryDetail;
