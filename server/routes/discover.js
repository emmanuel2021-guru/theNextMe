/* ═══════════════════════════════════════════════════════
   routes/discover.js — AI-powered professional discovery
   ═══════════════════════════════════════════════════════ */
const router  = require('express').Router();
const db      = require('../config/db');
const { auth } = require('../middleware/auth');

// Try to load search service, but don't crash if it fails
let searchService = null;
try {
  searchService = require('../services/search');
} catch (e) {
  console.warn('  ⚠ Search service not loaded:', e.message);
}

router.use(auth);

/* ── POST /api/discover — find professionals ───────── */
router.post('/', async (req, res) => {
  try {
    const { goalTitle } = req.body;
    console.log(`  🔍 Discover request: "${goalTitle}"`);

    // Load user profile
    const { rows: userRows } = await db.query(
      `SELECT u.first_name, u.last_name, u.university, u.course, u.year_of_study
       FROM users u WHERE u.id = $1`,
      [req.user.id]
    );
    const user = userRows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Load their target companies
    const cosRes = await db.query(
      'SELECT company_name FROM user_companies WHERE user_id = $1',
      [req.user.id]
    );

    const userProfile = {
      firstName: user.first_name,
      lastName: user.last_name,
      university: user.university,
      course: user.course,
      year: user.year_of_study,
      companies: cosRes.rows.map(r => r.company_name),
    };

    // Try Google search, fall back to smart mock data
    let professionals = [];
    try {
      if (searchService) {
        professionals = await searchService.discoverProfessionals(userProfile, goalTitle, 5);
        console.log(`  ✓ Search returned ${professionals.length} results`);
      }
    } catch (e) {
      console.warn('  ⚠ Search service error:', e.message);
    }

    // Fallback: generate contextual mock professionals
    if (professionals.length === 0) {
      console.log('  → Using smart mock professionals');
      professionals = generateSmartMocks(userProfile, goalTitle);
    }

    // Use Claude to generate match reasons (if key available)
    let enriched = professionals;
    try {
      const claude = require('../services/claude');
      const prompt = `You are matching a student with professionals for networking.

STUDENT: ${user.first_name} ${user.last_name}, studying ${user.course} at ${user.university} (${user.year_of_study})
GOAL: ${goalTitle || 'Career growth'}
TARGET COMPANIES: ${userProfile.companies.join(', ') || 'Various'}

For each professional below, write ONE sentence explaining why this person is a strong match for this specific student. Be specific — reference their course, goal, or university. Make it feel personal.

PROFESSIONALS:
${professionals.map((p, i) => `${i+1}. ${p.name} — ${p.role}`).join('\n')}

Respond with ONLY a JSON array of strings, one reason per person. No markdown fences.`;

      const reasonsText = await claude.callClaude(
        'You output only valid JSON arrays of strings. No markdown fences.',
        prompt, 512
      );

      const reasons = JSON.parse(reasonsText.replace(/```json|```/g, '').trim());
      enriched = professionals.map((p, i) => ({
        ...p,
        reason: reasons[i] || p.snippet,
      }));
      console.log('  ✓ Claude enriched match reasons');
    } catch (e) {
      console.warn('  ⚠ Claude enrichment skipped:', e.message);
      enriched = professionals.map(p => ({ ...p, reason: p.reason || p.snippet }));
    }

    // Visual properties
    const colorSets = [
      { bg: '#EDE8FF', color: 'var(--violet-t)', badgeCls: 'badge-purple' },
      { bg: '#ECFDF5', color: 'var(--green-t)',  badgeCls: 'badge-teal' },
      { bg: '#FFFBEB', color: 'var(--amber-t)',  badgeCls: 'badge-amber' },
      { bg: '#FEF2F2', color: 'var(--coral-t)',  badgeCls: 'badge-coral' },
      { bg: '#EFF6FF', color: 'var(--blue-t)',   badgeCls: 'badge-blue' },
    ];
    const badges = ['Strong match', 'Good match', 'Relevant', 'Worth connecting', 'Suggested'];

    // Save as network contacts
    const savedContacts = [];
    for (let i = 0; i < enriched.length; i++) {
      const p = enriched[i];
      const cs = colorSets[i % colorSets.length];

      // Check if already saved (by name)
      const existing = await db.query(
        'SELECT id FROM network_contacts WHERE user_id = $1 AND name = $2',
        [req.user.id, p.name]
      );
      if (existing.rows.length > 0) {
        savedContacts.push({ ...p, id: existing.rows[0].id, alreadySaved: true, badge: badges[i % badges.length], badge_cls: cs.badgeCls, bg_color: cs.bg, text_color: cs.color });
        continue;
      }

      const { rows } = await db.query(
        `INSERT INTO network_contacts
          (user_id, name, initials, role, badge, badge_cls, reason, bg_color, text_color)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         RETURNING *`,
        [req.user.id, p.name, p.initials, p.role, badges[i % badges.length], cs.badgeCls, p.reason, cs.bg, cs.color]
      );
      savedContacts.push({ ...rows[0], linkedinUrl: p.linkedinUrl || '', source: p.source });
    }

    console.log(`  ✓ Saved ${savedContacts.length} contacts`);

    res.json({
      contacts: savedContacts,
      query: goalTitle || 'Career growth',
      totalFound: savedContacts.length,
    });
  } catch (err) {
    console.error('  ✗ Discover error:', err.message, err.stack);
    res.status(500).json({ error: 'Failed to discover professionals: ' + err.message });
  }
});

