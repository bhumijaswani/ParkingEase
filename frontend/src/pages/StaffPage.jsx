// src/pages/StaffPage.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CheckInForm from '../components/CheckInForm';
import CheckOutForm from '../components/CheckOutForm';
import ActiveSessions from '../components/ActiveSessions';
import SlotGrid from '../components/SlotGrid';
import useLiveSlots from '../hooks/useLiveSlots';
import { clearStaffAuth, getStaffUser } from '../utils/authStorage';

const TABS = [
  ['checkin', 'Check in'],
  ['checkout', 'Check out'],
  ['parked', 'Parked now'],
  ['slots', 'Slots'],
];

export default function StaffPage() {
  const navigate = useNavigate();
  const user = getStaffUser();
  const lotId = user?.lot?.id;
  const [tab, setTab] = useState('checkin');
  const [prefill, setPrefill] = useState('');
  const { slots, connected, loading, error } = useLiveSlots(lotId);

  const occupied = slots.filter((s) => s.occupancy === 'OCCUPIED').length;
  const free = slots.filter((s) => s.occupancy === 'FREE' && s.reservation?.status !== 'RESERVED').length;

  function logout() {
    clearStaffAuth();
    navigate('/');
  }

  if (!lotId) {
    return (
      <div className="page-container">
        <p className="error-text">Your account has no parking lot assigned. Please contact the admin.</p>
        <div className="link-row"><a onClick={logout} style={{ cursor: 'pointer' }}>Logout</a></div>
      </div>
    );
  }

  return (
    <div className="page-container wide">
      <div className="header-row">
        <div>
          <h1 className="page-title" style={{ textAlign: 'left', marginBottom: 2 }}>
            {user.lot.name}, {user.lot.area}
          </h1>
          <span className="muted">Logged in as {user.name}</span>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: connected ? '#059669' : '#9ca3af', fontWeight: 600 }}>
            ● {connected ? 'Live' : 'Reconnecting...'}
          </div>
          <div className="muted">Free {free} · Occupied {occupied}</div>
        </div>
      </div>

      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={`tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'checkin' && <CheckInForm />}
      {tab === 'checkout' && <CheckOutForm initialVehicleNumber={prefill} />}
      {tab === 'parked' && (
        <ActiveSessions
          lotId={lotId}
          refreshKey={slots}
          onCheckout={(vehicleNumber) => { setPrefill(vehicleNumber); setTab('checkout'); }}
        />
      )}
      {tab === 'slots' && (
        <>
          {error && <div className="error-text">{error}</div>}
          {loading ? <p>Loading slots...</p> : <SlotGrid slots={slots} />}
        </>
      )}

      <div className="link-row">
        <a onClick={logout} style={{ cursor: 'pointer' }}>Logout</a>
      </div>
    </div>
  );
}