import express from 'express';
import { getRSSFeeds, getRSSStats } from '../controllers/rssController.js';

const router = express.Router();

router.get('/', getRSSFeeds);
router.get('/stats', getRSSStats);

export default router;
