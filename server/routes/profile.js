/* ═══════════════════════════════════════════════════════
   routes/profile.js — Profile & onboarding data
   ═══════════════════════════════════════════════════════ */
const router = require('express').Router();
const db     = require('../config/db');
const { auth } = require('../middleware/auth');

// All profile routes require auth
router.use(auth);

/* ── PUT /api/profile — update user profile ────────── */
router.put('/', async (req, res) => {
  try {
    const { firstName, lastName, university, course, year } = req.body;
    const { rows } = await db.query(
      `UPDATE users SET
        first_name    = COALESCE($2, first_name),
        last_name     = COALESCE($3, last_name),
        university    = COALESCE($4, university),
        course        = COALESCE($5, course),
        year_of_study = COALESCE($6, year_of_study),
        updated_at    = NOW()
       WHERE id = $1
       RETURNING id, first_name, last_name, email, university, course, year_of_study`,
      [req.user.id, firstName, lastName, university, course, year]
    );
    res.json({ user: rows[0] });
  } catch (err) {
    console.error('Update profile error:', err.message);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

/* ── PUT /api/profile/preferences — onboarding answers */
router.put('/preferences', async (req, res) => {
  try {
    const { workStyle, motivation, challenge, coachStyle, urgency, timeline } = req.body;
    await db.query(
      `INSERT INTO user_preferences (user_id, work_style, motivation, challenge, coach_style, urgency, timeline)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id)
       DO UPDATE SET
         work_style  = COALESCE($2, user_preferences.work_style),
         motivation  = COALESCE($3, user_preferences.motivation),
         challenge   = COALESCE($4, user_preferences.challenge),
         coach_style = COALESCE($5, user_preferences.coach_style),
         urgency     = COALESCE($6, user_preferences.urgency),
         timeline    = COALESCE($7, user_preferences.timeline),
         updated_at  = NOW()`,
      [req.user.id, workStyle||'', motivation||'', challenge||'', coachStyle||'', urgency||'', timeline||'6 months']
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Save preferences error:', err.message);
    res.status(500).json({ error: 'Failed to save preferences' });
  }
});

/* ── PUT /api/profile/goals — save selected goal titles (onboarding) */
router.put('/goals', async (req, res) => {
  try {
    const { goals } = req.body; // array of title strings
    if (!Array.isArray(goals)) {
      return res.status(400).json({ error: 'goals must be an array of strings' });
    }

    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      // Replace existing
      await client.query('DELETE FROM user_goals WHERE user_id = $1', [req.user.id]);
      for (const title of goals) {
        await client.query(
          'INSERT INTO user_goals (user_id, title) VALUES ($1, $2)',
          [req.user.id, title]
        );
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    res.json({ success: true, goals });
  } catch (err) {
    console.error('Save user goals error:', err.message);
    res.status(500).json({ error: 'Failed to save goals' });
  }
});

/* ── PUT /api/profile/companies — save target companies */
router.put('/companies', async (req, res) => {
  try {
    const { companies } = req.body; // array of company name strings
    if (!Array.isArray(companies)) {
      return res.status(400).json({ error: 'companies must be an array of strings' });
    }

    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM user_companies WHERE user_id = $1', [req.user.id]);
      for (const name of companies) {
        await client.query(
          'INSERT INTO user_companies (user_id, company_name) VALUES ($1, $2)',
          [req.user.id, name]
        );
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    res.json({ success: true, companies });
  } catch (err) {
    console.error('Save companies error:', err.message);
    res.status(500).json({ error: 'Failed to save companies' });
  }
});

module.exports = router;
