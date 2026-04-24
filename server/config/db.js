/* ═══════════════════════════════════════════════════════
   config/db.js — PostgreSQL connection pool
   ═══════════════════════════════════════════════════════ */
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Connection pool settings
  max: 20,                   // max simultaneous connections
  idleTimeoutMillis: 30000,  // close idle connections after 30s
  connectionTimeoutMillis: 5000,
});

// Log connection status on first connect
pool.on('connect', () => {
  console.log('  ✓ PostgreSQL connected');
});

pool.on('error', (err) => {
  console.error('  ✗ PostgreSQL pool error:', err.message);
});

/**
 * Helper: run a single query
 * Usage: const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
 */
const query = (text, params) => pool.query(text, params);

/**
 * Helper: get a client for transactions
 * Usage:
 *   const client = await db.getClient();
 *   try {
 *     await client.query('BEGIN');
 *     // ... multiple queries ...
 *     await client.query('COMMIT');
 *   } catch (e) {
 *     await client.query('ROLLBACK');
 *     throw e;
 *   } finally {
 *     client.release();
 *   }
 */
const getClient = () => pool.connect();

/**
 * Test the database connection
 */
const testConnection = async () => {
  try {
    const res = await pool.query('SELECT NOW()');
    return true;
  } catch (err) {
    console.error('  ✗ Database connection failed:', err.message);
    return false;
  }
};

module.exports = { pool, query, getClient, testConnection };
