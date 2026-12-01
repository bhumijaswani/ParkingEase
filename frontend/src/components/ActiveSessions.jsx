// src/components/ActiveSessions.jsx
import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';

// refreshKey changes whenever the live slots change, which re-fetches this list
export default function ActiveSessions({ lotId, refreshKey, onCheckout, onReprint }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const hasActions = Boolean(onCheckout || onReprint);

  useEffect(() => {
    if (!lotId) return undefined;
    let cancelled = false;
    axiosClient
      .get('/sessions/active', { params: { lotId } })
      .then((res) => {
        if (!cancelled) {
          setRows(res.data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.error || 'Could not load parked vehicles.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [lotId, refreshKey]);

  if (loading) return <p>Loading...</p>;
  if (error) return <div className="error-text">{error}</div>;
  if (rows.length === 0) return <p className="muted">No vehicles parked right now.</p>;

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Vehicle</th><th>Owner</th><th>Slot</th><th>Source</th><th>In</th><th>Parked (min)</th><th>Checked in by</th>
            {hasActions && <th></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td><strong>{r.vehicleNumber}</strong></td>
              <td>{r.ownerName ?? '-'}</td>
              <td>{r.slotNumber}</td>
              <td><span className={`badge ${r.source === 'booking' ? 'badge-blue' : 'badge-green'}`}>{r.source}</span></td>
              <td>{new Date(r.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
              <td>{r.durationMinutes}</td>
              <td>{r.checkedInBy ?? '-'}</td>
              {hasActions && (
                <td style={{ whiteSpace: 'nowrap' }}>
                  {onReprint && (
                    <button className="btn-secondary small" onClick={() => onReprint(r)}>Receipt</button>
                  )}{' '}
                  {onCheckout && (
                    <button className="btn-secondary small" onClick={() => onCheckout(r.vehicleNumber)}>Check out</button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}