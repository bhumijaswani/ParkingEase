// src/hooks/useLiveSlots.js
import { useEffect, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { socket } from '../api/socket';

// live slots of ONE lot: fetch, join the lot's room, rejoin and refetch on every reconnect
export default function useLiveSlots(lotId) {
  const [slots, setSlots] = useState([]);
  const [connected, setConnected] = useState(socket.connected);
  const [loading, setLoading] = useState(Boolean(lotId));
  const [error, setError] = useState('');

  useEffect(() => {
    setSlots([]);
    setError('');
    if (!lotId) {
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    let cancelled = false;

    async function loadSlots() {
      try {
        const res = await axiosClient.get('/slots', { params: { lotId } });
        if (!cancelled) {
          setSlots(res.data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.error || 'Could not load slots.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    function onConnect() {
      setConnected(true);
      socket.emit('lot:join', lotId); // the server forgets rooms when a connection drops
      loadSlots(); // events missed while offline are not replayed, so refetch
    }
    function onDisconnect() {
      setConnected(false);
    }
    function onSlotUpdated(updated) {
      if (updated.lot && String(updated.lot) !== String(lotId)) return;
      setSlots((prev) =>
        prev.some((s) => s._id === updated._id)
          ? prev.map((s) => (s._id === updated._id ? updated : s))
          : [...prev, updated]
      );
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('slot:updated', onSlotUpdated);

    loadSlots();
    if (socket.connected) {
      setConnected(true);
      socket.emit('lot:join', lotId);
    } else {
      socket.connect();
    }

    return () => {
      cancelled = true;
      socket.emit('lot:leave', lotId);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('slot:updated', onSlotUpdated);
    };
  }, [lotId]);

  return { slots, connected, loading, error };
}