import RSSFeed from '../models/RSSFeed.js';

export const getRSSFeeds = async (req, res) => {
    try {
        const feeds = await RSSFeed.findAll();
        res.json(feeds);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getRSSStats = async (req, res) => {
    try {
        const totalFeeds = await RSSFeed.count();
        const successfulFeeds = await RSSFeed.count({ where: { status: 'Success' } });
        const failedFeeds = await RSSFeed.count({ where: { status: 'Failed' } });

        // Calculate total episodes imported
        const totalEpisodes = await RSSFeed.sum('episodes_count');
        const totalErrors = await RSSFeed.sum('errors_count');

        res.json({
            totalFeeds,
            successfulFeeds,
            totalEpisodes: totalEpisodes || 0,
            totalErrors: totalErrors || 0,
            // Mocking percentage changes for now as we don't have historical data snapshots
            totalFeedsChange: '+1.5%',
            successfulFeedsChange: '+6.5%',
            totalEpisodesChange: '+3.2%',
            totalErrorsChange: '-7.1%'
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
