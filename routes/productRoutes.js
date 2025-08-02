const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const { productValidator } = require('../validators/productValidator');
const { handleValidationErrors } = require('../middleware/validationMiddleware');

// Apply auth and role middleware to all routes in this file
router.use(requireAuth, requireRole(['admin', 'product_manager']));

router.get('/', productController.listProducts);
router.get('/new', productController.renderCreateForm);
router.post('/', productValidator, handleValidationErrors, productController.createProduct);
router.get('/:id/edit', productController.renderEditForm);
router.post('/:id/update', productValidator, handleValidationErrors, productController.updateProduct);
router.post('/:id/delete', productController.deleteProduct);

module.exports = router;