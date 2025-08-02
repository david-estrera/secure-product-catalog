const { body } = require('express-validator');

const registerValidator = [
  body('fullName', 'Full name is required').notEmpty().trim().escape(),
  body('email', 'Please enter a valid email').isEmail().normalizeEmail(),
  body('password')
   .isLength({ min: 12 }).withMessage('Password must be at least 12 characters long.')
   .matches(/\d/).withMessage('Password must contain a number.')
   .matches(/[a-z]/).withMessage('Password must contain a lowercase letter.')
   .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter.')
   .matches(/[!@#$%^&*(),.?":{}|<>]/).withMessage('Password must contain a special character.'),
  body('confirmPassword').custom((value, { req }) => {
    if (value!== req.body.password) {
      throw new Error('Passwords do not match.');
    }
    return true;
  })
];

const loginValidator = [
  body('email', 'Please enter a valid email').isEmail().normalizeEmail(),
  body('password', 'Password cannot be empty').notEmpty()
];

const passwordChangeValidator = [
  body('currentPassword', 'Current password is required').notEmpty(),
  body('newPassword')
   .isLength({ min: 12 }).withMessage('Password must be at least 12 characters long.')
   .matches(/\d/).withMessage('Password must contain a number.')
   .matches(/[a-z]/).withMessage('Password must contain a lowercase letter.')
   .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter.')
   .matches(/[!@#$%^&*(),.?":{}|<>]/).withMessage('Password must contain a special character.'),
  body('confirmNewPassword').custom((value, { req }) => {
    if (value!== req.body.newPassword) {
      throw new Error('New passwords do not match.');
    }
    return true;
  })
];


module.exports = { registerValidator, loginValidator, passwordChangeValidator };