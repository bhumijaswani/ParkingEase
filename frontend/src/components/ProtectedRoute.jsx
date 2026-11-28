// src/components/ProtectedRoute.jsx
import { Navigate, useLocation } from 'react-router-dom';
import {
  getStaffToken,
  getStaffUser,
  getCustomerToken,
  getCustomerUser,
} from '../utils/authStorage';

// UX only: the real protection is the backend, which checks the role on every request
export default function ProtectedRoute({ roles, children }) {
  const location = useLocation();
  const forCustomers = roles.includes('customer');
  const token = forCustomers ? getCustomerToken() : getStaffToken();
  const user = forCustomers ? getCustomerUser() : getStaffUser();

  if (!token || !user || !roles.includes(user.role)) {
    const to = forCustomers ? '/login' : roles.includes('staff') ? '/staff/login' : '/admin/login';
    return <Navigate to={to} replace state={{ from: location }} />;
  }
  return children;
}