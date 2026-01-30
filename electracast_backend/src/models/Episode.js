// models/Episode.js
const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Episode = sequelize.define("Episode", {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },

  podcastId: { type: DataTypes.INTEGER, allowNull: false },

  title: DataTypes.STRING,
  description: DataTypes.TEXT,
  audioUrl: DataTypes.STRING,
  pubDate: DataTypes.DATE,
  duration: DataTypes.STRING,
  views: { type: DataTypes.INTEGER, defaultValue: 0 },
});

module.exports = Episode;
