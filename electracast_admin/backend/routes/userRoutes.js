import express from 'express';
import { getUsers, getUserStats, updateUserStatus, suspendUser, blockUser, activateUser } from '../controllers/userController.js';
import { updateUserStatusByHandle } from '../controllers/actionController.js';

const router = express.Router();

router.get('/stats', getUserStats);
router.get('/', getUsers);
router.patch('/:id/status', updateUserStatus);
router.post('/action-by-handle', updateUserStatusByHandle);

// User moderation routes
router.post('/:id/suspend', suspendUser);
router.post('/:id/block', blockUser);
router.post('/:id/activate', activateUser);

export default router;
