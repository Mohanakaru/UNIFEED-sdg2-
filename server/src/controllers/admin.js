const db = require('../services/db');
const { awardCredits } = require('../services/gamificationService');

const getSustainabilityPotential = (quantity, type) => {
    const qty = parseFloat(quantity) || 10;
    const factors = {
        BIOGAS: { carbon: 0.5, energy: 1.2 },
        COMPOST: { carbon: 0.8, energy: 0 },
        FEED: { carbon: 0.4, energy: 0 },
        ENERGY: { carbon: 0.3, energy: 2.0 }
    };
    const f = factors[type] || { carbon: 0.1, energy: 0.1 };
    return {
        carbon: (qty * f.carbon).toFixed(2),
        energy: (qty * f.energy).toFixed(2)
    };
};

const getAdminStats = async (req, res) => {
    try {
        // User Statistics
        const userStats = db.prepare(`
            SELECT role, COUNT(*) as count 
            FROM users 
            GROUP BY role
        `).all();

        // Donation Statistics
        const donationStats = db.prepare(`
            SELECT status, COUNT(*) as count 
            FROM donations 
            GROUP BY status
        `).all();

        // Request Statistics
        const requestStats = db.prepare(`
            SELECT status, COUNT(*) as count 
            FROM requests 
            GROUP BY status
        `).all();

        // Total Impact Points
        const totalCredits = db.prepare('SELECT SUM(credits) as total FROM users').get();

        // Recent Activity
        const recentActivity = db.prepare(`
            SELECT h.*, u.name as user_name, u.role 
            FROM history h
            JOIN users u ON h.user_id = u.id
            ORDER BY h.timestamp DESC
            LIMIT 10
        `).all();

        // Total Sustainability Metrics
        const impact = db.prepare('SELECT SUM(carbon_saved_kg) as carbon, SUM(energy_generated_kwh) as energy FROM upcycle_records').get();

        // Dual Donation Metrics
        const dualStats = db.prepare(`
            SELECT donation_type, COUNT(*) as count 
            FROM donations 
            GROUP BY donation_type
        `).all();

        const expiredCount = db.prepare("SELECT COUNT(*) as count FROM donations WHERE status = 'EXPIRED' AND upcycled_from_expired = 1").get();
        const totalMeals = db.prepare("SELECT SUM(CAST(quantity AS INTEGER)) as total FROM donations WHERE status = 'COMPLETED'").get();

        return res.json({
            users: userStats,
            donations: donationStats,
            requests: requestStats,
            dual: dualStats,
            expiredToUpcycle: expiredCount.count || 0,
            totalMealsSaved: totalMeals.total || 0,
            totalCredits: totalCredits.total || 0,
            impact: {
                carbon: impact.carbon || 0,
                energy: impact.energy || 0
            },
            recentActivity
        });
    } catch (error) {
        console.error('Admin Stats Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const getUpcycleQueue = async (req, res) => {
    try {
        const queue = db.prepare(`
            SELECT d.*, u.name as donor_name 
            FROM donations d
            JOIN users u ON d.donor_id = u.id
            WHERE d.distribution_type = 'UPCYCLE' AND d.status = 'UPCYCLE_PENDING'
        `).all();
        return res.json(queue);
    } catch (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const processUpcycle = async (req, res) => {
    try {
        const { id } = req.params;
        const { upcycle_type, quantity_kg } = req.body;

        const donation = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
        if (!donation) return res.status(404).json({ error: 'Donation not found' });

        const metrics = getSustainabilityPotential(quantity_kg || donation.quantity, upcycle_type);

        const insert = db.prepare(`
            INSERT INTO upcycle_records (donation_id, upcycle_type, quantity_kg, carbon_saved_kg, energy_generated_kwh)
            VALUES (?, ?, ?, ?, ?)
        `);
        insert.run(id, upcycle_type, quantity_kg || 10, metrics.carbon, metrics.energy);

        db.prepare('UPDATE donations SET status = ?, upcycle_type = ?, upcycle_status = ? WHERE id = ?')
            .run('UPCYCLED', upcycle_type, 'COMPLETED', id);

        return res.json({
            message: 'Upcycle processing completed',
            metrics
        });
    } catch (error) {
        console.error('Process Upcycle Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = { getAdminStats, getUpcycleQueue, processUpcycle };
