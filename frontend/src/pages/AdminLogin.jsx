// src/pages/AdminLogin.jsx
import LoginForm from '../components/LoginForm';
import { staffApi } from '../api/axiosClient';
import { saveStaffAuth } from '../utils/authStorage';

export default function AdminLogin() {
  return (
    <LoginForm
      title="Admin Login"
      subtitle="Log in to see every parking lot"
      client={staffApi}
      endpoint="/auth/admin/login"
      role="admin"
      onSave={saveStaffAuth}
      redirectTo="/admin"
      footerLinks={[
        { to: '/staff/login', label: 'Login as Staff' },
        { to: '/', label: 'Back to home' },
      ]}
    />
  );
}