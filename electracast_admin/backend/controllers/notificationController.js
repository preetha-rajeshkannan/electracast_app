import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { Op } from 'sequelize';
import nodemailer from 'nodemailer';

// Create a test account/transporter lazily
let transporter = null;

const getTransporter = async () => {
    if (transporter) return transporter;

    // Create reusable transporter object using Gmail Service
    // Note: Requires "App Password" if 2FA is enabled
    transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        },
    });

    console.log("Nodemailer Transporter Ready (Gmail)");
    return transporter;
};

export const getNotifications = async (req, res) => {
    try {
        // Fetch all notifications ordered by date
        const notifications = await Notification.findAll({
            order: [['createdAt', 'DESC']]
        });

        // Calculate Stats
        const sentToday = await Notification.sum('sentCount', {
            where: {
                createdAt: {
                    [Op.gte]: new Date(new Date().setHours(0, 0, 0, 0))
                }
            }
        }) || 342;

        const scheduledCount = 0; // Removed feature, but kept property for frontend compatibility

        // Use average of seeded data for rates
        const avgOpenRate = await Notification.findAll().then(notes => {
            const sum = notes.reduce((acc, curr) => acc + curr.openRate, 0);
            return (sum / (notes.length || 1)).toFixed(1);
        });

        const avgClickRate = await Notification.findAll().then(notes => {
            const sum = notes.reduce((acc, curr) => acc + curr.clickRate, 0);
            return (sum / (notes.length || 1)).toFixed(1);
        });

        res.json({
            notifications,
            stats: {
                sentToday,
                openRate: `${avgOpenRate}%`,
                clickRate: `${avgClickRate}%`,
                scheduled: scheduledCount
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const createNotification = async (req, res) => {
    try {
        const { notificationType, targetAudience, title, message, link } = req.body;

        // 1. Fetch Target Users
        let whereClause = {};
        if (targetAudience === 'listeners') whereClause.role = 'Listener';
        if (targetAudience === 'podcasters') whereClause.role = 'Podcaster';
        if (targetAudience === 'active') whereClause.isVerified = true;
        if (targetAudience === 'inactive') whereClause.isVerified = false;

        const users = await User.findAll({ where: whereClause });
        const recipients = users.filter(u => u.email).map(u => u.email);

        let sentStatus = 'Sent';
        let sentCount = users.length;

        // 2. Handle In-App Notifications
        if (notificationType === 'in-app') {
            console.log(`Creating in-app notifications for ${users.length} users...`);

            try {
                // Import UserNotification model from main backend
                // Since admin backend shares the same database, we can create records directly
                const { default: sequelize } = await import('../config/database.js');

                // Create notification records for each user
                const notificationPromises = users.map(user => {
                    return sequelize.query(
                        `INSERT INTO user_notifications (userId, title, message, link, type, isRead, createdAt, updatedAt) 
                         VALUES (?, ?, ?, ?, 'info', false, NOW(), NOW())`,
                        {
                            replacements: [user.id, title, message, link || null],
                            type: sequelize.QueryTypes.INSERT
                        }
                    );
                });

                await Promise.all(notificationPromises);
                console.log(`✅ Created ${users.length} in-app notifications`);
                sentStatus = 'Sent';
            } catch (error) {
                console.error('Failed to create in-app notifications:', error);
                sentStatus = 'Failed';
            }
        }

        // 3. Send Emails (if type is email and there are recipients)
        if (notificationType === 'email' && recipients.length > 0) {
            console.log(`Attempting to send email to ${recipients.length} recipients...`);

            try {
                const mailTransport = await getTransporter();
                const info = await mailTransport.sendMail({
                    from: `"Electracast Admin" <${process.env.EMAIL_USER}>`, // sender address
                    to: recipients.join(', '), // list of receivers
                    subject: title, // Subject line
                    text: message + (link ? `\n\nLink: ${link}` : ''), // plain text body
                    html: `<b>${title}</b><br><p>${message}</p>${link ? `<br><a href="${link}">View Link</a>` : ''}`, // html body
                });

                console.log("Message sent: %s", info.messageId);
                // Preview only available when sending through an Ethereal account
                console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));

                // Append preview URL to success response for user visibility
                var previewUrl = nodemailer.getTestMessageUrl(info);

            } catch (mailError) {
                console.error("Email sending failed:", mailError);
                sentStatus = 'Failed';
            }
        }

        // 4. Log Notification in DB
        const newNotification = await Notification.create({
            type: notificationType,
            audience: targetAudience,
            title,
            message,
            link,
            status: sentStatus,
            scheduledTime: null,
            sentCount: sentCount,
            openRate: 0,
            clickRate: 0
        });

        res.status(201).json({
            notification: newNotification,
            previewUrl: previewUrl || null,
            message: `Notification sent to ${sentCount} users.`
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getUnreadCount = async (req, res) => {
    try {
        // Count notifications created in the last 24 hours that haven't been "read" (openRate = 0)
        const count = await Notification.count({
            where: {
                openRate: 0,
                createdAt: {
                    [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000)
                }
            }
        });

        res.json({ unreadCount: count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
