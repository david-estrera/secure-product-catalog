const { supabase } = require('../config/supabaseClient');

// List all products for management
exports.listProducts = async (req, res, next) => {
  try {
    const { data, error } = await supabase.from('products').select('*').order('name');
    if (error) throw error;
    res.render('products/index', { title: 'Manage Products', products: data });
  } catch (err) {
    next(err);
  }
};

// Render form to create a new product
exports.renderCreateForm = (req, res) => {
  res.render('products/create', { title: 'Add New Product' });
};

// Handle creation of a new product
exports.createProduct = async (req, res, next) => {
  const { name, description, price, stock_quantity } = req.body;
  try {
    const { error } = await supabase.from('products').insert({ name, description, price, stock_quantity });
    if (error) throw error;
    req.flash('success_msg', 'Product created successfully.');
    res.redirect('/products');
  } catch (err) {
    next(err);
  }
};

// Render form to edit an existing product
exports.renderEditForm = async (req, res, next) => {
  const { id } = req.params;
  try {
    const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
    if (error ||!data) {
      req.flash('error_msg', 'Product not found.');
      return res.redirect('/products');
    }
    res.render('products/edit', { title: 'Edit Product', product: data });
  } catch (err) {
    next(err);
  }
};

// Handle update of an existing product
exports.updateProduct = async (req, res, next) => {
  const { id } = req.params;
  const { name, description, price, stock_quantity } = req.body;
  try {
    const { error } = await supabase.from('products').update({ name, description, price, stock_quantity, updated_at: new Date() }).eq('id', id);
    if (error) throw error;
    req.flash('success_msg', 'Product updated successfully.');
    res.redirect('/products');
  } catch (err) {
    next(err);
  }
};

// Handle deletion of a product
exports.deleteProduct = async (req, res, next) => {
  const { id } = req.params;
  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
    req.flash('success_msg', 'Product deleted successfully.');
    res.redirect('/products');
  } catch (err) {
    next(err);
  }
};