// routes/bookingRoutes.js
import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  handleCreateBooking,
  handleMyBookings,
  handleGetBooking,
  handleCancelBooking,
} from '../controllers/bookingController.js';
import { requireCustomer } from '../middleware/customerAuth.js';

const router = express.Router();

const createLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many booking attempts, please try again later' },
});

router.post('/', requireCustomer, createLimiter, handleCreateBooking);
router.get('/mine', requireCustomer, handleMyBookings); // must stay above /:id
router.get('/:id', requireCustomer, handleGetBooking);
router.delete('/:id', requireCustomer, handleCancelBooking);

export default router;