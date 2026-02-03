const express = require('express');
const router = express.Router();
const { getStats, getLogs } = require('../controllers/admin');

// Middleware to check if user is admin (Mock)
const isAdmin = (req, res, next) => {
    const token = req.headers.authorization;
    // In real app, verify JWT role='ADMIN'
    // For demo, we assume valid if header present
    next();
};

router.get('/stats', isAdmin, getStats);
router.get('/logs', isAdmin, getLogs);

module.exports = router;
