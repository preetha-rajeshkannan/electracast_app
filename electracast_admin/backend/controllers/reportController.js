import Report from '../models/Report.js';

export const getReports = async (req, res) => {
    try {
        const { search, date, type } = req.query; // Prepare for future filters if needed
        const reports = await Report.findAll();

        // Transform for frontend if needed, but model matches closely enough
        // Frontend expects nested objects: reporter: {name, email}, target: {username, type}
        const formattedReports = reports.map(r => ({
            id: r.reportId,
            dbId: r.id, // Keep real ID for actions
            date: new Date(r.date).toLocaleString(),
            type: r.type,
            reason: r.reason,
            details: r.details,
            reporter: {
                name: r.reporterName,
                email: r.reporterEmail
            },
            target: {
                username: r.targetUsername,
                type: r.targetType
            },
            status: r.status // Include real status from DB
        }));

        res.json(formattedReports);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getReportStats = async (req, res) => {
    try {
        const warnings = await Report.count({ where: { type: 'warning' } });
        const errors = await Report.count({ where: { type: 'error' } });

        res.json({
            warnings,
            errors,
            warningsChange: '-7.2%', // Mocked
            errorsChange: '+5.6%'   // Mocked
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
