const express = require('express');
const router = express.Router();
const db = require('../services/db');

// GET /api/gamification/stats/:userId
router.get('/stats/:userId', (req, res) => {
    try {
        const { userId } = req.params;
        const user = db.prepare('SELECT id, username, role, name, credits, level_name FROM users WHERE id = ?').get(userId);

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const history = db.prepare('SELECT * FROM history WHERE user_id = ? ORDER BY timestamp DESC LIMIT 5').all(userId);
        const badges = db.prepare('SELECT badge_name FROM badges WHERE user_id = ?').all(userId).map(b => b.badge_name);

        return res.json({
            credits: user.credits,
            badges: badges,
            history: history,
            level: user.credits >= 500 ? 3 : (user.credits >= 100 ? 2 : 1),
            levelName: user.level_name,
            role: user.role
        });
    } catch (error) {
        console.error('Stats Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

module.exports = router;
