const db = require('../services/db');
const Joi = require('joi');
const { awardCredits, incrementStat } = require('../services/gamificationService');

const requestSchema = Joi.object({
    requester_id: Joi.string().optional(),
    organization_name: Joi.string().required(),
    people_count: Joi.number().integer().min(1).required(),
    urgency: Joi.string().valid('HIGH', 'MEDIUM', 'LOW').required(),
    location_address: Joi.string().required(),
    latitude: Joi.number().required(),
    longitude: Joi.number().required(),
    city: Joi.string().optional().allow(''),
    pincode: Joi.string().optional().allow(''),
    contact_phone: Joi.string().required()
});

const createNeed = async (req, res) => {
    try {
        const { error } = requestSchema.validate(req.body);
        if (error) return res.status(400).json({ error: error.details[0].message });

        const {
            requester_id,
            organization_name,
            people_count,
            urgency,
            location_address,
            latitude,
            longitude,
            city,
            pincode,
            contact_phone
        } = req.body;

        const userId = requester_id || 'receiver_1';

        let priority_tag = urgency;
        if (urgency === 'HIGH' && people_count > 50) {
            priority_tag = 'CRITICAL';
        }

        const requestId = 'req_' + Date.now();

        const insert = db.prepare(`
            INSERT INTO requests (id, requester_id, organization_name, people_count, urgency, priority_tag, location_address, latitude, longitude, city, pincode, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        insert.run(requestId, userId, organization_name, people_count, urgency, priority_tag, location_address, latitude, longitude, city, pincode, 'OPEN');

        console.log(`New Receiver Request persisted: ${organization_name} [${priority_tag}]`);

        const { sendNotification } = require('../services/notificationService');

        // Notify relevant volunteers based on quantity
        const quantity = parseInt(people_count) || 0;
        const targetRole = quantity < 10 ? 'MICRO_VOLUNTEER' : 'BULK_VOLUNTEER';

        try {
            const volunteers = db.prepare('SELECT id FROM users WHERE role = ?').all(targetRole);

            volunteers.forEach(vol => {
                sendNotification(vol.id, `New Request: ${organization_name} needs food for ${quantity} people. [${priority_tag}]`, 'PUSH');
            });
            console.log(`Notified ${volunteers.length} ${targetRole}s`);
        } catch (notifWarn) {
            console.warn('Volunteer Notif Warning:', notifWarn);
        }

        awardCredits(userId, 10, 'Request Submitted');

        return res.status(201).json({
            message: 'Request submitted successfully',
            data: { id: requestId, priority_tag }
        });

    } catch (error) {
        console.error('Receiver Request Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const getNeeds = async (req, res) => {
    try {
        const { requester_id } = req.query;
        let query = 'SELECT * FROM requests';
        const params = [];

        if (requester_id) {
            query += ' WHERE requester_id = ?';
            params.push(requester_id);
        } else if (req.query.volunteer_id) {
            query += ' WHERE volunteer_id = ?';
            params.push(req.query.volunteer_id);
        }

        const requests = db.prepare(query).all(params);
        return res.json(requests);
    } catch (error) {
        console.error('Get Needs Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

const respondToRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const { volunteer_id } = req.body;
        const volunteerId = volunteer_id || 'volunteer_1';

        const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
        if (!request) return res.status(404).json({ error: 'Request not found' });

        const volunteer = db.prepare('SELECT name FROM users WHERE id = ?').get(volunteerId);
        const volunteerName = volunteer ? volunteer.name : 'A Volunteer';

        // Generate OTP
        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        const otpGeneratedAt = new Date().toISOString();

        db.prepare('UPDATE requests SET status = ?, volunteer_id = ?, pickup_otp = ?, otp_generated_at = ? WHERE id = ?')
            .run('ASSIGNED', volunteerId, otp, otpGeneratedAt, id);

        console.log(`Volunteer ${volunteerName} responded to request ${id}. OTP: ${otp}`);

        const { sendNotification } = require('../services/notificationService');

        // Notify Requester (Receiver) with OTP
        const message = `✅ volunteer ${volunteerName} accepted your request for ${request.organization_name}! \nOTP: ${otp} (Share this with volunteer upon arrival)`;
        sendNotification(request.requester_id, message, 'PUSH');

        return res.status(200).json({
            message: 'Response recorded',
            volunteer_name: volunteerName,
            pickup_otp: otp
        });

    } catch (error) {
        console.error('Respond to Request Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = { createNeed, getNeeds, respondToRequest };
