import express from 'express';
import { getStats, getPosts } from '../controllers/publishingController.js';

const router = express.Router();

router.get('/stats', getStats);
router.get('/posts', getPosts);

export default router;
