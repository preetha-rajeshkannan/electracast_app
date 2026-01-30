const express = require("express");
const router = express.Router();
const { createEpisode } = require("../controllers/episodeController");

router.post("/", createEpisode);

module.exports = router;
