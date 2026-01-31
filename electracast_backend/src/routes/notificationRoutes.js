const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const authMiddleware = require("../middlewares/auth.middleware");

// Auth-based routes (for mobile app - uses JWT token)
router.get("/", authMiddleware, notificationController.getMyNotifications);
router.get("/unread-count", authMiddleware, notificationController.getMyUnreadCount);

// Legacy routes with userId in URL (kept for backwards compatibility)
router.get("/user/:userId", notificationController.getUserNotifications);
router.get("/user/:userId/unread-count", notificationController.getUnreadCount);

// Mark notification as read
router.put("/:notificationId/read", authMiddleware, notificationController.markAsRead);

// Mark all as read
router.put("/user/:userId/read-all", notificationController.markAllAsRead);

module.exports = router;
