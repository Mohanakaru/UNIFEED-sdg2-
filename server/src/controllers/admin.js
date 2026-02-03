// Mock Data for Analytics
const getStats = async (req, res) => {
    try {
        // In real app: db.query('SELECT COUNT(*) FROM users')
        // Aggregating data from mock inputs

        const stats = {
            total_users: 150, // Donors + Volunteers + Receivers
            food_saved_kg: 540,
            active_donations: 12,
            completed_deliveries: 89,
            monthly_activity: [
                { month: 'Jan', saved: 50 },
                { month: 'Feb', saved: 80 },
                { month: 'Mar', saved: 120 },
                { month: 'Apr', saved: 290 }
            ]
        };

        return res.json(stats);
    } catch (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const getLogs = async (req, res) => {
    try {
        // Mock System Logs
        const logs = [
            { id: 1, action: 'DONATION_CREATED', user: 'Donor A', time: new Date().toISOString() },
            { id: 2, action: 'MATCH_FOUND', user: 'System', time: new Date(Date.now() - 100000).toISOString() },
            { id: 3, action: 'DELIVERY_COMPLETED', user: 'Volunteer X', time: new Date(Date.now() - 500000).toISOString() },
            { id: 4, action: 'USER_REGISTERED', user: 'New ReceiverY', time: new Date(Date.now() - 800000).toISOString() },
        ];

        return res.json(logs);
    } catch (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = { getStats, getLogs };
