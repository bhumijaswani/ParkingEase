// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import CustomerLogin from './pages/CustomerLogin';
import CustomerSignup from './pages/CustomerSignup';
import BookParking from './pages/BookParking';
import MyBooking from './pages/MyBooking';
import StaffLogin from './pages/StaffLogin';
import AdminLogin from './pages/AdminLogin';
import StaffPage from './pages/StaffPage';
import AdminDashboard from './pages/AdminDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import './styles/theme.css';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        {/* customers */}
        <Route path="/login" element={<CustomerLogin />} />
        <Route path="/signup" element={<CustomerSignup />} />
        <Route path="/book" element={<ProtectedRoute roles={['customer']}><BookParking /></ProtectedRoute>} />
        <Route path="/my-booking" element={<ProtectedRoute roles={['customer']}><MyBooking /></ProtectedRoute>} />

        {/* staff and admin */}
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/staff" element={<ProtectedRoute roles={['staff']}><StaffPage /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />

        {/* old links */}
        <Route path="/checkin" element={<Navigate to="/staff" replace />} />
        <Route path="/admin/dashboard" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}