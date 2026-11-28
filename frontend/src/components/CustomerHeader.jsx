// src/components/CustomerHeader.jsx
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearCustomerAuth, getCustomerUser } from '../utils/authStorage';

export default function CustomerHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = getCustomerUser();

  function logout() {
    clearCustomerAuth();
    navigate('/');
  }

  return (
    <>
      <div className="header-row">
        <div>
          <h1 className="page-title" style={{ textAlign: 'left', marginBottom: 2 }}>ParkingEase</h1>
          <span className="muted">Hi, {user?.name}</span>
        </div>
        <a onClick={logout} style={{ cursor: 'pointer', color: 'var(--color-primary)', fontWeight: 600 }}>
          Logout
        </a>
      </div>
      <div className="tabs">
        <Link to="/book" className={`tab ${pathname === '/book' ? 'active' : ''}`}>Book parking</Link>
        <Link to="/my-booking" className={`tab ${pathname === '/my-booking' ? 'active' : ''}`}>My booking</Link>
      </div>
    </>
  );
}