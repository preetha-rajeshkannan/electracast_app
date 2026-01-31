import Like from '../models/Like.js';
import EpisodeLike from '../models/EpisodeLike.js';
import Bookmark from '../models/Bookmark.js';
import CommunityMessage from '../models/CommunityMessage.js';
import Episode from '../models/Episode.js';
import { Op } from 'sequelize';

export const getStats = async (req, res) => {
    try {
        // Count both podcast likes and episode likes
        const podcastLikes = await Like.count();
        const episodeLikes = await EpisodeLike.count();
        const likes = podcastLikes + episodeLikes;

        const bookmarks = await Bookmark.count();
        const posts = await CommunityMessage.count();
        const episodes = await Episode.count();

        // Calculate a simple engagement score (Likes + Bookmarks) / (Posts || 1) * 10
        // Avoid division by zero
        const engagementRate = posts > 0 ? ((likes + bookmarks) / posts * 10).toFixed(1) : 0;

        // Mock peak activity for now because calculating it from multiple tables is expensive without an event log
        const peakActivity = "9 AM - 11 AM";
        const peakActivityPercent = 75;

        res.json({
            likes: likes.toLocaleString(),
            bookmarks: bookmarks.toLocaleString(),
            posts: posts.toLocaleString(), // Using Community Messages as 'Posts'
            engagement: `${engagementRate}%`,

            // Engagement Section Metrics - mostly mocked for now or simple calcs
            peakActivityHours: peakActivity,
            peakActivityValue: peakActivityPercent,
            mostEngagedCategory: "Technology", // Mock
            mostEngagedCategoryValue: 85,
            avgSessionDuration: "12 Min", // Mock
            avgSessionDurationValue: 60,

            // Mock change percentages for UI
            likesChange: '+0.0%', // difficult to calc change without history
            bookmarksChange: '+0.0%',
            postsChange: '+0.0%',
            engagementChange: '+0.0%'
        });
    } catch (error) {
        console.error("Error fetching content stats:", error);
        res.status(500).json({ message: error.message });
    }
};

export const getActivity = async (req, res) => {
    try {
        // Fetch recent activities from multiple tables
        const [recentPodcastLikes, recentEpisodeLikes, recentBookmarks, recentPosts] = await Promise.all([
            Like.findAll({ limit: 10, order: [['createdAt', 'DESC']] }),
            EpisodeLike.findAll({ limit: 10, order: [['createdAt', 'DESC']] }),
            Bookmark.findAll({ limit: 10, order: [['createdAt', 'DESC']] }),
            CommunityMessage.findAll({ limit: 10, order: [['createdAt', 'DESC']] })
        ]);

        // Normalize and merge
        const activities = [];

        recentPodcastLikes.forEach(item => {
            activities.push({
                id: `like-podcast-${item.id}`,
                userId: item.userId,
                user: `User #${item.userId}`,
                action: 'liked',
                target: `Podcast #${item.podcastId}`,
                type: 'like',
                timestamp: item.createdAt
            });
        });

        recentEpisodeLikes.forEach(item => {
            activities.push({
                id: `like-episode-${item.id}`,
                userId: item.userId,
                user: `User #${item.userId}`,
                action: 'liked',
                target: `Episode #${item.episodeId}`,
                type: 'like',
                timestamp: item.createdAt
            });
        });

        recentBookmarks.forEach(item => {
            activities.push({
                id: `bookmark-${item.id}`,
                userId: item.userId, // Note: Bookmark model needs userId field check
                user: `User #${item.userId}`,
                action: 'bookmarked',
                target: `Episode #${item.episodeId}`,
                type: 'bookmark',
                timestamp: item.createdAt
            });
        });

        recentPosts.forEach(item => {
            activities.push({
                id: `post-${item.id}`,
                userId: item.senderId,
                user: `User #${item.senderId}`,
                action: 'posted in',
                target: `Community #${item.communityId}`,
                type: 'share', // map to 'share' icon for posts
                timestamp: item.createdAt
            });
        });

        // Sort by timestamp descending
        activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        // Take top 20
        const recentActivities = activities.slice(0, 20);

        const formattedActivity = recentActivities.map(a => {
            // Calculate relative time (e.g., "5 Min Ago")
            const diffMs = new Date() - new Date(a.timestamp);
            const diffMins = Math.floor(diffMs / 60000);
            let timeAgo = 'Just now';
            if (diffMins > 0 && diffMins < 60) timeAgo = `${diffMins} Min Ago`;
            else if (diffMins >= 60) {
                const diffHours = Math.floor(diffMins / 60);
                timeAgo = `${diffHours} Hour${diffHours > 1 ? 's' : ''} Ago`;
            }

            return {
                id: a.id,
                user: a.user,
                action: a.action,
                target: a.target,
                type: a.type,
                time: timeAgo
            };
        });

        res.json(formattedActivity);
    } catch (error) {
        console.error("Error fetching activity:", error);
        res.status(500).json({ message: error.message });
    }
};
