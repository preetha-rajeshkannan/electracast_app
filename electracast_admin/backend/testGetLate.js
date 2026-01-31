// Test script to verify GetLate API parsing logic
import 'dotenv/config';
import axios from 'axios';

const GETLATE_API_KEY = process.env.GETLATE_API_KEY;

console.log('GETLATE_API_KEY loaded:', !!GETLATE_API_KEY);

if (!GETLATE_API_KEY) {
    console.error('ERROR: No GETLATE_API_KEY in environment!');
    console.log('Available env vars:', Object.keys(process.env).filter(k => k.includes('GETLATE') || k.includes('API')));
    process.exit(1);
}

async function testGetLateParsing() {
    try {
        console.log('Fetching posts from GetLate API...');
        const response = await axios.get('https://getlate.dev/api/v1/posts', {
            headers: { Authorization: `Bearer ${GETLATE_API_KEY}` },
            timeout: 15000
        });

        const allPosts = response.data?.posts || [];
        console.log(`✅ Fetched ${allPosts.length} posts from GetLate`);

        // Count posts by platform
        const platformCounts = {
            instagram: 0,
            linkedin: 0,
            tiktok: 0,
            bluesky: 0,
            facebook: 0,
            twitter: 0
        };

        allPosts.forEach((post, index) => {
            const platformsData = post.platforms;
            const platformsList = Array.isArray(platformsData)
                ? platformsData
                : (platformsData ? [platformsData] : []);

            platformsList.forEach(p => {
                const platform = (p.platform || '').toLowerCase();
                console.log(`Post ${index + 1} -> platform: ${platform}, status: ${p.status}`);

                if (platform.includes('instagram')) platformCounts.instagram++;
                else if (platform.includes('linkedin')) platformCounts.linkedin++;
                else if (platform.includes('tiktok')) platformCounts.tiktok++;
                else if (platform.includes('bluesky')) platformCounts.bluesky++;
                else if (platform.includes('facebook')) platformCounts.facebook++;
                else if (platform.includes('twitter') || platform.includes('x')) platformCounts.twitter++;
            });
        });

        console.log('\n=== FINAL PLATFORM COUNTS ===');
        console.log(JSON.stringify(platformCounts, null, 2));

    } catch (error) {
        console.error('Error:', error.message);
    }
}

testGetLateParsing();
