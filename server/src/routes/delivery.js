const express = require('express');
const router = express.Router();
const { confirmDelivery, upload } = require('../controllers/delivery');

// POST /api/donations/:id/delivery-confirmation
// Uses 'image' as the form field name
router.post('/:id/delivery-confirmation', upload.single('image'), confirmDelivery);

module.exports = router;
