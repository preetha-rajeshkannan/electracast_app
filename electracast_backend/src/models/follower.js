const { DataTypes } = require("sequelize");
const {sequelize} = require("../config/db");

const Follower = sequelize.define("Follower", {
  followerId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  podcasterId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
});

module.exports = Follower;
