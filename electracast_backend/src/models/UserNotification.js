const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const UserNotification = sequelize.define(
    "UserNotification",
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            }
        },
        title: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        message: {
            type: DataTypes.STRING(500),
            allowNull: false,
        },
        link: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        type: {
            type: DataTypes.ENUM("info", "success", "warning", "error", "message", "comment_like", "new_episode", "recommendation", "system"),
            defaultValue: "info",
        },
        isRead: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        // Source user info for rich notifications
        sourceUserId: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        sourceUserName: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        sourceUserImage: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        // Reference to related entity (conversation, episode, etc.)
        referenceId: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        referenceType: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },
    },
    {
        tableName: "user_notifications",
        timestamps: true,
    }
);

module.exports = UserNotification;

