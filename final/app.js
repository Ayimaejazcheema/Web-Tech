require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const session = require("express-session");
const flash = require("connect-flash");

const app = express();
const PORT = process.env.PORT || 3000;

// Configure EJS
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Static files
app.use(express.static(path.join(__dirname, "public")));

// Body parsing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Validate session secret
if (!process.env.SESSION_SECRET) {
  console.error("SESSION_SECRET is missing");
  process.exit(1);
}

// Session configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: 60 * 60 * 1000,
    },
  }),
);

// Flash messages
app.use(flash());

// Global template variables
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");

  const cart = req.session.cart || [];

  res.locals.cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  next();
});

// Routes
app.use("/", require("./routes/products"));
app.use("/cart", require("./routes/cart"));

// Custom 404 page
app.use((req, res) => {
  res.status(404).render("404", {
    title: "Page Not Found",
    message: "The requested page could not be found.",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).render("500", {
    title: "Server Error",
  });
});

// Database connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
