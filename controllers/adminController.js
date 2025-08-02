const { supabase } = require('../config/supabaseClient');

exports.viewAuditLogs = async (req, res, next) => {
  try {
    const { data, error } = await supabase
     .from('audit_logs')
     .select('*')
     .order('timestamp', { ascending: false })
     .limit(100); // Add pagination for a real application

    if (error) throw error;

    res.render('admin/logs', {
      title: 'Audit Logs',
      logs: data
    });
  } catch (err) {
    next(err);
  }
};