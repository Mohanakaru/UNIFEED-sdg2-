const express = require('express');
const router = express.Router();
const { createNeed, getNeeds, respondToRequest } = require('../controllers/receiver');

// Base path is /api/receivers

// POST /api/receivers/requests -> createNeed
router.post('/requests', createNeed);

// GET /api/receivers/requests -> getNeeds
router.get('/requests', getNeeds);

// POST /api/receivers/requests/:id/respond -> respondToRequest
router.post('/requests/:id/respond', respondToRequest);

module.exports = router;
