const { supabase } = require('../config/supabaseClient');
const { logEvent } = require('./loggingMiddleware');

// Middleware to ensure user is authenticated
const requireAuth = async (req, res, next) => {
  const token = req.cookies['supabase-token'];

  if (!token) {
    req.flash('error_msg', 'You must be logged in to view this page.');
    return res.redirect('/login');
  }

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error ||!user) {
      logEvent(null, 'AUTH_FAILURE', { reason: 'Invalid or expired token', ip: req.ip });
      // Clear potentially invalid cookie and session
      res.clearCookie('supabase-token');
      req.session.destroy();
      req.flash('error_msg', 'Your session has expired. Please log in again.');
      return res.redirect('/login');
    }

    // Fetch profile to get the user's role
    const { data: profile, error: profileError } = await supabase
     .from('profiles')
     .select('role, full_name')
     .eq('id', user.id)
     .single();

    if (profileError ||!profile) {
      logEvent(user.id, 'AUTH_FAILURE', { reason: 'Profile not found for authenticated user', ip: req.ip });
      req.flash('error_msg', 'An error occurred with your profile. Please contact support.');
      return res.redirect('/login');
    }

    // Attach user and profile info to the session for use in other middleware/routes
    req.session.user = {
      id: user.id,
      email: user.email,
      role: profile.role,
      fullName: profile.full_name
    };

    // Make user info available in views
    res.locals.user = req.session.user;

    next();
  } catch (err) {
    next(err); // Pass to global error handler
  }
};

module.exports = { requireAuth };