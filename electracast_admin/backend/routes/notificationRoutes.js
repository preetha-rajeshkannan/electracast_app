import express from 'express';
import { getNotifications, createNotification, getUnreadCount } from '../controllers/notificationController.js';

const router = express.Router();

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.post('/', createNotification);

export default router;
