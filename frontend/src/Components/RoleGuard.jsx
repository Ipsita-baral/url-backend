import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const RoleGuard = ({ allowedRoles, children }) => {
  const { user } = useAuth();

  const isUnauthorized = user && !allowedRoles.includes(user.role);

  useEffect(() => {
    if (isUnauthorized) {
      toast.error('You do not have permission to access this area.');
    }
  }, [isUnauthorized]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isUnauthorized) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default RoleGuard;
