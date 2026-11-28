// middleware/customerAuth.js
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export async function requireCustomer(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please log in to continue' });
  }
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    // role is read fresh from the DB, so a staff/admin token can never act as a customer
    const user = await User.findById(decoded.id).select('name email role phoneNumber');
    if (!user || user.role !== 'customer') {
      return res.status(401).json({ error: 'Please log in to continue' });
    }
    req.customer = user;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired, please log in again' });
  }
}