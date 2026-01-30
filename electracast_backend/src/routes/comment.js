const express = require("express");
const router = express.Router();
const {
    addComment,
    getEpisodeComments,
    getPodcasterLatestComments,
} = require("../controllers/CommentController");
const auth = require("../middlewares/auth.middleware");

// Public routes
router.get("/episode/:episodeId", getEpisodeComments);

// Protected routes
router.post("/", auth, addComment);
router.get("/podcaster/latest", auth, getPodcasterLatestComments);

module.exports = router;
