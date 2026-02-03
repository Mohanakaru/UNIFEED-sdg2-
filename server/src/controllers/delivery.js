const db = require('../services/db');
const multer = require('multer');
const path = require('path');
const { sendNotification } = require('../services/notificationService');
const { awardCredits, incrementStat } = require('../services/gamificationService');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, './')
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname))
    }
});

const upload = multer({ storage: storage });

const confirmDelivery = async (req, res) => {
    try {
        const { id } = req.params;
        const { volunteer_id } = req.body;
        const file = req.file;

        if (!file) {
            return res.status(400).json({ error: 'Proof of delivery image is required' });
        }

        const donation = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
        if (!donation) {
            return res.status(404).json({ error: 'Donation not found' });
        }

        const donorId = donation.donor_id;
        const volunteerId = volunteer_id || donation.volunteer_id || 'volunteer_1';

        db.prepare('UPDATE donations SET status = ? WHERE id = ?').run('DELIVERED', id);

        console.log(`Donation ${id} delivery confirmed. Image: ${file.path}`);

        awardCredits(volunteerId, 10, 'Delivery Proof Upload');
        awardCredits(volunteerId, 30, 'Successful Delivery');
        awardCredits(donorId, 20, 'Food Delivered');

        sendNotification(donorId, `Your donation has been successfully delivered!`, 'PUSH');
        sendNotification('receiver_1', `Food has arrived. Bon appetit!`, 'PUSH');

        return res.json({
            message: 'Delivery Confirmed',
            status: 'DELIVERED',
            proof_url: file.path
        });

    } catch (error) {
        console.error("Delivery Confirm Error", error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = { confirmDelivery, upload };
