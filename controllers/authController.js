const bcrypt = require('bcryptjs');
const { supabase, supabaseAdmin } = require('../config/supabaseClient');
const { logEvent } = require('../middleware/loggingMiddleware');

const FAILED_LOGIN_LOCKOUT_COUNT = parseInt(process.env.FAILED_LOGIN_ATTEMPTS_LOCKOUT, 10) || 5;
const LOCKOUT_DURATION_MINUTES = parseInt(process.env.ACCOUNT_LOCKOUT_DURATION_MINUTES, 10) || 15;

// --- Render Pages ---
exports.renderLoginPage = (req, res) => res.render('login', { title: 'Login' });
exports.renderRegisterPage = (req, res) => res.render('register', { title: 'Register' });
exports.renderChangePasswordPage = (req, res) => res.render('change-password', { title: 'Change Password' });

// --- User Registration ---
exports.handleRegister = async (req, res, next) => {
  const { email, password, fullName } = req.body;
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        }
      }
    });

    if (error) {
      logEvent(null, 'REGISTER_FAILURE', { email, error: error.message }, req.ip);
      req.flash('error_msg', error.message);
      return res.redirect('/register');
    }
    
    // Per Supabase security design, signUp does not error on existing user to prevent enumeration.
    // It returns user data if user exists but is unconfirmed, or if a new user is created.
    // We provide a generic message in both cases. [5]
    logEvent(data.user? data.user.id : null, 'REGISTER_ATTEMPT_SUCCESS', { email }, req.ip);
    req.flash('success_msg', 'Registration successful. Please check your email to verify your account.');
    res.redirect('/login');

  } catch (err) {
    next(err);
  }
};

// --- User Login ---
exports.handleLogin = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    // Check for existing profile and lockout status first
    const { data: profile, error: profileError } = await supabaseAdmin
     .from('profiles')
     .select('id, failed_login_attempts, account_locked_until')
     .eq('email', email) // Note: This assumes email is unique, which auth.users enforces.
     .single();

    if (profile && profile.account_locked_until) {
      const now = new Date();
      const lockedUntil = new Date(profile.account_locked_until);
      if (now < lockedUntil) {
        logEvent(profile.id, 'LOGIN_FAILURE', { email, reason: 'Account locked' }, req.ip);
        req.flash('error_msg', 'Your account is temporarily locked due to too many failed login attempts. Please try again later.');
        return res.redirect('/login');
      }
    }
    
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      logEvent(profile? profile.id : null, 'LOGIN_FAILURE', { email, reason: 'Invalid credentials' }, req.ip);
      
      // Handle failed login attempt counting and lockout
      if (profile) {
        const newAttemptCount = (profile.failed_login_attempts || 0) + 1;
        let updateData = {
          failed_login_attempts: newAttemptCount,
          last_login_attempt_at: new Date().toISOString()
        };

        if (newAttemptCount >= FAILED_LOGIN_LOCKOUT_COUNT) {
          const lockedUntil = new Date();
          lockedUntil.setMinutes(lockedUntil.getMinutes() + LOCKOUT_DURATION_MINUTES);
          updateData.account_locked_until = lockedUntil.toISOString();
          logEvent(profile.id, 'ACCOUNT_LOCKED', { email }, req.ip);
        }

        await supabaseAdmin.from('profiles').update(updateData).eq('id', profile.id);
      }
      
      req.flash('error_msg', 'Invalid username and/or password.');
      return res.redirect('/login');
    }

    // Successful Login
    const user = data.user;
    logEvent(user.id, 'LOGIN_SUCCESS', { email }, req.ip);

    const { data: userProfile, error: userProfileError } = await supabaseAdmin
     .from('profiles')
     .select('last_login_at, last_login_attempt_at')
     .eq('id', user.id)
     .single();

    // Store last login times for display on dashboard
    req.session.lastLogin = userProfile.last_login_at;
    req.session.lastLoginAttempt = userProfile.last_login_attempt_at;

    // Update profile on successful login
    await supabaseAdmin.from('profiles').update({
      failed_login_attempts: 0,
      account_locked_until: null,
      last_login_at: new Date().toISOString(),
      last_login_attempt_at: new Date().toISOString()
    }).eq('id', user.id);

    // Set token in a secure, httpOnly cookie
    res.cookie('supabase-token', data.session.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: data.session.expires_in * 1000
    });

    req.flash('success_msg', 'You are now logged in.');
    res.redirect('/dashboard');

  } catch (err) {
    next(err);
  }
};

// --- User Logout ---
exports.handleLogout = async (req, res, next) => {
  const token = req.cookies['supabase-token'];
  if (token) {
    await supabase.auth.signOut(token);
  }
  res.clearCookie('supabase-token');
  req.session.destroy((err) => {
    if (err) return next(err);
    res.redirect('/login');
  });
};

// --- Password Change ---
exports.handleChangePassword = async (req, res, next) => {
    const { currentPassword, newPassword } = req.body;
    const userId = req.session.user.id;
    const userEmail = req.session.user.email;

    try {
        // 1. Re-authenticate user by verifying their current password
        const { error: signInError } = await supabase.auth.signInWithPassword({
            email: userEmail,
            password: currentPassword,
        });

        if (signInError) {
            logEvent(userId, 'PASSWORD_CHANGE_FAILURE', { reason: 'Re-authentication failed (invalid current password)' }, req.ip);
            req.flash('error_msg', 'The current password you entered is incorrect.');
            return res.redirect('/change-password');
        }

        // 2. Check for password re-use
        const { data: history, error: historyError } = await supabaseAdmin
           .from('password_history')
           .select('password_hash')
           .eq('user_id', userId);

        if (historyError) return next(historyError);

        for (const record of history) {
            const isReused = await bcrypt.compare(newPassword, record.password_hash);
            if (isReused) {
                logEvent(userId, 'PASSWORD_CHANGE_FAILURE', { reason: 'Password reuse detected' }, req.ip);
                req.flash('error_msg', 'You cannot reuse a previous password.');
                return res.redirect('/change-password');
            }
        }

        // 3. Update the user's password in Supabase Auth
        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });

        if (updateError) {
            logEvent(userId, 'PASSWORD_CHANGE_FAILURE', { reason: 'Supabase updateUser failed', error: updateError.message }, req.ip);
            req.flash('error_msg', 'Failed to update password. Please try again.');
            return res.redirect('/change-password');
        }

        // 4. Store the new password hash in our history table
        const newHash = await bcrypt.hash(newPassword, 10);
        const { error: insertHistoryError } = await supabaseAdmin
           .from('password_history')
           .insert({ user_id: userId, password_hash: newHash });

        if (insertHistoryError) {
            // This is a critical failure state. The user's password has changed, but we failed to log it.
            // Log this with high priority.
            console.error(`CRITICAL: Failed to log new password hash for user ${userId}`);
            logEvent(userId, 'SYSTEM_ERROR', { reason: 'Failed to insert into password_history after successful password change' }, req.ip);
        }

        logEvent(userId, 'PASSWORD_CHANGE_SUCCESS', {}, req.ip);
        req.flash('success_msg', 'Your password has been changed successfully.');
        res.redirect('/dashboard');

    } catch (err) {
        next(err);
    }
};