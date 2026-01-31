const express = require("express");
const router = express.Router();
const { getPublishingStats, getAllPosts, getRssStats, getRssPodcasts } = require("../controllers/adminStatsController");

// Admin endpoints for publishing stats
// Note: In production, add admin authentication middleware here
router.get("/publishing-stats", getPublishingStats);
router.get("/publishing-posts", getAllPosts);

// Admin endpoints for RSS monitoring
router.get("/rss-stats", getRssStats);
router.get("/rss-podcasts", getRssPodcasts);

module.exports = router;
