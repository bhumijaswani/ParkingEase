// src/pages/MyBooking.jsx
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { customerApi } from '../api/axiosClient';
import CustomerHeader from '../components/CustomerHeader';
import { TYPE_LABELS } from '../components/LotCard';
import useCountdown from '../hooks/useCountdown';

const BADGE = { ACTIVE: 'badge-blue', FULFILLED: 'badge-green', CANCELLED: 'badge-grey', EXPIRED: 'badge-grey' };
const STATUS_TEXT = { ACTIVE: 'Active', FULFILLED: 'Used', CANCELLED: 'Cancelled', EXPIRED: 'Expired' };
const clock = (d) => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function MyBooking() {
  const location = useLocation();
  const [bookings, setBookings] = useState(null); // null = still loading
  const [error, setError] = useState('');
  const [message, setMessage] = useState(location.state?.booked ? 'Booking confirmed!' : '');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await customerApi.get('/bookings/mine');
      setBookings(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load your bookings.');
      setBookings((prev) => prev ?? []);
    }
  }

  useEffect(() => {
    load();
    if (location.state?.booked) window.history.replaceState({}, document.title); // no repeat banner on refresh
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const active = bookings?.find((b) => b.status === 'ACTIVE') ?? null;
  const past = (bookings ?? []).filter((b) => b !== active);
  const secondsLeft = useCountdown(active?.expiresAt);
  const expired = Boolean(active) && secondsLeft === 0;

  // the hold ran out while the page was open: refresh the list once
  useEffect(() => {
    if (expired) load();
  }, [expired, active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleCancel() {
    if (!window.confirm('Cancel this booking? Your slot will be released.')) return;
    setBusy(true);
    setMessage('');
    try {
      await customerApi.delete(`/bookings/${active.id}`);
      setMessage('Booking cancelled.');
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not cancel the booking.');
    } finally {
      setBusy(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="page-container wide">
      <CustomerHeader />

      {message && <div className="success-banner">{message}</div>}
      {error && <div className="error-text" style={{ marginBottom: 16 }}>{error}</div>}
      {bookings === null && <p>Loading...</p>}

      {bookings !== null && !active && (
        <div className="notice notice-info">
          You have no active booking. <Link to="/book">Find parking</Link>
        </div>
      )}

      {active && (
        <div className="form-narrow">
          <div className="booking-hero">
            <div className="muted">Your slot</div>
            <div className="booking-slot">{active.slotNumber}</div>
            <div><strong>{active.lot?.name}, {active.lot?.area}</strong></div>
            <div className="muted">{active.lot?.address}</div>
            <div className={`booking-timer ${expired ? 'expired' : ''}`}>
              {expired ? 'Hold expired' : `Held for ${mm}:${ss}`}
            </div>
            {!expired && (
              <div className="muted" style={{ marginTop: 4 }}>
                Reach the gate before {clock(active.expiresAt)} and tell the staff your vehicle number
              </div>
            )}
          </div>

          <p style={{ marginBottom: 16 }}>
            Vehicle: <strong>{active.vehicleNumber}</strong> ({TYPE_LABELS[active.vehicleType] ?? active.vehicleType})
          </p>
          <button className="btn-secondary" style={{ width: '100%' }} onClick={handleCancel} disabled={busy || expired}>
            {busy ? 'Cancelling...' : 'Cancel booking'}
          </button>
        </div>
      )}

      {past.length > 0 && (
        <>
          <h2 className="step-title">Earlier bookings</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Lot</th><th>Slot</th><th>Vehicle</th><th>Status</th><th>Hold until</th></tr>
              </thead>
              <tbody>
                {past.map((b) => (
                  <tr key={b.id}>
                    <td>{b.lot?.name}, {b.lot?.area}</td>
                    <td>{b.slotNumber}</td>
                    <td>{b.vehicleNumber}</td>
                    <td><span className={`badge ${BADGE[b.status] ?? 'badge-grey'}`}>{STATUS_TEXT[b.status] ?? b.status}</span></td>
                    <td>{new Date(b.expiresAt).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}