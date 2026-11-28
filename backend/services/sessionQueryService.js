// services/sessionQueryService.js
import mongoose from 'mongoose';
import { Session } from '../models/Session.js';
import { Booking } from '../models/Booking.js';
import { User } from '../models/User.js';
import { toPublicBooking } from '../utils/publicBooking.js';

const cleanNumber = (v) => String(v ?? '').toUpperCase().replace(/\s/g, '');
const minutesBetween = (from, to) => Math.max(0, Math.floor((to - from) / 60000));

// vehicle number -> registered owner's name, one query for the whole list
async function ownerNameMap(sessions) {
  const numbers = [...new Set(sessions.map((s) => s.vehicleNumber))];
  if (numbers.length === 0) return new Map();
  const owners = await User.find(
    { role: 'vehicleOwner', vehicleNumber: { $in: numbers } },
    'vehicleNumber name'
  ).lean();
  return new Map(owners.map((o) => [o.vehicleNumber, o.name]));
}

function toSessionRow(s, names, now) {
  return {
    id: s._id,
    vehicleNumber: s.vehicleNumber,
    vehicleType: s.vehicleType,
    ownerName: names.get(s.vehicleNumber) ?? null,
    slotNumber: s.slotNumber,
    source: s.booking ? 'booking' : 'walk-in',
    status: s.status,
    checkInTime: s.checkInTime,
    checkOutTime: s.checkOutTime,
    // while parked: time so far; after checkout: the billed duration
    durationMinutes: s.status === 'ACTIVE' ? minutesBetween(s.checkInTime, now) : s.durationMinutes,
    fare: s.fare,
    paymentStatus: s.paymentStatus,
    paymentMethod: s.paymentMethod,
    checkedInBy: s.checkedInBy?.name ?? null,
    checkedOutBy: s.checkedOutBy?.name ?? null,
  };
}

export async function getActiveSessions(lotId) {
  const sessions = await Session.find({ lot: new mongoose.Types.ObjectId(lotId), status: 'ACTIVE' })
    .sort({ checkInTime: -1 })
    .populate('checkedInBy', 'name')
    .lean();
  const names = await ownerNameMap(sessions);
  const now = new Date();
  return sessions.map((s) => toSessionRow(s, names, now));
}

function parseDate(value, label) {
  if (value === undefined || value === '') return null;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid ${label} date`);
  return d;
}

function parsePositiveInt(value, fallback, max) {
  const n = Number.parseInt(String(value ?? ''), 10);
  if (!Number.isInteger(n) || n < 1) return fallback;
  return Math.min(n, max);
}

// from/to are ISO timestamps; the frontend sends local day boundaries as ISO strings
export async function getSessionHistory({ lotId, page, limit, from, to }) {
  const pageNum = parsePositiveInt(page, 1, 10000);
  const limitNum = parsePositiveInt(limit, 20, 100);
  const fromDate = parseDate(from, 'from');
  const toDate = parseDate(to, 'to');

  const query = { status: 'COMPLETED' };
  if (lotId) query.lot = new mongoose.Types.ObjectId(lotId);
  if (fromDate || toDate) {
    query.checkOutTime = {};
    if (fromDate) query.checkOutTime.$gte = fromDate;
    if (toDate) query.checkOutTime.$lte = toDate;
  }

  const [sessions, total] = await Promise.all([
    Session.find(query)
      .sort({ checkOutTime: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('checkedInBy', 'name')
      .populate('checkedOutBy', 'name')
      .lean(),
    Session.countDocuments(query),
  ]);

  const names = await ownerNameMap(sessions);
  const now = new Date();
  return {
    items: sessions.map((s) => toSessionRow(s, names, now)),
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
  };
}

// "does the plate in front of me hold a booking?"
export async function getBookingForVehicle({ vehicleNumber, lotId }) {
  const booking = await Booking.findOne({
    vehicleNumber: cleanNumber(vehicleNumber),
    status: 'ACTIVE',
    expiresAt: { $gt: new Date() },
  }).populate('lot', 'name area address');

  if (!booking) return { hasBooking: false };

  const atThisLot = booking.lot?._id?.toString() === String(lotId);
  const pub = toPublicBooking(booking);
  if (!atThisLot) delete pub.slotNumber; // don't reveal a slot at another lot
  return { hasBooking: true, atThisLot, booking: pub };
}