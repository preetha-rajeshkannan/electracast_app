const express = require('express');
const router = express.Router();
const { searchPodcasts, parseRssFeed, searchOrParse } = require('../controllers/audiogramController');
const { generateAudiogram } = require('../controllers/renderController');

// Search podcasts by name (iTunes API)
router.post('/search', searchPodcasts);

// Parse RSS feed URL to get podcast + episodes
router.post('/parse-feed', parseRssFeed);

// Combined search - auto-detects if input is URL or search term
router.post('/search-or-parse', searchOrParse);

// Render audiogram video
router.post('/render', generateAudiogram);

module.exports = router;
