/* ═══════════════════════════════════════════════════════
   routes/goals.js — CRUD for career goals
   ═══════════════════════════════════════════════════════ */
const router = require('express').Router();
const db     = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

/* ── GET /api/goals — list all goals for user ──────── */
router.get('/', async (req, res) => {
  try {
    const { rows: goals } = await db.query(
      `SELECT id, title, category, deadline, status, color, badge_cls, chips, created_at
       FROM goals WHERE user_id = $1 ORDER BY created_at ASC`,
      [req.user.id]
    );

    // Attach task stats to each goal
    for (const g of goals) {
      const { rows: stats } = await db.query(
        `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE done)::int AS done
         FROM tasks WHERE goal_id = $1`,
        [g.id]
      );
      g.taskCount = stats[0].total;
      g.tasksDone = stats[0].done;
      g.progress  = g.taskCount > 0 ? Math.round((g.tasksDone / g.taskCount) * 100) : 0;
    }

    res.json({ goals });
  } catch (err) {
    console.error('Get goals error:', err.message);
    res.status(500).json({ error: 'Failed to fetch goals' });
  }
});

/* ── POST /api/goals — create a new goal ───────────── */
router.post('/', async (req, res) => {
  try {
    const { title, category, deadline, color, badgeCls, chips } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Goal title is required' });
    }

    const colors = ['var(--primary)', 'var(--violet)', 'var(--teal)', 'var(--amber)', 'var(--coral)'];
    const badges = ['badge-purple', 'badge-violet', 'badge-teal', 'badge-amber', 'badge-coral'];

    // Pick a color based on how many goals the user already has
    const { rows: countRows } = await db.query(
      'SELECT COUNT(*)::int AS c FROM goals WHERE user_id = $1', [req.user.id]
    );
    const idx = countRows[0].c % colors.length;

    const { rows } = await db.query(
      `INSERT INTO goals (user_id, title, category, deadline, color, badge_cls, chips)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.user.id,
        title,
        category || 'Other',
        deadline || 'No deadline',
        color || colors[idx],
        badgeCls || badges[idx],
        chips || ['Just started'],
      ]
    );

    const goal = rows[0];
    goal.taskCount = 0;
    goal.tasksDone = 0;
    goal.progress  = 0;

    res.status(201).json({ goal });
  } catch (err) {
    console.error('Create goal error:', err.message);
    res.status(500).json({ error: 'Failed to create goal' });
  }
});

/* ── PUT /api/goals/:id — update a goal ────────────── */
router.put('/:id', async (req, res) => {
  try {
    const { title, category, deadline, status, chips } = req.body;

    const { rows } = await db.query(
      `UPDATE goals SET
        title    = COALESCE($3, title),
        category = COALESCE($4, category),
        deadline = COALESCE($5, deadline),
        status   = COALESCE($6, status),
        chips    = COALESCE($7, chips),
        updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id, title, category, deadline, status, chips]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    res.json({ goal: rows[0] });
  } catch (err) {
    console.error('Update goal error:', err.message);
    res.status(500).json({ error: 'Failed to update goal' });
  }
});

/* ── DELETE /api/goals/:id — delete a goal ─────────── */
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM goals WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (rowCount === 0) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Delete goal error:', err.message);
    res.status(500).json({ error: 'Failed to delete goal' });
  }
});

module.exports = router;
