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

    // Collect all product IDs
    const productIds = cart.map((item) => item.productId);

    // Fetch all products using one database query
    const products = await Product.find({
      _id: { $in: productIds },
    });

    // Prepare cart items
    const cartItems = cart
      .map((item) => {
        const product = products.find(
          (p) => p._id.toString() === item.productId,
        );

        if (!product) {
          return null;
        }

        return {
          productId: product._id.toString(),
          name: product.name,
          image: product.image,
          price: product.price,
          quantity: item.quantity,
          lineTotal: product.price * item.quantity,
        };
      })
      .filter((item) => item !== null);

    // Calculate subtotal
    const subtotal = cartItems.reduce(
      (total, item) => total + item.lineTotal,
      0,
    );

    // Calculate shipping
    const shipping =
      cartItems.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : SHIPPING_CHARGE;

    // Calculate grand total
    const grandTotal = subtotal + shipping;

    // Calculate remaining amount for free shipping
    const remainingForFreeShipping = Math.max(
      0,
      FREE_SHIPPING_THRESHOLD - subtotal,
    );

    // Render cart page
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
router.post("/add", async (req, res, next) => {
  try {
    const { productId } = req.body;
    const quantity = Number(req.body.quantity);

    // Validate product ID
    if (typeof productId !== "string" || !mongoose.isValidObjectId(productId)) {
      req.flash("error", "Invalid product ID.");
      return res.redirect(303, "/#menu");
    }

    // Validate quantity
    if (!Number.isInteger(quantity) || quantity < 1) {
      req.flash("error", "Please enter a valid quantity.");
      return res.redirect(303, "/#menu");
    }

    if (quantity > MAX_QUANTITY) {
      req.flash("error", "Maximum quantity per product is 3.");

      return res.redirect(303, "/#menu");
    }

    // Find product in database
    const product = await Product.findById(productId);

    if (!product) {
      req.flash("error", "Product not found.");
      return res.redirect(303, "/#menu");
    }

    const normalizedId = product._id.toString();

    // Initialize session cart
    if (!req.session.cart) {
      req.session.cart = [];
    }

    const cart = req.session.cart;

    // Find existing cart item
    const existingItem = cart.find((item) => item.productId === normalizedId);

    const totalQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    // Maximum quantity validation
    if (totalQuantity > MAX_QUANTITY) {
      req.flash(
        "error",
        "You cannot add more than 3 units of the same product.",
      );

      return res.redirect(303, "/#menu");
    }

    // Stock validation
    if (totalQuantity > product.stock) {
      req.flash("error", "Not enough stock available.");

      return res.redirect(303, "/#menu");
    }

    // Update or add cart item
    if (existingItem) {
      existingItem.quantity = totalQuantity;
    } else {
      cart.push({
        productId: normalizedId,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity,
      });
    }

    req.flash("success", `${product.name} added to cart successfully!`);

    return res.redirect(303, "/#menu");
  } catch (error) {
    next(error);
  }
});

module.exports = router;
