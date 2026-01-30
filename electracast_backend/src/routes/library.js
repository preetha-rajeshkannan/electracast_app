const express = require("express");
const router = express.Router();
const { getUserLibrary, toggleEpisodeLike, toggleBookmark } = require("../controllers/LibraryController");
const authMiddleware = require("../middlewares/auth.middleware");

router.get("/", authMiddleware, getUserLibrary);
router.post("/toggle-like", authMiddleware, toggleEpisodeLike);
router.post("/toggle-bookmark", authMiddleware, toggleBookmark);

module.exports = router;
