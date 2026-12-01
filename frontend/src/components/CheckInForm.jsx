// src/components/CheckInForm.jsx
import { useState } from 'react';
import ReceiptModal from './ReceiptModal';
import { receiptFromCheckIn } from '../utils/receipt';
import { getStaffUser } from '../utils/authStorage';
import axiosClient from '../api/axiosClient';
import {
  validateName,
  validatePhone,
  validateVehicleNumber,
  validateVehicleType,
} from '../utils/validators';

const normalize = (v) => v.toUpperCase().replace(/\s/g, '');
const emptyDetails = { name: '', phoneNumber: '', vehicleType: '' };

export default function CheckInForm({ onDone }) {
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleError, setVehicleError] = useState('');
  const [checking, setChecking] = useState(false);
  const [lookup, setLookup] = useState(null); // { owner, info } after "Check vehicle"
  const [details, setDetails] = useState(emptyDetails);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const owner = lookup?.owner ?? null;
  const info = lookup?.info ?? null; // booking lookup result
  const bookedHere = Boolean(info?.hasBooking && info.atThisLot);
  const bookedElsewhere = Boolean(info?.hasBooking && !info.atThisLot);
  const needsDetails = Boolean(lookup) && !owner && !bookedHere;

  function reset() {
    setVehicleNumber('');
    setVehicleError('');
    setLookup(null);
    setDetails(emptyDetails);
    setErrors({});
    setSubmitError('');
  }

  async function handleCheckVehicle() {
    setSuccess('');
    setSubmitError('');
    const err = validateVehicleNumber(vehicleNumber);
    setVehicleError(err);
    if (err) return;

    setChecking(true);
    const number = normalize(vehicleNumber);
    try {
      const [bookingRes, ownerRes] = await Promise.all([
        axiosClient.get(`/sessions/booking/${number}`),
        axiosClient.get(`/vehicle-owners/${number}`).catch((e) => {
          if (e.response?.status === 404) return null; // not registered yet
          throw e;
        }),
      ]);
      setLookup({ owner: ownerRes?.data ?? null, info: bookingRes.data });
    } catch (e) {
      setSubmitError(e.response?.data?.error || 'Could not check this vehicle. Please try again.');
    } finally {
      setChecking(false);
    }
  }

  function handleDetailChange(e) {
    const { name, value } = e.target;
    setDetails((prev) => ({ ...prev, [name]: value }));
  }

  function handleDetailBlur(e) {
    const { name, value } = e.target;
    const rules = { name: validateName, phoneNumber: validatePhone, vehicleType: validateVehicleType };
    setErrors((prev) => ({ ...prev, [name]: rules[name](value) }));
  }

  async function handleConfirm() {
    setSubmitError('');
    let payload = { vehicleNumber: normalize(vehicleNumber) };

    if (needsDetails) {
      const newErrors = {
        name: validateName(details.name),
        phoneNumber: validatePhone(details.phoneNumber),
        vehicleType: validateVehicleType(details.vehicleType),
      };
      setErrors(newErrors);
      if (Object.values(newErrors).some(Boolean)) return;
      payload = { ...payload, name: details.name.trim(), phoneNumber: details.phoneNumber.trim(), vehicleType: details.vehicleType };
    } else if (owner) {
      payload = { ...payload, name: owner.name, phoneNumber: owner.phoneNumber, vehicleType: owner.vehicleType };
    } else {
      // booked, not in the gate registry: the server takes the details from the booking account
      payload = { ...payload, vehicleType: info.booking.vehicleType };
    }

    setLoading(true);
    try {
      const res = await axiosClient.post('/sessions/check-in', payload);
      const how = res.data.source === 'booking' ? 'booked slot' : 'best available slot';
      setSuccess(`Checked in at slot ${res.data.slot.slotNumber} (${how})`);
      setReceipt(receiptFromCheckIn(res.data, getStaffUser()));
      reset();
      onDone?.();
    } catch (e) {
      setSubmitError(e.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const buttonLabel = bookedHere ? 'Check in booked vehicle' : needsDetails ? 'Register & check in' : 'Check in';
  const holdUntil = bookedHere
    ? new Date(info.booking.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div>
      {success && <div className="success-banner">{success}</div>}
      {submitError && <div className="error-text" style={{ marginBottom: 16 }}>{submitError}</div>}

      <div className="form-group">
        <label className="form-label">Vehicle Number</label>
        <input
          type="text"
          className={`form-input ${vehicleError ? 'input-error' : ''}`}
          value={vehicleNumber}
          onChange={(e) => { setVehicleNumber(e.target.value); setLookup(null); }}
          onKeyDown={(e) => e.key === 'Enter' && !lookup && handleCheckVehicle()}
          placeholder="e.g. DL1AB1234"
          disabled={Boolean(lookup)}
        />
        {vehicleError && <div className="error-text">{vehicleError}</div>}
      </div>

      {!lookup && (
        <button className="btn-primary" onClick={handleCheckVehicle} disabled={checking}>
          {checking ? 'Checking...' : 'Check vehicle'}
        </button>
      )}

      {lookup && (
        <>
          {bookedHere && (
            <div className="notice notice-info">
              <strong>Booked:</strong> slot {info.booking.slotNumber}, held until {holdUntil}
            </div>
          )}
          {bookedElsewhere && (
            <div className="notice notice-warn">
              This vehicle has a booking at {info.booking.lot?.name}, {info.booking.lot?.area}. Please send them there.
            </div>
          )}

          {owner && (
            <>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={owner.name} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle Type</label>
                <input className="form-input" value={owner.vehicleType} disabled />
              </div>
            </>
          )}

          {needsDetails && (
            <>
              <p className="muted" style={{ marginBottom: 12 }}>New vehicle: please fill in the details</p>

              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" name="name" className={`form-input ${errors.name ? 'input-error' : ''}`}
                  value={details.name} onChange={handleDetailChange} onBlur={handleDetailBlur} placeholder="e.g. Rahul Sharma" />
                {errors.name && <div className="error-text">{errors.name}</div>}
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input type="text" name="phoneNumber" className={`form-input ${errors.phoneNumber ? 'input-error' : ''}`}
                  value={details.phoneNumber} onChange={handleDetailChange} onBlur={handleDetailBlur} placeholder="e.g. 9876543210" />
                {errors.phoneNumber && <div className="error-text">{errors.phoneNumber}</div>}
              </div>

              <div className="form-group">
                <label className="form-label">Vehicle Type</label>
                <select name="vehicleType" className={`form-input ${errors.vehicleType ? 'input-error' : ''}`}
                  value={details.vehicleType} onChange={handleDetailChange} onBlur={handleDetailBlur}>
                  <option value="">Select type</option>
                  <option value="car">Car</option>
                  <option value="bike">Bike</option>
                  <option value="ev">EV</option>
                  <option value="disabled">Accessible</option>
                </select>
                {errors.vehicleType && <div className="error-text">{errors.vehicleType}</div>}
              </div>
            </>
          )}

          {!bookedElsewhere && (
            <button className="btn-primary" onClick={handleConfirm} disabled={loading}>
              {loading ? 'Checking in...' : buttonLabel}
            </button>
          )}

          <div className="link-row">
            <a onClick={reset} style={{ cursor: 'pointer' }}>← Check a different vehicle</a>
          </div>
        </>
      )}

      {receipt && (
        <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
      )}
    </div>
  );
}