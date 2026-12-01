// src/pages/CustomerSignup.jsx
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { customerApi } from '../api/axiosClient';
import { saveCustomerAuth } from '../utils/authStorage';
import { validateName, validateEmail, validatePhone, validatePassword } from '../utils/validators';

const FIELDS = [
  { name: 'name', label: 'Full Name', type: 'text', placeholder: 'e.g. Rahul Sharma', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', autoComplete: 'email' },
  { name: 'phoneNumber', label: 'Phone Number', type: 'text', placeholder: 'e.g. 9876543210', autoComplete: 'tel' },
  { name: 'password', label: 'Password', type: 'password', placeholder: 'At least 8 characters', autoComplete: 'new-password' },
  { name: 'confirm', label: 'Confirm Password', type: 'password', placeholder: 'Re-enter your password', autoComplete: 'new-password' },
];
const EMPTY = { name: '', email: '', phoneNumber: '', password: '', confirm: '' };

function check(name, value, form) {
  switch (name) {
    case 'name': return validateName(value);
    case 'email': return validateEmail(value);
    case 'phoneNumber': return validatePhone(value);
    case 'password': return validatePassword(value);
    case 'confirm': return value === form.password ? '' : 'Passwords do not match';
    default: return '';
  }
}

export default function CustomerSignup() {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleBlur(e) {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: check(name, value, form) }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    const newErrors = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, check(k, form[k], form)]));
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    setLoading(true);
    try {
      const res = await customerApi.post('/customer/signup', {
        name: form.name.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        password: form.password,
      });
      saveCustomerAuth(res.data.token, res.data.user); // signed in straight away
      navigate(location.state?.from?.pathname || '/book', { replace: true });
    } catch (err) {
      setSubmitError(err.response?.data?.error || 'Could not create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-center">
      <div className="page-container auth auth-wide">
        <h1 className="page-title">Create your account</h1>
        <p className="page-subtitle">Sign up to book a parking spot</p>

        <form onSubmit={handleSubmit} noValidate>
          {submitError && <div className="error-text" style={{ marginBottom: 16 }}>{submitError}</div>}

          <div className="form-grid">
          {FIELDS.map((f) => (
            <div className="form-group" key={f.name}>
              <label className="form-label">{f.label}</label>
              <input
                type={f.type}
                name={f.name}
                className={`form-input ${errors[f.name] ? 'input-error' : ''}`}
                value={form[f.name]}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder={f.placeholder}
                autoComplete={f.autoComplete}
              />
              {errors[f.name] && <div className="error-text">{errors[f.name]}</div>}
            </div>
            
          ))}
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating account...' : 'Sign up'}
          </button>
        </form>

        <div className="link-row">
          Already have an account? <Link to="/login">Login</Link>
          <Link to="/">Back to home</Link>
        </div>
      </div>
    </div>
  );
}