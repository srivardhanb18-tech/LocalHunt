import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface VendorRouteProps {
  children: React.ReactNode;
}

const VendorRoute: React.FC<VendorRouteProps> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.type !== 'vendor') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default VendorRoute;
