/* ═══════════════════════════════════════════════════════
   routes/outreach.js — Outreach draft management
   ═══════════════════════════════════════════════════════ */
const router  = require('express').Router();
const db      = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

/* ── GET /api/outreach — list all drafts ───────────── */
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM outreach_drafts WHERE user_id = $1 ORDER BY updated_at DESC',
      [req.user.id]
    );
    res.json({ drafts: rows });
  } catch (err) {
    console.error('Get drafts error:', err.message);
    res.status(500).json({ error: 'Failed to fetch drafts' });
  }
});

/* ── POST /api/outreach — create a new draft ───────── */
router.post('/', async (req, res) => {
  try {
    const { contactId, recipientName, recipientRole, message, initials, bgColor, textColor } = req.body;
    if (!recipientName || !message) {
      return res.status(400).json({ error: 'Recipient name and message are required' });
    }
    const init = initials || recipientName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const { rows } = await db.query(
      `INSERT INTO outreach_drafts
        (user_id, contact_id, recipient_name, recipient_role, initials, bg_color, text_color, message, status, status_cls)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [req.user.id, contactId || null, recipientName, recipientRole || '', init,
       bgColor || '#EDE8FF', textColor || 'var(--violet-t)', message, 'Draft', 'badge-amber']
    );
    res.status(201).json({ draft: rows[0] });
  } catch (err) {
    console.error('Create draft error:', err.message);
    res.status(500).json({ error: 'Failed to create draft' });
  }
});

/* ── PUT /api/outreach/:id — update a draft ────────── */
router.put('/:id', async (req, res) => {
  try {
    const { message, status, statusCls } = req.body;

    // Set sent_at when status changes to 'Sent'
    const { rows } = await db.query(
      `UPDATE outreach_drafts SET
        message    = COALESCE($3, message),
        status     = COALESCE($4, status),
        status_cls = COALESCE($5, status_cls),
        sent_at    = CASE WHEN $4 = 'Sent' AND sent_at IS NULL THEN NOW() ELSE sent_at END,
        updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id, message, status, statusCls]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Draft not found' });
    }

    res.json({ draft: rows[0] });
  } catch (err) {
    console.error('Update draft error:', err.message);
    res.status(500).json({ error: 'Failed to update draft' });
  }
});

/* ── POST /api/outreach/:id/improve — AI-improve a draft */
router.post('/:id/improve', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM outreach_drafts WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Draft not found' });
    }
    const draft = rows[0];

    let improved;
    try {
      const claude = require('../services/claude');
      improved = await claude.improveDraft(draft.message, draft.recipient_name, draft.recipient_role);
    } catch (e) {
      improved = draft.message + '\n\nP.S. I admire the work you do and would truly value your perspective.';
    }

    const { rows: updated } = await db.query(
      `UPDATE outreach_drafts SET message = $3, status = 'Ready', status_cls = 'badge-teal', updated_at = NOW()
       WHERE id = $1 AND user_id = $2 RETURNING *`,
      [req.params.id, req.user.id, improved]
    );

    res.json({ draft: updated[0] });
  } catch (err) {
    console.error('Improve draft error:', err.message);
    res.status(500).json({ error: 'Failed to improve draft' });
  }
});

/* ── DELETE /api/outreach/:id ──────────────────────── */
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM outreach_drafts WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Draft not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete draft error:', err.message);
    res.status(500).json({ error: 'Failed to delete draft' });
  }
});

module.exports = router;
