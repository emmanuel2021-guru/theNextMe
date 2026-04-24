/* ═══════════════════════════════════════════════════════
   routes/network.js — Suggested contacts & connections
   ═══════════════════════════════════════════════════════ */
const router = require('express').Router();
const db     = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

/* ── GET /api/network — list contacts ──────────────── */
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT * FROM network_contacts WHERE user_id = $1 ORDER BY created_at ASC`,
      [req.user.id]
    );

    // If user has no contacts yet, seed with defaults based on their course
    if (rows.length === 0) {
      const seeded = await seedContacts(req.user.id);
      return res.json({ contacts: seeded });
    }

    res.json({ contacts: rows });
  } catch (err) {
    console.error('Get network error:', err.message);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

/* ── PATCH /api/network/:id/connect — toggle connection */
router.patch('/:id/connect', async (req, res) => {
  try {
    const { rows } = await db.query(
      `UPDATE network_contacts SET connected = NOT connected
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    res.json({ contact: rows[0] });
  } catch (err) {
    console.error('Connect error:', err.message);
    res.status(500).json({ error: 'Failed to update connection' });
  }
});

/* ── POST /api/network — add a custom contact ──────── */
router.post('/', async (req, res) => {
  try {
    const { name, role, badge, reason } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const colors = [
      { bg: '#EDE8FF', text: 'var(--violet-t)' },
      { bg: '#ECFDF5', text: 'var(--green-t)' },
      { bg: '#FFFBEB', text: 'var(--amber-t)' },
      { bg: '#FEF2F2', text: 'var(--coral-t)' },
    ];
    const pick = colors[Math.floor(Math.random() * colors.length)];

    const { rows } = await db.query(
      `INSERT INTO network_contacts
        (user_id, name, initials, role, badge, badge_cls, reason, bg_color, text_color)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [req.user.id, name, initials, role||'', badge||'Suggested', 'badge-purple', reason||'', pick.bg, pick.text]
    );

    res.status(201).json({ contact: rows[0] });
  } catch (err) {
    console.error('Add contact error:', err.message);
    res.status(500).json({ error: 'Failed to add contact' });
  }
});

/* ── Course category helper ─────────────────────────── */
function getCourseCategory(course) {
  const c = (course || '').toLowerCase();
  if (c.includes('computer') || c.includes('software') || c.includes('data science') || c.includes('information tech') || c.includes('cybersec')) return 'tech';
  if (c.includes('electrical') || c.includes('mechanical') || c.includes('civil') || c.includes('chemical') || c.includes('petroleum') || c.includes('industrial') || c.includes('telecommunication') || c.includes('electronic') || c.includes('agricultural eng')) return 'engineering';
  if (c.includes('medicine') || c.includes('nursing') || c.includes('pharmacy') || c.includes('dentistry') || c.includes('optometry') || c.includes('physiotherapy') || c.includes('public health') || c.includes('medical') || c.includes('radiography') || c.includes('veterinary')) return 'medicine';
  if (c.includes('account') || c.includes('finance') || c.includes('banking') || c.includes('economics') || c.includes('actuarial') || c.includes('insurance')) return 'finance';
  if (c.includes('business') || c.includes('marketing') || c.includes('management') || c.includes('human resource') || c.includes('entrepreneurship') || c.includes('supply chain') || c.includes('project management') || c.includes('international business')) return 'business';
  if (c.includes('law')) return 'law';
  if (c.includes('mass comm') || c.includes('journalism') || c.includes('communication')) return 'media';
  if (c.includes('agriculture') || c.includes('crop') || c.includes('animal science') || c.includes('fisheries') || c.includes('forestry') || c.includes('horticulture') || c.includes('soil') || c.includes('wildlife')) return 'agriculture';
  if (c.includes('political') || c.includes('sociology') || c.includes('psychology') || c.includes('social work') || c.includes('international rel') || c.includes('development') || c.includes('criminology') || c.includes('public admin') || c.includes('education')) return 'social';
  return 'general';
}

const COURSE_CONTACTS = {
  tech: [
    { name:'Tunde Kemi',  initials:'TK', role:'Software Engineer · Google Nigeria',   badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:'Nigerian engineer at Google who actively mentors African students. High response rate to thoughtful cold messages.' },
    { name:'Adaeze Femi', initials:'AF', role:'Engineering Intern · Flutterwave',      badge:'Good match',   badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:'Recently completed a Flutterwave internship and shares her journey openly. You share a university background.' },
    { name:'Ifeoma Obi',  initials:'IO', role:'Technical Recruiter · Meta',            badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:"Actively posting about Meta's 2026 internship program for African universities. 48-hour average response time." },
  ],
  engineering: [
    { name:'Chukwuemeka Nwosu', initials:'CN', role:'Project Engineer · Shell Nigeria',        badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:'Experienced engineer at Shell who mentors Nigerian graduates navigating the oil & gas sector.' },
    { name:'Fatima Sule',       initials:'FS', role:'Graduate Engineer · Julius Berger',       badge:'Good match',   badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:'Recently joined Julius Berger as a graduate trainee and openly shares tips on the application process.' },
    { name:'Babatunde Adeyemi', initials:'BA', role:'Talent Acquisition · Dangote Group',      badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:'Actively recruiting engineers for Dangote Group. Responsive to students who do their research.' },
  ],
  medicine: [
    { name:'Dr. Ngozi Chukwu', initials:'NC', role:'Medical Officer · LUTH',               badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:'Senior physician at LUTH who mentors medical students on navigating clinical rotations and house job applications.' },
    { name:'Amina Hassan',     initials:'AH', role:'Public Health Consultant · WHO Nigeria', badge:'Good match',  badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:'Works at WHO Nigeria and shares insights on global health careers for African graduates.' },
    { name:'Seun Adeyinka',    initials:'SA', role:'HR & Recruitment · GSK Nigeria',        badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:'Recruits for GSK Nigeria and actively encourages applications from top medical graduates.' },
  ],
  finance: [
    { name:'Chisom Eze',      initials:'CE', role:'Audit Associate · PwC Nigeria',      badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:'Started at PwC straight from university and openly shares how she navigated the Big 4 application process.' },
    { name:'Abiodun Lawal',   initials:'AL', role:'Investment Analyst · Stanbic IBTC',  badge:'Good match',   badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:'Works in investment banking and regularly mentors finance students on breaking into capital markets.' },
    { name:'Yetunde Fashola', initials:'YF', role:'Talent Acquisition · GTBank',        badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:'Recruits for GTBank graduate programmes. Responds quickly to well-prepared applicants.' },
  ],
  business: [
    { name:'Emeka Okafor',     initials:'EO', role:'Brand Manager · Unilever Nigeria',     badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:'Brand manager at Unilever who actively mentors business students on FMCG career paths in Nigeria.' },
    { name:'Kemi Adebisi',     initials:'KA', role:'Marketing Executive · MTN Nigeria',    badge:'Good match',   badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:'Recently joined MTN from a graduate scheme and shares openly about her journey in the telecoms industry.' },
    { name:'Obinna Nwachukwu', initials:'ON', role:'HR Business Partner · Nestlé Nigeria', badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:"Recruits for Nestlé's graduate programme and often engages with students who show genuine interest in the company." },
  ],
  law: [
    { name:'Oluwaseun Babatunde', initials:'OB', role:'Associate · Aluko & Oyebode',              badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:"Associate at one of Nigeria's top commercial law firms. Mentors law students on breaking into elite practice." },
    { name:'Nkechi Okonkwo',      initials:'NK', role:'Legal Counsel · Access Bank',              badge:'Good match',   badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:'In-house legal counsel who shares insights on transitioning from private practice to banking & finance law.' },
    { name:'Adebayo Fashola',     initials:'AF', role:'Graduate Recruitment · Banwo & Ighodalo', badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:'Handles pupillage and associate recruitment at Banwo & Ighodalo. Responsive to well-prepared enquiries.' },
  ],
  media: [
    { name:'Chiamaka Obi', initials:'CO', role:'Broadcast Journalist · Channels TV', badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:'Journalist at Channels TV who mentors communication students on breaking into Nigerian media.' },
    { name:'Tobi Adewale',  initials:'TA', role:'Digital Editor · TechCabal',        badge:'Good match',   badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:'Editor at TechCabal with a background in mass communication. Shares tips on digital media careers.' },
    { name:'Uche Nwosu',    initials:'UN', role:'HR Coordinator · BBC Africa',       badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:'Handles early-career recruitment at BBC Africa. Responds well to applicants who know the newsroom.' },
  ],
  agriculture: [
    { name:'Ibrahim Musa',   initials:'IM', role:'Agribusiness Analyst · Olam Group', badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:'Analyst at Olam Group working across Nigerian agricultural supply chains. Mentors graduates on agribusiness careers.' },
    { name:'Adaora Obiora',  initials:'AO', role:'Research Fellow · IITA Nigeria',    badge:'Good match',   badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:'Research scientist at IITA who shares openly about postgraduate research and development sector opportunities.' },
    { name:'Musa Abdullahi', initials:'MA', role:'HR Lead · Dangote Agri',            badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:"Handles graduate recruitment for Dangote's agricultural division. Active on LinkedIn and responsive to students." },
  ],
  social: [
    { name:'Blessing Eze',   initials:'BE', role:'Policy Analyst · UNDP Nigeria',      badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:'Policy professional at UNDP who mentors social science graduates on development sector careers.' },
    { name:'Kolade Adeyemo', initials:'KA', role:'Programme Officer · UNICEF Nigeria', badge:'Good match',   badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:'Programme officer at UNICEF who shares insights on getting into international development organisations.' },
    { name:'Funke Ogunleye', initials:'FO', role:'Talent Acquisition · World Bank',    badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:'Recruits for World Bank programmes and actively engages with Nigerian social science graduates.' },
  ],
  general: [
    { name:'Chidi Okonkwo',  initials:'CO', role:'Senior Manager · Deloitte Nigeria',       badge:'Strong match', badgeCls:'badge-purple', bg:'#EDE8FF', color:'var(--violet-t)', reason:'Senior professional at Deloitte who mentors Nigerian graduates across multiple fields on career strategy.' },
    { name:'Ngozi Nwankwo',  initials:'NN', role:'Graduate Programme Lead · MTN Nigeria',   badge:'Good match',   badgeCls:'badge-teal',   bg:'#ECFDF5', color:'var(--green-t)',  reason:"Runs MTN Nigeria's graduate trainee programme and shares tips for standout applications." },
    { name:'Aisha Emmanuel', initials:'AE', role:'Talent Acquisition · McKinsey Nigeria',   badge:'Recruiter',    badgeCls:'badge-amber',  bg:'#FFFBEB', color:'var(--amber-t)', reason:'Recruits across functions for McKinsey Nigeria. Responds well to students who demonstrate curiosity.' },
  ],
};

/* ── Seed default contacts for new users ───────────── */
async function seedContacts(userId) {
  // Look up the user's course to seed relevant contacts
  let course = '';
  try {
    const { rows } = await db.query('SELECT course FROM users WHERE id = $1', [userId]);
    course = rows[0]?.course || '';
  } catch (_) {}

  const cat = getCourseCategory(course);
  const defaults = COURSE_CONTACTS[cat] || COURSE_CONTACTS.general;

  const contacts = [];
  for (const c of defaults) {
    const { rows } = await db.query(
      `INSERT INTO network_contacts
        (user_id, name, initials, role, badge, badge_cls, reason, bg_color, text_color)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [userId, c.name, c.initials, c.role, c.badge, c.badgeCls, c.reason, c.bg, c.color]
    );
    contacts.push(rows[0]);
  }
  return contacts;
}

module.exports = router;
