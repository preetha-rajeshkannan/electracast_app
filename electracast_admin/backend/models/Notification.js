import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Notification = sequelize.define('Notification', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    type: {
        type: DataTypes.STRING, // 'push', 'email', 'in-app'
        allowNull: false
    },
    audience: {
        type: DataTypes.STRING, // 'all', 'listeners', etc.
        allowNull: false
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    message: {
        type: DataTypes.STRING,
        allowNull: false
    },
    link: {
        type: DataTypes.STRING,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('Sent', 'Scheduled'),
        defaultValue: 'Sent'
    },
    scheduledTime: {
        type: DataTypes.DATE,
        allowNull: true
    },
    sentCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    openRate: {
        type: DataTypes.FLOAT, // Percentage 0-100
        defaultValue: 0
    },
    clickRate: {
        type: DataTypes.FLOAT, // Percentage 0-100
        defaultValue: 0
    },
    createdAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'admin_notifications',
    timestamps: true
});

export default Notification;
