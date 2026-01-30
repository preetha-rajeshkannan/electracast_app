const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Bookmark = sequelize.define("Bookmark", {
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
    tableName: "bookmarks",
    timestamps: true,
});

module.exports = Bookmark;
