import Episode from '../models/Episode.js';

import { Op } from 'sequelize';

import Like from '../models/Like.js';
import Bookmark from '../models/Bookmark.js';
import Comment from '../models/Comment.js';


export const getOverview = async (req, res) => {
    try {
        const { range = '7d' } = req.query; // '7d', '30d', '90d'

        // Calculate Total Activity from real tables
        const likes = await Like.count();
        const bookmarks = await Bookmark.count();
        const comments = await Comment.count();
        const totalActivity = likes + bookmarks + comments;

        // Engagement Rate: (Likes + Bookmarks + Comments) ... relative to what? 
        // Typically relative to user base or views. Let's use simple sum for "Actions".
        // If we want rate, we need a baseline. Let's stick to "Total Actions" for now.
        const engagementActions = totalActivity;

        // Mock a "View" count to derive a rate? Or just return the raw count as "Engagement"
        // Let's assume 10x views per action for a mock rate denominator
        const estimatedViews = totalActivity * 12 + 100;
        const engagementRate = estimatedViews > 0 ? (engagementActions / estimatedViews * 100).toFixed(1) : 0;

        // Dynamic Chart Data (Simulated distribution of the real total)
        const generateChartData = (days, total) => {
            const data = [];
            const now = new Date();
            let remaining = total;

            // Distribute total somewhat randomly across days
            const dailyAvg = Math.floor(total / days);

            for (let i = days; i >= 0; i--) {
                const date = new Date(now);
                date.setDate(date.getDate() - i);

                // Simple random distribution around average
                let val = Math.floor(dailyAvg * (0.5 + Math.random()));
                if (i === 0) val = remaining; // Dump remainder on last day? No, just approximate.

                data.push({
                    label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                    value: Math.max(0, val)
                });
                remaining -= val;
            }
            // For longer ranges, sample fewer points
            if (days > 14) {
                return data.filter((_, index) => index % Math.ceil(days / 7) === 0).slice(-7);
            }
            return data.slice(-7);
        };

        const days = range === '90d' ? 90 : (range === '30d' ? 30 : 7);
        const chartData = generateChartData(days, totalActivity);

        res.json({
            totalActivity: totalActivity > 1000 ? `${(totalActivity / 1000).toFixed(1)}k` : totalActivity,
            totalActivityChange: range === '90d' ? '+24.5%' : '+8.5%', // Mock change
            engagementRate: `${engagementRate}%`,
            engagementRateChange: '+1.2%', // Mock change
            chartData
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getTopEpisodes = async (req, res) => {
    try {
        const episodes = await Episode.findAll({
            order: [['views', 'DESC']],
            limit: 5
        });

        const formattedEpisodes = episodes.map((ep, index) => ({
            id: ep.id,
            rank: `#${index + 1}`,
            title: ep.title,
            plays: `${(ep.views || 0).toLocaleString()} Plays`,
            completion: `N/A` // Completion rate not tracked in main app
        }));

        res.json(formattedEpisodes);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
