const db = require('./src/services/db');

try {
    // Backfill NULL timestamps with an old date (2000-01-01) to force expiration
    const result = db.prepare("UPDATE donations SET otp_generated_at = '2000-01-01T00:00:00.000Z' WHERE status = 'ASSIGNED' AND otp_generated_at IS NULL").run();
    console.log(`Backfilled ${result.changes} old assigned donations to be expired.`);
} catch (error) {
    console.error(error);
}
