// services/lotService.js
import { Lot } from '../models/Lot.js';
import { Slot } from '../models/Slot.js';

const TYPES = ['car', 'bike', 'ev', 'disabled'];

export async function getAreas() {
  const areas = await Lot.distinct('area');
  return areas.sort((a, b) => a.localeCompare(b));
}

// total and free slots per type, for a list of lots
// free = physically empty AND (not held OR hold already expired)
async function availabilityByLot(lotIds) {
  const now = new Date();
  const rows = await Slot.aggregate([
    { $match: { lot: { $in: lotIds } } },
    {
      $group: {
        _id: { lot: '$lot', type: '$type' },
        total: { $sum: 1 },
        free: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$occupancy', 'FREE'] },
                  {
                    $or: [
                      { $ne: ['$reservation.status', 'RESERVED'] },
                      { $lt: ['$reservation.reservedUntil', now] },
                    ],
                  },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const byLot = new Map();
  for (const row of rows) {
    const key = row._id.lot.toString();
    if (!byLot.has(key)) byLot.set(key, {});
    byLot.get(key)[row._id.type] = { total: row.total, free: row.free };
  }
  return byLot;
}

function shapeLot(lot, byLot) {
  const found = byLot.get(lot._id.toString()) || {};
  const availability = {};
  // always return all 4 types, so the UI never has to guess
  for (const type of TYPES) availability[type] = found[type] || { total: 0, free: 0 };
  return {
    id: lot._id,
    name: lot.name,
    area: lot.area,
    address: lot.address,
    location: lot.location,
    availability,
  };
}

export async function getLotsWithAvailability(area) {
  const lots = await Lot.find({ area }).sort({ name: 1 }).lean();
  if (lots.length === 0) return [];
  const byLot = await availabilityByLot(lots.map((l) => l._id));
  return lots.map((lot) => shapeLot(lot, byLot));
}

export async function getNearbyLots({ lat, lng, radiusKm, limit, vehicleType, availableOnly }) {
  // $geoNear must be the first stage; it uses the 2dsphere index on Lot.location
  const lots = await Lot.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] }, // GeoJSON order: longitude first
        distanceField: 'distanceMeters',
        maxDistance: radiusKm * 1000,
        spherical: true,
        key: 'location',
      },
    },
    { $limit: 50 },
  ]);
  if (lots.length === 0) return [];

  const byLot = await availabilityByLot(lots.map((l) => l._id));
  let result = lots.map((lot) => {
    const shaped = { ...shapeLot(lot, byLot), distanceMeters: Math.round(lot.distanceMeters) };
    if (vehicleType) shaped.freeForVehicleType = shaped.availability[vehicleType].free;
    return shaped;
  });

  if (vehicleType && availableOnly) result = result.filter((l) => l.freeForVehicleType > 0);
  return result.slice(0, limit);
}