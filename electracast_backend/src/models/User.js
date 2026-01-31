const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    // 🔹 GETLATE INTEGRATION
    getlateProfileId: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
    getlateAccessToken: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    getlateRefreshToken: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    // 🔹 SOCIAL CONNECTIONS (Flexible - supports any platform)
    socialConnections: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
      // Example: { "instagram": "handle", "linkedin": "url", "twitter": "handle", "youtube": "channel" }
    },

    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },

    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },

    role: {
      type: DataTypes.ENUM("Podcaster", "Listener"),
      defaultValue: "Listener",
    },

    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    // 🔹 USER STATUS (for admin moderation)
    status: {
      type: DataTypes.ENUM("active", "suspended", "blocked"),
      defaultValue: "active",
    },
    suspendedUntil: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    // 🔹 ONBOARDING FLAGS
    profileCompleted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    themeCompleted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    metadataCompleted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    onboardingTourCompleted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    verificationCode: DataTypes.STRING,
    verificationExpires: DataTypes.DATE,

    profileImage: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    // 🔹 PODCASTER SETTINGS
    username: DataTypes.STRING,
    bio: DataTypes.STRING(300),
    coverImage: DataTypes.STRING,
    logo: DataTypes.STRING,

    themeColor: DataTypes.STRING,
    roundedCorners: DataTypes.BOOLEAN,
    useGradient: DataTypes.BOOLEAN,

    titleFormat: {
      type: DataTypes.ENUM("uppercase", "lowercase", "titlecase", "none"),
      defaultValue: "titlecase",
    },

    hashtags: {
      type: DataTypes.JSON, // ["#tech", "#education"]
    },

    // 🔹 GETLATE POST TRACKING
    getlatePostIds: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: [],
      // Stores array of GetLate post IDs created by this user
      // Example: ["post_123", "post_456", "post_789"]
    },

    description: {
      type: DataTypes.STRING(300),
    },
  },
  {
    tableName: "users",
    timestamps: true,
  }
);

module.exports = User;
