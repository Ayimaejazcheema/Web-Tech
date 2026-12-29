# Assignment 4 — Crimson Cup Cafe

**Name:** Ayima Ejaz Cheema  
**Roll No:** FA24-BCS-025  
**Subject:** Web Technologies  
**Assignment:** A Real Backend: API, Database, and Login (Lectures 16–25)

## Reference website
Tim Hortons Pakistan — https://timhortons.com.pk/

Same reference site as Assignment 2.

## Project
This project extends the submitted Assignment 3 Crimson Cup Cafe design (Express, EJS, Bootstrap, vanilla JavaScript) with a real PostgreSQL database, REST API, registration/login, and persistent orders. The browser now calls the API with `fetch()`; the public `products.json` has been removed.

## Run the project in VS Code

1. Extract this ZIP and open the **assignment-4** folder in VS Code.
2. Install Node.js 20 or newer (Node.js 22/24 recommended).
3. Open Terminal → New Terminal and run:

   ```bash
   cd server
   npm ci
   npm start
   ```

4. Visit **http://localhost:3003**. The first startup initializes a persistent embedded PostgreSQL database in `server/pgdata/` and seeds the original eight coffee products. There is no separate database installation needed for this local mode.
5. Register a new account, add coffee to your cart, and place an order with delivery details. Log out and back in to verify your account. Stop the server with Ctrl+C.

To use a separately installed PostgreSQL database instead, follow [server/README.md](server/README.md).

## API

| Method | Path | Purpose | Success | Authentication |
|---|---|---|---|---|
| GET | /api/products | List products from PostgreSQL | 200 | Public |
| GET | /api/products/:id | Get one product | 200 | Public |
| POST | /api/auth/register | Create account and session | 201 | Public |
| POST | /api/auth/login | Verify password and create session | 200 | Public |
| GET | /api/auth/me | Get current user | 200 | Required |
| POST | /api/auth/logout | End session | 200 | Public (clears current session) |
| POST | /api/orders | Save cart as an order, tied to user | 201 | Required |
| GET | /api/orders | List current user's orders | 200 | Required |

Other responses: 400 invalid inputs, 401 not authenticated or invalid login, 403 cross-origin write blocked, 404 not found, 409 duplicate email, 413 oversized body, 500 unexpected server error.

## Folder structure
- `server/` — Express app, REST routes, middleware, PostgreSQL schema/seed, dependencies, API tests and run instructions.
- `public/` — original CSS/images and updated JavaScript; no local catalogue JSON.
- `views/` — original EJS layout, homepage, product/cart pages, new login/register view.
- `evidence/` — genuine screenshots from the local test run.
- `Assignment-4-Completion.pdf` — report with API evidence.

## Verification
Run `npm test` inside `server/` after installing dependencies; it automatically starts an isolated local test server/database, checks successful and unsuccessful API requests, tests order ownership, verifies persistence and hashing on disk, and removes the disposable test database.

For a manual Network-tab demonstration: open the site, press F12 → Network → Fetch/XHR, reload, click the `products` request and select Headers (HTTP 200) or Response (the JSON product catalogue).

## Limitations
This is a classroom e-commerce project, not a production payment system. No real payment is collected. The cart is browser-local until the order is submitted. Existing product photo URLs are retained from the submitted project; those product images need internet access. If unavailable, the site displays a labeled coffee placeholder; all functions remain available.
