require("dotenv").config();
const { User } = require('../models');
const { connectDB } = require('../config/db');

const checkProfiles = async () => {
    try {
        await connectDB();
        const podcasters = await User.findAll({
            where: { role: 'Podcaster' },
            attributes: ['id', 'username', 'role', 'profileCompleted', 'isVerified']
        });

        console.log(`Podcasters check:`);
        podcasters.forEach(p => {
            console.log(`ID: ${p.id}, Username: ${p.username}, Role: ${p.role}, ProfileCompleted: ${p.profileCompleted}, Verified: ${p.isVerified}`);
        });
    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
};

checkProfiles();
