const axios = require("axios");
const User = require("../models/User");
const Podcast = require("../models/Podcast");
const Episode = require("../models/Episode");
const { Sequelize } = require("sequelize");
/**
 * Get all publishing statistics aggregated by platform.
 * This is used by the Admin Dashboard to display real publishing data.
 */
exports.getPublishingStats = async (req, res) => {
    try {
        const apiKey = process.env.GETLATE_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                success: false,
                message: "GetLate API key not configured"
            });
        }

        // Fetch all posts from GetLate
        const postsResponse = await axios.get(
            "https://getlate.dev/api/v1/posts",
            { headers: { Authorization: `Bearer ${apiKey}` } }
        );

        const allPosts = Array.isArray(postsResponse.data)
            ? postsResponse.data
            : (postsResponse.data.posts || postsResponse.data.data || []);

        console.log(`[Admin Stats] Total posts fetched from GetLate: ${allPosts.length}`);

        // Group posts by platform
        const platformCounts = {
            instagram: 0,
            linkedin: 0,
            tiktok: 0,
            bluesky: 0,
            facebook: 0,
            twitter: 0
        };

        allPosts.forEach(post => {
            // Posts can have multiple accounts they were published to
            const accounts = post.accounts || [];
            accounts.forEach(acc => {
                const platform = (acc.platform || acc.type || '').toLowerCase();
                if (platform.includes('instagram')) platformCounts.instagram++;
                else if (platform.includes('linkedin')) platformCounts.linkedin++;
                else if (platform.includes('tiktok') || platform.includes('tik tok')) platformCounts.tiktok++;
                else if (platform.includes('bluesky')) platformCounts.bluesky++;
                else if (platform.includes('facebook')) platformCounts.facebook++;
                else if (platform.includes('twitter') || platform.includes('x')) platformCounts.twitter++;
            });
        });

        res.json({
            success: true,
            data: platformCounts,
            totalPosts: allPosts.length
        });
    } catch (err) {
        console.error("[Admin Stats] Error fetching publishing stats:", err.response?.data || err.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch publishing stats",
            error: err.message
        });
    }
};

/**
 * Get all published posts with user and platform details.
 * Used by the Admin Dashboard to display the posts list.
 */
exports.getAllPosts = async (req, res) => {
    try {
        const apiKey = process.env.GETLATE_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                success: false,
                message: "GetLate API key not configured"
            });
        }

        // Fetch all posts from GetLate
        const postsResponse = await axios.get(
            "https://getlate.dev/api/v1/posts",
            { headers: { Authorization: `Bearer ${apiKey}` } }
        );

        const allPosts = Array.isArray(postsResponse.data)
            ? postsResponse.data
            : (postsResponse.data.posts || postsResponse.data.data || []);

        console.log(`[Admin Stats] Fetched ${allPosts.length} posts for admin list`);

        // Get all users with GetLate post IDs to map posts to users
        const users = await User.findAll({
            attributes: ['id', 'name', 'username', 'email', 'getlatePostIds']
        });

        // Create a map of post ID to user
        const postToUserMap = {};
        users.forEach(user => {
            const postIds = user.getlatePostIds || [];
            postIds.forEach(postId => {
                postToUserMap[postId] = {
                    id: user.id,
                    name: user.name || user.username || user.email
                };
            });
        });

        // Format posts for admin display
        const formattedPosts = allPosts.map(post => {
            const postId = post.id || post._id || post.postId;
            const user = postToUserMap[postId] || { name: 'Unknown User' };

            // Get the primary platform from accounts
            const accounts = post.accounts || [];
            const primaryPlatform = accounts.length > 0
                ? (accounts[0].platform || accounts[0].type || 'Unknown')
                : 'Unknown';

            return {
                id: postId,
                content: post.text || post.content || post.caption || 'No content',
                channel: primaryPlatform,
                status: post.status || 'Published',
                user: user.name,
                scheduledDate: post.scheduledAt || post.publishedAt || post.createdAt || new Date().toISOString(),
                statusDetails: post.error || null
            };
        });

        res.json({
            success: true,
            data: formattedPosts,
            total: formattedPosts.length
        });
    } catch (err) {
        console.error("[Admin Stats] Error fetching all posts:", err.response?.data || err.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch posts",
            error: err.message
        });
    }
};

/**
 * Get RSS import statistics from the main app.
 * Returns total podcasts, episodes, and status breakdown.
 */
exports.getRssStats = async (req, res) => {
    try {
        // Count total podcasts
        const totalPodcasts = await Podcast.count();

        // Count total episodes
        const totalEpisodes = await Episode.count();

        // Get podcasts with episode counts to determine success/failed
        const podcastsWithEpisodes = await Podcast.findAll({
            attributes: [
                'id',
                [Sequelize.fn('COUNT', Sequelize.col('Episodes.id')), 'episodeCount']
            ],
            include: [{
                model: Episode,
                attributes: [],
                required: false
            }],
            group: ['Podcast.id'],
            raw: true
        });

        // Podcasts with at least 1 episode = success, else failed
        let successfulFeeds = 0;
        let failedFeeds = 0;

        podcastsWithEpisodes.forEach(p => {
            if (parseInt(p.episodeCount) > 0) {
                successfulFeeds++;
            } else {
                failedFeeds++;
            }
        });

        res.json({
            success: true,
            totalFeeds: totalPodcasts,
            successfulFeeds,
            failedFeeds,
            totalEpisodes,
            totalErrors: failedFeeds,
            totalFeedsChange: '+0%',
            successfulFeedsChange: '+0%',
            totalEpisodesChange: '+0%',
            totalErrorsChange: '+0%'
        });
    } catch (err) {
        console.error("[Admin Stats] Error fetching RSS stats:", err.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch RSS stats",
            error: err.message
        });
    }
};

/**
 * Get all podcasts with their details for admin RSS monitoring.
 */
exports.getRssPodcasts = async (req, res) => {
    try {
        // Get all podcasts with their episode counts and owner info
        const podcasts = await Podcast.findAll({
            include: [{
                model: User,
                attributes: ['id', 'name', 'username', 'email'],
                required: false
            }],
            order: [['createdAt', 'DESC']]
        });

        // Get episode counts for each podcast
        const podcastIds = podcasts.map(p => p.id);
        const episodeCounts = await Episode.findAll({
            attributes: [
                'podcastId',
                [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
            ],
            where: { podcastId: podcastIds },
            group: ['podcastId'],
            raw: true
        });

        // Create a map of podcastId -> episodeCount
        const countMap = {};
        episodeCounts.forEach(ec => {
            countMap[ec.podcastId] = parseInt(ec.count);
        });

        // Format podcasts for admin display
        const formattedPodcasts = podcasts.map(podcast => {
            const episodeCount = countMap[podcast.id] || 0;
            const owner = podcast.User;

            return {
                id: podcast.id,
                name: podcast.title || 'Untitled Podcast',
                url: podcast.rssUrl || '',
                status: episodeCount > 0 ? 'Success' : 'Failed',
                lastFetch: podcast.updatedAt || podcast.createdAt,
                episodes_count: episodeCount,
                errors_count: episodeCount === 0 ? 1 : 0,
                coverImage: podcast.coverImage,
                owner: owner ? (owner.name || owner.username || owner.email) : 'Unknown'
            };
        });

        res.json({
            success: true,
            data: formattedPodcasts,
            total: formattedPodcasts.length
        });
    } catch (err) {
        console.error("[Admin Stats] Error fetching RSS podcasts:", err.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch podcasts",
            error: err.message
        });
    }
};
