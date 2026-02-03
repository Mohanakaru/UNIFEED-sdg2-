const express = require('express');
const router = express.Router();
const { getRoute } = require('../controllers/mapController');

// GET /api/maps/route?origin=lat,lng&destination=lat,lng
router.get('/route', getRoute);

module.exports = router;
