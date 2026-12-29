require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const session = require("express-session");
const flash = require("connect-flash");

const requestLogger = require("./middleware/requestLogger");
const cartMiddleware = require("./middleware/cartMiddleware");

const app = express();
const PORT = process.env.PORT || 3000;

// EJS configuration
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Custom request logger
app.use(requestLogger);

// Static files
app.use(express.static(path.join(__dirname, "public")));

// Body parsing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session secret validation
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

// Flash middleware
app.use(flash());

// Custom cart and flash middleware
app.use(cartMiddleware);

// Routes
app.use("/", require("./routes/products"));
app.use("/cart", require("./routes/cart"));

// Catch-all 404 handler
app.use((req, res) => {
  res.status(404).render("404", {
    title: "Page Not Found",
    message: "The requested page could not be found.",
  });
});

// Global error-handling middleware
app.use((err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).render("500", {
    title: "Server Error",
  });
});

// Connect to MongoDB and start server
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
