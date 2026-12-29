const fs = require('node:fs/promises');
const path = require('node:path');
const { Pool } = require('pg');
const { PGlite } = require('@electric-sql/pglite');

// Standard PostgreSQL with DATABASE_URL; otherwise persistent, embedded PostgreSQL
// (PGlite runs the PostgreSQL engine locally, not a mock or JSON store).
async function openDatabase() {
  let db;
  if (process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    db = {
      query: (sql, values) => pool.query(sql, values),
      exec: (sql) => pool.query(sql),
      async transaction(fn) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await fn(client);
          await client.query('COMMIT');
          return result;
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally { client.release(); }
      },
      close: () => pool.end(),
      mode: 'PostgreSQL server'
    };
  } else {
    const directory = process.env.PGDATA || path.join(__dirname, '..', 'pgdata');
    const engine = new PGlite(directory);
    await engine.waitReady;
    db = {
      query: (sql, values) => engine.query(sql, values),
      exec: (sql) => engine.exec(sql),
      transaction: (fn) => engine.transaction(fn),
      close: () => engine.close(),
      mode: 'Embedded PostgreSQL (PGlite)'
    };
  }
  try {
    await db.exec(await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8'));
    await db.exec(await fs.readFile(path.join(__dirname, 'seed.sql'), 'utf8'));
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
module.exports = { openDatabase };
