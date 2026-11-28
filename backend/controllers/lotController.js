// controllers/lotController.js
import { getAreas, getLotsWithAvailability, getNearbyLots } from '../services/lotService.js';

const VEHICLE_TYPES = ['car', 'bike', 'ev', 'disabled'];

// "" and missing both become NaN, so they can't silently turn into 0
function parseNumber(value) {
  const s = String(value ?? '').trim();
  return s === '' ? NaN : Number(s);
}

export async function handleGetAreas(req, res) {
  try {
    res.json(await getAreas());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function handleGetLots(req, res) {
  try {
    // .toString() so a sneaky ?area[$ne]=x can't become a Mongo operator
    const area = (req.query.area ?? '').toString().trim();
    if (!area) return res.status(400).json({ error: 'area query parameter is required' });
    res.json(await getLotsWithAvailability(area));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function handleGetNearbyLots(req, res) {
  try {
    const lat = parseNumber(req.query.lat);
    const lng = parseNumber(req.query.lng);
    if (!(lat >= -90 && lat <= 90) || !(lng >= -180 && lng <= 180)) {
      return res.status(400).json({ error: 'Valid lat and lng are required' });
    }

    const vehicleType = req.query.vehicleType ? String(req.query.vehicleType) : null;
    if (vehicleType && !VEHICLE_TYPES.includes(vehicleType)) {
      return res.status(400).json({ error: 'Invalid vehicleType' });
    }

    const radiusRaw = parseNumber(req.query.radiusKm);
    const limitRaw = parseNumber(req.query.limit);
    const radiusKm = Number.isFinite(radiusRaw) ? Math.min(Math.max(radiusRaw, 0.1), 50) : 10;
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.floor(limitRaw), 1), 25) : 10;
    const availableOnly = String(req.query.availableOnly) === 'true';

    res.json(await getNearbyLots({ lat, lng, radiusKm, limit, vehicleType, availableOnly }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}