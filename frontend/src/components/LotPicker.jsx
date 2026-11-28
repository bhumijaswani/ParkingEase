// src/components/LotPicker.jsx
import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

export default function LotPicker({ onSelect }) {
  const [areas, setAreas] = useState([]);
  const [area, setArea] = useState('');
  const [lots, setLots] = useState([]);
  const [lotId, setLotId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    axiosClient.get('/areas')
      .then((res) => setAreas(res.data))
      .catch(() => setError('Could not load areas.'));
  }, []);

  useEffect(() => {
    setLotId('');
    onSelect(null);
    if (!area) {
      setLots([]);
      return;
    }
    axiosClient.get('/lots', { params: { area } })
      .then((res) => setLots(res.data))
      .catch(() => setError('Could not load lots.'));
  }, [area]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleLot(e) {
    setLotId(e.target.value);
    onSelect(lots.find((l) => l.id === e.target.value) ?? null);
  }

  return (
    <div>
      {error && <div className="error-text">{error}</div>}
      <div className="btn-row" style={{ marginBottom: 20 }}>
        <select className="form-input" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">Select area</option>
          {areas.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="form-input" value={lotId} onChange={handleLot} disabled={!area}>
          <option value="">Select parking</option>
          {lots.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>
    </div>
  );
}