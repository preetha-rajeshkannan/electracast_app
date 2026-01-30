require("dotenv").config();
const { sequelize, connectDB } = require('../config/db');
const { User, Podcast, Episode } = require('../models');

const checkData = async () => {
    try {
        await connectDB();

        // 1. Check if user 10 exists
        const user = await User.findByPk(10);
        console.log('User 10:', user ? user.username : 'NOT FOUND');

        if (!user) {
            console.log('Aborting: User 10 not found');
            process.exit(0);
        }

        // 2. Check direct count of podcasts
        const podcastCount = await Podcast.count({ where: { userId: 10 } });
        console.log('Podcast Count for User 10:', podcastCount);

        // 3. Find one to see structure
        if (podcastCount > 0) {
            const podcast = await Podcast.findOne({ where: { userId: 10 } });
            console.log('Sample Podcast:', JSON.stringify(podcast.toJSON(), null, 2));
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        // await sequelize.close(); // Keep getting connection closed errors if I close explicitly sometimes in these one-off scripts if async isn't handled perfectly, but good practice.
        process.exit(0);
    }
};

checkData();
