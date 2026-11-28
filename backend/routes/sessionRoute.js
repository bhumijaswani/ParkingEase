// routes/sessionRoutes.js
import express from 'express';
import {
  handleCheckIn,
  handleInitiateCheckout,
  handleConfirmPayment,
  handleActiveSessions,
  handleSessionHistory,
  handleBookingLookup,
} from '../controllers/sessionController.js';
import { requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();
const staffOrAdmin = requireRole('staff', 'admin');

router.post('/check-in', staffOrAdmin, handleCheckIn);
router.post('/initiate-checkout', staffOrAdmin, handleInitiateCheckout);
router.post('/confirm-payment', staffOrAdmin, handleConfirmPayment);

router.get('/active', staffOrAdmin, handleActiveSessions);
router.get('/history', staffOrAdmin, handleSessionHistory);
router.get('/booking/:vehicleNumber', staffOrAdmin, handleBookingLookup);

export default router;