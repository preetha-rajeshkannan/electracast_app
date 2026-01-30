const express = require("express");
const router = express.Router();
const { toggleLike, getLikedPodcasts } = require("../controllers/likeController");
const authMiddleware = require("../middlewares/auth.middleware");

// Toggle like for a podcast
router.post("/toggle", authMiddleware, toggleLike);

// Get liked podcasts for the current user
router.get("/my-likes", authMiddleware, getLikedPodcasts);

module.exports = router;
