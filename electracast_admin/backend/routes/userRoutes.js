import express from 'express';
import { getUsers, getUserStats, updateUserStatus } from '../controllers/userController.js';
import { updateUserStatusByHandle } from '../controllers/actionController.js';

const router = express.Router();

router.get('/stats', getUserStats);
router.get('/', getUsers);
router.patch('/:id/status', updateUserStatus);
router.post('/action-by-handle', updateUserStatusByHandle);

export default router;

