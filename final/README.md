# Crimson Cup – Web Technology Final Lab Exam

## Student Information
- Name: Ayima Ejaz Cheema
- Registration Number: FA24-BCS-025
- Project: Crimson Cup Coffee Website

## Personal Numbers
- N = 25
- P = (N % 5) + 8 = 8 products
- Q = (N % 5) + 3 = 3 units per product
- T = N × 100 = Rs. 2500
- Shipping charge: Rs. 200

## Technologies Used
HTML, CSS, Bootstrap, JavaScript, Node.js, Express.js, EJS, MongoDB, Mongoose, Express Session and Connect Flash.

## Installation and Setup
Open the final folder in the terminal and run `npm install`. Create a `.env` file using `.env.example` with the following configuration:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/crimson_cup_final?directConnection=true
SESSION_SECRET=your_secure_session_secret
```

Replace the session secret placeholder with a secure random secret. Ensure MongoDB is running, then execute:

```bash
npm run seed
npm start
```

Open http://localhost:3000 in your browser.

## Application Routes
| Method | Route | Description |
|---|---|---|
| GET | / | Display products from MongoDB |
| GET | /products/:id | Display individual product details |
| GET | /cart | Display shopping cart |
| POST | /cart/add | Add product to cart |
| POST | /cart/add/:id | Add product using product ID |
| POST | /cart/update/:id | Update product quantity |
| POST | /cart/remove/:id | Remove product from cart |
| POST | /cart/clear | Clear shopping cart |

## Implemented Tasks
1. Express server, EJS templates, reusable header and footer, and static assets.
2. MongoDB connection, Mongoose product model and database seeding with eight products.
3. Dynamic product listing, product details, 404 pages and global error handling.
4. Session-based shopping cart, quantity validation, stock validation and flash messages.
5. Shopping cart display, subtotal calculation, shipping charges and free shipping threshold.
6. Update quantity, remove products, clear cart and handle unavailable products.
7. Custom cart middleware and request logger middleware recording request method, URL, response status and execution time.

## Files Added or Modified
- app.js
- package.json
- package-lock.json
- .gitignore
- .env.example
- seed.js
- models/Product.js
- routes/products.js
- routes/cart.js
- middleware/cartMiddleware.js
- middleware/requestLogger.js
- views/index.ejs
- views/product.ejs
- views/cart.ejs
- views/404.ejs
- views/500.ejs
- views/partials/header.ejs
- views/partials/footer.ejs
- public/ static assets
- README.md
- FA24-BCS-025-final.pdf

## AI Tools Used
OpenAI ChatGPT was used for coding assistance, debugging, implementation guidance and documentation.

## Security
- Environment variables for database configuration and session secret.
- HTTP-only session cookies with SameSite Lax and one-hour expiration.
- Server-side quantity and stock validation.
- Environment secrets and node_modules excluded from Git version control.

## Known Limitations
- Global flash display in the shared header requires final integration and verification.
- Existing cart forms and session quantity field require alignment with the exact exam specification.
- Session storage uses the default development MemoryStore.
- Final runtime verification of Task 7 is pending.
