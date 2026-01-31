const axios = require('axios');
const Parser = require('rss-parser');

const parser = new Parser({
    customFields: {
        feed: ['itunes:author', 'itunes:image', 'itunes:category'],
        item: ['itunes:duration', 'itunes:image', 'itunes:episode', 'itunes:season']
    }
});

// Helper to extract image from various RSS structures
const extractImage = (item, fallback) => {
    try {
        if (item.itunes?.image) {
            if (typeof item.itunes.image === 'string') return item.itunes.image;
            if (item.itunes.image.href) return item.itunes.image.href;
        }
        if (item.image?.url) return item.image.url;
        if (typeof item.image === 'string') return item.image;
    } catch (e) { }
    return fallback;
};

// Search podcasts by name using iTunes API
const searchPodcasts = async (req, res) => {
    try {
        const { query } = req.body;

        if (!query || !query.trim()) {
            return res.status(400).json({ success: false, message: 'Search query is required' });
        }

        const trimmedQuery = query.trim();

        // Search using iTunes API (free, no auth required)
        const searchResponse = await axios.get('https://itunes.apple.com/search', {
            params: {
                term: trimmedQuery,
                media: 'podcast',
                entity: 'podcast',
                limit: 10
            },
            timeout: 10000
        });

        if (searchResponse.data.resultCount === 0) {
            return res.json({ success: true, results: [], message: 'No podcasts found' });
        }

        const results = searchResponse.data.results
            .filter(podcast => podcast.feedUrl) // Only include podcasts with valid feedUrl
            .map(podcast => ({
                id: podcast.collectionId,
                title: podcast.collectionName,
                author: podcast.artistName,
                coverImage: podcast.artworkUrl600 || podcast.artworkUrl100,
                feedUrl: podcast.feedUrl,
                genres: podcast.genres,
                episodeCount: podcast.trackCount
            }));

        return res.json({ success: true, results });

    } catch (error) {
        console.error('Podcast search error:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to search podcasts'
        });
    }
};

// Parse RSS feed URL and return podcast details + episodes
const parseRssFeed = async (req, res) => {
    try {
        const { feedUrl } = req.body;

        if (!feedUrl || !feedUrl.trim()) {
            return res.status(400).json({ success: false, message: 'Feed URL is required' });
        }

        const feed = await parser.parseURL(feedUrl.trim());

        // Extract podcast cover image
        let podcastCover = null;
        if (feed.itunes?.image) {
            podcastCover = typeof feed.itunes.image === 'string' ? feed.itunes.image : feed.itunes.image.href;
        } else if (feed.image?.url) {
            podcastCover = feed.image.url;
        }

        const podcast = {
            title: feed.title,
            author: feed['itunes:author'] || feed.itunes?.author || feed.creator || 'Unknown',
            description: feed.description,
            coverImage: podcastCover,
            language: feed.language || 'en',
            categories: feed.itunes?.categories || [],
            feedUrl: feedUrl.trim()
        };

        const episodes = feed.items.map((item, index) => {
            // Find audio URL in enclosure or other common fields
            let audioUrl = item.enclosure?.url || item.link || null;

            // If it's not a direct audio file, we'll still link it but it might fail playback
            // (Most podcast feeds use enclosure)

            return {
                id: index, // Use index for numeric compatibility with AudioPlayerContext
                title: item.title,
                description: item.contentSnippet || item.itunes?.summary || item.content || '',
                pubDate: item.pubDate,
                duration: item.itunes?.duration || item.duration || null,
                audioUrl: audioUrl,
                image: extractImage(item, podcastCover),
                episode: item.itunes?.episode || null,
                season: item.itunes?.season || null
            };
        });

        return res.json({
            success: true,
            podcast,
            episodes,
            total: episodes.length
        });

    } catch (error) {
        console.error('RSS parse error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to parse RSS feed. Please check the URL and try again.'
        });
    }
};

// Combined search - accepts either podcast name or RSS URL
const searchOrParse = async (req, res) => {
    try {
        const { query } = req.body;

        if (!query || !query.trim()) {
            return res.status(400).json({ success: false, message: 'Search query is required' });
        }

        const trimmedQuery = query.trim();

        // Check if it's an RSS URL
        const isUrl = trimmedQuery.startsWith('http://') || trimmedQuery.startsWith('https://');

        if (isUrl) {
            // Parse as RSS feed
            req.body.feedUrl = trimmedQuery;
            return parseRssFeed(req, res);
        } else {
            // Search by podcast name
            return searchPodcasts(req, res);
        }

    } catch (error) {
        console.error('Search/Parse error:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to search/parse podcast'
        });
    }
};

module.exports = {
    searchPodcasts,
    parseRssFeed,
    searchOrParse
};
