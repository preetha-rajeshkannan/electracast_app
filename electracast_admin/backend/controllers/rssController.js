import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const MAIN_API_URL = process.env.MAIN_BACKEND_URL || 'http://localhost:5000';

/**
 * Get all RSS feeds/podcasts from the main Electracast app
 */
export const getRSSFeeds = async (req, res) => {
    try {
        const response = await axios.get(`${MAIN_API_URL}/api/admin/rss-podcasts`);

        if (response.data.success) {
            // Return data array directly for frontend compatibility
            res.json(response.data.data);
        } else {
            res.json([]);
        }
    } catch (error) {
        console.error("Error fetching RSS feeds from main backend:", error.code || error.message);
        console.error("Full error:", error.response?.data || error.cause || error);
        // Return empty array on error to prevent frontend crash
        res.json([]);
    }
};

/**
 * Get RSS stats from the main Electracast app
 */
export const getRSSStats = async (req, res) => {
    try {
        const response = await axios.get(`${MAIN_API_URL}/api/admin/rss-stats`);

        if (response.data.success) {
            // Forward the stats directly
            res.json({
                totalFeeds: response.data.totalFeeds,
                successfulFeeds: response.data.successfulFeeds,
                totalEpisodes: response.data.totalEpisodes,
                totalErrors: response.data.totalErrors,
                totalFeedsChange: response.data.totalFeedsChange,
                successfulFeedsChange: response.data.successfulFeedsChange,
                totalEpisodesChange: response.data.totalEpisodesChange,
                totalErrorsChange: response.data.totalErrorsChange
            });
        } else {
            res.json({
                totalFeeds: 0,
                successfulFeeds: 0,
                totalEpisodes: 0,
                totalErrors: 0
            });
        }
    } catch (error) {
        console.error("Error fetching RSS stats from main backend:", error.message);
        // Return zeros on error
        res.json({
            totalFeeds: 0,
            successfulFeeds: 0,
            totalEpisodes: 0,
            totalErrors: 0
        });
    }
};
