const UserNotification = require("../models/UserNotification");
const { Op } = require("sequelize");

/**
 * Helper function to create a notification (used by other controllers)
 * @param {Object} data - Notification data
 * @param {number} data.userId - Recipient user ID
 * @param {string} data.type - Notification type (message, comment_like, new_episode, recommendation)
 * @param {string} data.title - Notification title
 * @param {string} data.message - Notification message
 * @param {number} [data.sourceUserId] - ID of the user who triggered the notification
 * @param {string} [data.sourceUserName] - Name of the source user
 * @param {string} [data.sourceUserImage] - Image URL of the source user
 * @param {number} [data.referenceId] - ID of the related entity (conversation, episode, etc.)
 * @param {string} [data.referenceType] - Type of the related entity
 */
exports.createNotification = async (data) => {
    try {
        const notification = await UserNotification.create({
            userId: data.userId,
            type: data.type || "info",
            title: data.title,
            message: data.message,
            sourceUserId: data.sourceUserId || null,
            sourceUserName: data.sourceUserName || null,
            sourceUserImage: data.sourceUserImage || null,
            referenceId: data.referenceId || null,
            referenceType: data.referenceType || null,
            isRead: false,
        });
        return notification;
    } catch (error) {
        console.error("Failed to create notification:", error);
        return null;
    }
};

// Get all notifications for a user
exports.getUserNotifications = async (req, res) => {
    try {
        const userId = req.params.userId;

        const notifications = await UserNotification.findAll({
            where: { userId },
            order: [["createdAt", "DESC"]],
            limit: 50, // Limit to last 50 notifications
        });

        const unreadCount = await UserNotification.count({
            where: { userId, isRead: false },
        });

        res.json({
            success: true,
            notifications,
            unreadCount,
        });
    } catch (error) {
        console.error("Get notifications error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Mark notification as read
exports.markAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;

        const notification = await UserNotification.findByPk(notificationId);

        if (!notification) {
            return res.status(404).json({ success: false, message: "Notification not found" });
        }

        notification.isRead = true;
        await notification.save();

        res.json({ success: true, message: "Notification marked as read" });
    } catch (error) {
        console.error("Mark as read error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Mark all notifications as read for a user
exports.markAllAsRead = async (req, res) => {
    try {
        const userId = req.params.userId;

        await UserNotification.update(
            { isRead: true },
            { where: { userId, isRead: false } }
        );

        res.json({ success: true, message: "All notifications marked as read" });
    } catch (error) {
        console.error("Mark all as read error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get unread count
exports.getUnreadCount = async (req, res) => {
    try {
        const userId = req.params.userId;

        const count = await UserNotification.count({
            where: { userId, isRead: false },
        });

        res.json({ success: true, unreadCount: count });
    } catch (error) {
        console.error("Get unread count error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// ---- AUTH-BASED ROUTES (using JWT token for userId) ----

// Get notifications for authenticated user
exports.getMyNotifications = async (req, res) => {
    try {
        const userId = req.user.id;

        const notifications = await UserNotification.findAll({
            where: { userId },
            order: [["createdAt", "DESC"]],
            limit: 50,
        });

        // Group notifications by time period
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

        const grouped = {
            today: [],
            thisWeek: [],
            earlier: [],
        };

        notifications.forEach((n) => {
            const createdAt = new Date(n.createdAt);
            if (createdAt >= today) {
                grouped.today.push(n);
            } else if (createdAt >= weekAgo) {
                grouped.thisWeek.push(n);
            } else {
                grouped.earlier.push(n);
            }
        });

        const unreadCount = await UserNotification.count({
            where: { userId, isRead: false },
        });

        res.json({
            success: true,
            data: {
                notifications: grouped,
            },
            unreadCount,
        });
    } catch (error) {
        console.error("Get my notifications error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get unread count for authenticated user
exports.getMyUnreadCount = async (req, res) => {
    try {
        const userId = req.user.id;

        const count = await UserNotification.count({
            where: { userId, isRead: false },
        });

        res.json({ success: true, unreadCount: count });
    } catch (error) {
        console.error("Get my unread count error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};
