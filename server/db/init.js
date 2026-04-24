/* ═══════════════════════════════════════════════════════
   db/init.js — Run schema.sql against your database
   Usage: npm run db:init
   ═══════════════════════════════════════════════════════ */
require('dotenv').config();

const fs   = require('fs');
const path = require('path');
const { Pool } = require('pg');

async function init() {
  console.log('\n  Initializing CareerPath database...\n');

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    // Read the schema file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');

    // Run it
    await pool.query(schema);

    console.log('  ✓ All tables created successfully\n');

    // Show what was created
    const { rows } = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);

    console.log('  Tables:');
    rows.forEach(r => console.log(`    • ${r.table_name}`));
    console.log(`\n  Total: ${rows.length} tables\n`);
  } catch (err) {
    console.error('  ✗ Schema init failed:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

init();
