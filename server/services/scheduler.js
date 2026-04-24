/* ═══════════════════════════════════════════════════════
   services/scheduler.js — Proactive nudges
   ═══════════════════════════════════════════════════════
   Runs periodic checks on all users and generates
   nudge messages for overdue tasks, upcoming deadlines,
   and unsent drafts. Simulates push notifications.

   In production, you'd send emails or WhatsApp messages.
   For the hackathon demo, it writes to a nudges table
   that the frontend polls.
   ═══════════════════════════════════════════════════════ */
const db = require('../config/db');

// Check interval: every 2 hours in production, every 30s for demo
const INTERVAL_MS = process.env.NODE_ENV === 'production'
  ? 2 * 60 * 60 * 1000
  : 30 * 1000;

let running = false;

/**
 * Start the proactive nudge scheduler
 */
function startScheduler() {
  if (running) return;
  running = true;

  console.log('  ✓ Proactive nudge scheduler started');
  console.log(`    Checking every ${INTERVAL_MS / 1000}s`);

  // Run immediately on startup, then on interval
  setTimeout(() => runNudgeCheck(), 5000);
  setInterval(() => runNudgeCheck(), INTERVAL_MS);
}

/**
 * Main nudge check — scans all users
 */
async function runNudgeCheck() {
  try {
    // Find users with overdue tasks
    const { rows: overdueUsers } = await db.query(`
      SELECT DISTINCT t.user_id, u.first_name, t.title AS task_title, t.due_date
      FROM tasks t
      JOIN users u ON u.id = t.user_id
      WHERE t.done = false
        AND t.due_date != 'No due date'
        AND t.created_at > NOW() - INTERVAL '30 days'
      ORDER BY t.user_id
      LIMIT 50
    `);

    for (const row of overdueUsers) {
      await createNudge(
        row.user_id,
        'overdue_task',
        `Hey ${row.first_name}, "${row.task_title}" was due ${row.due_date} and isn't done yet. Can you tackle it today?`,
        { taskTitle: row.task_title, dueDate: row.due_date }
      );
    }

    // Find users with unsent drafts older than 2 days
    const { rows: staleDrafts } = await db.query(`
      SELECT DISTINCT d.user_id, u.first_name, d.recipient_name
      FROM outreach_drafts d
      JOIN users u ON u.id = d.user_id
      WHERE d.status = 'Draft'
        AND d.updated_at < NOW() - INTERVAL '2 days'
      LIMIT 20
    `);

    for (const row of staleDrafts) {
      await createNudge(
        row.user_id,
        'unsent_draft',
        `${row.first_name}, your message to ${row.recipient_name} has been sitting as a draft. The longer you wait, the colder the lead gets. Review and send it today?`,
        { recipientName: row.recipient_name }
      );
    }

    // Find users who haven't opened the app in 3+ days (no chat messages)
    const { rows: inactiveUsers } = await db.query(`
      SELECT u.id AS user_id, u.first_name
      FROM users u
      WHERE u.updated_at < NOW() - INTERVAL '3 days'
        AND NOT EXISTS (
          SELECT 1 FROM chat_messages cm
          WHERE cm.user_id = u.id
          AND cm.created_at > NOW() - INTERVAL '3 days'
        )
      LIMIT 20
    `);

    for (const row of inactiveUsers) {
      await createNudge(
        row.user_id,
        'inactive',
        `Hey ${row.first_name}, haven't seen you in a few days. Your goals won't chase themselves. Come back and let's make progress together.`,
        {}
      );
    }

    if (overdueUsers.length + staleDrafts.length + inactiveUsers.length > 0) {
      console.log(`  📬 Nudges: ${overdueUsers.length} overdue, ${staleDrafts.length} stale drafts, ${inactiveUsers.length} inactive`);
    }
  } catch (err) {
    // Don't crash the server if nudge check fails
    if (!err.message.includes('does not exist')) {
      console.error('  Nudge check error:', err.message);
    }
  }
}

/**
 * Create a nudge record (avoids duplicates within 24h)
 */
async function createNudge(userId, type, message, metadata) {
  try {
    // Check for recent duplicate
    const { rows: existing } = await db.query(`
      SELECT id FROM nudges
      WHERE user_id = $1 AND type = $2
      AND created_at > NOW() - INTERVAL '24 hours'
      LIMIT 1
    `, [userId, type]);

    if (existing.length > 0) return;

    await db.query(`
      INSERT INTO nudges (user_id, type, message, metadata, read)
      VALUES ($1, $2, $3, $4, false)
    `, [userId, type, message, JSON.stringify(metadata)]);
  } catch (err) {
    // Silently skip if nudges table doesn't exist yet
  }
}

module.exports = { startScheduler };
