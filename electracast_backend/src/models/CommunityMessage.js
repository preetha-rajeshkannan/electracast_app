const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const CommunityMessage = sequelize.define("CommunityMessage", {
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
    tableName: "community_messages",
    timestamps: true,
});

module.exports = CommunityMessage;
