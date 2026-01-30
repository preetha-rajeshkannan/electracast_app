import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Like = sequelize.define('Like', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    podcastId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
}, {
    tableName: 'likes',
    timestamps: true,
});

export default Like;
