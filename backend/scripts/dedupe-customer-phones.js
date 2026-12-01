// scripts/dedupe-customer-phones.js
// node scripts/dedupe-customer-phones.js           -> only lists duplicates
// node scripts/dedupe-customer-phones.js --delete  -> keeps the oldest account per phone, deletes the rest
import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from '../models/User.js';

const apply = process.argv.includes('--delete');
await mongoose.connect(process.env.MONGO_URI);

const groups = await User.aggregate([
  { $match: { role: 'customer' } },
  { $sort: { createdAt: 1 } },
  { $group: { _id: '$phoneNumber', ids: { $push: '$_id' }, emails: { $push: '$email' } } },
  { $match: { 'ids.1': { $exists: true } } },
]);

if (groups.length === 0) console.log('No duplicate customer phone numbers.');
for (const g of groups) {
  console.log(`${g._id}: ${g.emails.join(', ')}  (keeping ${g.emails[0]})`);
  if (apply) await User.deleteMany({ _id: { $in: g.ids.slice(1) } });
}

try {
  await User.createIndexes();
  console.log('Phone index is in place.');
} catch (err) {
  console.error('Index not built yet:', err.message);
}
await mongoose.disconnect();