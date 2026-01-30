import express from 'express';
import { getReports, getReportStats } from '../controllers/reportController.js';

const router = express.Router();

router.get('/', getReports);
router.get('/stats', getReportStats);

export default router;
