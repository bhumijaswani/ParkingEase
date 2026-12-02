import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import mongoose from 'mongoose';
import slotRoutes from './routes/slotRoute.js';
import { releaseExpiredReservations } from './services/bookingService.js';
import { broadcastSlotChange } from './socket.js';
import { initSocket } from './socket.js';

import sessionRoutes from './routes/sessionRoute.js';
import authRoutes from './routes/authRoute.js';
import vehicleOwnerRoutes from './routes/vehicleOwnerRoute.js';
import lotRoutes from './routes/lotRoute.js';
import bookingRoutes from './routes/bookingRoute.js';
import customerAuthRoutes from './routes/customerAuthRoute.js';
import rateRoutes from './routes/rateRoute.js';

// fail fast if the server is mis-configured
for (const key of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

const app = express();

app.set('trust proxy', 1); // Render sits in front: lets rate limiting see each visitor's real IP
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));

const server = http.createServer(app);
initSocket(server);

app.use(express.json());


app.use('/api/auth', authRoutes);
app.use('/api/vehicle-owners', vehicleOwnerRoutes);
app.use('/api/sessions', sessionRoutes);

app.use('/api/slots', slotRoutes);

app.use('/api', lotRoutes);
app.use('/api/bookings', bookingRoutes);

app.use('/api/customer', customerAuthRoutes);

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/rates', rateRoutes);


const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
    setInterval(async () => {
      try {
        const released = await releaseExpiredReservations();
        for (const slot of released) await broadcastSlotChange(slot);
      } catch (err) {
        console.error('expiry job failed:', err.message);
      }
    }, 60 * 1000);
  })
  .catch((err) => {
  console.error('Mongo connection error:', err);
  process.exit(1);
});
