const { Like, Podcast, User } = require("../models");

/**
 * Toggle like for a podcast
 * POST /api/likes/toggle
 */
exports.toggleLike = async (req, res) => {
    try {
        const userId = req.user.id;
        const { podcastId } = req.body;

        if (!podcastId) {
            return res.status(400).json({ message: "Podcast ID is required" });
        }

        // Check if podcast exists
        const podcast = await Podcast.findByPk(podcastId);
        if (!podcast) {
            return res.status(404).json({ message: "Podcast not found" });
        }

        // Check if already liked
        const existingLike = await Like.findOne({
            where: { userId, podcastId },
        });

        if (existingLike) {
            // Unlike
            await existingLike.destroy();
            return res.status(200).json({ message: "Podcast unliked", liked: false });
        } else {
            // Like
            await Like.create({ userId, podcastId });
            return res.status(201).json({ message: "Podcast liked", liked: true });
        }
    } catch (err) {
        console.error("❌ Toggle like error:", err);
        res.status(500).json({ message: "Internal server error" });
    }
};

/**
 * Get liked podcasts for the current user
 * GET /api/likes/my-likes
 */
exports.getLikedPodcasts = async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await User.findByPk(userId, {
            include: [
                {
                    model: Podcast,
                    as: "LikedPodcasts",
                    through: { attributes: [] }, // Exclude join table attributes
                    include: [
                        {
                            model: User,
                            attributes: ["id", "name", "username", "profileImage"],
                        },
                    ],
                },
            ],
        });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json({
            success: true,
            likedPodcasts: user.LikedPodcasts,
        });
    } catch (err) {
        console.error("❌ Get liked podcasts error:", err);
        res.status(500).json({ message: "Internal server error" });
    }
};
