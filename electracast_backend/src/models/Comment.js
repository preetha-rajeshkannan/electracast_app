// models/Comment.js
const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Comment = sequelize.define("Comment", {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    content: { type: DataTypes.TEXT, allowNull: false },
    likesCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    episodeId: { type: DataTypes.INTEGER, allowNull: false },
});

module.exports = Comment;
