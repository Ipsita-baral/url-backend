import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

const HospitalDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState('verified');
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    fetchHospital();
  }, [id]);

  const fetchHospital = async () => {
    try {
      const response = await api.get(`/hospitals/${id}`);
      setHospital(response.data.data);
    } catch (error) {
      toast.error('Failed to load hospital');
      navigate('/hospitals');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setUpdating(true);
    try {
      await api.put(`/hospitals/${id}/verify`, {
        status: verificationStatus,
        rejectionReason: verificationStatus === 'rejected' ? rejectionReason : undefined
      });
      toast.success(`Hospital ${verificationStatus} successfully!`);
      setShowVerifyModal(false);
      setVerificationStatus('verified');
      setRejectionReason('');
      fetchHospital();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to verify hospital');
    } finally {
      setUpdating(false);
    }
  };

  const getVerificationColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      verified: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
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

  if (!hospital) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Hospital not found</p>
        <Link to="/hospitals" className="text-primary-600 hover:text-primary-700">
          Back to hospitals
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/hospitals')}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            ←
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Hospital Details</h1>
        </div>
        <div className="flex space-x-2">
          {(user?.role === 'admin' || user?.role === 'customer_care') &&
            hospital.verificationStatus === 'pending' && (
              <button
                onClick={() => setShowVerifyModal(true)}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                Verify Hospital
              </button>
            )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Hospital Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Hospital Name</p>
                <p className="font-medium">{hospital.hospitalName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Registration Number</p>
                <p className="font-medium">{hospital.registrationNumber}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Type</p>
                <p className="font-medium capitalize">{hospital.hospitalType}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Bed Count</p>
                <p className="font-medium">{hospital.bedCount || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">ICU Count</p>
                <p className="font-medium">{hospital.icuCount || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Operation Theaters</p>
                <p className="font-medium">{hospital.operationTheaters || 'N/A'}</p>
              </div>
            </div>
            {hospital.description && (
              <div className="mt-4">
                <p className="text-sm text-gray-600">Description</p>
                <p className="font-medium">{hospital.description}</p>
              </div>
            )}
          </div>

          {hospital.address && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Address</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Street</p>
                  <p className="font-medium">{hospital.address.street}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">City</p>
                  <p className="font-medium">{hospital.address.city}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">State</p>
                  <p className="font-medium">{hospital.address.state}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Pincode</p>
                  <p className="font-medium">{hospital.address.pincode}</p>
                </div>
              </div>
            </div>
          )}

          {hospital.specialties && hospital.specialties.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Specialties</h2>
              <div className="flex flex-wrap gap-2">
                {hospital.specialties.map((specialty) => (
                  <span
                    key={specialty}
                    className="px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm"
                  >
                    {specialty}
                  </span>
                ))}
              </div>
            </div>
          )}

          {hospital.facilities && hospital.facilities.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Facilities</h2>
              <div className="flex flex-wrap gap-2">
                {hospital.facilities.map((facility) => (
                  <span
                    key={facility}
                    className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm"
                  >
                    {facility}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
            <div className="space-y-2">
              <div>
                <p className="text-sm text-gray-600">Contact Person</p>
                <p className="font-medium">{hospital.contactPerson?.name}</p>
              </div>
              {hospital.contactPerson?.designation && (
                <div>
                  <p className="text-sm text-gray-600">Designation</p>
                  <p className="font-medium">{hospital.contactPerson.designation}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-medium">{hospital.contactPerson?.phone}</p>
              </div>
              {hospital.contactPerson?.email && (
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-medium">{hospital.contactPerson.email}</p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Verification Status</h2>
            <span className={`px-3 py-1 text-sm rounded-full ${getVerificationColor(hospital.verificationStatus)}`}>
              {hospital.verificationStatus}
            </span>
            {hospital.rejectionReason && (
              <div className="mt-4">
                <p className="text-sm text-gray-600">Rejection Reason</p>
                <p className="font-medium text-red-600">{hospital.rejectionReason}</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h2>
            <div className="space-y-2">
              <div>
                <p className="text-sm text-gray-600">Total Surgeries</p>
                <p className="font-medium">{hospital.totalSurgeries || 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Revenue</p>
                <p className="font-medium">₹{hospital.totalRevenue?.toLocaleString() || 0}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Patients</p>
                <p className="font-medium">{hospital.totalPatients || 0}</p>
              </div>
            </div>
          </div>

          {hospital.insuranceAccepted && hospital.insuranceAccepted.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Insurance Accepted</h2>
              <div className="flex flex-wrap gap-2">
                {hospital.insuranceAccepted.map((insurance) => (
                  <span
                    key={insurance}
                    className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm"
                  >
                    {insurance}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Verify Modal */}
      {showVerifyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold mb-4">Verify Hospital</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={verificationStatus}
                  onChange={(e) => setVerificationStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              {verificationStatus === 'rejected' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rejection Reason</label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end space-x-4 mt-6">
              <button
                onClick={() => setShowVerifyModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleVerify}
                disabled={updating}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                {updating ? 'Verifying...' : 'Verify'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalDetail;
