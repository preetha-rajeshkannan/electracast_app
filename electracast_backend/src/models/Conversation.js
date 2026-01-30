const { DataTypes } = require("sequelize");
const {sequelize} = require("../config/db");

const Conversation = sequelize.define("Conversation", {
  podcasterId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  listenerId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
});

module.exports = Conversation;
