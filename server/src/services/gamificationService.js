const db = require('./db');
const { sendNotification } = require('./notificationService');

const awardCredits = (userId, amount, reason) => {
    try {
        const user = db.prepare('SELECT credits FROM users WHERE id = ?').get(userId);
        if (!user) return;

        const newCredits = user.credits + amount;

        // Calculate Level
        let levelName = 'Hungry Helper';
        if (newCredits >= 100) levelName = 'Community Hero';
        if (newCredits >= 500) levelName = 'Food Guardian';

        // Update User
        db.prepare('UPDATE users SET credits = ?, level_name = ? WHERE id = ?').run(newCredits, levelName, userId);

        // Record History
        db.prepare('INSERT INTO history (user_id, amount, reason) VALUES (?, ?, ?)').run(
            userId,
            amount > 0 ? `+${amount}` : amount.toString(),
            reason
        );

        console.log(`[Gamification] Awarded ${amount} credits to ${userId} for ${reason}. New Balance: ${newCredits}`);

    } catch (error) {
        console.error('Award Credits Error:', error);
    }
};

const incrementStat = (userId, statKey) => {
    // In database version, we just use the count from relevant tables if needed.
    // Award credits for major actions is handled in the controllers.
};

const checkBadges = (userId) => {
    // Logic to check counts in donations/requests/delivery tables
};

module.exports = {
    awardCredits,
    incrementStat,
    checkBadges
};
