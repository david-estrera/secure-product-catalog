const { supabaseAdmin } = require('../config/supabaseClient');

const logEvent = async (userId, actionType, details, ipAddress) => {
  try {
    const { error } = await supabaseAdmin.from('audit_logs').insert({
      user_id: userId,
      action_type: actionType,
      details: details,
      ip_address: ipAddress
    });

    if (error) {
      console.error('Failed to write to audit log:', error.message);
    }
  } catch (err) {
    console.error('Exception in logEvent:', err.message);
  }
};

module.exports = { logEvent };