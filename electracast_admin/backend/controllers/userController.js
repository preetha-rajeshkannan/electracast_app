import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { Op } from 'sequelize';

export const getUsers = async (req, res) => {
    try {
        const { type, status, search, verified } = req.query;
        const where = {};

        // API receives 'listeners' (plural) or 'podcasters' usually based on tab, 
        // but let's check what the frontend sends.
        // Frontend sends: `typeParam` which is 'listener' or 'podcaster'.

        if (type) {
            // Map 'listener' -> 'Listener', 'podcaster' -> 'Podcaster'
            // Handle case-insensitive just in case
            const role = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
            where.role = role;
        }

        // Status is not yet supported in DB, so we ignore status filter for now 
        // or effectively treat everyone as 'Active' if they are verified.
        // if (status && status !== 'All Status') where.status = status;

        if (verified === 'Verified') where.isVerified = true;
        if (verified === 'Unverified') where.isVerified = false;

        if (search) {
            where.name = { [Op.like]: `%${search}%` };
        }

        const users = await User.findAll({ where });

        // Map backend model to frontend expected shape
        const formattedUsers = users.map(u => ({
            id: u.id,
            name: u.name,
            email: u.email,
            // Podcasters have username, Listeners might not.
            handle: u.username ? `@${u.username}` : (u.name ? u.name.replace(/\s+/g, '').toLowerCase() : 'user'),
            avatar: u.profileImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.name)}&background=random`,
            location: 'Unknown',
            lastActive: u.updatedAt,
            // Map actual status from DB
            status: u.status === 'blocked' ? 'Blocked' : u.status === 'suspended' ? 'Suspended' : (u.isVerified ? 'Active' : 'Unverified'),
            type: u.role ? u.role.toLowerCase() : 'listener',

            // Mock counts for now - would need related models to count
            shows_count: 0,
            plays_count: 0,
            following_count: 0,
            playlists_count: 0,

            joinedDate: u.createdAt ? new Date(u.createdAt).toISOString().split('T')[0] : 'N/A',
            isVerified: u.isVerified
        }));

        res.json(formattedUsers);
    } catch (error) {
        console.error("Error fetching users:", error);
        res.status(500).json({ message: error.message });
    }
};

export const getUserStats = async (req, res) => {
    try {
        const totalVerified = await User.count({ where: { isVerified: true } });

        // Recent signups (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const recentSignups = await User.count({
            where: {
                createdAt: {
                    [Op.gte]: thirtyDaysAgo
                }
            }
        });

        res.json({
            recentSignups,
            totalVerified,
            recentSignupsChange: '+ 1.5%', // Mocked for now
            verifiedUsersChange: '+ 1.5%'  // Mocked for now
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        // Since we don't have a status column yet, we can't really update it.
        // We could look into `isVerified` if status is about verification.
        // For now, let's return a success but do nothing or log it.

        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Logic placeholder:
        // if (status === 'Active') user.isVerified = true;
        // else user.isVerified = false; // Just an example mapping

        // user.status = status; // This would fail
        // await user.save();

        res.json({ ...user.toJSON(), status: status });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * Suspend a user for 2 weeks
 */
export const suspendUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Set suspension for 2 weeks
        const suspendedUntil = new Date();
        suspendedUntil.setDate(suspendedUntil.getDate() + 14);

        user.status = 'suspended';
        user.suspendedUntil = suspendedUntil;
        await user.save();

        // Log to audit trail
        await AuditLog.create({
            action: `Suspended user: ${user.name} (${user.email})`,
            details: reason || `Account suspended until ${suspendedUntil.toLocaleDateString()}`,
            type: 'suspend',
            adminUser: 'Admin'
        });

        res.json({
            success: true,
            message: `User suspended until ${suspendedUntil.toLocaleDateString()}`,
            user: { ...user.toJSON(), status: 'Suspended' }
        });
    } catch (error) {
        console.error("Error suspending user:", error);
        res.status(500).json({ message: error.message });
    }
};

/**
 * Block a user permanently
 */
export const blockUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;

        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.status = 'blocked';
        user.suspendedUntil = null;
        await user.save();

        // Log to audit trail
        await AuditLog.create({
            action: `Blocked user: ${user.name} (${user.email})`,
            details: reason || 'Permanently blocked from the platform',
            type: 'flag',
            adminUser: 'Admin'
        });

        res.json({
            success: true,
            message: 'User has been permanently blocked',
            user: { ...user.toJSON(), status: 'Blocked' }
        });
    } catch (error) {
        console.error("Error blocking user:", error);
        res.status(500).json({ message: error.message });
    }
};

/**
 * Activate a user (remove suspension/block)
 */
export const activateUser = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findByPk(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const previousStatus = user.status;
        user.status = 'active';
        user.suspendedUntil = null;
        await user.save();

        // Log to audit trail
        await AuditLog.create({
            action: `Activated user: ${user.name} (${user.email})`,
            details: `Changed from ${previousStatus} to active`,
            type: 'other',
            adminUser: 'Admin'
        });

        res.json({
            success: true,
            message: 'User has been activated',
            user: { ...user.toJSON(), status: 'Active' }
        });
    } catch (error) {
        console.error("Error activating user:", error);
        res.status(500).json({ message: error.message });
    }
};
