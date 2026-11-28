// src/pages/StaffLogin.jsx
import LoginForm from '../components/LoginForm';
import { staffApi } from '../api/axiosClient';
import { saveStaffAuth } from '../utils/authStorage';

export default function StaffLogin() {
  return (
    <LoginForm
      title="Staff Login"
      subtitle="Log in to manage your parking lot"
      client={staffApi}
      endpoint="/auth/staff/login"
      role="staff"
      onSave={saveStaffAuth}
      redirectTo="/staff"
      footerLinks={[
        { to: '/admin/login', label: 'Login as Admin' },
        { to: '/', label: 'Back to home' },
      ]}
    />
  );
}