const { EpisodeLike, Bookmark, Follower, Episode, User, Podcast } = require("../models");

exports.getUserLibrary = async (req, res) => {
    try {
        const userId = req.user.id;

        // Fetch Liked Episodes
        const likedEpisodes = await EpisodeLike.findAll({
            where: { userId },
            include: [{
                model: Episode,
                as: 'Episode',
                include: [{ model: Podcast }]
            }]
        });

        // Fetch Bookmarks
        const bookmarks = await Bookmark.findAll({
            where: { userId },
            include: [{
                model: Episode,
                as: 'Episode',
                include: [{ model: Podcast }]
            }]
        });

        // Fetch Following (Podcasters)
        const following = await Follower.findAll({
            where: { followerId: userId },
            include: [{
                model: User,
                as: 'Podcaster',
                attributes: ['id', 'username', 'profileImage', 'logo', 'coverImage']
            }]
        });

        res.json({
            success: true,
            data: {
                likedEpisodes: likedEpisodes.map(item => item.Episode ? item.Episode.get({ plain: true }) : null).filter(Boolean),
                bookmarks: bookmarks.map(item => item.Episode ? item.Episode.get({ plain: true }) : null).filter(Boolean),
                following: following.map(item => item.Podcaster ? item.Podcaster.get({ plain: true }) : null).filter(Boolean)
            }
        });
    } catch (err) {
        console.error("getUserLibrary error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

const ensureEpisodeSync = async (metadata, userId) => {
    if (!metadata || !metadata.id) return null;

    let episode = await Episode.findByPk(metadata.id);
    if (!episode) {
        // Find or create a "System/External" podcast record for THIS user
        // This ensures the userId exists in the users table, satisfying the FK constraint.
        const [externalPodcast] = await Podcast.findOrCreate({
            where: { title: 'External Content', userId: userId },
            defaults: {
                description: 'Episodes from external sources like Podcast Index',
                coverImage: '/uploads/default-podcast.png'
            }
        });

        episode = await Episode.create({
            id: metadata.id,
            podcastId: externalPodcast.id,
            title: metadata.title || 'Untitled External Episode',
            description: metadata.description || 'External content',
            audioUrl: metadata.audioUrl || metadata.audio,
            duration: metadata.duration?.toString() || '0',
            pubDate: new Date()
        });
    }
    return episode;
};

exports.toggleEpisodeLike = async (req, res) => {
    try {
        const userId = req.user.id;
        const { episodeId, metadata } = req.body;

        // Sync episode if it doesn't exist locally
        if (metadata) {
            await ensureEpisodeSync(metadata, userId);
        }

        const existing = await EpisodeLike.findOne({ where: { userId, episodeId } });
        if (existing) {
            await existing.destroy();
            return res.json({ success: true, message: "Episode unliked", isLiked: false });
        } else {
            // Re-verify episode exists after sync to avoid FK error
            const ep = await Episode.findByPk(episodeId);
            if (!ep) {
                return res.status(404).json({ success: false, message: "Episode not found and sync failed" });
            }
            await EpisodeLike.create({ userId, episodeId });
            return res.json({ success: true, message: "Episode liked", isLiked: true });
        }
    } catch (err) {
        console.error("toggleEpisodeLike error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

exports.toggleBookmark = async (req, res) => {
    try {
        const userId = req.user.id;
        const { episodeId, metadata } = req.body;

        // Sync episode if it doesn't exist locally
        if (metadata) {
            await ensureEpisodeSync(metadata, userId);
        }

        const existing = await Bookmark.findOne({ where: { userId, episodeId } });
        if (existing) {
            await existing.destroy();
            return res.json({ success: true, message: "Bookmark removed", isBookmarked: false });
        } else {
            // Re-verify episode exists after sync to avoid FK error
            const ep = await Episode.findByPk(episodeId);
            if (!ep) {
                return res.status(404).json({ success: false, message: "Episode not found and sync failed" });
            }
            await Bookmark.create({ userId, episodeId });
            return res.json({ success: true, message: "Episode bookmarked", isBookmarked: true });
        }
    } catch (err) {
        console.error("toggleBookmark error:", err);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
