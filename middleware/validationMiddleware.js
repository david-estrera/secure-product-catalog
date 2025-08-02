const { validationResult } = require('express-validator');
const { logEvent } = require('./loggingMiddleware');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const userId = req.session.user? req.session.user.id : null;
    logEvent(userId, 'VALIDATION_FAILURE', {
      path: req.originalUrl,
      errors: errors.array(),
      body: req.body // Be cautious logging full body if it contains sensitive data
    }, req.ip);

    req.flash('error', errors.array());
    // Redirect back to the previous page (where the form was submitted)
    return res.redirect('back');
  }
  next();
};

module.exports = { handleValidationErrors };