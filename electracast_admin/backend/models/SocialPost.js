import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const SocialPost = sequelize.define('SocialPost', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    content: {
        type: DataTypes.STRING,
        allowNull: false
    },
    platform: {
        type: DataTypes.STRING,
        allowNull: false
    },
    scheduledDate: {
        type: DataTypes.DATE,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('Pending', 'Published', 'Failed'),
        defaultValue: 'Pending'
    },
    user: {
        type: DataTypes.STRING,
        allowNull: false
    },
    statusDetails: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    tableName: 'social_posts',
    timestamps: true
});

export default SocialPost;
