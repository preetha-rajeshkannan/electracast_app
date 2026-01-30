import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Bookmark = sequelize.define('Bookmark', {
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
    tableName: 'bookmarks',
    timestamps: true,
});

export default Bookmark;
