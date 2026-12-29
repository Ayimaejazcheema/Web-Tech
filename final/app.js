
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure EJS template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Parse HTML form data
app.use(express.urlencoded({ extended: true }));

// Parse JSON data
app.use(express.json());

// Register product routes
app.use('/', require('./routes/products'));

// Handle unknown routes - 404
app.use((req, res) => {
    res.status(404).render('404', {
        title: 'Page Not Found',
        message: 'The requested page could not be found.'
    });
});

// Global error-handling middleware - 500
app.use((err, req, res, next) => {
    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    res.status(500).render('500', {
        title: 'Server Error'
    });
});

// Connect MongoDB and start server
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log('Connected to MongoDB');

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error('MongoDB connection failed:', error.message);
        process.exit(1);
    });
