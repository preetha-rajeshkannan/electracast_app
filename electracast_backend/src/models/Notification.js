const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Notification = sequelize.define("Notification", {
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        comment: "Target user receiving the notification",
    },
    type: {
        type: DataTypes.ENUM("message", "comment_like", "new_episode", "recommendation"),
        allowNull: false,
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
    sourceUserId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: "User who triggered the notification",
    },
    sourceUserName: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "Cached sender username for display",
    },
    sourceUserImage: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "Cached sender profile image URL",
    },
    referenceId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: "Related entity ID (episodeId, commentId, messageId)",
    },
    referenceType: {
        type: DataTypes.ENUM("episode", "comment", "message", "podcast"),
        allowNull: true,
    },
    isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
    },
});

module.exports = Notification;
