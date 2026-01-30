import sequelize from './config/database.js';
import User from './models/User.js';
import SystemLog from './models/SystemLog.js';
import SocialPost from './models/SocialPost.js';
import ActivityLog from './models/ActivityLog.js';
import AuditLog from './models/AuditLog.js';
import Episode from './models/Episode.js';
import Notification from './models/Notification.js';
import RSSFeed from './models/RSSFeed.js';
import Report from './models/Report.js';
import Admin from './models/Admin.js';

const seed = async () => {
    try {
        await sequelize.sync({ force: true });
        console.log('Database synced!');

        // Admin User
        await Admin.create({
            name: 'Admin User',
            email: 'admin@podcast.admin',
            password: '123456',
            role: 'admin',
            phone: '+1 234 567 8900',
            bio: 'Administrator of Electracast Admin Panel'
        });

        // Users (with Emails for Notification Testing)
        await User.bulkCreate([
            { name: "Sarah Mitchell", handle: "@Sarahpodcasts", email: "sarah.mitchell.test@gmail.com", type: 'listener', shows_count: 40, plays_count: 11540, status: 'Active', isVerified: true },
            { name: "Emma Chen", handle: "@Emmastories", email: "emma.chen.test@gmail.com", type: 'listener', shows_count: 20, plays_count: 10540, status: 'Active', isVerified: false },
            { name: "James Rodriguez", handle: "@Jamestalks", email: "james.r.test@gmail.com", type: 'listener', shows_count: 120, plays_count: 210540, status: 'Suspended', isVerified: true },
            { name: "Michael Chang", email: "michael.chang.test@gmail.com", location: "United States", type: 'podcaster', following_count: 40, playlists_count: 8, status: 'Active', isVerified: true },
            { name: "Lisa Wong", email: "lisa.wong.test@gmail.com", location: "Canada", type: 'podcaster', following_count: 15, playlists_count: 3, status: 'Active', isVerified: false },
            { name: "David Kim", email: "david.kim.test@gmail.com", location: "UK", type: 'podcaster', following_count: 5, playlists_count: 1, status: 'Suspended', isVerified: true },
            { name: "Preetha Test", email: "23ad16preetha@gmail.com", location: "India", type: 'listener', shows_count: 5, plays_count: 100, status: 'Active', isVerified: true }
        ]);

        // RSS Feeds
        await RSSFeed.bulkCreate([
            { name: "Tech Talk Daily", url: "https://TechTalk.Com/Feed.Xml", status: "Success", lastFetch: new Date('2024-01-15T14:00:00'), episodes_count: 256, errors_count: 0 },
            { name: "Comedy Hour", url: "https://ComedyHour.Fm/Rss", status: "Success", lastFetch: new Date('2024-01-15T13:45:00'), episodes_count: 189, errors_count: 0 },
            { name: "Business Insights", url: "https://BizInsights.Com/Rss.Xml", status: "Failed", lastFetch: new Date('2024-01-15T12:30:00'), episodes_count: 0, errors_count: 3 },
            { name: "Business Insights", url: "https://BizInsights.Com/Rss.Xml", status: "Failed", lastFetch: new Date('2024-01-15T11:00:00'), episodes_count: 0, errors_count: 2 },
            { name: "Comedy Hour", url: "https://ComedyHour.Fm/Rss", status: "Success", lastFetch: new Date('2024-01-15T10:30:00'), episodes_count: 189, errors_count: 0 }
        ]);

        // System Logs
        await SystemLog.create({
            title: 'Rate Limit Exceeded - 429 Too Many Requests',
            type: 'Error',
            source: 'POST /api/Episodes',
            timestamp: new Date('2024-01-18T16:15:00')
        });
        await SystemLog.create({
            title: 'Failed To Publish - Invalid Access Token',
            type: 'Error',
            source: 'Instagram Post',
            timestamp: new Date('2024-01-18T15:45:00')
        });

        // Seed Social Posts
        await SocialPost.bulkCreate([
            {
                content: "Join Us Live Tomorrow For A Special Q&A Session With...",
                platform: "Instagram",
                status: "Published",
                user: "Sarah Johnson",
                scheduledDate: new Date('2024-01-15T19:30:00'),
                statusDetails: null
            },
            {
                content: "Weekend Vibes With Our Music Picks Playlist",
                platform: "Instagram",
                status: "Published",
                user: "Mike Chen",
                scheduledDate: new Date('2024-01-14T17:00:00'),
                statusDetails: null
            },
            {
                content: "Behind The Scenes Of Recording Our 100th Episode",
                platform: "Facebook",
                status: "Failed",
                user: "Sarah Johnson",
                scheduledDate: new Date('2024-01-15T19:30:00'),
                statusDetails: "(Video Format Not Supported)"
            },
            {
                content: "Breaking News Coverage In Today's Episode - Don't...",
                platform: "Tik Tok",
                status: "Pending",
                user: "Alex Rivera",
                scheduledDate: new Date('2024-01-16T09:00:00'),
                statusDetails: null
            },
            {
                content: "New Episode Alert: The Future of AI",
                platform: "LinkedIn",
                status: "Pending",
                user: "Emma Stones",
                scheduledDate: new Date('2024-01-20T10:00:00'),
                statusDetails: null
            }
        ]);

        // Reports (System Logs)
        await Report.bulkCreate([
            {
                reportId: "RPT-001",
                date: new Date("2024-01-15T10:30:00"),
                reporterName: "User_A",
                reporterEmail: "user_a@example.com",
                targetUsername: "@Jamestalks", // James Rodriguez (Listener)
                targetType: "user",
                reason: "Harassment and threatening language",
                details: "2 evidence attachment(s)",
                type: "warning"
            },
            {
                reportId: "RPT-002",
                date: new Date("2024-01-15T09:15:00"),
                reporterName: "User_B",
                reporterEmail: "user_b@example.com",
                targetUsername: "@Sarahpodcasts", // Sarah Mitchell (Listener)
                targetType: "user",
                reason: "Spam content and fake engagement",
                details: "5 evidence attachment(s)",
                type: "error"
            },
            {
                reportId: "RPT-003",
                date: new Date("2024-01-14T16:45:00"),
                reporterName: "User_C",
                reporterEmail: "user_c@example.com",
                targetUsername: "@Emmastories", // Emma Chen (Listener)
                targetType: "user",
                reason: "Offensive and inappropriate content",
                details: "3 evidence attachment(s)",
                type: "warning"
            }
        ]);

        // Seed Activity Logs (Content Page)
        await ActivityLog.bulkCreate([
            {
                user: 'Sarah Johnson',
                action: 'Liked',
                target: 'Tech Talks Episode 45',
                type: 'like',
                timestamp: new Date(Date.now() - 120000) // 2 mins ago
            },
            {
                user: 'Mike Chen',
                action: 'Started Following',
                target: 'Indie Music Hour',
                type: 'follow',
                timestamp: new Date(Date.now() - 300000) // 5 mins ago
            },
            {
                user: 'Sarah Johnson',
                action: 'Liked',
                target: 'Tech Talks Episode 45',
                type: 'like',
                timestamp: new Date(Date.now() - 420000) // 7 mins ago
            },
            {
                user: 'Alex Rivera',
                action: 'Bookmarked',
                target: 'AI Revolution',
                type: 'bookmark',
                timestamp: new Date(Date.now() - 900000) // 15 mins ago
            },
            {
                user: 'Emily Blunt',
                action: 'Shared',
                target: 'Comedy Night Special',
                type: 'share',
                timestamp: new Date(Date.now() - 3600000) // 1 hour ago
            }


        ]);

        // Seed Audit Logs
        await AuditLog.bulkCreate([
            {
                action: "Admin User Suspended User Alex Rivera",
                details: "Suspended For Policy Violation",
                type: "suspend",
                adminUser: "Admin User",
                timestamp: new Date('2024-01-15T16:30:00')
            },
            {
                action: "Admin User Flagged User Chris Martinez",
                details: "Flagged For Review - Suspicious Activity",
                type: "flag",
                adminUser: "Admin User",
                timestamp: new Date('2024-01-15T15:45:00')
            },
            {
                action: "Super Admin Deactivated User Sam Wilson",
                details: "Account Deactivated Upon User Request",
                type: "deactivate",
                adminUser: "Super Admin",
                timestamp: new Date('2024-01-15T15:00:00')
            },
            {
                action: "Admin User Updated Settings",
                details: "Changed Default Notification Preferences",
                type: "other",
                adminUser: "Admin User",
                timestamp: new Date('2024-01-14T10:00:00')
            }
        ]);

        // Seed Episodes (Reports Page)
        await Episode.bulkCreate([
            {
                title: "Episode 42: The Future Of AI",
                plays: 125420,
                completionRate: 87,
                publishDate: new Date('2024-01-10T09:00:00')
            },
            {
                title: "Episode 41: Web Development Trends",
                plays: 98340,
                completionRate: 82,
                publishDate: new Date('2024-01-03T09:00:00')
            },
            {
                title: "Episode 40: Startup Success Stories",
                plays: 87230,
                completionRate: 79,
                publishDate: new Date('2023-12-27T09:00:00')
            },
            {
                title: "Episode 39: Mental Health in Tech",
                plays: 75000,
                completionRate: 91,
                publishDate: new Date('2023-12-20T09:00:00')
            },
            {
                title: "Episode 38: Cybersecurity 101",
                plays: 68900,
                completionRate: 85,
                publishDate: new Date('2023-12-13T09:00:00')
            }


        ]);

        // Seed Notifications
        await Notification.bulkCreate([
            {
                type: 'push',
                audience: 'all',
                title: 'New Episode Alert!',
                message: 'Check out our latest episode on AI.',
                status: 'Sent',
                sentCount: 25000,
                openRate: 68.5,
                clickRate: 14.2,
                createdAt: new Date(Date.now() - 86400000) // 1 day ago
            },
            {
                type: 'email',
                audience: 'podcasters',
                title: 'Weekly Analytics Report',
                message: 'Your weekly stats are ready to view.',
                status: 'Sent',
                sentCount: 500,
                openRate: 45.0,
                clickRate: 20.5,
                createdAt: new Date(Date.now() - 172800000) // 2 days ago
            },
            {
                type: 'in-app',
                audience: 'active',
                title: 'Maintenance Update',
                message: 'Scheduled maintenance this Sunday.',
                status: 'Scheduled',
                scheduledTime: new Date(Date.now() + 86400000), // Tomorrow
                createdAt: new Date()
            }
        ]);

        console.log('Database seeded successfully');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};

seed();
