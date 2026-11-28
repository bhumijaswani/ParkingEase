// src/hooks/useLots.js
import { useEffect, useState } from 'react';
import { customerApi } from '../api/axiosClient';
import { socket } from '../api/socket';

// Lots with live availability. Pass an area name, or lat and lng for "near me".
// It joins the live room of every lot on screen and reloads (debounced) when one changes.
export default function useLots(area, lat, lng) {
  const [lots, setLots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLots([]);
    setError('');
    const hasQuery = Boolean(area) || (Number.isFinite(lat) && Number.isFinite(lng));
    if (!hasQuery) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    let joined = [];
    let timer = null;
    setLoading(true);

    async function load() {
      try {
        const res = area
          ? await customerApi.get('/lots', { params: { area } })
          : await customerApi.get('/lots/nearby', { params: { lat, lng, radiusKm: 10 } });
        if (cancelled) return;
        setLots(res.data);
        setError('');
        const ids = res.data.map((l) => l.id);
        joined.filter((id) => !ids.includes(id)).forEach((id) => socket.emit('lot:leave', id));
        ids.forEach((id) => socket.emit('lot:join', id));
        joined = ids;
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.error || 'Could not load parking lots.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    function scheduleReload() {
      clearTimeout(timer);
      timer = setTimeout(load, 700);
    }
    function onSlotUpdated(slot) {
      if (joined.includes(String(slot.lot))) scheduleReload();
    }
    function onConnect() {
      joined.forEach((id) => socket.emit('lot:join', id)); // rooms are lost when a connection drops
      load();
    }

    socket.on('slot:updated', onSlotUpdated);
    socket.on('connect', onConnect);
    load();
    if (!socket.connected) socket.connect();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      socket.off('slot:updated', onSlotUpdated);
      socket.off('connect', onConnect);
      joined.forEach((id) => socket.emit('lot:leave', id));
    };
  }, [area, lat, lng]);

  return { lots, loading, error };
}