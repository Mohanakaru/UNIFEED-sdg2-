const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, '../../data/unifeed.db');

// Ensure data directory exists
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// Initialize Tables
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL,
        name TEXT,
        credits INTEGER DEFAULT 0,
        level_name TEXT DEFAULT 'Hungry Helper',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        amount TEXT NOT NULL,
        reason TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS badges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        badge_name TEXT NOT NULL,
        unlocked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS donations (
        id TEXT PRIMARY KEY,
        donor_id TEXT NOT NULL,
        food_type TEXT,
        quantity TEXT,
        category TEXT,
        food_condition TEXT,
        description TEXT,
        pickup_address TEXT,
        latitude REAL,
        longitude REAL,
        city TEXT,
        pincode TEXT,
        volunteer_id TEXT,
        pickup_otp TEXT,
        safety_status TEXT DEFAULT 'SAFE',
        cooked_time DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (donor_id) REFERENCES users(id),
        FOREIGN KEY (volunteer_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS requests (
        id TEXT PRIMARY KEY,
        requester_id TEXT NOT NULL,
        organization_name TEXT,
        people_count INTEGER,
        urgency TEXT,
        priority_tag TEXT,
        location_address TEXT,
        latitude REAL,
        longitude REAL,
        city TEXT,
        pincode TEXT,
        status TEXT DEFAULT 'OPEN',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (requester_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS upcycle_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        donation_id TEXT NOT NULL,
        assigned_to TEXT,
        upcycle_type TEXT,
        quantity_kg REAL,
        processed_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        carbon_saved_kg REAL,
        energy_generated_kwh REAL,
        FOREIGN KEY (donation_id) REFERENCES donations(id)
    );
`);

// Alter table to add missing columns (for existing database migration)
try { db.prepare("ALTER TABLE donations ADD COLUMN category TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN food_condition TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN description TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN city TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN pincode TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN volunteer_id TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN pickup_otp TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN request_id TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN cooked_time DATETIME").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN safety_status TEXT DEFAULT 'SAFE'").run(); } catch (e) { }
try { db.prepare("ALTER TABLE requests ADD COLUMN city TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE requests ADD COLUMN pincode TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE requests ADD COLUMN volunteer_id TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE requests ADD COLUMN pickup_otp TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE requests ADD COLUMN otp_generated_at DATETIME").run(); } catch (e) { }

// Upcycle Columns
try { db.prepare("ALTER TABLE donations ADD COLUMN distribution_type TEXT DEFAULT 'HUMAN'").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN upcycle_type TEXT").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN upcycle_status TEXT DEFAULT 'PENDING'").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN donation_type TEXT DEFAULT 'BULK'").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN expiry_time DATETIME").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN upcycled_from_expired BOOLEAN DEFAULT 0").run(); } catch (e) { }
try { db.prepare("ALTER TABLE donations ADD COLUMN otp_generated_at DATETIME").run(); } catch (e) { }

console.log('Database initialized at:', dbPath);

module.exports = db;
