// services/authService.js
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { User } from '../models/User.js';
import { Lot } from '../models/Lot.js';

const TOKEN_EXPIRY = '8h';

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_EXPIRY,
  });
}

function publicUser(user) {
  let lot = null;
  if (user.lot && user.lot.name) {
    lot = { id: user.lot._id, name: user.lot.name, area: user.lot.area };
  } else if (user.lot) {
    lot = { id: user.lot };
  }
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phoneNumber: user.phoneNumber ?? null,
    lot,
  };
}
// not exposed as a route anymore: the seed script uses it to create the first admin
export async function registerAdmin({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) throw new Error('An account with this email already exists');
  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await User.create({ name, email, passwordHash, role: 'admin' });
  return publicUser(admin);
}

// only an admin can call this (see authRoutes)
export async function registerStaff({ name, email, password, lotId }) {
  if (!name || !email || !password || !lotId) {
    throw new Error('name, email, password and lotId are required');
  }
  const lot = await Lot.findById(String(lotId));
  if (!lot) throw new Error('Lot not found');
  if (await User.findOne({ email: String(email).toLowerCase() })) {
    throw new Error('An account with this email already exists');
  }
  const passwordHash = await bcrypt.hash(String(password), 10);
  const staff = await User.create({ name, email, passwordHash, role: 'staff', lot: lot._id });
  await staff.populate('lot', 'name area');
  return publicUser(staff);
}

async function loginWithRole(role, { email, password }) {
  const user = await User.findOne({
    email: String(email ?? '').trim().toLowerCase(), // String() so an object can't become a Mongo operator
    role,
  }).populate('lot', 'name area');

  const ok = user && (await bcrypt.compare(String(password ?? ''), user.passwordHash));
  if (!ok) throw new Error('Invalid email or password');

  return { token: signToken(user), user: publicUser(user) };
}

export const loginAdmin = (creds) => loginWithRole('admin', creds);
export const loginStaff = (creds) => loginWithRole('staff', creds);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^[A-Za-z\s]{2,50}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

function validatePassword(password) {
  const p = String(password ?? '');
  if (p.length < 8) throw new Error('Password must be at least 8 characters');
  // bcrypt silently ignores everything past 72 bytes
  if (Buffer.byteLength(p, 'utf8') > 72) throw new Error('Password is too long (max 72 characters)');
  return p;
}

export async function registerCustomer({ name, email, phoneNumber, password }) {
  const cleanName = String(name ?? '').trim();
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const cleanPhone = String(phoneNumber ?? '').trim();

  if (!NAME_REGEX.test(cleanName)) throw new Error('Name should only contain letters and spaces');
  if (cleanEmail.length > 254 || !EMAIL_REGEX.test(cleanEmail)) throw new Error('Enter a valid email address');
  if (!PHONE_REGEX.test(cleanPhone)) throw new Error('Enter a valid 10-digit mobile number');
  const pass = validatePassword(password);

  if (await User.findOne({ email: cleanEmail })) {
    throw new Error('An account with this email already exists');
  }
  if (await User.findOne({ role: 'customer', phoneNumber: cleanPhone })) {
    throw new Error('An account with this phone number already exists');
  }

  const passwordHash = await bcrypt.hash(pass, 10);
  try {
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      phoneNumber: cleanPhone,
      passwordHash,
      role: 'customer',
    });
    return { token: signToken(user), user: publicUser(user) }; // signed in straight after signup
  }catch (err) {
    if (err.code === 11000) {
      throw new Error(
        err.keyPattern?.phoneNumber
          ? 'An account with this phone number already exists'
          : 'An account with this email already exists'
      );
    }
    throw err;
  }
}

export const loginCustomer = (creds) => loginWithRole('customer', creds);