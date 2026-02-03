const express = require('express');
const router = express.Router();
const { triggerMatching } = require('../controllers/matching');

// POST /api/matching/trigger
router.post('/trigger', triggerMatching);

module.exports = router;
