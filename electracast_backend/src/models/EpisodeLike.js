const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const EpisodeLike = sequelize.define("EpisodeLike", {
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
    tableName: "episode_likes",
    timestamps: true,
});

module.exports = EpisodeLike;
