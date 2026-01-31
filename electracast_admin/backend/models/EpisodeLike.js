import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const EpisodeLike = sequelize.define('EpisodeLike', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    episodeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
}, {
    tableName: 'episode_likes',
    timestamps: true,
});

export default EpisodeLike;
