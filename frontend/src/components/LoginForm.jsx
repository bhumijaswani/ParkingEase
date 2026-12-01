// src/components/LoginForm.jsx
import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';

export default function LoginForm({
  title,
  subtitle,
  client,
  endpoint,
  role,
  onSave,
  redirectTo,
  footerLinks = [],
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Email and password are required');
      return;
    }

    setLoading(true);
    try {
      const res = await client.post(endpoint, { email: form.email.trim(), password: form.password });
      const { token, user } = res.data;
      if (!token || user?.role !== role) {
        setError('This account cannot log in here');
        return;
      }
      onSave(token, user);
      navigate(location.state?.from?.pathname || redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-center">
      <div className="page-container auth">
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">{subtitle}</p>

        <form onSubmit={handleSubmit} noValidate>
          {error && <div className="error-text" style={{ marginBottom: 16 }}>{error}</div>}

          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" name="email" className="form-input" value={form.email}
              onChange={handleChange} placeholder="you@example.com" autoComplete="username" />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" name="password" className="form-input" value={form.password}
              onChange={handleChange} placeholder="••••••••" autoComplete="current-password" />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="link-row">
          {footerLinks.map((l) => (
            <Link key={l.to} to={l.to}>{l.label}</Link>
          ))}
        </div>
      </div>
    </div>
  );
}