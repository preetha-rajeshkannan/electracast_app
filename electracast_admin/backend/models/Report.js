import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Report = sequelize.define('Report', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    reportId: {
        type: DataTypes.STRING,
        defaultValue: () => `RPT-${Math.floor(Math.random() * 1000)}` // Simple mock ID generation
    },
    type: {
        type: DataTypes.ENUM('warning', 'error'), // Frontend uses these classes
        defaultValue: 'warning'
    },
    date: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    // Reporter Info
    reporterName: {
        type: DataTypes.STRING
    },
    reporterEmail: {
        type: DataTypes.STRING
    },
    // Target Info
    targetUsername: {
        type: DataTypes.STRING
    },
    targetType: {
        type: DataTypes.STRING
    },
    reason: {
        type: DataTypes.STRING
    },
    details: {
        type: DataTypes.TEXT
    },
    status: {
        type: DataTypes.ENUM('Pending', 'Resolved', 'Dismissed'),
        defaultValue: 'Pending'
    }
}, {
    tableName: 'reports',
    timestamps: true
});

export default Report;
