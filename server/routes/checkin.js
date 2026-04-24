/* ═══════════════════════════════════════════════════════
   routes/checkin.js — Stateful AI check-ins
   ═══════════════════════════════════════════════════════
   GET /api/checkin — Generates a personalized check-in
   by querying the database for the student's actual
   tasks, deadlines, and progress. This is the feature
   that makes the AI feel like a real mentor.
   ═══════════════════════════════════════════════════════ */
const router = require('express').Router();
const db     = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

/* ── GET /api/checkin — smart AI check-in ──────────── */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;

    // ── Pull real data from the database ──────────
    const [
      userRes,
      goalsRes,
      overdueRes,
      upcomingRes,
      statsRes,
      recentChatRes,
      connectionsRes,
      draftsRes,
    ] = await Promise.all([
      // User profile
      db.query(
        `SELECT u.first_name, u.course, u.university,
                p.coach_style, p.motivation, p.urgency
         FROM users u LEFT JOIN user_preferences p ON p.user_id = u.id
         WHERE u.id = $1`, [userId]
      ),
      // Active goals
      db.query(
        `SELECT title, deadline FROM goals WHERE user_id = $1 AND status = 'active'`, [userId]
      ),
      // Overdue tasks (due date in the past, not done)
      db.query(
        `SELECT title, due_date FROM tasks
         WHERE user_id = $1 AND done = false
         AND due_date != 'No due date'
         AND to_date(due_date, 'Mon DD, YYYY') < CURRENT_DATE
         ORDER BY created_at ASC LIMIT 5`, [userId]
      ),
      // Upcoming tasks (next 7 days)
      db.query(
        `SELECT title, due_date FROM tasks
         WHERE user_id = $1 AND done = false
         AND due_date != 'No due date'
         AND to_date(due_date, 'Mon DD, YYYY') BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
         ORDER BY created_at ASC LIMIT 5`, [userId]
      ),
      // Overall stats
      db.query(
        `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE done)::int AS done
         FROM tasks WHERE user_id = $1`, [userId]
      ),
      // Last chat message
      db.query(
        `SELECT content FROM chat_messages
         WHERE user_id = $1 AND role = 'user'
         ORDER BY created_at DESC LIMIT 1`, [userId]
      ),
      // Connection count
      db.query(
        `SELECT COUNT(*)::int AS c FROM network_contacts
         WHERE user_id = $1 AND connected = true`, [userId]
      ),
      // Unsent drafts
      db.query(
        `SELECT recipient_name, status FROM outreach_drafts
         WHERE user_id = $1 AND status = 'Draft'
         ORDER BY updated_at DESC LIMIT 3`, [userId]
      ),
    ]);

    const user = userRes.rows[0] || {};
    const goals = goalsRes.rows;
    const overdue = overdueRes.rows;
    const upcoming = upcomingRes.rows;
    const stats = statsRes.rows[0] || { total: 0, done: 0 };
    const lastChat = recentChatRes.rows[0]?.content || '';
    const connections = connectionsRes.rows[0]?.c || 0;
    const unsentDrafts = draftsRes.rows;

    // ── Build the context snapshot ────────────────
    const snapshot = {
      name: user.first_name || 'there',
      coachStyle: user.coach_style || 'Warm & encouraging',
      motivation: user.motivation || '',
      urgency: user.urgency || '',
      course: user.course || '',
      university: user.university || '',
      goals: goals.map(g => `${g.title} (deadline: ${g.deadline})`),
      overdueTasks: overdue.map(t => `"${t.title}" — was due ${t.due_date}`),
      upcomingTasks: upcoming.map(t => `"${t.title}" — due ${t.due_date}`),
      completionRate: stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0,
      totalTasks: stats.total,
      doneTasks: stats.done,
      connections,
      unsentDrafts: unsentDrafts.map(d => `Draft to ${d.recipient_name} (${d.status})`),
      lastUserMessage: lastChat,
    };

    // ── Generate the check-in message ─────────────
    let message;
    let actions;

    try {
      const claude = require('../services/claude');

      const systemPrompt = `You are CareerPath AI Coach. You are doing a CHECK-IN with a student.
Your style: ${snapshot.coachStyle}.

CRITICAL: You have access to their REAL data below. Reference SPECIFIC tasks, deadlines, and names.
Do NOT ask generic questions. Ask about specific things you see in their data.

If they have overdue tasks, call them out (kindly but directly).
If they have unsent drafts, nudge them to send.
If their completion rate is low, acknowledge it and help.
If they're doing well, celebrate specific wins.

Keep it to 2-3 sentences. End with one clear action they should take RIGHT NOW.`;

      const userMessage = `Here is the student's current state:
Name: ${snapshot.name}
Course: ${snapshot.course} at ${snapshot.university}
Goals: ${snapshot.goals.join('; ') || 'None set'}
Overdue tasks: ${snapshot.overdueTasks.join('; ') || 'None'}
Upcoming this week: ${snapshot.upcomingTasks.join('; ') || 'Nothing scheduled'}
Completion rate: ${snapshot.completionRate}% (${snapshot.doneTasks}/${snapshot.totalTasks} tasks)
Connections made: ${snapshot.connections}
Unsent drafts: ${snapshot.unsentDrafts.join('; ') || 'None'}
Last thing they told you: "${snapshot.lastUserMessage || 'No recent messages'}"

Generate a personalized check-in message.`;

      message = await claude.callClaude(systemPrompt, userMessage, 300);
      actions = generateActions(snapshot);
    } catch {
      // Fallback — still uses real data
      message = generateFallbackCheckin(snapshot);
      actions = generateActions(snapshot);
    }

    // Save as a chat message
    await db.query(
      `INSERT INTO chat_messages (user_id, role, content, actions) VALUES ($1, 'ai', $2, $3)`,
      [userId, message, actions]
    );

    res.json({
      checkin: {
        message,
        actions,
        snapshot,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Check-in error:', err.message);
    res.status(500).json({ error: 'Failed to generate check-in' });
  }
});

