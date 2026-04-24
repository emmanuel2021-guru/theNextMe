/* ═══════════════════════════════════════════════════════
   routes/analytics.js — Progress analytics data
   ═══════════════════════════════════════════════════════ */
const router = require('express').Router();
const db     = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

/* ── GET /api/analytics/weekly — tasks completed per day (last 14 days) */
router.get('/weekly', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        DATE(updated_at) AS day,
        COUNT(*)::int AS completed
      FROM tasks
      WHERE user_id = $1
        AND done = true
        AND updated_at >= NOW() - INTERVAL '14 days'
      GROUP BY DATE(updated_at)
      ORDER BY day ASC
    `, [req.user.id]);

    // Fill in missing days with 0
    const data = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      const found = rows.find(r => r.day && r.day.toISOString().split('T')[0] === key);
      data.push({ day: key, label: label, completed: found ? found.completed : 0 });
    }

    // Also get overall stats
    const { rows: statsRows } = await db.query(`
      SELECT
        COUNT(*)::int AS total_tasks,
        COUNT(*) FILTER (WHERE done)::int AS done_tasks,
        COUNT(DISTINCT goal_id)::int AS active_goals
      FROM tasks WHERE user_id = $1
    `, [req.user.id]);

    const { rows: streakRows } = await db.query(`
      SELECT COUNT(DISTINCT DATE(updated_at))::int AS active_days
      FROM tasks
      WHERE user_id = $1 AND done = true AND updated_at >= NOW() - INTERVAL '14 days'
    `, [req.user.id]);

    res.json({
      daily: data,
      stats: {
        totalTasks: statsRows[0]?.total_tasks || 0,
        doneTasks: statsRows[0]?.done_tasks || 0,
        activeGoals: statsRows[0]?.active_goals || 0,
        activeDays: streakRows[0]?.active_days || 0,
      },
    });
  } catch (err) {
    console.error('Analytics error:', err.message);
    res.status(500).json({ error: 'Failed to load analytics' });
  }
});

module.exports = router;
