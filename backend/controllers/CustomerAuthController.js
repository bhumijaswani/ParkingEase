// controllers/customerAuthController.js
import { registerCustomer, loginCustomer } from '../services/authService.js';

export async function handleCustomerSignup(req, res) {
  try {
    const { name, email, phoneNumber, password } = req.body ?? {};
    res.status(201).json(await registerCustomer({ name, email, phoneNumber, password }));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function handleCustomerLogin(req, res) {
  try {
    res.json(await loginCustomer(req.body ?? {}));
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
}

export function handleCustomerMe(req, res) {
  const u = req.customer;
  res.json({ id: u._id, name: u.name, email: u.email, role: u.role, phoneNumber: u.phoneNumber });
}