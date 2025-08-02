const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { registerValidator, loginValidator, passwordChangeValidator } = require('../validators/authValidator');
const { handleValidationErrors } = require('../middleware/validationMiddleware');
const { requireAuth } = require('../middleware/authMiddleware');

// Public routes
router.get('/login', authController.renderLoginPage);
router.post('/login', loginValidator, handleValidationErrors, authController.handleLogin);

router.get('/register', authController.renderRegisterPage);
router.post('/register', registerValidator, handleValidationErrors, authController.handleRegister);

// Protected routes
router.post('/logout', requireAuth, authController.handleLogout);
router.get('/change-password', requireAuth, authController.renderChangePasswordPage);
router.post('/change-password', requireAuth, passwordChangeValidator, handleValidationErrors, authController.handleChangePassword);

module.exports = router;