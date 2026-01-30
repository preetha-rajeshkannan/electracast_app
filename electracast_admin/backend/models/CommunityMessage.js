import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const CommunityMessage = sequelize.define('CommunityMessage', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    communityId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    senderId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    message: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
}, {
    tableName: 'community_messages',
    timestamps: true,
});

export default CommunityMessage;
