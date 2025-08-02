const { logEvent } = require('./loggingMiddleware');

const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.session.user ||!req.session.user.role) {
      // This should theoretically not happen if requireAuth runs first
      logEvent(null, 'ACCESS_DENIAL', { reason: 'No user session for role check', path: req.originalUrl, ip: req.ip });
      return res.status(401).render('error', { title: 'Unauthorized', message: 'You are not authorized to view this page.' });
    }

    const { id, role } = req.session.user;

    if (allowedRoles.includes(role)) {
      next();
    } else {
      logEvent(id, 'ACCESS_DENIAL', {
        reason: `User with role '${role}' attempted to access a route restricted to '${allowedRoles.join(', ')}'`,
        path: req.originalUrl,
        ip: req.ip
      });
      res.status(403).render('forbidden', { title: 'Forbidden' });
    }
  };
};

module.exports = { requireRole };