const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth.middleware");
const podcastController = require("../controllers/podcastController");
const { importRss } = require("../controllers/RssImportController");
const { getPodcastWithEpisodes } = require("../controllers/PodcasterController");


router.get("/trending", podcastController.getTrendingPodcasts);
router.get("/category/:category", podcastController.getPodcastsByCategory);
router.get("/search", podcastController.searchPodcasts);
router.get("/:id/episodes", podcastController.getPodcastEpisodes);
router.post("/import-rss", auth, importRss);
router.get("/podcast/:id", auth, getPodcastWithEpisodes);



module.exports = router;
