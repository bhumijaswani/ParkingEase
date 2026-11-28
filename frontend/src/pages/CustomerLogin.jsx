// src/pages/CustomerLogin.jsx
import LoginForm from '../components/LoginForm';
import { customerApi } from '../api/axiosClient';
import { saveCustomerAuth } from '../utils/authStorage';

export default function CustomerLogin() {
  return (
    <LoginForm
      title="Welcome back"
      subtitle="Log in to book your parking spot"
      client={customerApi}
      endpoint="/customer/login"
      role="customer"
      onSave={saveCustomerAuth}
      redirectTo="/book"
      footerLinks={[
        { to: '/signup', label: 'Create an account' },
        { to: '/', label: 'Back to home' },
      ]}
    />
  );
}