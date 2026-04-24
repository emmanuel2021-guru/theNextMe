/* ═══════════════════════════════════════════════════════
   routes/ai-features.js — High-impact AI features
   ═══════════════════════════════════════════════════════
   POST /api/ai/draft-for-contact    — one-click outreach draft
   POST /api/ai/goal-roadmap/:goalId — auto-generate tasks
   POST /api/ai/resume-translate     — coursework → resume bullets
   ═══════════════════════════════════════════════════════ */
const router = require('express').Router();
const db     = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

/* ═══════════════════════════════════════════════════════
   ONE-CLICK DRAFT GENERATION
   ═══════════════════════════════════════════════════════ */
router.post('/draft-for-contact', async (req, res) => {
  try {
    const { contactId, recipientName, recipientRole, reason,
            initials, bgColor, textColor } = req.body;

    if (!recipientName) {
      return res.status(400).json({ error: 'Recipient name is required' });
    }

    const { rows: userRows } = await db.query(
      `SELECT first_name, last_name, university, course, year_of_study
       FROM users WHERE id = $1`, [req.user.id]
    );
    const user = userRows[0];
    const goalsRes = await db.query(
      'SELECT title FROM user_goals WHERE user_id = $1', [req.user.id]
    );

    let message;
    try {
      const claude = require('../services/claude');
      message = await claude.generateDraft(
        {
          firstName: user.first_name,
          lastName: user.last_name,
          university: user.university,
          course: user.course,
          year: user.year_of_study,
          goals: goalsRes.rows.map(r => r.title),
        },
        recipientName, recipientRole, reason || ''
      );
      console.log('  ✓ Claude generated draft for', recipientName);
    } catch (e) {
      console.warn('  ⚠ Claude draft fallback:', e.message);
      message = `Hi ${recipientName.split(' ')[0]},\n\nI came across your profile and was really impressed by your work as ${recipientRole}.\n\nI'm ${user.first_name}, a ${user.year_of_study} ${user.course} student at ${user.university}. I'm working toward ${goalsRes.rows[0]?.title || 'my career goals'} and would love to hear about your experience.\n\nWould you be open to a quick 15-minute chat? I'd really appreciate your perspective.\n\nBest regards,\n${user.first_name}`;
    }

    const init = initials || recipientName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const { rows } = await db.query(
      `INSERT INTO outreach_drafts
        (user_id, contact_id, recipient_name, recipient_role, initials, bg_color, text_color, message, status, status_cls)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Ready','badge-teal')
       RETURNING *`,
      [req.user.id, contactId || null, recipientName, recipientRole || '', init,
       bgColor || '#EDE8FF', textColor || 'var(--violet-t)', message]
    );

    res.status(201).json({ draft: rows[0] });
  } catch (err) {
    console.error('Draft generation error:', err.message);
    res.status(500).json({ error: 'Failed to generate draft' });
  }
});

/* ═══════════════════════════════════════════════════════
   AUTO-GENERATED TASK ROADMAP
   ═══════════════════════════════════════════════════════ */
router.post('/goal-roadmap/:goalId', async (req, res) => {
  try {
    const goalId = req.params.goalId;
    const { title, category, deadline } = req.body;

    const { rows: goalRows } = await db.query(
      'SELECT * FROM goals WHERE id = $1 AND user_id = $2',
      [goalId, req.user.id]
    );
    if (goalRows.length === 0) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    const { rows: userRows } = await db.query(
      `SELECT first_name, course, university, year_of_study FROM users WHERE id = $1`,
      [req.user.id]
    );
    const user = userRows[0];

    let tasks = [];

    // Calculate max days available from goal deadline
    let maxDays = 90; // default 3 months
    if (deadline && deadline !== 'No deadline') {
      const goalDate = new Date(deadline);
      if (!isNaN(goalDate.getTime())) {
        maxDays = Math.max(7, Math.floor((goalDate.getTime() - Date.now()) / 864e5));
      }
    }

    try {
      const claude = require('../services/claude');

      const prompt = `A ${user.year_of_study} ${user.course} student at ${user.university} just set a career goal: "${title}" (Category: ${category}, Deadline: ${deadline}).

The goal deadline is ${maxDays} days from now. Generate exactly 6 specific, actionable tasks to help them achieve this goal. ALL task deadlines MUST be within the goal deadline — the maximum due_offset_days is ${maxDays}. Spread them evenly across the timeline.

Return ONLY a JSON array, no markdown. Each item: {"title": "...", "priority": "high|medium|low", "due_offset_days": N}
where due_offset_days is days from now. IMPORTANT: Every due_offset_days must be between 1 and ${maxDays}.`;

      const text = await claude.callClaude(
        'You output only valid JSON arrays. No markdown fences, no preamble.',
        prompt, 600
      );

      const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());

      for (const t of parsed) {
        // Cap offset to maxDays to ensure tasks never exceed goal deadline
        const offset = Math.min(Math.max(1, t.due_offset_days || 7), maxDays);
        const dueDate = new Date(Date.now() + offset * 864e5);
        const dueFmt = dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

        const { rows: taskRows } = await db.query(
          `INSERT INTO tasks (user_id, goal_id, title, due_date, priority)
           VALUES ($1, $2, $3, $4, $5) RETURNING *`,
          [req.user.id, goalId, t.title, dueFmt, t.priority || 'medium']
        );
        tasks.push(taskRows[0]);
      }

      console.log(`  ✓ Claude generated ${tasks.length} tasks for "${title}"`);
    } catch (e) {
      console.warn('  ⚠ Roadmap fallback:', e.message);
      const defaults = getRoadmapDefaults(title, category, user, maxDays);
      for (const t of defaults) {
        const { rows: taskRows } = await db.query(
          `INSERT INTO tasks (user_id, goal_id, title, due_date, priority)
           VALUES ($1, $2, $3, $4, $5) RETURNING *`,
          [req.user.id, goalId, t.title, t.due, t.priority]
        );
        tasks.push(taskRows[0]);
      }
    }

    res.json({ tasks, goalId });
  } catch (err) {
    console.error('Roadmap error:', err.message);
    res.status(500).json({ error: 'Failed to generate roadmap' });
  }
});

