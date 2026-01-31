// models/Podcast.js
const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Podcast = sequelize.define("Podcast", {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },

  userId: { type: DataTypes.INTEGER, allowNull: false },

  title: DataTypes.STRING,
  description: DataTypes.TEXT,
  coverImage: DataTypes.STRING,
  rssUrl: DataTypes.STRING,
  isExternal: { type: DataTypes.BOOLEAN, defaultValue: false }, // Flag for external podcasts
});

module.exports = Podcast;
