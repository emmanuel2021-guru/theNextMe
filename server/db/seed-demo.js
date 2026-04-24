/* ═══════════════════════════════════════════════════════
   db/seed-demo.js — Hackathon demo data (v2)
   ═══════════════════════════════════════════════════════
   Creates a pre-built demo account mid-journey with:
   - Task completions spread across 14 days (for chart)
   - A sent draft from 5 days ago (for follow-up reminder)
   - Overdue tasks (for nudge)

   Run: node db/seed-demo.js
   Login: demo@careerpath.ai / demo123
   ═══════════════════════════════════════════════════════ */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  console.log('\n  🌱 Seeding demo data (v2)...\n');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Clean existing demo user and all related data
    const { rows: existing } = await client.query("SELECT id FROM users WHERE email = 'demo@careerpath.ai'");
    if (existing.length > 0) {
      await client.query('DELETE FROM users WHERE id = $1', [existing[0].id]);
    }

    // ── Create demo user
    const hash = await bcrypt.hash('demo123', 12);
    const { rows: [user] } = await client.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, university, course, year_of_study)
       VALUES ('Amara', 'Adeyemi', 'demo@careerpath.ai', $1,
               'University of Lagos (UNILAG)', 'Computer Science', 'Year 4 (Final)')
       RETURNING id`, [hash]
    );
    const uid = user.id;
    console.log('  ✓ User: demo@careerpath.ai / demo123');

    // ── Preferences
    await client.query(
      `INSERT INTO user_preferences (user_id, work_style, motivation, challenge, coach_style, urgency, timeline)
       VALUES ($1, 'Mix of both', 'Continuous growth', 'Finding opportunities', 'Warm & encouraging', 'This year', '6 months')`,
      [uid]
    );

    // ── Onboarding goals + companies
    for (const t of ['Land a tech internship', 'Upskill & get certified']) {
      await client.query('INSERT INTO user_goals (user_id, title) VALUES ($1, $2)', [uid, t]);
    }
    for (const co of ['Google', 'Flutterwave', 'Microsoft', 'Andela', 'Paystack']) {
      await client.query('INSERT INTO user_companies (user_id, company_name) VALUES ($1, $2)', [uid, co]);
    }

    // ── Goals
    const { rows: [g1] } = await client.query(
      `INSERT INTO goals (user_id, title, category, deadline, status, color, badge_cls, chips)
       VALUES ($1, 'Land a software engineering internship', 'Internship', 'May 31, 2026', 'active',
               'var(--primary)', 'badge-purple', ARRAY['8 applications', '2 interviews', 'Google · Flutterwave'])
       RETURNING id`, [uid]
    );
    const { rows: [g2] } = await client.query(
      `INSERT INTO goals (user_id, title, category, deadline, status, color, badge_cls, chips)
       VALUES ($1, 'Complete AWS Cloud Practitioner cert', 'Certification', 'Jun 15, 2026', 'active',
               'var(--teal)', 'badge-teal', ARRAY['Module 4 of 9', 'Practice: 72%'])
       RETURNING id`, [uid]
    );
    const { rows: [g3] } = await client.query(
      `INSERT INTO goals (user_id, title, category, deadline, status, color, badge_cls, chips)
       VALUES ($1, 'Grow professional network to 50+', 'Networking', 'No deadline', 'active',
               'var(--amber)', 'badge-amber', ARRAY['12 of 50 connections', '4 pending replies'])
       RETURNING id`, [uid]
    );

    // ── Tasks with realistic completion dates spread across 14 days
    // daysAgo = when the task was completed (null = not done)
    const tasks = [
      // Goal 1
      { gid: g1.id, title: 'Update CV and LinkedIn profile', due: 'Apr 14, 2026', done: false, pri: 'high', daysAgo: null },
      { gid: g1.id, title: 'Research Google Nigeria internship requirements', due: 'Apr 16, 2026', done: false, pri: 'high', daysAgo: null },
      { gid: g1.id, title: 'Complete 2 mock interviews on Pramp', due: 'Apr 12, 2026', done: true, pri: 'high', daysAgo: 3 },
      { gid: g1.id, title: 'Submit Flutterwave application', due: 'Apr 20, 2026', done: false, pri: 'high', daysAgo: null },
      { gid: g1.id, title: 'Write cover letter for Google', due: 'Apr 22, 2026', done: false, pri: 'medium', daysAgo: null },
      { gid: g1.id, title: 'Practice LeetCode - 5 medium problems', due: 'Apr 10, 2026', done: true, pri: 'medium', daysAgo: 8 },
      { gid: g1.id, title: 'Review system design fundamentals', due: 'Apr 18, 2026', done: false, pri: 'medium', daysAgo: null },
      // Goal 2
      { gid: g2.id, title: 'Finish AWS Module 5 — Security', due: 'Apr 25, 2026', done: false, pri: 'medium', daysAgo: null },
      { gid: g2.id, title: 'Take practice exam #3', due: 'Apr 28, 2026', done: false, pri: 'low', daysAgo: null },
      { gid: g2.id, title: 'Complete Module 3 — Networking', due: 'Apr 8, 2026', done: true, pri: 'medium', daysAgo: 12 },
      { gid: g2.id, title: 'Complete Module 4 — Compute', due: 'Apr 13, 2026', done: true, pri: 'medium', daysAgo: 6 },
      // Goal 3
      { gid: g3.id, title: 'Send connection request to Tunde Kemi', due: 'Apr 15, 2026', done: true, pri: 'high', daysAgo: 1 },
      { gid: g3.id, title: 'Follow up with Adaeze Femi', due: 'Apr 14, 2026', done: false, pri: 'high', daysAgo: null },
      { gid: g3.id, title: 'Attend UNILAG tech meetup', due: 'Apr 24, 2026', done: false, pri: 'low', daysAgo: null },
    ];

    for (const t of tasks) {
      if (t.done && t.daysAgo !== null) {
        // Set updated_at to the specific day the task was completed
        await client.query(
          `INSERT INTO tasks (user_id, goal_id, title, due_date, priority, done, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, NOW() - INTERVAL '${t.daysAgo} days')`,
          [uid, t.gid, t.title, t.due, t.pri, t.done]
        );
      } else {
        await client.query(
          `INSERT INTO tasks (user_id, goal_id, title, due_date, priority, done)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [uid, t.gid, t.title, t.due, t.pri, t.done]
        );
      }
    }
    console.log('  ✓ ' + tasks.length + ' tasks (' + tasks.filter(function(t){return t.done}).length + ' done across 14 days)');

    // ── Network contacts
    var contacts = [
      { name: 'Tunde Kemi', init: 'TK', role: 'Software Engineer · Google Nigeria', badge: 'Strong match', bcls: 'badge-purple', bg: '#EDE8FF', color: 'var(--violet-t)', connected: true, reason: 'Ex-UNILAG CS graduate, now at Google Lagos. Has mentored 3 students this year.' },
      { name: 'Adaeze Femi', init: 'AF', role: 'Engineering Intern · Flutterwave', badge: 'Good match', bcls: 'badge-teal', bg: '#ECFDF5', color: 'var(--green-t)', connected: false, reason: 'Completed a Flutterwave internship last cycle. You share a UNILAG background.' },
      { name: 'Ifeoma Obi', init: 'IO', role: 'Technical Recruiter · Meta', badge: 'Recruiter', bcls: 'badge-amber', bg: '#FFFBEB', color: 'var(--amber-t)', connected: false, reason: "Actively posting about Meta's 2026 internship program for African universities." },
      { name: 'Chukwuemeka Okonkwo', init: 'CO', role: 'Senior SWE · Microsoft Lagos', badge: 'Strong match', bcls: 'badge-purple', bg: '#EDE8FF', color: 'var(--violet-t)', connected: true, reason: 'Runs a free weekend coding bootcamp for Nigerian university students.' },
    ];

    for (var i = 0; i < contacts.length; i++) {
      var c = contacts[i];
      await client.query(
        `INSERT INTO network_contacts (user_id, name, initials, role, badge, badge_cls, reason, bg_color, text_color, connected)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [uid, c.name, c.init, c.role, c.badge, c.bcls, c.reason, c.bg, c.color, c.connected]
      );
    }
    console.log('  ✓ ' + contacts.length + ' network contacts');

    // ── Outreach drafts (one ready, one sent 5 days ago for follow-up)
    await client.query(
      `INSERT INTO outreach_drafts (user_id, recipient_name, recipient_role, initials, bg_color, text_color, message, status, status_cls)
       VALUES ($1, 'Tunde Kemi', 'Google · Software Engineer', 'TK', '#EDE8FF', 'var(--violet-t)',
               'Hi Tunde, I came across your profile while researching software engineering career paths.

Your journey from UNILAG to Google is genuinely inspiring. I''m a final-year CS student at the University of Lagos working toward a software internship in 2026. Would you be open to a 15-minute chat? I''d love to learn from your experience.',
               'Ready', 'badge-teal')`,
      [uid]
    );

    // Sent draft — 5 days ago, should trigger follow-up reminder
    await client.query(
      `INSERT INTO outreach_drafts (user_id, recipient_name, recipient_role, initials, bg_color, text_color, message, status, status_cls, sent_at)
       VALUES ($1, 'Ifeoma Obi', 'Meta · Technical Recruiter', 'IO', '#FFFBEB', 'var(--amber-t)',
               'Hi Ifeoma, I saw your post about Meta''s 2026 internship openings for African university students.

I''m a final-year CS student at UNILAG with strong Python and backend experience. I''d love to learn more about the application process. Would you be open to connecting?',
               'Sent', 'badge-teal', NOW() - INTERVAL '5 days')`,
      [uid]
    );
    console.log('  ✓ 2 outreach drafts (1 ready, 1 sent 5 days ago)');

    // ── Chat history
    var chatMsgs = [
      { role: 'ai', content: "Hey Amara! 👋 I see you've got some exciting goals. Let's make sure you hit them. What would you like to work on first?" },
      { role: 'user', content: "I want to focus on my Google internship application. The deadline is coming up." },
      { role: 'ai', content: "Smart choice — that deadline is real. Here's what I'd prioritise:\n\n1. **Finish your CV update** — this is overdue\n2. **Research their requirements** — know exactly what they want\n3. **Get your cover letter drafted** — I can help\n\nWhich one do you want to tackle first?" },
      { role: 'user', content: "Can you help me with the cover letter?" },
      { role: 'ai', content: "Based on your profile — CS at UNILAG, Python and backend experience — here's a strong opener:\n\n*\"As a final-year Computer Science student at the University of Lagos, I've spent three years building scalable backend systems and contributing to open source projects used by 5,000+ developers.\"*\n\nWant me to complete the full letter?" },
    ];

    for (var j = 0; j < chatMsgs.length; j++) {
      var m = chatMsgs[j];
      await client.query(
        'INSERT INTO chat_messages (user_id, role, content) VALUES ($1, $2, $3)',
        [uid, m.role, m.content]
      );
    }
    console.log('  ✓ Chat history');

    // ── Nudge
    try {
      await client.query(
        `INSERT INTO nudges (user_id, type, message, metadata, read)
         VALUES ($1, 'overdue_task',
           'Hey Amara, "Update CV and LinkedIn profile" was due Apr 14 and isn''t done yet. Your Google application depends on this — can you finish it today?',
           '{"taskTitle":"Update CV and LinkedIn profile"}', false)`,
        [uid]
      );
      console.log('  ✓ Proactive nudge');
    } catch (e) {
      console.log('  ⚠ Nudges table not found — run schema_v2.sql');
    }

    await client.query('COMMIT');

    console.log('\n  ════════════════════════════════════════');
    console.log('  ✅ Demo data seeded!');
    console.log('  ════════════════════════════════════════');
    console.log('  Login:    demo@careerpath.ai');
    console.log('  Password: demo123');
    console.log('  ');
    console.log('  Chart:    5 tasks completed across 5 different days');
    console.log('  Nudge:    1 overdue task nudge waiting');
    console.log('  Follow-up: 1 draft sent 5 days ago (reminder triggers)');
    console.log('  ════════════════════════════════════════\n');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('  ✗ Seed failed:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
