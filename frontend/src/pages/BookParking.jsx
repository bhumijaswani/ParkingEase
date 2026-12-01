// src/pages/BookParking.jsx
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { customerApi } from '../api/axiosClient';
import CustomerHeader from '../components/CustomerHeader';
import LotCard, { TYPES, TYPE_LABELS } from '../components/LotCard';
import useLots from '../hooks/useLots';
import { validateVehicleNumber } from '../utils/validators';

// same area the seed data uses, so the demo works from anywhere
const SAMPLE_LOCATION = { lat: 28.632, lng: 77.217, label: 'Connaught Place (sample location)' };

export default function BookParking() {
  const navigate = useNavigate();
  const [areas, setAreas] = useState([]);
  const [mode, setMode] = useState('area'); // 'area' | 'nearby'
  const [area, setArea] = useState('');
  const [coords, setCoords] = useState(null); // { lat, lng, label }
  const [geoMessage, setGeoMessage] = useState('');
  const [selectedLotId, setSelectedLotId] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleError, setVehicleError] = useState('');
  const [activeBooking, setActiveBooking] = useState(null);
  const [checkedBookings, setCheckedBookings] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { lots, loading, error: lotsError } = useLots(
    mode === 'area' ? area : '',
    mode === 'nearby' ? coords?.lat : undefined,
    mode === 'nearby' ? coords?.lng : undefined
  );
  const selectedLot = lots.find((l) => l.id === selectedLotId) ?? null;

  useEffect(() => {
    customerApi.get('/areas').then((res) => setAreas(res.data)).catch(() => {});
    customerApi
      .get('/bookings/mine')
      .then((res) => setActiveBooking(res.data.find((b) => b.status === 'ACTIVE') ?? null))
      .catch(() => {})
      .finally(() => setCheckedBookings(true));
  }, []);

  // the chosen lot vanished from the list (area changed)
  useEffect(() => {
    if (selectedLotId && !loading && !selectedLot) setSelectedLotId('');
  }, [lots, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  function switchMode(next) {
    setMode(next);
    setSelectedLotId('');
    setVehicleType('');
    setSubmitError('');
  }

  function selectLot(id) {
    setSelectedLotId(id);
    setVehicleType('');
    setSubmitError('');
  }

  function useMyLocation() {
    setGeoMessage('');
    if (!navigator.geolocation) {
      setGeoMessage('Location is not available in this browser. Try the sample location.');
      return;
    }
    setGeoMessage('Finding your location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'your location' });
        setGeoMessage('');
      },
      () => setGeoMessage('Could not get your location. Allow location access, or try the sample location.'),
      { timeout: 10000 }
    );
  }

  async function handleBook() {
    setSubmitError('');
    const err = validateVehicleNumber(vehicleNumber);
    setVehicleError(err);
    if (err || !selectedLot || !vehicleType) return;

    setSubmitting(true);
    try {
      await customerApi.post('/bookings', {
        lotId: selectedLot.id,
        vehicleType,
        vehicleNumber: vehicleNumber.toUpperCase().replace(/\s/g, ''),
      });
      navigate('/my-booking', { state: { booked: true } });
    } catch (e) {
      setSubmitError(e.response?.data?.error || 'Could not book this slot. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const freeNow = selectedLot && vehicleType ? selectedLot.availability[vehicleType].free : 0;

  return (
    <div className="page-container wide">
      <CustomerHeader />

      {checkedBookings && activeBooking ? (
        <div className="notice notice-info">
          You already have an active booking at {activeBooking.lot?.name}, {activeBooking.lot?.area} (slot{' '}
          {activeBooking.slotNumber}). <Link to="/my-booking">View it</Link>. You can book again once it is used,
          cancelled or expired.
        </div>
      ) : (
        <>
          <h2 className="step-title">1. Where do you want to park?</h2>
          <div className="tabs compact">
            <button className={`tab ${mode === 'area' ? 'active' : ''}`} onClick={() => switchMode('area')}>
              Choose an area
            </button>
            <button className={`tab ${mode === 'nearby' ? 'active' : ''}`} onClick={() => switchMode('nearby')}>
              Near me
            </button>
          </div>

          {mode === 'area' && (
            <select className="form-input" value={area} onChange={(e) => { setArea(e.target.value); setSelectedLotId(''); }}>
              <option value="">Select an area</option>
              {areas.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          )}

          {mode === 'nearby' && (
            <div>
              <div className="btn-row">
                <button className="btn-primary" onClick={useMyLocation}>Use my location</button>
                <button className="btn-secondary" onClick={() => { setCoords(SAMPLE_LOCATION); setGeoMessage(''); }}>
                  Use sample location
                </button>
              </div>
              {geoMessage && <p className="muted" style={{ marginTop: 8 }}>{geoMessage}</p>}
              {coords && <p className="muted" style={{ marginTop: 8 }}>Showing parking within 10 km of {coords.label}</p>}
            </div>
          )}

          {lotsError && <div className="error-text" style={{ marginTop: 12 }}>{lotsError}</div>}
          {loading && <p style={{ marginTop: 12 }}>Loading parking lots...</p>}
          {mode === 'nearby' && coords && !loading && !lotsError && lots.length === 0 && (
            <div className="notice notice-warn" style={{ marginTop: 12 }}>
              No parking within 10 km of {coords.label}. Try the sample location, or choose an area.
            </div>
          )}

          {lots.length > 0 && (
            <>
              <h2 className="step-title">2. Pick a parking lot</h2>
              <div className="lot-grid">
                {lots.map((lot) => (
                  <LotCard key={lot.id} lot={lot} selected={lot.id === selectedLotId} onSelect={selectLot} />
                ))}
              </div>
            </>
          )}

          {selectedLot && (
            <div className="form-narrow">
              <h2 className="step-title">3. Your vehicle</h2>
              <div className="type-grid" style={{ marginBottom: 16 }}>
                {TYPES.map((t) => {
                  const a = selectedLot.availability[t];
                  const unavailable = a.total === 0 || a.free === 0;
                  return (
                    <button
                      key={t}
                      type="button"
                      className={`type-option ${vehicleType === t ? 'active' : ''}`}
                      disabled={unavailable}
                      onClick={() => { setVehicleType(t); setSubmitError(''); }}
                    >
                      {TYPE_LABELS[t]}
                      <small>{a.total === 0 ? 'None here' : a.free === 0 ? 'Full' : `${a.free} free`}</small>
                    </button>
                  );
                })}
              </div>

              <div className="form-group">
                <label className="form-label">Vehicle Number</label>
                <input
                  type="text"
                  className={`form-input ${vehicleError ? 'input-error' : ''}`}
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  onBlur={() => setVehicleError(vehicleNumber ? validateVehicleNumber(vehicleNumber) : '')}
                  placeholder="e.g. DL1AB1234"
                />
                {vehicleError && <div className="error-text">{vehicleError}</div>}
              </div>

              {submitError && <div className="error-text" style={{ marginBottom: 12 }}>{submitError}</div>}
              {vehicleType && freeNow === 0 && (
                <div className="notice notice-warn">The last {TYPE_LABELS[vehicleType]} slot just got taken. Pick another type or lot.</div>
              )}

              <button className="btn-primary" onClick={handleBook} disabled={!vehicleType || freeNow === 0 || submitting}>
                {submitting
                  ? 'Booking...'
                  : vehicleType
                    ? `Book a ${TYPE_LABELS[vehicleType]} slot at ${selectedLot.name}`
                    : 'Select a vehicle type'}
              </button>
              <p className="muted" style={{ marginTop: 10 }}>
                Your slot is held for 15 minutes. Tell the staff your vehicle number when you arrive.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}