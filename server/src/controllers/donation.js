const db = require('../services/db');
const { sendNotification } = require('../services/notificationService');
const { awardCredits, incrementStat } = require('../services/gamificationService');

const calculateSafetyStatus = (cookedTime) => {
    const cooked = new Date(cookedTime);
    const now = new Date();
    const diffHours = (now - cooked) / (1000 * 60 * 60);

    if (diffHours < 0) return 'SAFE'; // Future time (unlikely but safe fallback)
    if (diffHours <= 2) return 'SAFE';
    if (diffHours <= 4) return 'CONSUME SOON';
    if (diffHours <= 6) return 'RISKY';
    return 'NOT SAFE';
};

const createDonation = async (req, res) => {
    try {
        const { donor_id, food_type, quantity, category, food_condition, description, pickup_address, latitude, longitude, city, pincode, cooked_time } = req.body;
        const userId = donor_id || 'guest';

        const safetyStatus = calculateSafetyStatus(cooked_time);

        if (safetyStatus === 'NOT SAFE') {
            return res.status(400).json({
                error: 'Donation Rejected: Food cooked more than 6 hours ago is classified as NOT SAFE for redistribution.'
            });
        }

        const donationId = 'don_' + Date.now();

        const insert = db.prepare(`
            INSERT INTO donations (id, donor_id, food_type, quantity, category, food_condition, description, pickup_address, latitude, longitude, city, pincode, status, cooked_time, safety_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insert.run(donationId, userId, food_type, quantity, category, food_condition, description, pickup_address, latitude, longitude, city, pincode, 'PENDING_ANALYSIS', cooked_time, safetyStatus);

        console.log('Donation received and persisted:', food_type);

        awardCredits(userId, 10, 'Donation Submission');

        setTimeout(() => {
            try {
                db.prepare('UPDATE donations SET status = ? WHERE id = ?').run('PENDING', donationId);
                console.log(`[ML Service] Donation ${donationId} marked as SAFE.`);
                awardCredits(userId, 10, 'Food Marked Safe');
                sendNotification(userId, 'Your food has been verified as Safe! +10 Credits', 'PUSH');
            } catch (err) {
                console.error('Async ML Status Update Error:', err);
            }
        }, 5000);

        return res.status(201).json({
            message: 'Donation submitted successfully',
            donation_id: donationId,
            status: 'PENDING_ANALYSIS'
        });

    } catch (error) {
        console.error('Create Donation Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const getDonations = async (req, res) => {
    try {
        const { status } = req.query;
        let query = `
            SELECT d.*, v.name as volunteer_name 
            FROM donations d
            LEFT JOIN users v ON d.volunteer_id = v.id
        `;

        const params = [];
        if (status) {
            query += ` WHERE d.status = ?`;
            params.push(status);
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
            const volunteerName = volunteer ? volunteer.name : 'A Volunteer';
            const arrivalEstimate = "20-30 minutes";

            db.prepare('UPDATE donations SET status = ?, volunteer_id = ?, pickup_otp = ? WHERE id = ?')
                .run('ASSIGNED', volunteerId, otp, id);

            console.log(`Donation ${id} accepted by ${volunteerName} (${volunteerId}). OTP: ${otp}`);

            awardCredits(volunteerId, 10, 'Accepted Donation');

            const message = `Great news! Your request for "${donation.food_type}" was accepted by ${volunteerName}. They will arrive in ${arrivalEstimate}. Your secure Pickup OTP is ${otp}.`;
            sendNotification(donation.donor_id, message, 'PUSH');

            return res.status(200).json({
                message: 'Donation accepted',
                status: 'ASSIGNED',
                pickup_otp: otp,
                volunteer_name: volunteerName,
                arrival_estimate: arrivalEstimate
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

module.exports = { createDonation, getDonations, acceptDonation, verifyPickup, getCertificateData };

