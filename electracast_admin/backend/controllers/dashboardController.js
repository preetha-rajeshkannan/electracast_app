import SocialPost from '../models/SocialPost.js';
import User from '../models/User.js';
import SystemLog from '../models/SystemLog.js';
import Like from '../models/Like.js';
import EpisodeLike from '../models/EpisodeLike.js';
import Bookmark from '../models/Bookmark.js';
import Comment from '../models/Comment.js';

export const getStats = async (req, res) => {
    try {
        const podcastersCount = await User.count({ where: { role: 'Podcaster' } });
        const listenersCount = await User.count({ where: { role: 'Listener' } });
        const activeUsersCount = await User.count({ where: { isVerified: true } });

        // Calculate Total Activity from likes + bookmarks + comments (same as Content page)
        const podcastLikes = await Like.count();
        const episodeLikes = await EpisodeLike.count();
        const bookmarks = await Bookmark.count();
        const comments = await Comment.count();
        const activityCount = podcastLikes + episodeLikes + bookmarks + comments;

        res.json({
            podcasters: podcastersCount,
            listeners: listenersCount,
            activeUsers: activeUsersCount,
            activity: activityCount
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getRecentErrors = async (req, res) => {
    try {
        const errors = await SystemLog.findAll({
            where: { type: 'Error' },
            limit: 5,
            order: [['timestamp', 'DESC']]
        });
        res.json(errors);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getPendingPosts = async (req, res) => {
    try {
        const posts = await SocialPost.findAll({
            where: { status: 'Pending' },
            limit: 5,
            order: [['scheduledDate', 'ASC']]
        });

        // Map to match dashboard expectation if needed, or update frontend?
        // Dashboard expects: title, platform, scheduledDate
        // SocialPost has: content (was title), platform, scheduledDate

        const formattedPosts = posts.map(p => ({
            id: p.id,
            title: p.content, // Map content back to title for Dashboard compatibility
            platform: p.platform,
            scheduledDate: p.scheduledDate
        }));

        res.json(formattedPosts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
