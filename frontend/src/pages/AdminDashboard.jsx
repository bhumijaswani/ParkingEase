// src/pages/AdminDashboard.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LotPicker from '../components/LotPicker';
import SlotGrid from '../components/SlotGrid';
import ActiveSessions from '../components/ActiveSessions';
import useLiveSlots from '../hooks/useLiveSlots';
import { clearStaffAuth, getStaffUser } from '../utils/authStorage';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const admin = getStaffUser();
  const [lot, setLot] = useState(null);
  const { slots, connected, loading, error } = useLiveSlots(lot?.id);

  const total = slots.length;
  const occupied = slots.filter((s) => s.occupancy === 'OCCUPIED').length;
  const held = slots.filter((s) => s.occupancy === 'FREE' && s.reservation?.status === 'RESERVED').length;
  const free = total - occupied - held;

  const stats = [
    { label: 'Total slots', value: total, bg: 'var(--color-primary-light)', color: 'var(--color-primary-dark)' },
    { label: 'Occupied', value: occupied, bg: '#fef2f2', color: '#dc2626' },
    { label: 'Booked (held)', value: held, bg: '#fffbeb', color: '#b45309' },
    { label: 'Free', value: free, bg: '#ecfdf5', color: '#059669' },
  ];

  function logout() {
    clearStaffAuth();
    navigate('/');
  }

  return (
    <div className="page-container wide">
      <div className="header-row">
        <div>
          <h1 className="page-title" style={{ textAlign: 'left', marginBottom: 2 }}>Admin Dashboard</h1>
          <span className="muted">Logged in as {admin?.name || 'Admin'}</span>
        </div>
        {lot && (
          <div style={{ color: connected ? '#059669' : '#9ca3af', fontWeight: 600 }}>
            ● {connected ? 'Live' : 'Reconnecting...'}
          </div>
        )}
      </div>

      <LotPicker onSelect={setLot} />

      {!lot && <p className="muted">Pick an area and a parking lot to see it live.</p>}
      {error && <div className="error-text" style={{ marginBottom: 12 }}>{error}</div>}

      {lot && (loading ? <p>Loading slots...</p> : (
        <>
          <h2 style={{ marginBottom: 12 }}>{lot.name}, {lot.area}</h2>
          <div className="stat-row">
            {stats.map((s) => (
              <div key={s.label} className="stat" style={{ background: s.bg }}>
                <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <SlotGrid slots={slots} />

          <h3 style={{ margin: '28px 0 12px' }}>Parked now</h3>
          <ActiveSessions lotId={lot.id} refreshKey={slots} />
        </>
      ))}

      <div className="link-row">
        <a onClick={logout} style={{ cursor: 'pointer' }}>Logout</a>
      </div>
    </div>
  );
}