/**
 * Generate contextual action buttons based on real data
 */
function generateActions(snapshot) {
  const actions = [];

  if (snapshot.overdueTasks.length > 0) {
    actions.push('Review overdue tasks');
  }
  if (snapshot.unsentDrafts.length > 0) {
    actions.push('Send pending draft');
  }
  if (snapshot.connections < 5) {
    actions.push('Find new connections');
  }
  if (snapshot.upcomingTasks.length > 0) {
    actions.push('View this week\'s tasks');
  }

  // Always include a positive action
  if (actions.length === 0) {
    actions.push('Set a new goal', 'Browse opportunities');
  }

  return actions.slice(0, 3);
}

/**
 * Fallback check-in using real data but no Claude
 */
function generateFallbackCheckin(s) {
  const name = s.name;

  if (s.overdueTasks.length > 0) {
    const task = s.overdueTasks[0];
    return `Hey ${name}, I noticed ${task} and it still isn't done. I know things get busy, but this one's slipping. Can you knock it out today? Your ${s.completionRate}% completion rate could use a boost.`;
  }

  if (s.unsentDrafts.length > 0) {
    const draft = s.unsentDrafts[0];
    return `${name}, you've got a ${draft} sitting there waiting to be sent. The longer you wait, the less relevant it becomes. Want to review it and hit send today?`;
  }

  if (s.upcomingTasks.length > 0) {
    const task = s.upcomingTasks[0];
    return `Looking at your week, ${name} — ${task} is coming up. You're at ${s.completionRate}% overall, which is solid. Let's make sure this one doesn't slip.`;
  }

  if (s.completionRate >= 70) {
    return `${name}, you're crushing it — ${s.completionRate}% completion rate with ${s.doneTasks} tasks done. Keep this energy going. What's next on your radar?`;
  }

  return `Hey ${name}, let's check in. You've completed ${s.doneTasks} of ${s.totalTasks} tasks (${s.completionRate}%). What's blocking you right now? Be honest with me.`;
}

module.exports = router;
