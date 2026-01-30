import AuditLog from '../models/AuditLog.js';
import { Op } from 'sequelize';

export const getStats = async (req, res) => {
    try {
        const totalActions = await AuditLog.count();
        const totalFlags = await AuditLog.count({ where: { type: 'flag' } });

        res.json({
            totalActions,
            totalFlags,
            // Mock change percentages for now
            actionsChange: '+3.2%',
            flagsChange: '-8.1%'
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getLogs = async (req, res) => {
    try {
        const { search, filter } = req.query;

        let where = {};

        if (filter && filter !== 'all') {
            where.type = filter;
        }

        if (search) {
            where[Op.or] = [
                { action: { [Op.like]: `%${search}%` } },
                { details: { [Op.like]: `%${search}%` } },
                { adminUser: { [Op.like]: `%${search}%` } }
            ];
        }

        const logs = await AuditLog.findAll({
            where,
            order: [['timestamp', 'DESC']]
        });

        // Format for frontend
        const formattedLogs = logs.map(log => ({
            id: log.id,
            action: log.action,
            details: log.details,
            type: log.type,
            timestamp: new Date(log.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: true })
        }));

        res.json(formattedLogs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
