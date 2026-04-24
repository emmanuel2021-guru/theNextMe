/* ═══════════════════════════════════════════════════════
   routes/chat.js — AI Coach conversation
   ═══════════════════════════════════════════════════════ */
const router  = require('express').Router();
const db      = require('../config/db');
const { auth } = require('../middleware/auth');

// Load Claude service at startup (not inside try/catch per-request)
let claude = null;
try {
  claude = require('../services/claude');
  console.log('  ✓ Chat route: Claude service loaded');
} catch (e) {
  console.warn('  ⚠ Chat route: Claude service unavailable:', e.message);
}

router.use(auth);

/* ── GET /api/chat/history — get chat messages ─────── */
router.get('/history', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const { rows } = await db.query(
      `SELECT id, role, content, actions, created_at
       FROM chat_messages
       WHERE user_id = $1
       ORDER BY created_at ASC
       LIMIT $2`,
      [req.user.id, limit]
    );
    res.json({ messages: rows });
  } catch (err) {
    console.error('Chat history error:', err.message);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

/* ── POST /api/chat — send message, get AI reply ───── */
router.post('/', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });

    // Load user profile for context
    const { rows: userRows } = await db.query(
      `SELECT u.first_name, u.last_name, u.university, u.course, u.year_of_study,
              p.coach_style, p.challenge, p.motivation
       FROM users u
       LEFT JOIN user_preferences p ON p.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    const profile = userRows[0] || {};

    const goalsRes = await db.query('SELECT title FROM user_goals WHERE user_id = $1', [req.user.id]);
    const cosRes   = await db.query('SELECT company_name FROM user_companies WHERE user_id = $1', [req.user.id]);

    const userProfile = {
      firstName: profile.first_name,
      lastName: profile.last_name,
      university: profile.university,
      course: profile.course,
      year: profile.year_of_study,
      coachStyle: profile.coach_style,
      challenge: profile.challenge,
      motivation: profile.motivation,
      goals: goalsRes.rows.map(r => r.title),
      companies: cosRes.rows.map(r => r.company_name),
    };

    // Load recent chat history BEFORE saving the new message
    // (to avoid duplicating it in the Claude context)
    const { rows: history } = await db.query(
      `SELECT role, content FROM chat_messages
       WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [req.user.id]
    );

    // Clean the history for Claude API:
    // 1. Reverse to chronological order
    // 2. Map 'ai' → 'assistant'
    // 3. Ensure it starts with 'user' (drop leading assistant messages)
    // 4. Ensure strict alternation (merge consecutive same-role messages)
    let cleanHistory = history.reverse().map(msg => ({
      role: msg.role === 'ai' ? 'assistant' : 'user',
      content: msg.content,
    }));

    // Drop leading assistant messages (Claude API requires user first)
    while (cleanHistory.length > 0 && cleanHistory[0].role === 'assistant') {
      cleanHistory.shift();
    }

    // Merge consecutive same-role messages
    const merged = [];
    for (const msg of cleanHistory) {
      if (merged.length > 0 && merged[merged.length - 1].role === msg.role) {
        merged[merged.length - 1].content += '\n' + msg.content;
      } else {
        merged.push({ ...msg });
      }
    }

    // Now save the user message to DB
    await db.query(
      `INSERT INTO chat_messages (user_id, role, content) VALUES ($1, 'user', $2)`,
      [req.user.id, message]
    );

    // Get AI response
    let aiText;
    let actions = [];

    if (claude && process.env.ANTHROPIC_API_KEY) {
      try {
        console.log(`  💬 Sending to Claude (${merged.length} history msgs + new message)`);
        aiText = await claude.coachChat(userProfile, merged, message);
        actions = suggestActions(message);
        console.log('  ✓ Claude responded');
      } catch (e) {
        console.error('  ✗ Claude chat error:', e.message);
        // Fall through to fallback below
      }
    }

    // Fallback if Claude didn't respond
    if (!aiText) {
      console.log('  → Using fallback reply (no Claude)');
      const fallback = getFallbackReply(message, userProfile.firstName);
      aiText  = fallback.text;
      actions = fallback.actions;
    }

    // Save AI response
    await db.query(
      `INSERT INTO chat_messages (user_id, role, content, actions) VALUES ($1, 'ai', $2, $3)`,
      [req.user.id, aiText, actions]
    );

    res.json({
      reply: {
        role: 'ai',
        content: aiText,
        actions: actions,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(500).json({ error: 'Failed to process message' });
  }
});

/* ── DELETE /api/chat — clear chat history ─────────── */
router.delete('/', async (req, res) => {
  try {
    await db.query('DELETE FROM chat_messages WHERE user_id = $1', [req.user.id]);
    res.json({ success: true });
  } catch (err) {
    console.error('Clear chat error:', err.message);
    res.status(500).json({ error: 'Failed to clear chat' });
  }
});

/* ── Helpers ───────────────────────────────────────── */
function suggestActions(text) {
  const t = text.toLowerCase();
  if (t.includes('interview') || t.includes('mock'))   return ['Start mock now', 'Schedule for later'];
  if (t.includes('cover') || t.includes('letter'))     return ['Yes, full letter', 'Edit draft'];
  if (t.includes('remind'))                            return ['Looks good!', 'Edit reminders'];
  if (t.includes('progress') || t.includes('how am i'))return ['Show details', 'Set new goal'];
  return ['Tell me more', 'Set reminder', 'View goals'];
}

function getFallbackReply(text, firstName) {
  const t = text.toLowerCase();
  const name = firstName || 'there';

  if (t.includes('interview') || t.includes('mock')) {
    return {
      text: `Great — let's practise right now. Here's a classic question: **Design a URL shortener like bit.ly.** Think out loud and I'll give you real, specific feedback. Ready?`,
      actions: ['Start mock now', 'Schedule for later'],
    };
  }
  if (t.includes('cover') || t.includes('letter')) {
    return {
      text: `Here's a strong opening for your cover letter:\n\n*"As a final-year student, I've spent three years building scalable applications and contributing to open source projects that have reached 5,000+ users. I'm applying because..."*\n\nWant me to complete the full letter?`,
      actions: ['Yes, full letter', 'Edit draft'],
    };
  }
  if (t.includes('remind')) {
    return {
      text: `Done! I've noted your reminders. I'll nudge you if you miss one. 💪`,
      actions: ['Looks good!', 'Edit reminders'],
    };
  }

  const defaults = [
    `That's a great question, ${name}! Based on your profile, I'd focus on your top goal first. Want me to help you prepare or review your materials?`,
    `I hear you, ${name}. Consistency beats perfection every time. Even 30 focused minutes a day compounds into something remarkable. What's the one thing standing in your way right now?`,
    `Solid progress! You're ahead of where most students are at this stage. Let's keep the momentum. What's your biggest challenge this week, ${name}?`,
  ];

  return {
    text: defaults[Math.floor(Math.random() * defaults.length)],
    actions: ['Tell me more', 'Set reminder', 'View goals'],
  };
}

module.exports = router;
