/* ═══════════════════════════════════════════════════════
   routes/prep.js — Conversation preparation
   ═══════════════════════════════════════════════════════ */
const router  = require('express').Router();
const db      = require('../config/db');
const { auth } = require('../middleware/auth');

// Load Claude at startup
let claude = null;
try {
  claude = require('../services/claude');
} catch (e) {
  console.warn('  ⚠ Prep route: Claude unavailable:', e.message);
}

router.use(auth);

/* ── GET /api/prep/:contactId — get prep for a contact */
router.get('/:contactId', async (req, res) => {
  try {
    const { rows: contactRows } = await db.query(
      'SELECT * FROM network_contacts WHERE id = $1 AND user_id = $2',
      [req.params.contactId, req.user.id]
    );

    if (contactRows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const contact = contactRows[0];

    const { rows: userRows } = await db.query(
      `SELECT u.first_name, u.last_name, u.university, u.course, u.year_of_study
       FROM users u WHERE u.id = $1`,
      [req.user.id]
    );
    const user = userRows[0];

    const goalsRes = await db.query('SELECT title FROM user_goals WHERE user_id = $1', [req.user.id]);

    const userProfile = {
      firstName: user.first_name,
      lastName: user.last_name,
      university: user.university,
      course: user.course,
      year: user.year_of_study,
      goals: goalsRes.rows.map(r => r.title),
    };

    let prep = null;

    if (claude && process.env.ANTHROPIC_API_KEY) {
      try {
        console.log(`  🎭 Generating prep for ${contact.name} via Claude`);
        prep = await claude.prepConversation(userProfile, contact);
        console.log('  ✓ Prep generated');
      } catch (e) {
        console.error('  ✗ Claude prep error:', e.message);
      }
    }

    // Fallback
    if (!prep) {
      prep = {
        background: `${contact.name} works as ${contact.role}. ${contact.reason || ''}`,
        iceBreaker: "Ask about their career journey and what advice they'd give students in your position.",
        yourAsk: "Be specific: internship advice and whether they'd be open to an introduction.",
        watchOut: "Don't ask for a referral on the first call. Build the relationship first.",
        theirInterest: "They may enjoy mentoring and giving back to the student community.",
      };
    }

    res.json({
      contact: {
        id: contact.id,
        name: contact.name,
        initials: contact.initials,
        role: contact.role,
        bgColor: contact.bg_color,
        textColor: contact.text_color,
      },
      prep,
    });
  } catch (err) {
    console.error('Prep error:', err.message);
    res.status(500).json({ error: 'Failed to generate prep' });
  }
});

module.exports = router;