/* ═══════════════════════════════════════════════════════
   RESUME AI — Translate coursework into resume bullets
   ═══════════════════════════════════════════════════════ */
router.post('/resume-translate', async (req, res) => {
  try {
    const { courses, targetRole } = req.body;
    if (!courses || !courses.trim()) {
      return res.status(400).json({ error: 'Courses are required' });
    }

    const { rows: userRows } = await db.query(
      `SELECT first_name, last_name, university, course, year_of_study FROM users WHERE id = $1`,
      [req.user.id]
    );
    const user = userRows[0];
    const role = targetRole || 'Software Engineer';

    let bullets = null;

    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const claude = require('../services/claude');

        const prompt = `You are helping a Nigerian university student translate their coursework into powerful resume bullets for a job application.

STUDENT: ${user.first_name} ${user.last_name}, ${user.year_of_study} ${user.course} at ${user.university}
TARGET ROLE: ${role}

COURSEWORK (from transcript or course list):
${courses}

Generate 6-8 resume bullets that translate this coursework into industry-relevant experience for a ${role} role. Each bullet should:
- Start with a strong action verb (Designed, Architected, Implemented, Developed, Analyzed, Engineered, etc.)
- Include specific technical keywords recruiters search for (programming languages, frameworks, methodologies, tools)
- Quantify impact where realistic (percentages, team sizes, project durations, scale)
- Sound like real professional experience, not a course description
- Reference the specific course the bullet came from

Return ONLY a JSON array with this exact structure, no markdown fences:
[
  {
    "bullet": "Designed and implemented a 3-tier web application using Node.js, PostgreSQL, and React, following Agile methodology with 2-week sprints",
    "course": "CSC 401 - Software Engineering",
    "keywords": ["Node.js", "PostgreSQL", "React", "Agile"],
    "strength": "strong"
  }
]

strength must be "strong", "medium", or "weak" — use "strong" for bullets with concrete technical keywords, "medium" for relevant but less technical bullets, "weak" for soft skills bullets.`;

        const text = await claude.callClaude(
          'You output only valid JSON arrays. No markdown fences, no preamble.',
          prompt, 1500
        );

        bullets = JSON.parse(text.replace(/```json|```/g, '').trim());
        console.log(`  ✓ Claude generated ${bullets.length} resume bullets for "${role}"`);
      } catch (e) {
        console.warn('  ⚠ Resume AI fallback:', e.message);
      }
    }

    if (!bullets) {
      bullets = getResumeFallback(courses, role);
    }

    res.json({
      bullets,
      targetRole: role,
      courseCount: courses.split('\n').filter(l => l.trim()).length,
    });
  } catch (err) {
    console.error('Resume translate error:', err.message);
    res.status(500).json({ error: 'Failed to generate resume bullets' });
  }
});

/**
 * Fallback task templates when Claude is unavailable
 */
