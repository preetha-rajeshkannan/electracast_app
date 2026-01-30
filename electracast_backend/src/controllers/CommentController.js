const { Comment, User, Episode, Podcast } = require("../models");

exports.addComment = async (req, res) => {
    try {
        const { content, episodeId } = req.body;
        const userId = req.user.id;

        if (!content || !episodeId) {
            return res.status(400).json({ message: "Content and episodeId are required" });
        }

        const comment = await Comment.create({
            content,
            episodeId,
            userId,
        });

        const user = await User.findByPk(userId, {
            attributes: ["username", "profileImage"]
        });

        res.status(201).json({
            success: true,
            data: {
                ...comment.toJSON(),
                User: user
            },
        });
    } catch (err) {
        console.error("addComment error:", err);
        res.status(500).json({ message: "Failed to add comment" });
    }
};

exports.getEpisodeComments = async (req, res) => {
    try {
        const { episodeId } = req.params;

        const comments = await Comment.findAll({
            where: { episodeId },
            include: [
                {
                    model: User,
                    as: "User",
                    attributes: ["username", "profileImage"],
                },
            ],
            order: [["createdAt", "DESC"]],
        });

        res.json({
            success: true,
            data: comments,
        });
    } catch (err) {
        console.error("getEpisodeComments error:", err);
        res.status(500).json({ message: "Failed to fetch comments" });
    }
};

exports.getPodcasterLatestComments = async (req, res) => {
    try {
        const userId = req.user.id;

        const comments = await Comment.findAll({
            include: [
                {
                    model: Episode,
                    as: "Episode",
                    include: [
                        {
                            model: Podcast,
                            where: { userId },
                            attributes: ["title", "id"],
                        },
                    ],
                    attributes: ["title", "id"],
                    required: true,
                },
                {
                    model: User,
                    as: "User",
                    attributes: ["username", "profileImage"],
                },
            ],
            order: [["createdAt", "DESC"]],
            limit: 5,
        });

        res.json({
            success: true,
            data: comments,
        });
    } catch (err) {
        console.error("getPodcasterLatestComments error:", err);
        res.status(500).json({ message: "Failed to fetch latest comments" });
    }
};
