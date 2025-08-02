const { supabase } = require('../config/supabaseClient');

exports.listProducts = async (req, res, next) => {
  try {
    const { data, error } = await supabase.from('products').select('*').order('name');
    if (error) throw error;
    res.render('catalog/index', { title: 'Product Catalog', products: data });
  } catch (err) {
    next(err);
  }
};