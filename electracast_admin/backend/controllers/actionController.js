import User from '../models/User.js';
import Report from '../models/Report.js';

export const updateUserStatusByHandle = async (req, res) => {
    try {
        const { handle, action, reportId } = req.body;
        console.log('Action Request:', { handle, action, reportId });

        let status;
        if (action === 'Suspend') status = 'Suspended';
        else if (action === 'Block User') status = 'Blocked';
        else if (action === 'Activate') status = 'Active';
        else return res.status(400).json({ message: 'Invalid action' });

        const user = await User.findOne({ where: { handle } });
        if (!user) {
            console.log(`Action failed: User ${handle} not found`);
            return res.status(404).json({ message: 'User not found' });
        }

        console.log(`Updating ${handle} to ${status}`);
        user.status = status;
        await user.save();

        if (reportId) {
            console.log(`Updating report ${reportId} to Resolved`);
            const [updatedRows] = await Report.update(
                { status: 'Resolved' },
                { where: { reportId } }
            );
            console.log(`Updated ${updatedRows} report(s).`);
        } else {
            console.log('No reportId provided in request.');
        }

        res.json({ message: `User ${handle} has been ${status} and Report marked as Resolved`, user });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
