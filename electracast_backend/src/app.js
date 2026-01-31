const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const bodyParser = require("body-parser");
const path = require("path");
require("dotenv").config();

const userRoutes = require("./routes/userRoutes");
const podcastRoutes = require("./routes/podcastRoutes");
const podcaster = require("./routes/podcaster");
const followRoutes = require("./routes/followRoutes");

const { connectDB } = require("./config/db");

const app = express();

// DB
connectDB();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(bodyParser.json());
app.use(morgan("dev"));
app.use("/api/episodes", require("./routes/episodes"));
app.use("/api/posts", require("./routes/posts"));
app.use("/api/podcasts", require("./routes/podcastRoutes"));
app.use("/api/likes", require("./routes/likeRoutes"));
app.use("/api", followRoutes);


app.use("/uploads", express.static(path.join(__dirname, "../uploads")));
app.use("/audiograms", express.static(path.join(__dirname, "../public/audiograms")));

// Health Check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    service: "ElectraCast Backend",
  });
});

// API Routes
app.use("/api/auth", userRoutes);
app.use("/api/podcasts", podcastRoutes);
app.use("/api/podcaster", podcaster)
app.use("/api/podcasters", podcaster); // Alias for plural access
app.use("/api/chat", require("./routes/chatRoutes"));
app.use("/api/community", require("./routes/communityRoutes"));
app.use("/api/comments", require("./routes/comment.js"));
app.use("/api/library", require("./routes/library"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/audiogram", require("./routes/audiogramRoutes"));
app.use("/api/admin", require("./routes/adminStatsRoutes"));





module.exports = app;
