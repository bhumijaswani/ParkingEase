// controllers/sessionController.js
import mongoose from 'mongoose';
import { checkInWalkIn, initiateCheckout, confirmPayment } from '../services/sessionService.js';
import {
  getActiveSessions,
  getSessionHistory,
  getBookingForVehicle,
} from '../services/sessionQueryService.js';
import { broadcastSlotChange } from '../socket.js';
import { getActingLotId } from '../middleware/authMiddleware.js';

// staff: always their own lot. admin: must send lotId.
function requireLot(req, res) {
  const lotId = getActingLotId(req);
  if (!lotId || !mongoose.isValidObjectId(lotId)) {
    res.status(400).json({ error: 'lotId is required' });
    return null;
  }
  return lotId;
}

export async function handleCheckIn(req, res) {
  try {
    const lotId = getActingLotId(req);
    if (!lotId) return res.status(400).json({ error: 'lotId is required' });

    const { name, phoneNumber, vehicleNumber, vehicleType } = req.body;
    const result = await checkInWalkIn({
      lotId,
      name,
      phoneNumber,
      vehicleNumber,
      vehicleType,
      staffId: req.user._id,
    });
    await broadcastSlotChange(result.slot);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function handleInitiateCheckout(req, res) {
  try {
    // staff: always their own lot. admin: optional lotId, otherwise any lot
    const lotId = getActingLotId(req) || undefined;
    res.json(await initiateCheckout({ vehicleNumber: req.body.vehicleNumber, lotId }));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function handleConfirmPayment(req, res) {
  try {
    const lotId = getActingLotId(req) || undefined;
    const { vehicleNumber, paymentMethod } = req.body;
    const result = await confirmPayment({ vehicleNumber, paymentMethod, lotId, staffId: req.user._id });
    await broadcastSlotChange(result.slot);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function handleActiveSessions(req, res) {
  try {
    const lotId = requireLot(req, res);
    if (!lotId) return;
    res.json(await getActiveSessions(lotId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function handleSessionHistory(req, res) {
  try {
    // staff: their own lot. admin: one lot if lotId is given, otherwise all lots
    const lotId = getActingLotId(req);
    if (lotId && !mongoose.isValidObjectId(lotId)) {
      return res.status(400).json({ error: 'Invalid lotId' });
    }
    const { page, limit, from, to } = req.query;
    res.json(await getSessionHistory({ lotId: lotId || null, page, limit, from, to }));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function handleBookingLookup(req, res) {
  try {
    const lotId = requireLot(req, res);
    if (!lotId) return;
    res.json(await getBookingForVehicle({ vehicleNumber: req.params.vehicleNumber, lotId }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}