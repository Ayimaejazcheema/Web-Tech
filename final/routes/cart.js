const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");

const router = express.Router();

// Maximum quantity per product
const MAX_QUANTITY = 3;

// Add product to cart
router.post("/add", async (req, res, next) => {
  try {
    const { productId } = req.body;
    const quantity = Number(req.body.quantity);

    // Validate product ID
    if (!mongoose.isValidObjectId(productId)) {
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

    // Find product in MongoDB
    const product = await Product.findById(productId);

    if (!product) {
      req.flash("error", "Product not found.");
      return res.redirect(303, "/#menu");
    }

    // Initialize cart
    if (!req.session.cart) {
      req.session.cart = [];
    }

    const cart = req.session.cart;

    // Check existing cart item
    const existingItem = cart.find((item) => item.productId === productId);

    const totalQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    // Validate maximum quantity
    if (totalQuantity > MAX_QUANTITY) {
      req.flash(
        "error",
        "You cannot add more than 3 units of the same product.",
      );

      return res.redirect(303, "/#menu");
    }

    // Validate available stock
    if (totalQuantity > product.stock) {
      req.flash("error", "Not enough stock available.");

      return res.redirect(303, "/#menu");
    }

    // Update existing item
    if (existingItem) {
      existingItem.quantity = totalQuantity;
    } else {
      // Add new item
      cart.push({
        productId: product._id.toString(),
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: quantity,
      });
    }

    req.flash("success", `${product.name} added to cart successfully!`);

    return res.redirect(303, "/#menu");
  } catch (error) {
    next(error);
  }
});

module.exports = router;
