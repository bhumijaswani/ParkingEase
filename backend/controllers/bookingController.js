// controllers/bookingController.js
import { reserveSlot, getBooking, cancelBooking, listMyBookings } from '../services/bookingService.js';
import { broadcastSlotChange } from '../socket.js';
import { toPublicBooking } from '../utils/publicBooking.js';

const statusFor = (err) =>
  err.message === 'Booking not found' || err.message === 'Lot not found' ? 404 : 400;

export async function handleCreateBooking(req, res) {
  try {
    const { lotId, vehicleType, vehicleNumber } = req.body ?? {};
    // owner and phone come from the logged-in account, whatever the body says
    const { booking, slot, lot } = await reserveSlot({
      ownerId: req.customer._id,
      phoneNumber: req.customer.phoneNumber,
      lotId,
      vehicleType,
      vehicleNumber,
    });
    await broadcastSlotChange(slot);
    res.status(201).json(toPublicBooking(booking, lot));
  } catch (err) {
    res.status(statusFor(err)).json({ error: err.message });
  }
}

export async function handleMyBookings(req, res) {
  try {
    const bookings = await listMyBookings(req.customer._id);
    res.json(bookings.map((b) => toPublicBooking(b)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function handleGetBooking(req, res) {
  try {
    res.json(toPublicBooking(await getBooking(req.params.id, req.customer._id)));
  } catch (err) {
    res.status(statusFor(err)).json({ error: err.message });
  }
}

export async function handleCancelBooking(req, res) {
  try {
    const { booking, slot } = await cancelBooking(req.params.id, req.customer._id);
    if (slot) await broadcastSlotChange(slot);
    res.json(toPublicBooking(booking));
  } catch (err) {
    res.status(statusFor(err)).json({ error: err.message });
  }
}