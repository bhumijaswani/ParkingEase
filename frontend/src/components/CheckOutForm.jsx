// src/components/CheckOutForm.jsx
import { useState, useEffect } from 'react';
import axiosClient from '../api/axiosClient';
import { validateVehicleNumber } from '../utils/validators';
import ReceiptModal from './ReceiptModal';
import { receiptFromPayment } from '../utils/receipt';
import { getStaffUser } from '../utils/authStorage';
const normalize = (v) => v.toUpperCase().replace(/\s/g, '');

export default function CheckOutForm({ initialVehicleNumber = '', onDone }) {
  const [vehicleNumber, setVehicleNumber] = useState(initialVehicleNumber);
  const [pending, setPending] = useState(null); // { session, fareValidUntil }
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState(null);

  // arriving from the "Parked now" list with a vehicle already chosen
  useEffect(() => {
    setVehicleNumber(initialVehicleNumber);
    setPending(null);
    setError('');
  }, [initialVehicleNumber]);

  // countdown until the calculated fare goes stale
  useEffect(() => {
    if (!pending) return undefined;
    const end = new Date(pending.fareValidUntil).getTime();
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [pending]);

  const expired = Boolean(pending) && secondsLeft === 0;

  async function handleCalculate(e) {
    e?.preventDefault();
    setError('');
    setDone('');
    const validation = validateVehicleNumber(vehicleNumber);
    if (validation) {
      setError(validation);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosClient.post('/sessions/initiate-checkout', {
        vehicleNumber: normalize(vehicleNumber),
      });
      setPending(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm(paymentMethod) {
    setError('');
    setLoading(true);
    try {
      const res = await axiosClient.post('/sessions/confirm-payment', {
        vehicleNumber: normalize(vehicleNumber),
        paymentMethod,
      });
      setDone(`Checked out. Slot ${res.data.slot.slotNumber} is free. Paid by ${paymentMethod.toUpperCase()}.`);
      setReceipt(receiptFromPayment(res.data, getStaffUser()));
      setPending(null);
      setVehicleNumber('');
      onDone?.();
    } catch (err) {
      const message = err.response?.data?.error || 'Something went wrong.';
      setError(message);
      if (/expired/i.test(message)) setPending(null); // back to "Calculate fare"
    } finally {
      setLoading(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div>
      {done && <div className="success-banner">{done}</div>}
      {error && <div className="error-text" style={{ marginBottom: 16 }}>{error}</div>}

      {!pending ? (
        <form onSubmit={handleCalculate} noValidate>
          <div className="form-group">
            <label className="form-label">Vehicle Number</label>
            <input type="text" className="form-input" value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)} placeholder="e.g. DL1AB1234" />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Calculating...' : 'Calculate fare'}
          </button>
        </form>
      ) : (
        <div>
          <p>Vehicle: <strong>{pending.session.vehicleNumber}</strong> (slot {pending.session.slotNumber})</p>
          <p>Duration: <strong>{pending.session.durationMinutes} min</strong></p>
          <p style={{ fontSize: 24, margin: '10px 0' }}>Fare due: <strong>₹{pending.session.fare}</strong></p>
          <p className="muted" style={{ marginBottom: 16 }}>
            {expired ? 'Fare expired, please recalculate' : `Fare valid for ${mm}:${ss}`}
          </p>

          {expired ? (
            <button className="btn-primary" onClick={handleCalculate} disabled={loading}>Recalculate fare</button>
          ) : (
            <div className="btn-row">
              <button className="btn-primary" onClick={() => handleConfirm('cash')} disabled={loading}>Cash paid</button>
              <button className="btn-primary" onClick={() => handleConfirm('qr')} disabled={loading}>QR paid</button>
            </div>
          )}

          <div className="link-row">
            <a onClick={() => setPending(null)} style={{ cursor: 'pointer' }}>← Use a different vehicle</a>
          </div>
        </div>
      )}
      {receipt && <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}