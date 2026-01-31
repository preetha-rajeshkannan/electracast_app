const podcastService = require("../services/podcastService");
const { Podcast, Episode, User, Like } = require("../models");
const { Op } = require("sequelize");

exports.getTrendingPodcasts = async (req, res) => {
  try {
    const podcasts = await podcastService.getTrendingPodcasts();
    res.status(200).json(podcasts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getPodcastsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    if (!category) {
      return res.status(400).json({ error: "Category is required" });
    }
    const podcasts = await podcastService.getPodcastsByCategory(category);
    res.status(200).json({ success: true, podcasts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.searchPodcasts = async (req, res) => {
  try {
    const { q } = req.query;
    const podcasts = await podcastService.searchPodcasts(q);
    res.status(200).json(podcasts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getPodcastEpisodes = async (req, res) => {
  try {
    const episodes = await podcastService.getEpisodesByPodcast(req.params.id);
    res.status(200).json(episodes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getNewPosts = async (req, res) => {
  try {
    const podcasts = await Podcast.findAll({
      where: {
        userId: { [Op.gt]: 0 }, // Only local podcasts created by real users
        [Op.or]: [
          { isExternal: false },
          { isExternal: null }
        ] // Exclude external podcasts
      },
      include: [
        {
          model: Episode,
          attributes: ["id", "title", "audioUrl", "duration", "pubDate"],
          where: {
            pubDate: { [Op.lte]: new Date() },
            audioUrl: { [Op.ne]: null },
          },
          required: true,
          limit: 1,
          order: [["pubDate", "DESC"]],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: 20,
    });

    const podcastsWithLikes = await Promise.all(
      podcasts.map(async (p) => {
        const likesCount = await Like.count({ where: { podcastId: p.id } });
        return {
          podcastId: p.id,
          title: p.title,
          coverImage: p.coverImage,
          latestEpisode: p.Episodes[0],
          likesCount: likesCount,
        };
      })
    );

    res.json(podcastsWithLikes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load new podcasts" });
  }
};



exports.getPodcastEpisodes = async (req, res) => {
  try {
    const podcastId = req.params.id;

    // 1️⃣ Ensure podcast exists
    const podcast = await Podcast.findByPk(podcastId, {
      include: [
        {
          model: User,
          attributes: ["username"],
        },
      ],
    });

    if (!podcast) {
      return res.status(404).json({ error: "Podcast not found" });
    }

    // 2️⃣ Fetch episodes WITHOUT include (simpler & safer)
    const episodes = await Episode.findAll({
      where: {
        podcastId,
        pubDate: { [Op.lte]: new Date() },
        audioUrl: { [Op.ne]: null },
      },
      order: [["pubDate", "DESC"]],
    });

    // 3️⃣ Shape response manually (NO Sequelize magic)
    const response = episodes.map((e) => ({
      id: e.id,
      title: e.title,
      description: e.description,
      audioUrl: e.audioUrl,
      duration: e.duration,
      pubDate: e.pubDate,
      podcastName: podcast.title,
      image: podcast.coverImage,
      podcasterName: podcast.User.username,
      podcasterId: podcast.userId,
    }));

    res.status(200).json(response);
  } catch (err) {
    console.error("getPodcastEpisodes ERROR:", err);
    res.status(500).json({ error: "Failed to load podcast episodes" });
  }
};