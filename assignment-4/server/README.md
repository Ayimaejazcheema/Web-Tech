# Crimson Cup — backend setup

## Stack
Node.js 20+, Express, EJS, PostgreSQL. Database access uses parameterized SQL through `pg` with a separate PostgreSQL server, or the persistent PGlite build of the PostgreSQL engine for local development. Both modes use the same PostgreSQL schema and seed SQL.

## Quick run
From this folder:
```bash
npm ci
npm start
```
Open http://localhost:3003. Default DB: local persistent directory `server/pgdata/` (automatically created on first run). Keep that folder to retain users/orders. It is not included in the submitted ZIP. Do not share it; it contains account and order records.

## Use an installed PostgreSQL server (optional)
1. Install PostgreSQL and create a database named `crimson_cup` in pgAdmin or psql, using a local database role with permission to create tables.
2. Set a connection string before starting the server (replace placeholders with your own local credentials; URL-encode special characters in the password).

Windows PowerShell:
```powershell
$env:DATABASE_URL = "postgresql://postgres:YOUR_PASSWORD@localhost:5432/crimson_cup"
npm start
```

macOS/Linux:
```bash
export DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/crimson_cup"
npm start
```

The server creates tables and seeds the original catalogue. No manual SQL import is necessary. The app never uses products.json at runtime. For an isolated local embedded database use `PGDATA`; for a different web port set `PORT`. Keep environment variables and credentials private. For an HTTPS production deployment set `NODE_ENV=production` (secure cookies); configure HTTPS/proxy settings appropriately.

## REST examples

Register with JSON:
```json
{"name":"Demo Student","email":"student@example.com","password":"ExamplePass123!"}
```
POST it to `/api/auth/register`. Login at `/api/auth/login` with email/password. The browser receives an HttpOnly SameSite=Lax session cookie, stored securely on the server as a SHA-256 token hash. Passwords use salted scrypt. Sessions expire after seven days; logout revokes the current token.

Order example (POST `/api/orders`, with logged-in session cookie):
```json
{"items":[{"productId":1,"quantity":2}],"customer":{"name":"Demo Student","email":"student@example.com","phone":"03001234567","address":"Demo delivery address"}}
```
The server obtains the user from the session and calculates prices from the database, not from the browser. The order and line items are saved in one transaction. GET `/api/orders` lists only that user's orders. All JSON POST requests should use `Content-Type: application/json`.

## Test
```bash
npm test
```
The test runner uses its own temporary embedded PostgreSQL directory and port 3005 (override with `TEST_PORT`) and tests persistence after restarting the server. The standard PostgreSQL connection mode uses the same SQL but requires your own server.

## Middleware
Request logger in server.js logs method, path, status, duration. Authentication middleware in middleware/auth.js blocks unauthenticated order requests, and cross-origin browser writes are rejected. Passwords and session tokens are not logged.
