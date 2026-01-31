import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const SystemLog = sequelize.define('SystemLog', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    description: {
        type: DataTypes.STRING,
        allowNull: true
    },
    type: {
        type: DataTypes.STRING, // e.g., 'Error', 'Warning'
        defaultValue: 'Info'
    },
    source: {
        type: DataTypes.STRING // e.g., 'POST /api/Episodes'
    },
    timestamp: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'system_logs',
    timestamps: true
});

export default SystemLog;
