import express from 'express';
import { getStats, getRecentErrors, getPendingPosts } from '../controllers/dashboardController.js';

const router = express.Router();

router.get('/stats', getStats);
router.get('/errors', getRecentErrors);
router.get('/pending-posts', getPendingPosts);

export default router;
