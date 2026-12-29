const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");

const router = express.Router();

const MAX_QUANTITY = 3;
const SHIPPING_CHARGE = 200;
const FREE_SHIPPING_THRESHOLD = 2500;

// GET: Display shopping cart
router.get("/", async (req, res, next) => {
  try {
    const cart = req.session.cart || [];

    const productIds = cart.map((item) => item.productId);

    const products = await Product.find({
      _id: { $in: productIds },
    });

    const cartItems = [];

    for (const item of cart) {
      const product = products.find((p) => p._id.toString() === item.productId);

      if (!product) {
        res.locals.error.push(
          "An unavailable product was removed from your cart.",
        );
        continue;
      }

      cartItems.push({
        productId: product._id.toString(),
        name: product.name,
        image: product.image,
        price: product.price,
        stock: product.stock,
        quantity: item.quantity,
        lineTotal: product.price * item.quantity,
      });
    }

    // Remove deleted products from session
    req.session.cart = cartItems.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
    }));

    // Update cart counter
    res.locals.cartCount = cartItems.reduce(
      (total, item) => total + item.quantity,
      0,
    );

    const subtotal = cartItems.reduce(
      (total, item) => total + item.lineTotal,
      0,
    );

    const shipping =
      cartItems.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : SHIPPING_CHARGE;

    const grandTotal = subtotal + shipping;

    const remainingForFreeShipping = Math.max(
      0,
      FREE_SHIPPING_THRESHOLD - subtotal,
    );

    res.render("cart", {
      title: "Shopping Cart",
      cartItems,
      subtotal,
      shipping,
      grandTotal,
      remainingForFreeShipping,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    });
  } catch (error) {
    next(error);
  }
});

// POST: Add product to cart
// Supports existing forms and exam-required URL
router.post(["/add", "/add/:id"], async (req, res, next) => {
  try {
    const productId = req.params.id || req.body.productId;
    const quantity = Number(req.body.quantity ?? 1);

    if (typeof productId !== "string" || !mongoose.isValidObjectId(productId)) {
      req.flash("error", "Invalid product ID.");
      return res.redirect(303, "/#menu");
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      req.flash("error", "Invalid quantity.");
      return res.redirect(303, "/#menu");
    }

    const product = await Product.findById(productId);

    if (!product) {
      req.flash("error", "Product not found.");
      return res.redirect(303, "/#menu");
    }

    if (!req.session.cart) {
      req.session.cart = [];
    }

    const cart = req.session.cart;
    const normalizedId = product._id.toString();

    const existingItem = cart.find((item) => item.productId === normalizedId);

    const totalQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    if (totalQuantity > MAX_QUANTITY) {
      req.flash("error", "Maximum quantity per product is 3.");
      return res.redirect(303, "/#menu");
    }

    if (totalQuantity > product.stock) {
      req.flash("error", `Only ${product.stock} units are available in stock.`);
      return res.redirect(303, "/#menu");
    }

    if (existingItem) {
      existingItem.quantity = totalQuantity;
    } else {
      cart.push({
        productId: normalizedId,
        quantity,
      });
    }

    req.flash("success", `${product.name} added to cart`);

    return res.redirect(303, "/#menu");
  } catch (error) {
    next(error);
  }
});

// POST: Update product quantity
router.post("/update/:id", async (req, res, next) => {
  try {
    const productId = req.params.id;
    const rawQuantity = req.body.quantity;
    const quantity = Number(rawQuantity);

    const cart = req.session.cart || [];

    const item = cart.find((item) => item.productId === productId);

    if (!item) {
      req.flash("error", "Product is not in your cart.");
      return res.redirect(303, "/cart");
    }

    if (
      typeof rawQuantity !== "string" ||
      rawQuantity.trim() === "" ||
      !Number.isInteger(quantity)
    ) {
      req.flash("error", "Please enter a valid quantity.");
      return res.redirect(303, "/cart");
    }

    // Quantity zero or negative removes the item
    if (quantity <= 0) {
      req.session.cart = cart.filter((item) => item.productId !== productId);

      req.flash("success", "Product removed from cart.");
      return res.redirect(303, "/cart");
    }

    const product = await Product.findById(productId);

    if (!product) {
      req.session.cart = cart.filter((item) => item.productId !== productId);

      req.flash("error", "Unavailable product removed from cart.");

      return res.redirect(303, "/cart");
    }

    if (quantity > MAX_QUANTITY) {
      req.flash("error", "Maximum quantity per product is 3.");

      return res.redirect(303, "/cart");
    }

    if (quantity > product.stock) {
      req.flash("error", `Only ${product.stock} units are available in stock.`);

      return res.redirect(303, "/cart");
    }

    item.quantity = quantity;

    req.flash("success", `${product.name} quantity updated successfully.`);

    return res.redirect(303, "/cart");
  } catch (error) {
    next(error);
  }
});

// POST: Remove individual product
router.post("/remove/:id", (req, res) => {
  const productId = req.params.id;

  req.session.cart = (req.session.cart || []).filter(
    (item) => item.productId !== productId,
  );

  req.flash("success", "Product removed from cart successfully.");

  return res.redirect(303, "/cart");
});

// POST: Clear entire cart
router.post("/clear", (req, res) => {
  req.session.cart = [];

  req.flash("success", "Your cart has been cleared.");

  return res.redirect(303, "/cart");
});

module.exports = router;
