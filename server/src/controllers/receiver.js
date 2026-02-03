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
        const requests = db.prepare('SELECT * FROM requests').all();
        return res.json(requests);
    } catch (error) {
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

        db.prepare('UPDATE requests SET status = ?, volunteer_id = ? WHERE id = ?')
            .run('ASSIGNED', volunteerId, id);

        console.log(`Volunteer ${volunteerName} responded to request ${id}`);

        const { sendNotification } = require('../services/notificationService');
        sendNotification(request.requester_id, `${volunteerName} is responding to your request for ${request.organization_name}!`, 'PUSH');

        return res.status(200).json({
            message: 'Response recorded',
            volunteer_name: volunteerName
        });

    } catch (error) {
        console.error('Respond to Request Error:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
};

module.exports = { createNeed, getNeeds, respondToRequest };
