const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin');

router.get('/stats', adminController.getAdminStats);
router.get('/upcycle/queue', adminController.getUpcycleQueue);
router.post('/upcycle/process/:id', adminController.processUpcycle);
router.post('/upcycle/move-to-upcycle', adminController.getAdminStats); // Placeholder or specific bulk move logic

module.exports = router;
