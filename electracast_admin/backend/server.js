import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import sequelize from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import userRoutes from './routes/userRoutes.js';
import rssRoutes from './routes/rssRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import publishingRoutes from './routes/publishingRoutes.js';
import contentRoutes from './routes/contentRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import SystemLog from './models/SystemLog.js';
import SocialPost from './models/SocialPost.js';
import ActivityLog from './models/ActivityLog.js';
import AuditLog from './models/AuditLog.js';
import Episode from './models/Episode.js';
import Notification from './models/Notification.js';
import User from './models/User.js';
import RSSFeed from './models/RSSFeed.js';
import Report from './models/Report.js';
import Admin from './models/Admin.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rss', rssRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/publishing', publishingRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/profile', profileRoutes);

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

// Database Sync with retry logic for deadlock handling
const PORT = process.env.PORT || 5001;

const syncWithRetry = async (retries = 3, delay = 2000) => {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            // Use sync() without alter to avoid conflicts with main backend
            await sequelize.sync();
            console.log('Database connected and synced');
            return true;
        } catch (err) {
            if ((err.parent?.code === 'ER_LOCK_DEADLOCK' || err.original?.code === 'ER_LOCK_DEADLOCK') && attempt < retries) {
                console.log(`Deadlock detected, retrying in ${delay}ms... (attempt ${attempt}/${retries})`);
                await new Promise(resolve => setTimeout(resolve, delay));
                delay *= 2;
            } else {
                throw err;
            }
        }
    }
};

syncWithRetry().then(() => {
    const server = app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
        setInterval(() => { }, 10000);
    });
}).catch(err => {
    console.error('Database connection failed:', err);
});

process.on('exit', (code) => {
    console.log(`Process exiting with code: ${code}`);
});

process.on('SIGINT', () => {
    console.log('Received SIGINT. Exiting...');
    process.exit();
});
