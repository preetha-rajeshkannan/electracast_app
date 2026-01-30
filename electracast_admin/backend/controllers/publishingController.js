import SocialPost from '../models/SocialPost.js';
import { Op } from 'sequelize';

export const getStats = async (req, res) => {
    try {
        const instagram = await SocialPost.count({ where: { platform: 'Instagram' } });
        const linkedin = await SocialPost.count({ where: { platform: 'LinkedIn' } });
        const tiktok = await SocialPost.count({ where: { platform: 'Tik Tok' } }); // Note: Frontend uses "Tik Tok"
        const bluesky = await SocialPost.count({ where: { platform: 'Bluesky' } });
        const facebook = await SocialPost.count({ where: { platform: 'Facebook' } });
        const twitter = await SocialPost.count({ where: { platform: 'X (Twitter)' } });

        res.json({
            instagram,
            linkedin,
            tiktok,
            bluesky,
            facebook,
            twitter
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getPosts = async (req, res) => {
    try {
        const posts = await SocialPost.findAll({
            order: [['scheduledDate', 'DESC']]
        });

        const formattedPosts = posts.map(p => ({
            id: p.id,
            content: p.content,
            channel: p.platform,
            status: p.status,
            user: p.user,
            scheduledDate: new Date(p.scheduledDate).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: true }),
            statusDetails: p.statusDetails
        }));

        res.json(formattedPosts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
