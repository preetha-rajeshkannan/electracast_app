import SocialPost from '../models/SocialPost.js';
import User from '../models/User.js';
import SystemLog from '../models/SystemLog.js';

export const getStats = async (req, res) => {
    try {
        const podcastersCount = await User.count({ where: { role: 'Podcaster' } });
        const listenersCount = await User.count({ where: { role: 'Listener' } });
        const activeUsersCount = await User.count({ where: { isVerified: true } });
        const activityCount = await SystemLog.count();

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
