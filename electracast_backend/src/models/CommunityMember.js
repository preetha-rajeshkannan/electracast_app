const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const CommunityMember = sequelize.define("CommunityMember", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    communityId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
}, {
    tableName: "community_members",
    timestamps: true,
});

module.exports = CommunityMember;
