const db = require('./src/services/db');

try {
    // Check if column exists
    const tableInfo = db.prepare("PRAGMA table_info(donations)").all();
    const hasColumn = tableInfo.some(col => col.name === 'otp_generated_at');
    console.log("Has 'otp_generated_at' column:", hasColumn);

    // Check latest assigned donation
    const latest = db.prepare("SELECT id, status, pickup_otp, otp_generated_at FROM donations WHERE status = 'ASSIGNED' ORDER BY created_at DESC LIMIT 1").get();
    console.log("Latest Assigned Donation:", latest);

} catch (error) {
    console.error(error);
}
