const Parser = require("rss-parser");
const Podcast = require("../models/Podcast");
const Episode = require("../models/Episode");
const User = require("../models/User");

const parser = new Parser({
  timeout: 15000,
});

/* -------------------------------------------
   🔧 Helpers
-------------------------------------------- */

// Normalize RSS URL to prevent duplicates
function normalizeRssUrl(url) {
  return url.trim().toLowerCase().replace(/\/$/, "").replace(/\?.*$/, "");
}

// Fix malformed image URLs (Buzzsprout issue)
function cleanImageUrl(url) {
  if (!url) return null;
  // Only replace ?.jpg at the end, don't strip other query params as they might be needed (e.g. tokens)
  return url.replace(/\?\.jpg$/, ".jpg");
}

// Normalize duration (itunes:duration formats vary)
function normalizeDuration(duration) {
  if (!duration) return null;
  return duration.toString();
}

/* -------------------------------------------
   📡 Import RSS Controller
-------------------------------------------- */

exports.importRss = async (req, res) => {
  try {
    const userId = req.user.id;
    const { rssUrl } = req.body;

    if (!rssUrl) {
      return res.status(400).json({
        success: false,
        message: "RSS URL is required",
      });
    }

    const normalizedRssUrl = normalizeRssUrl(rssUrl);

    /* ---------- 1️⃣ Parse RSS ---------- */
    let feed;
    try {
      feed = await parser.parseURL(normalizedRssUrl);
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: "Invalid or unreachable RSS feed",
      });
    }

    const items = feed.items || [];

    if (!items.length) {
      return res.status(400).json({
        success: false,
        message: "No episodes found in RSS feed",
      });
    }

    /* ---------- 2️⃣ Prevent Duplicate Import ---------- */
    const existingPodcast = await Podcast.findOne({
      where: {
        userId,
        rssUrl: normalizedRssUrl,
      },
    });

    if (existingPodcast) {
      return res.status(409).json({
        success: false,
        message: "This RSS feed is already imported",
      });
    }

    /* ---------- 3️⃣ Extract Podcast Data ---------- */
    const rawCover =
      feed.itunes?.image || feed.image?.url || feed.image || null;

    const coverImage = cleanImageUrl(rawCover);

    /* ---------- 4️⃣ Create Podcast ---------- */
    const podcast = await Podcast.create({
      userId,
      title: feed.title || "Untitled Podcast",
      description: feed.description || feed.subtitle || "",
      coverImage,
      rssUrl: normalizedRssUrl,
      author: feed.itunes?.author || feed.author || null,
      language: feed.language || "English",
      categories: feed.itunes?.categories || [],
    });

    /* ---------- 5️⃣ Create Episodes ---------- */
    const episodesPayload = items.map((item) => ({
      podcastId: podcast.id,
      title: item.title || "Untitled Episode",
      description: item.contentSnippet || item.content || item.summary || "",
      audioUrl:
        item.enclosure?.url || item.itunes?.episodeUrl || item.link || null,
      pubDate: item.pubDate ? new Date(item.pubDate) : null,
      duration: normalizeDuration(item.itunes?.duration),
      image: cleanImageUrl(item.itunes?.image || item.image || null),
    }));

    await Episode.bulkCreate(episodesPayload);

    /* ---------- 6️⃣ Update User Metadata ---------- */
    await User.update({ metadataCompleted: true }, { where: { id: userId } });

    /* ---------- 7️⃣ Success Response ---------- */
    return res.status(200).json({
      success: true,
      podcast: {
        id: podcast.id,
        title: podcast.title,
        description: podcast.description,
        coverImage: podcast.coverImage,
        author: podcast.author,
        language: podcast.language,
        categories: podcast.categories,
      },
      episodes: episodesPayload,
      total: episodesPayload.length,
    });
  } catch (error) {
    // Handle DB duplicate race condition
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "This RSS feed is already imported",
      });
    }

    console.error("RSS Import Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to import RSS feed",
    });
  }
};
