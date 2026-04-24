/* ═══════════════════════════════════════════════════════
   routes/auth.js — Register, login, current user
   ═══════════════════════════════════════════════════════ */
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db     = require('../config/db');
const { auth, generateToken } = require('../middleware/auth');

/* ── POST /api/auth/register ───────────────────────── */
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, university, course, year } = req.body;

    // Validation
    if (!firstName || !email || !password) {
      return res.status(400).json({ error: 'First name, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if email already exists
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const { rows } = await db.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, university, course, year_of_study)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, first_name, last_name, email, university, course, year_of_study, created_at`,
      [firstName, lastName || '', email.toLowerCase(), passwordHash, university || '', course || '', year || '']
    );

    const user = rows[0];

    // Create empty preferences row
    await db.query(
      'INSERT INTO user_preferences (user_id) VALUES ($1)',
      [user.id]
    );

    // Generate token
    const token = generateToken(user);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        university: user.university,
        course: user.course,
        year: user.year_of_study,
      },
    });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Registration failed' });
  }
});

/* ── POST /api/auth/login ──────────────────────────── */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const { rows } = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];

    // Compare password
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Update last login
    await db.query('UPDATE users SET updated_at = NOW() WHERE id = $1', [user.id]);

    // Generate token
    const token = generateToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        university: user.university,
        course: user.course,
        year: user.year_of_study,
      },
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Login failed' });
  }
});

/* ── GET /api/auth/me — get current user ───────────── */
router.get('/me', auth, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.university, u.course, u.year_of_study,
              p.work_style, p.motivation, p.challenge, p.coach_style, p.urgency, p.timeline
       FROM users u
       LEFT JOIN user_preferences p ON p.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const u = rows[0];

    // Also fetch their selected goals and companies
    const goalsRes = await db.query('SELECT title FROM user_goals WHERE user_id = $1', [u.id]);
    const cosRes   = await db.query('SELECT company_name FROM user_companies WHERE user_id = $1', [u.id]);

    res.json({
      user: {
        id: u.id,
        firstName: u.first_name,
        lastName: u.last_name,
        email: u.email,
        university: u.university,
        course: u.course,
        year: u.year_of_study,
        preferences: {
          workStyle: u.work_style,
          motivation: u.motivation,
          challenge: u.challenge,
          coachStyle: u.coach_style,
          urgency: u.urgency,
          timeline: u.timeline,
        },
        goals: goalsRes.rows.map(r => r.title),
        companies: cosRes.rows.map(r => r.company_name),
      },
    });
  } catch (err) {
    console.error('Get user error:', err.message);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

module.exports = router;
