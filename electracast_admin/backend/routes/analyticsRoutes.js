import express from 'express';
import { getOverview, getTopEpisodes } from '../controllers/analyticsController.js';

const router = express.Router();

router.get('/overview', getOverview);
router.get('/episodes', getTopEpisodes);

export default router;
