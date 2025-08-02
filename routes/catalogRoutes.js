const express = require('express');
const router = express.Router();
const catalogController = require('../controllers/catalogController');
const { requireAuth } = require('../middleware/authMiddleware');

// All authenticated users can view the catalog
router.get('/', requireAuth, catalogController.listProducts);

module.exports = router;