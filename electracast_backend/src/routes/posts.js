const express = require("express");
const router = express.Router();
const { getNewPosts } = require("../controllers/podcastController");

router.get("/new", getNewPosts);

module.exports = router;
