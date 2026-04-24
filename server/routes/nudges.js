/* ═══════════════════════════════════════════════════════
   routes/nudges.js — Proactive notification feed
   ═══════════════════════════════════════════════════════ */
const router = require('express').Router();
const db     = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

/* ── GET /api/nudges — unread nudges ───────────────── */
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, type, message, metadata, created_at
       FROM nudges
       WHERE user_id = $1 AND read = false
       ORDER BY created_at DESC
       LIMIT 10`,
      [req.user.id]
    );
    res.json({ nudges: rows });
  } catch (err) {
    res.json({ nudges: [] });
  }
});

/* ── PATCH /api/nudges/:id/read — dismiss a nudge ──── */
router.patch('/:id/read', async (req, res) => {
  try {
    await db.query(
      'UPDATE nudges SET read = true WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to dismiss nudge' });
  }
});

/* ── DELETE /api/nudges — clear all nudges ─────────── */
router.delete('/', async (req, res) => {
  try {
    await db.query('UPDATE nudges SET read = true WHERE user_id = $1', [req.user.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear nudges' });
  }
});

module.exports = router;
