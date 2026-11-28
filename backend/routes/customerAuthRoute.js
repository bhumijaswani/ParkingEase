// routes/customerAuthRoutes.js
import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  handleCustomerSignup,
  handleCustomerLogin,
  handleCustomerMe,
} from '../controllers/CustomerAuthController.js';
import { requireCustomer } from '../middleware/customerAuth.js';

const router = express.Router();

const limiter = (limit, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: message },
  });

router.post('/signup', limiter(10, 'Too many sign-ups from this network, try again later'), handleCustomerSignup);
router.post('/login', limiter(30, 'Too many login attempts, try again later'), handleCustomerLogin);
router.get('/me', requireCustomer, handleCustomerMe);

export default router;