const { Episode } = require("../models");

exports.createEpisode = async (req, res) => {
  try {
    const { podcastId, title, description, audioUrl, duration, scheduledAt } =
      req.body;

    const episode = await Episode.create({
      podcastId,
      title,
      description,
      audioUrl,
      duration,
      pubDate: scheduledAt || new Date(), // 👈 publish now if not scheduled
    });

    res.status(201).json(episode);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create episode" });
  }
};
