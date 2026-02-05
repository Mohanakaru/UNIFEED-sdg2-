const express = require('express');
const router = express.Router();
const { createDonation, getDonations, acceptDonation, verifyPickup, getCertificateData, expireDonation } = require('../controllers/donation');
const { validateDonation } = require('../middleware/validation');

// POST /api/donations
router.post('/', validateDonation, createDonation);

// GET /api/donations (Fetch nearby)
router.get('/', getDonations);

// POST /api/donations/:id/accept (Volunteer accepts)
router.post('/:id/accept', acceptDonation);

// POST /api/donations/:id/verify-pickup (Donor verifies OTP)
router.post('/:id/verify-pickup', verifyPickup);

// PUT /api/donations/:id/expire (Mark as expired/upcycle)
router.put('/:id/expire', expireDonation);

// GET /api/donations/:id/certificate
router.get('/:id/certificate', getCertificateData);

module.exports = router;