function getRoadmapDefaults(title, category, user, maxDays) {
  maxDays = maxDays || 90;
  const now = Date.now();
  // Spread 6 tasks evenly across the deadline, using fractions of maxDays
  const step = Math.max(1, Math.floor(maxDays / 7));
  const fmt = (fraction) => {
    const days = Math.min(Math.round(maxDays * fraction), maxDays);
    return new Date(now + days * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const templates = {
    'Internship': [
      { title: 'Update CV/resume with latest projects', due: fmt(0.1), priority: 'high' },
      { title: 'Research companies and their application deadlines', due: fmt(0.2), priority: 'high' },
      { title: 'Write a tailored cover letter', due: fmt(0.35), priority: 'medium' },
      { title: 'Practice 5 common interview questions', due: fmt(0.5), priority: 'high' },
      { title: 'Submit applications to top 3 companies', due: fmt(0.7), priority: 'high' },
      { title: 'Follow up on submitted applications', due: fmt(0.9), priority: 'medium' },
    ],
    'Certification': [
      { title: 'Review certification syllabus and exam format', due: fmt(0.1), priority: 'high' },
      { title: 'Create a study schedule', due: fmt(0.15), priority: 'medium' },
      { title: 'Complete first 3 study modules', due: fmt(0.4), priority: 'high' },
      { title: 'Take first practice exam', due: fmt(0.6), priority: 'medium' },
      { title: 'Review weak areas and retake practice', due: fmt(0.8), priority: 'high' },
      { title: 'Schedule and sit for the exam', due: fmt(0.95), priority: 'high' },
    ],
    'Networking': [
      { title: 'Identify 10 professionals to connect with', due: fmt(0.1), priority: 'high' },
      { title: 'Optimize LinkedIn profile', due: fmt(0.2), priority: 'high' },
      { title: 'Send first 5 connection requests', due: fmt(0.35), priority: 'medium' },
      { title: 'Follow up on pending connections', due: fmt(0.5), priority: 'medium' },
      { title: 'Schedule first informational interview', due: fmt(0.65), priority: 'high' },
      { title: 'Attend one industry event or webinar', due: fmt(0.85), priority: 'low' },
    ],
  };

  return templates[category] || [
    { title: `Research requirements for: ${title}`, due: fmt(0.1), priority: 'high' },
    { title: 'Create an action plan with milestones', due: fmt(0.2), priority: 'high' },
    { title: 'Complete first milestone', due: fmt(0.4), priority: 'medium' },
    { title: 'Review progress and adjust plan', due: fmt(0.55), priority: 'medium' },
    { title: 'Reach out to someone who has done this before', due: fmt(0.7), priority: 'medium' },
    { title: `Final push: complete "${title}"`, due: fmt(0.9), priority: 'high' },
  ];
}

/**
 * Fallback resume bullets when Claude is unavailable
 */
function getResumeFallback(courses, role) {
  const lines = courses.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 6);
  const r = role.toLowerCase();

  const templates = r.includes('software') || r.includes('backend') || r.includes('engineer') ? [
    { verb: 'Designed and implemented', tech: 'object-oriented principles, data structures, and algorithms' },
    { verb: 'Architected', tech: 'relational database schemas with SQL optimization and indexing strategies' },
    { verb: 'Developed', tech: 'RESTful APIs and web services following industry best practices' },
    { verb: 'Applied', tech: 'Agile methodology, version control (Git), and collaborative code review' },
    { verb: 'Built', tech: 'scalable backend systems with focus on performance and reliability' },
    { verb: 'Engineered', tech: 'software solutions demonstrating clean code principles and testing' },
  ] : r.includes('data') ? [
    { verb: 'Analyzed', tech: 'complex datasets using Python, Pandas, and statistical methods' },
    { verb: 'Built', tech: 'machine learning models with scikit-learn and TensorFlow' },
    { verb: 'Designed', tech: 'data pipelines and ETL workflows for large-scale processing' },
    { verb: 'Applied', tech: 'statistical analysis and hypothesis testing to real-world problems' },
    { verb: 'Visualized', tech: 'insights using Matplotlib, Seaborn, and Tableau' },
    { verb: 'Developed', tech: 'predictive models with measurable accuracy improvements' },
  ] : [
    { verb: 'Analyzed', tech: 'complex problems using industry-standard frameworks' },
    { verb: 'Developed', tech: 'professional skills through project-based coursework' },
    { verb: 'Collaborated', tech: 'with teams on multi-week projects with clear deliverables' },
    { verb: 'Applied', tech: 'theoretical knowledge to practical case studies' },
    { verb: 'Presented', tech: 'findings to diverse audiences with strong communication skills' },
    { verb: 'Researched', tech: 'current industry trends and best practices' },
  ];

  return lines.map((course, i) => {
    const t = templates[i % templates.length];
    return {
      bullet: `${t.verb} ${t.tech} through coursework in ${course}`,
      course: course,
      keywords: t.tech.split(/[,\s]+/).filter(w => w.length > 4).slice(0, 3),
      strength: i < 3 ? 'strong' : 'medium',
    };
  });
}

module.exports = router;
