
import express from 'express';
import { Rate } from '../models/Rate.js';

const router = express.Router();

// the tariff is public information; the receipt prints it
router.get('/', async (req, res) => {
  try {
    const rates = await Rate.find({}).sort({ vehicleType: 1 }).lean();
    res.json(
      rates.map((r) => ({
        vehicleType: r.vehicleType,
        firstHourRate: r.firstHourRate,
        additionalHourRate: r.additionalHourRate,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;