import Admin from '../models/Admin.js';

export const getProfile = async (req, res) => {
    try {
        // In a real app, get admin ID from JWT token
        // For now, we'll use ID 1
        const admin = await Admin.findByPk(1);

        if (!admin) {
            return res.status(404).json({ message: 'Admin not found' });
        }

        // Don't send password
        const { password, ...adminData } = admin.toJSON();
        res.json(adminData);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const updateProfile = async (req, res) => {
    try {
        const { name, email, phone, bio } = req.body;

        // In a real app, get admin ID from JWT token
        const admin = await Admin.findByPk(1);

        if (!admin) {
            return res.status(404).json({ message: 'Admin not found' });
        }

        // Update fields
        if (name) admin.name = name;
        if (email) admin.email = email;
        if (phone !== undefined) admin.phone = phone;
        if (bio !== undefined) admin.bio = bio;

        await admin.save();

        // Don't send password
        const { password, ...adminData } = admin.toJSON();
        res.json(adminData);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const updatePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        const admin = await Admin.findByPk(1);

        if (!admin) {
            return res.status(404).json({ message: 'Admin not found' });
        }

        // Verify current password
        if (admin.password !== currentPassword) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        // Update password
        admin.password = newPassword;
        await admin.save();

        res.json({ message: 'Password updated successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
