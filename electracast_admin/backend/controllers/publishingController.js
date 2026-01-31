import axios from 'axios';
import SocialPost from '../models/SocialPost.js';
import { Op } from 'sequelize';

// Module load log - this should appear when server starts
console.log('[PublishingController] Module loaded at:', new Date().toISOString());

/**
 * Get publishing stats - Fetch from GetLate API and count by platform.
 */
export const getStats = async (req, res) => {
    try {
        // Read API key at runtime to ensure dotenv has loaded
        const GETLATE_API_KEY = process.env.GETLATE_API_KEY;
        console.log('[Admin] GETLATE_API_KEY available:', !!GETLATE_API_KEY);

        // Try GetLate API directly
        if (GETLATE_API_KEY) {
            try {
                console.log('[Admin] Fetching stats from GetLate API...');
                const response = await axios.get('https://getlate.dev/api/v1/posts', {
                    headers: { Authorization: `Bearer ${GETLATE_API_KEY}` },
                    timeout: 15000
                });

                // GetLate returns { posts: [...], pagination: {...} }
                const allPosts = response.data?.posts || [];
                console.log(`[Admin] ✅ Fetched ${allPosts.length} posts from GetLate`);

                // Count posts by platform - look at 'platforms' field (can be object or array)
                const platformCounts = {
                    instagram: 0,
                    linkedin: 0,
                    youtube: 0,
                    bluesky: 0,
                    facebook: 0,
                    twitter: 0
                };

                allPosts.forEach(post => {
                    // GetLate uses "platforms" field - can be an object or array
                    const platformsData = post.platforms;

                    // Handle both single object and array formats
                    const platformsList = Array.isArray(platformsData)
                        ? platformsData
                        : (platformsData ? [platformsData] : []);

                    platformsList.forEach(p => {
                        const platform = (p.platform || '').toLowerCase();
                        console.log(`[Admin] Post ${post._id} -> platform: ${platform}`);

                        if (platform.includes('instagram')) platformCounts.instagram++;
                        else if (platform.includes('linkedin')) platformCounts.linkedin++;
                        else if (platform.includes('youtube')) platformCounts.youtube++;
                        else if (platform.includes('bluesky')) platformCounts.bluesky++;
                        else if (platform.includes('facebook')) platformCounts.facebook++;
                        else if (platform.includes('twitter') || platform.includes('x')) platformCounts.twitter++;
                    });
                });

                console.log('[Admin] Final platform counts:', platformCounts);
                return res.json(platformCounts);
            } catch (glErr) {
                console.error('[Admin] GetLate API failed:', glErr.message);
            }
        } else {
            console.warn('[Admin] No GETLATE_API_KEY configured');
        }

        // Fallback to local seed data
        console.log('[Admin] Using local seed data fallback...');
        const instagram = await SocialPost.count({ where: { platform: 'Instagram' } });
        const linkedin = await SocialPost.count({ where: { platform: 'LinkedIn' } });
        const tiktok = await SocialPost.count({ where: { platform: 'Tik Tok' } });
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
        console.error('[Admin] Error in getStats:', error.message);
        res.status(500).json({ message: error.message });
    }
};

/**
 * Get posts list - Fetch from GetLate API.
 */
export const getPosts = async (req, res) => {
    try {
        // Read API key at runtime to ensure dotenv has loaded
        const GETLATE_API_KEY = process.env.GETLATE_API_KEY;
        console.log('[Admin] getPosts - GETLATE_API_KEY available:', !!GETLATE_API_KEY);

        // Try GetLate API directly
        if (GETLATE_API_KEY) {
            try {
                console.log('[Admin] Fetching posts from GetLate API...');
                const response = await axios.get('https://getlate.dev/api/v1/posts', {
                    headers: { Authorization: `Bearer ${GETLATE_API_KEY}` },
                    timeout: 15000
                });

                // GetLate returns { posts: [...], pagination: {...} }
                const allPosts = response.data?.posts || [];
                console.log(`[Admin] ✅ Fetched ${allPosts.length} posts for list`);

                // Format posts for display
                const formattedPosts = allPosts.map(post => {
                    // Get platform from 'platforms' field (can be object or array)
                    const platformsData = post.platforms;
                    const platformsList = Array.isArray(platformsData)
                        ? platformsData
                        : (platformsData ? [platformsData] : []);

                    const primaryPlatform = platformsList.length > 0
                        ? (platformsList[0].platform || 'Unknown')
                        : 'Unknown';

                    // Get status from platforms
                    const primaryStatus = platformsList.length > 0
                        ? (platformsList[0].status || post.status || 'Unknown')
                        : (post.status || 'Unknown');

                    // Get user info
                    const userName = post.userId?.name || post.userId?.email || 'Podcaster';

                    return {
                        id: post._id || post.id,
                        content: post.content || post.title || 'No content',
                        channel: primaryPlatform.charAt(0).toUpperCase() + primaryPlatform.slice(1),
                        status: primaryStatus.charAt(0).toUpperCase() + primaryStatus.slice(1),
                        user: userName,
                        scheduledDate: new Date(post.scheduledFor || post.createdAt).toLocaleString('en-US', {
                            month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: true
                        }),
                        statusDetails: null
                    };
                });

                return res.json(formattedPosts);
            } catch (glErr) {
                console.error('[Admin] GetLate API failed for posts:', glErr.message);
            }
        } else {
            console.warn('[Admin] No GETLATE_API_KEY configured for posts');
        }

        // Fallback to local seed data
        console.log('[Admin] Using local seed data fallback for posts...');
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
        console.error('[Admin] Error in getPosts:', error.message);
        res.status(500).json({ message: error.message });
    }
};
