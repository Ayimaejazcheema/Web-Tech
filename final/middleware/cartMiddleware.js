function cartMiddleware(req, res, next) {
  const cart = req.session.cart || [];

  // Calculate total quantity in the cart
  res.locals.cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  // Read flash messages
  res.locals.flash = {
    success: req.flash("success"),
    error: req.flash("error"),
  };

  // Compatibility with existing pages
  res.locals.success = res.locals.flash.success;
  res.locals.error = res.locals.flash.error;

  next();
}

module.exports = cartMiddleware;
