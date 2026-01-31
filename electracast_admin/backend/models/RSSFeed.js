import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const RSSFeed = sequelize.define('RSSFeed', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    url: {
        type: DataTypes.STRING,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('Success', 'Failed', 'Pending'),
        defaultValue: 'Pending'
    },
    lastFetch: {
        type: DataTypes.DATE, // Storing as date, frontend can format
        allowNull: true
    },
    episodes_count: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    errors_count: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    }
}, {
    tableName: 'rss_feeds',
    timestamps: true
});

export default RSSFeed;
