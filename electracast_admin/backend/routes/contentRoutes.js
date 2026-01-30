import express from 'express';
import { getStats, getActivity } from '../controllers/contentController.js';

const router = express.Router();

router.get('/stats', getStats);
router.get('/activity', getActivity);

export default router;
