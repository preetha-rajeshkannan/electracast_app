const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Community = sequelize.define("Community", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false,
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
    coverImage: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    creatorId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
}, {
    tableName: "communities",
    timestamps: true,
});

module.exports = Community;
