const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

// Apply auth and admin role middleware to all routes in this file
router.use(requireAuth, requireRole(['admin']));

router.get('/logs', adminController.viewAuditLogs);

module.exports = router;