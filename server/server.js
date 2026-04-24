/* ═══════════════════════════════════════════════════════
   server.js — CareerPath AI API
   ═══════════════════════════════════════════════════════ */
require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const db      = require('./config/db');

const app  = express();
const PORT = process.env.PORT || 3001;

/* ── Middleware ─────────────────────────────────────── */
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? 'https://yourdomain.com'   // lock down in production
    : '*',                        // allow all in dev
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));

// Request logging (dev only)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - start;
      console.log(`  ${req.method} ${req.path} → ${res.statusCode} (${ms}ms)`);
    });
    next();
  });
}

/* ── API Routes ────────────────────────────────────── */
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/goals',    require('./routes/goals'));
app.use('/api/tasks',    require('./routes/tasks'));
app.use('/api/network',  require('./routes/network'));
app.use('/api/outreach', require('./routes/outreach'));
app.use('/api/chat',     require('./routes/chat'));
app.use('/api/prep',     require('./routes/prep'));
app.use('/api/profile',  require('./routes/profile'));
app.use('/api/discover', require('./routes/discover'));
app.use('/api/checkin',  require('./routes/checkin'));
app.use('/api/nudges',   require('./routes/nudges'));
app.use('/api/ai',       require('./routes/ai-features'));
app.use('/api/analytics', require('./routes/analytics'));

/* ── Health check ──────────────────────────────────── */
app.get('/api/health', async (req, res) => {
  const dbOk = await db.testConnection();
  res.json({
    status: dbOk ? 'healthy' : 'degraded',
    server: true,
    database: dbOk,
    timestamp: new Date().toISOString(),
  });
});

/* ── Serve frontend (production) ───────────────────── */
// In production, serve the static frontend from the parent directory
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '..')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
  });
}

/* ── Error handler ─────────────────────────────────── */
app.use((err, req, res, next) => {
  console.error('  ✗ Unhandled error:', err.message);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Something went wrong'
      : err.message,
  });
});

/* ── Start ─────────────────────────────────────────── */
async function start() {
  const { startScheduler } = require('./services/scheduler');
startScheduler();
  console.log('\n  ╔═══════════════════════════════════╗');
  console.log('  ║       CareerPath AI — API         ║');
  console.log('  ╚═══════════════════════════════════╝\n');

  // Test database
  const dbOk = await db.testConnection();
  if (!dbOk) {
    console.error('  ✗ Cannot reach database. Check DATABASE_URL in .env');
    console.error('  Continuing anyway — some routes will fail.\n');
  }

  // Check Claude API key
  if (process.env.ANTHROPIC_API_KEY) {
    console.log('  ✓ Claude API key configured');
  } else {
    console.log('  ⚠ No ANTHROPIC_API_KEY — AI features will use fallback responses');
  }

  app.listen(PORT, () => {
    console.log(`\n  ✓ Server running on http://localhost:${PORT}`);
    console.log(`  ✓ API base: http://localhost:${PORT}/api`);
    console.log(`  ✓ Health:   http://localhost:${PORT}/api/health\n`);
  });
}

start();
