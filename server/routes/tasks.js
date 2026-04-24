/* ═══════════════════════════════════════════════════════
   routes/tasks.js — CRUD for tasks linked to goals
   ═══════════════════════════════════════════════════════ */
const router = require('express').Router();
const db     = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

/* ── GET /api/tasks — list tasks, optionally by goal ── */
router.get('/', async (req, res) => {
  try {
    const { goalId, done, limit } = req.query;
    let sql = 'SELECT * FROM tasks WHERE user_id = $1';
    const params = [req.user.id];

    if (goalId) {
      params.push(goalId);
      sql += ` AND goal_id = $${params.length}`;
    }
    if (done !== undefined) {
      params.push(done === 'true');
      sql += ` AND done = $${params.length}`;
    }

    sql += ' ORDER BY done ASC, created_at DESC';

    if (limit) {
      params.push(parseInt(limit));
      sql += ` LIMIT $${params.length}`;
    }

    const { rows } = await db.query(sql, params);

    res.json({ tasks: rows });
  } catch (err) {
    console.error('Get tasks error:', err.message);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

/* ── GET /api/tasks/stats — aggregate task stats ───── */
router.get('/stats', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE done)::int AS done
       FROM tasks WHERE user_id = $1`,
      [req.user.id]
    );
    const { total, done } = rows[0];
    res.json({ total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 });
  } catch (err) {
    console.error('Task stats error:', err.message);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/* ── POST /api/tasks — create a task ───────────────── */
router.post('/', async (req, res) => {
  try {
    const { goalId, title, dueDate, priority } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    // Verify the goal belongs to this user (if provided)
    if (goalId) {
      const { rows: gCheck } = await db.query(
        'SELECT id FROM goals WHERE id = $1 AND user_id = $2',
        [goalId, req.user.id]
      );
      if (gCheck.length === 0) {
        return res.status(400).json({ error: 'Goal not found' });
      }
    }

    const { rows } = await db.query(
      `INSERT INTO tasks (user_id, goal_id, title, due_date, priority)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.user.id, goalId || null, title, dueDate || 'No due date', priority || 'medium']
    );

    res.status(201).json({ task: rows[0] });
  } catch (err) {
    console.error('Create task error:', err.message);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

/* ── PUT /api/tasks/:id — update a task ────────────── */
router.put('/:id', async (req, res) => {
  try {
    const { title, dueDate, priority, done, goalId } = req.body;

    const { rows } = await db.query(
      `UPDATE tasks SET
        title    = COALESCE($3, title),
        due_date = COALESCE($4, due_date),
        priority = COALESCE($5, priority),
        done     = COALESCE($6, done),
        goal_id  = COALESCE($7, goal_id),
        updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id, title, dueDate, priority, done, goalId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ task: rows[0] });
  } catch (err) {
    console.error('Update task error:', err.message);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

/* ── PATCH /api/tasks/:id/toggle — toggle done ─────── */
router.patch('/:id/toggle', async (req, res) => {
  try {
    const { rows } = await db.query(
      `UPDATE tasks SET done = NOT done, updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ task: rows[0] });
  } catch (err) {
    console.error('Toggle task error:', err.message);
    res.status(500).json({ error: 'Failed to toggle task' });
  }
});

/* ── DELETE /api/tasks/:id — delete a task ─────────── */
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM tasks WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (rowCount === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Delete task error:', err.message);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;
