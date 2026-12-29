const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");

const router = express.Router();

// Display all products on the home page
router.get("/", async (req, res, next) => {
  try {
    const products = await Product.find();

    res.render("index", {
      title: "Crimson Cup",
      products,
    });
  } catch (error) {
    next(error);
  }
});

// Display individual product details
router.get("/products/:id", async (req, res, next) => {
  try {
    const id = req.params.id;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).render("404", {
        title: "Product not found",
        message: "Product not found",
      });
    }

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).render("404", {
        title: "Product not found",
        message: "Product not found",
      });
    }

    res.render("product", {
      title: product.name,
      product,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