/**
 * Generate smart mock professionals based on student's profile
 */
function generateSmartMocks(profile, goalTitle) {
  const course = (profile.course || '').toLowerCase();
  const goal = (goalTitle || '').toLowerCase();
  const companies = profile.companies || [];
  const uni = profile.university || 'a Nigerian university';

  // Pick relevant roles based on course
  const roleMap = {
    tech:        ['Software Engineer', 'Engineering Manager', 'DevOps Engineer', 'Product Manager'],
    engineering: ['Project Engineer', 'Graduate Engineer', 'Operations Manager', 'Design Engineer'],
    medicine:    ['Medical Officer', 'Clinical Researcher', 'Public Health Specialist', 'Pharmacist'],
    finance:     ['Investment Analyst', 'Audit Associate', 'Finance Manager', 'Strategy Consultant'],
    business:    ['Brand Manager', 'Marketing Executive', 'HR Business Partner', 'Strategy Consultant'],
    law:         ['Associate Lawyer', 'Legal Counsel', 'Compliance Manager', 'Commercial Lawyer'],
    media:       ['Broadcast Journalist', 'Digital Editor', 'Content Strategist', 'Communications Officer'],
    agriculture: ['Agribusiness Analyst', 'Research Fellow', 'Agricultural Consultant', 'Supply Chain Lead'],
    social:      ['Policy Analyst', 'Programme Officer', 'Research Analyst', 'Development Consultant'],
    general:     ['Senior Manager', 'Graduate Trainee Lead', 'Strategy Analyst', 'Programme Manager'],
  };
  let roles = roleMap[_getCourseCategory(course)] || roleMap.general;

  // If goal mentions internship, add a recruiter role appropriate to the field
  if (goal.includes('intern')) roles.push('Graduate Recruiter');
  if (goal.includes('scholarship')) roles = ['Professor', 'Research Fellow', 'Admissions Officer'];

  // Pick relevant companies — fall back to field-appropriate defaults
  const fieldDefaults = {
    tech:        ['Google','Microsoft','Flutterwave','Andela','Paystack'],
    engineering: ['Shell','Dangote Group','Julius Berger','Chevron','AEDC'],
    medicine:    ['LUTH','WHO Nigeria','GSK Nigeria','Pfizer','NCDC'],
    finance:     ['PwC Nigeria','GTBank','Stanbic IBTC','Deloitte','Access Bank'],
    business:    ['Unilever Nigeria','MTN Nigeria','Nestlé Nigeria','Dangote','McKinsey'],
    law:         ['Aluko & Oyebode','Banwo & Ighodalo','AELEX','Templars','Access Bank Legal'],
    media:       ['Channels TV','BBC Africa','TechCabal','The Punch','Guardian Nigeria'],
    agriculture: ['Olam Group','Dangote Agri','IITA','Notore Chemical','AfDB'],
    social:      ['UNDP Nigeria','UNICEF Nigeria','World Bank','USAID Nigeria','NGO consortia'],
    general:     ['Deloitte Nigeria','MTN Nigeria','Dangote Group','McKinsey','PwC Nigeria'],
  };
  const cos = companies.length > 0
    ? companies
    : (fieldDefaults[_getCourseCategory(course)] || fieldDefaults.general);

  function _getCourseCategory(c) {
    c = (c || '').toLowerCase();
    if (c.includes('computer') || c.includes('software') || c.includes('data science') || c.includes('information tech') || c.includes('cybersec')) return 'tech';
    if (c.includes('electrical') || c.includes('mechanical') || c.includes('civil') || c.includes('chemical') || c.includes('petroleum') || c.includes('industrial') || c.includes('telecommunication') || c.includes('electronic')) return 'engineering';
    if (c.includes('medicine') || c.includes('nursing') || c.includes('pharmacy') || c.includes('dentistry') || c.includes('public health') || c.includes('medical') || c.includes('veterinary')) return 'medicine';
    if (c.includes('account') || c.includes('finance') || c.includes('banking') || c.includes('economics') || c.includes('actuarial') || c.includes('insurance')) return 'finance';
    if (c.includes('business') || c.includes('marketing') || c.includes('management') || c.includes('human resource') || c.includes('entrepreneurship')) return 'business';
    if (c.includes('law')) return 'law';
    if (c.includes('mass comm') || c.includes('journalism') || c.includes('communication')) return 'media';
    if (c.includes('agriculture') || c.includes('crop') || c.includes('animal science') || c.includes('fisheries') || c.includes('forestry')) return 'agriculture';
    if (c.includes('political') || c.includes('sociology') || c.includes('psychology') || c.includes('social work') || c.includes('international rel') || c.includes('development') || c.includes('education')) return 'social';
    return 'general';
  }

  // Nigerian first names and last names for realistic mocks
  const firstNames = ['Tunde', 'Ngozi', 'Emeka', 'Aisha', 'Chidi', 'Funke', 'Obinna', 'Amina', 'Yusuf', 'Kemi'];
  const lastNames = ['Adeyemo', 'Okafor', 'Nwankwo', 'Bello', 'Eze', 'Adebayo', 'Okoro', 'Ibrahim', 'Okonkwo', 'Afolabi'];

  const results = [];
  const usedNames = new Set();

  for (let i = 0; i < 5; i++) {
    const fn = firstNames[i];
    const ln = lastNames[i];
    const name = `${fn} ${ln}`;
    if (usedNames.has(name)) continue;
    usedNames.add(name);

    const role = roles[i % roles.length];
    const company = cos[i % cos.length];

    results.push({
      name,
      initials: `${fn[0]}${ln[0]}`,
      role: `${role} · ${company}`,
      linkedinUrl: `https://linkedin.com/in/${fn.toLowerCase()}-${ln.toLowerCase()}`,
      snippet: `Experienced ${role.toLowerCase()} at ${company} who actively mentors students from Nigerian universities.`,
      reason: `${role} at ${company} with a track record of mentoring students from ${uni}. Strong fit for your ${goalTitle || 'career'} goals.`,
      source: 'mock',
    });
  }

  return results;
}

module.exports = router;
