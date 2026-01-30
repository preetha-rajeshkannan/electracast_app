require("dotenv").config();
const { User, Podcast } = require('../models');
const { connectDB } = require('../config/db');

const checkAllPodcasters = async () => {
    try {
        await connectDB();
        const podcasters = await User.findAll({
            where: { role: 'Podcaster' }
        });

        console.log(`Found ${podcasters.length} podcasters in total.`);

        for (const p of podcasters) {
            const count = await Podcast.count({ where: { userId: p.id } });
            console.log(`ID: ${p.id}, Username: ${p.username}, Podcasts: ${count}`);
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
};

checkAllPodcasters();
