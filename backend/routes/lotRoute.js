// routes/lotRoutes.js
import express from 'express';
import { handleGetAreas, handleGetLots, handleGetNearbyLots } from '../controllers/lotController.js';

const router = express.Router();

router.get('/areas', handleGetAreas);
router.get('/lots', handleGetLots);
router.get('/lots/nearby', handleGetNearbyLots);

export default router;