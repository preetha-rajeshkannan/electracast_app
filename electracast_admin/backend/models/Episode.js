import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Episode = sequelize.define('Episode', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },

    podcastId: { type: DataTypes.INTEGER, allowNull: false },

    title: DataTypes.STRING,
    description: DataTypes.TEXT,
    audioUrl: DataTypes.STRING,
    pubDate: DataTypes.DATE,
    duration: DataTypes.STRING,
    views: { type: DataTypes.INTEGER, defaultValue: 0 },
}, {
    tableName: 'episodes',
    timestamps: true
});

export default Episode;
