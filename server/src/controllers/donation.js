const db = require('../services/db');
const { sendNotification } = require('../services/notificationService');
const { awardCredits, incrementStat } = require('../services/gamificationService');

const calculateSafetyStatus = (cookedTime) => {
    const cooked = new Date(cookedTime);
    const now = new Date();
    const diffHours = (now - cooked) / (1000 * 60 * 60);

    if (diffHours < 0) return 'SAFE';
    if (diffHours <= 2) return 'SAFE';
    if (diffHours <= 4) return 'CONSUME SOON';
    if (diffHours <= 6) return 'RISKY';
    return 'NOT SAFE';
};

const getSustainabilityPotential = (quantity, type) => {
    const qty = parseFloat(quantity) || 10; // Default 10kg if not specified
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

const createDonation = async (req, res) => {
    try {
        const { donor_id, food_type, quantity, category, food_condition, description, pickup_address, latitude, longitude, city, pincode, cooked_time } = req.body;
        const userId = donor_id || 'guest';

        const safetyStatus = calculateSafetyStatus(cooked_time);
        const distType = safetyStatus === 'NOT SAFE' ? 'UPCYCLE' : 'HUMAN';

        // Dual Donation System Logic
        const qty = parseInt(quantity) || 0;
        const donationType = qty >= 10 ? 'BULK' : 'MICRO';
        const expiryTime = donationType === 'MICRO' ? new Date(Date.now() + 30 * 60 * 1000).toISOString() : null;

        const donationId = 'don_' + Date.now();

        const insert = db.prepare(`
            INSERT INTO donations (id, donor_id, food_type, quantity, category, food_condition, description, pickup_address, latitude, longitude, city, pincode, status, cooked_time, safety_status, distribution_type, donation_type, expiry_time)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insert.run(donationId, userId, food_type, quantity, category, food_condition, description, pickup_address, latitude, longitude, city, pincode, 'PENDING_ANALYSIS', cooked_time, safetyStatus, distType, donationType, expiryTime);

        console.log(`Donation: ${food_type} | Type: ${donationType} | Safety: ${safetyStatus}`);

        awardCredits(userId, 10, 'Donation Submission');

        setTimeout(() => {
            try {
                const newStatus = safetyStatus === 'NOT SAFE' ? 'UPCYCLE_PENDING' : 'PENDING';
                db.prepare('UPDATE donations SET status = ? WHERE id = ?').run(newStatus, donationId);

                if (safetyStatus === 'NOT SAFE') {
                    sendNotification('admin_1', `New upcycle requirement: ${food_type}`, 'PUSH');
                } else {
                    sendNotification(userId, 'Your food verified as Safe! +10 Credits', 'PUSH');
                    awardCredits(userId, 10, 'Food Marked Safe');

                    // Notify relevant volunteers
                    const targetRole = donationType === 'MICRO' ? 'MICRO_VOLUNTEER' : 'BULK_VOLUNTEER';
                    const volunteers = db.prepare('SELECT id FROM users WHERE role = ?').all(targetRole);

                    volunteers.forEach(vol => {
                        sendNotification(vol.id, `New ${donationType} donation available: ${food_type} (${qty} servings)`, 'PUSH');
                    });
                }
            } catch (err) {
                console.error('Async ML Alert Error:', err);
            }
        }, 5000);

        return res.status(201).json({
            message: 'Donation submitted successfully',
            donation_id: donationId,
            status: 'PENDING_ANALYSIS',
            distribution_type: distType
        });

    } catch (error) {
        console.error('Create Donation Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const getDonations = async (req, res) => {
    try {
        const status = req.query.status;
        const donationType = req.query.donation_type; // New filter

        let query = `
            SELECT d.*, u.name as donor_name
            FROM donations d
            JOIN users u ON d.donor_id = u.id
        `;
        const params = [];
        const conditions = [];

        if (status) {
            conditions.push(`d.status = ?`);
            params.push(status);

            // Critical Business Rule: Volunteers requesting PENDING donations only see HUMAN safe food
            if (status === 'PENDING') {
                conditions.push(`d.distribution_type = 'HUMAN'`);
                conditions.push(`d.safety_status IN ('SAFE', 'CONSUME SOON', 'RISKY')`);
            }
        }

        if (donationType) {
            conditions.push(`d.donation_type = ?`);
            params.push(donationType);
        }

        if (conditions.length > 0) {
            query += ` WHERE ` + conditions.join(' AND ');
        }

        const donations = db.prepare(query).all(params);
        return res.status(200).json(donations);
    } catch (error) {
        console.error('Get Donations Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const acceptDonation = async (req, res) => {
    try {
        const { id } = req.params;
        const { volunteer_id } = req.body;
        const volunteerId = volunteer_id || 'volunteer_1';

        const donation = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
        const volunteer = db.prepare('SELECT name FROM users WHERE id = ?').get(volunteerId);

        if (donation) {
            const otp = Math.floor(1000 + Math.random() * 9000).toString();
            const otpGeneratedAt = new Date().toISOString();
            const volunteerName = volunteer ? volunteer.name : 'A Volunteer';
            const isMicro = donation.donation_type === 'MICRO';
            const arrivalEstimate = isMicro ? "5-15 minutes" : "20-30 minutes";

            // Fix: Actually update the database
            db.prepare('UPDATE donations SET status = ?, volunteer_id = ?, pickup_otp = ?, otp_generated_at = ? WHERE id = ?')
                .run('ASSIGNED', volunteerId, otp, otpGeneratedAt, id);

            const message = isMicro
                ? `🚀 Micro-Volunteer ${volunteerName} is nearby and coming for a quick pickup! ETA: ${arrivalEstimate}. OTP: ${otp}`
                : `🚚 Logistics Partner ${volunteerName} has accepted your bulk request. Arrival in ${arrivalEstimate}. OTP: ${otp}`;

            sendNotification(donation.donor_id, message, 'PUSH');

            return res.status(200).json({
                message: 'Donation accepted',
                status: 'ASSIGNED',
                pickup_otp: otp,
                volunteer_name: volunteerName,
                arrival_estimate: arrivalEstimate,
                otp_generated_at: otpGeneratedAt
            });
        } else {
            return res.status(404).json({ error: 'Donation not found' });
        }
    } catch (error) {
        console.error('Accept Donation Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const verifyPickup = async (req, res) => {
    try {
        const { id } = req.params;
        const { otp } = req.body;

        const donation = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);

        if (!donation) {
            return res.status(404).json({ error: 'Donation not found' });
        }

        if (donation.pickup_otp === otp) {
            db.prepare('UPDATE donations SET status = ? WHERE id = ?').run('PICKED_UP', id);

            if (donation.volunteer_id) {
                incrementStat(donation.volunteer_id, 'total_pickups');
            }

            sendNotification('receiver_1', `Food donation is on the way!`, 'PUSH');

            return res.json({ message: 'Pickup Verified', status: 'PICKED_UP' });
        } else {
            return res.status(400).json({ error: 'Invalid OTP' });
        }
    } catch (error) {
        console.error('Verify Pickup Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const getCertificateData = async (req, res) => {
    try {
        const { id } = req.params;

        const query = `
            SELECT 
                d.id as donation_id,
                d.food_type,
                d.quantity,
                d.created_at as donation_date,
                d.status,
                donor.name as donor_name,
                vol.name as volunteer_name,
                r.organization_name
            FROM donations d
            JOIN users donor ON d.donor_id = donor.id
            LEFT JOIN users vol ON d.volunteer_id = vol.id
            LEFT JOIN requests r ON d.request_id = r.id
            WHERE d.id = ?
        `;

        const data = db.prepare(query).get(id);

        if (!data) {
            return res.status(404).json({ error: 'Donation or certificate data not found' });
        }

        // Add a unique certificate ID (hash of donation ID + timestamp)
        data.certificate_id = 'CERT-' + id.split('_')[1] + '-' + Math.floor(Math.random() * 1000);

        return res.json(data);
    } catch (error) {
        console.error('Get Certificate Data Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const expireDonation = async (req, res) => {
    try {
        const { id } = req.params;
        db.prepare("UPDATE donations SET status = 'EXPIRED', distribution_type = 'UPCYCLE', upcycle_status = 'UPCYCLE_PENDING', upcycled_from_expired = 1 WHERE id = ?").run(id);
        return res.json({ message: 'Donation marked as EXPIRED and moved to Upcycle queue.' });
    } catch (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const checkMicroExpirations = () => {
    try {
        const now = new Date().toISOString();
        const expired = db.prepare("SELECT id FROM donations WHERE donation_type = 'MICRO' AND status = 'PENDING' AND expiry_time < ?").all(now);

        expired.forEach(item => {
            db.prepare("UPDATE donations SET status = 'EXPIRED', distribution_type = 'UPCYCLE', upcycle_status = 'UPCYCLE_PENDING', upcycled_from_expired = 1 WHERE id = ?").run(item.id);
            console.log(`Auto-Expired Micro Donation: ${item.id}`);
        });
    } catch (error) {
        console.error('Auto-Expiry Check Error:', error);
    }
};

// Check every minute
setInterval(checkMicroExpirations, 60000);

module.exports = {
    createDonation,
    getDonations,
    acceptDonation,
    verifyPickup,
    getCertificateData,
    expireDonation
};
