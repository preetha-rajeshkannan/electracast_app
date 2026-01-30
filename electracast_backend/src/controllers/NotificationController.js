const UserNotification = require("../models/UserNotification");
const { Op } = require("sequelize");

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
