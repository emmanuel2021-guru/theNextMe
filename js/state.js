/* ═══════════════════════════════════════════════════════
   state.js — App state with API sync & course-aware logic
   ═══════════════════════════════════════════════════════ */

/* ── Course-aware default contacts & drafts ────────────── */
function _getCourseCategory(course) {
  const c = (course || '').toLowerCase();
  if (c.includes('computer') || c.includes('software') || c.includes('data science') || c.includes('information tech') || c.includes('cybersec')) return 'tech';
  if (c.includes('electrical') || c.includes('mechanical') || c.includes('civil') || c.includes('chemical') || c.includes('petroleum') || c.includes('industrial') || c.includes('telecommunication') || c.includes('electronic') || c.includes('systems eng') || c.includes('agricultural eng')) return 'engineering';
  if (c.includes('medicine') || c.includes('nursing') || c.includes('pharmacy') || c.includes('dentistry') || c.includes('optometry') || c.includes('physiotherapy') || c.includes('public health') || c.includes('medical') || c.includes('radiography') || c.includes('veterinary')) return 'medicine';
  if (c.includes('account') || c.includes('finance') || c.includes('banking') || c.includes('economics') || c.includes('actuarial') || c.includes('insurance')) return 'finance';
  if (c.includes('business') || c.includes('marketing') || c.includes('management') || c.includes('human resource') || c.includes('entrepreneurship') || c.includes('supply chain') || c.includes('project management') || c.includes('international business')) return 'business';
  if (c.includes('law')) return 'law';
  if (c.includes('mass comm') || c.includes('journalism') || c.includes('communication')) return 'media';
  if (c.includes('agriculture') || c.includes('crop') || c.includes('animal science') || c.includes('fisheries') || c.includes('forestry') || c.includes('horticulture') || c.includes('soil') || c.includes('wildlife')) return 'agriculture';
  if (c.includes('education') || c.includes('political') || c.includes('sociology') || c.includes('psychology') || c.includes('social work') || c.includes('international relation') || c.includes('development') || c.includes('criminology') || c.includes('public admin')) return 'social';
  return 'general';
}

const _COURSE_NETWORK = {
  tech: {
    contacts: [
      { id:1, initials:'TK', bg:'#EDE8FF', color:'var(--violet-t)', name:'Tunde Kemi',  role:'Software Engineer · Google Nigeria',   badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:'Nigerian engineer at Google who actively mentors African students. High response rate to thoughtful cold messages.' },
      { id:2, initials:'AF', bg:'#ECFDF5', color:'var(--green-t)',  name:'Adaeze Femi', role:'Engineering Intern · Flutterwave',      badge:'Good match',   badgeCls:'badge-teal',   connected:false, reason:'Recently completed a Flutterwave internship and shares her journey openly. You share a university background.' },
      { id:3, initials:'IO', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Ifeoma Obi',  role:'Technical Recruiter · Meta',            badge:'Recruiter',    badgeCls:'badge-amber',  connected:false, reason:"Actively posting about Meta's 2026 internship program for African universities. 48-hour average response time." },
    ],
    drafts: [
      { id:1, initials:'TK', bg:'#EDE8FF', color:'var(--violet-t)', name:'Tunde Kemi', role:'Google · Software Engineer', status:'Ready', statusCls:'badge-teal',
        message:"Hi Tunde, I came across your profile while researching software engineering career paths.\n\nYour journey from Nigeria to Google is genuinely inspiring. I'd love to hear about your experience and any advice you have for someone breaking into the field. Would you be open to a 15-minute chat?" },
      { id:2, initials:'IO', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Ifeoma Obi',  role:'Meta · Technical Recruiter', status:'Draft', statusCls:'badge-amber',
        message:"Hi Ifeoma, I saw your post about Meta's 2026 internship openings for African university students.\n\nI'd love to learn more about the application process and what Meta looks for in candidates. Would you be open to connecting?" },
    ],
  },
  engineering: {
    contacts: [
      { id:1, initials:'CN', bg:'#EDE8FF', color:'var(--violet-t)', name:'Chukwuemeka Nwosu', role:'Project Engineer · Shell Nigeria',     badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:'Experienced engineer at Shell who mentors Nigerian graduates navigating the oil & gas sector.' },
      { id:2, initials:'FS', bg:'#ECFDF5', color:'var(--green-t)',  name:'Fatima Sule',       role:'Graduate Engineer · Julius Berger',   badge:'Good match',   badgeCls:'badge-teal',   connected:false, reason:'Recently joined Julius Berger as a graduate trainee and openly shares tips on the application process.' },
      { id:3, initials:'BA', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Babatunde Adeyemi', role:'Talent Acquisition · Dangote Group',  badge:'Recruiter',    badgeCls:'badge-amber',  connected:false, reason:'Actively recruiting engineers for Dangote Group. Responsive to students who do their research.' },
    ],
    drafts: [
      { id:1, initials:'CN', bg:'#EDE8FF', color:'var(--violet-t)', name:'Chukwuemeka Nwosu', role:'Shell Nigeria · Project Engineer', status:'Ready', statusCls:'badge-teal',
        message:"Hi Chukwuemeka, I came across your profile while researching engineering careers in the Nigerian energy sector.\n\nYour work at Shell is exactly the kind of trajectory I'm aiming for. I'd love a 15-minute conversation to hear your advice for graduates breaking into the industry." },
      { id:2, initials:'BA', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Babatunde Adeyemi', role:'Dangote Group · Talent Acquisition', status:'Draft', statusCls:'badge-amber',
        message:"Hi Babatunde, I noticed Dangote Group is hiring graduate engineers and I'm very interested in applying.\n\nI'd love to understand what the team looks for in candidates and how best to prepare my application. Would you be open to a quick chat?" },
    ],
  },
  medicine: {
    contacts: [
      { id:1, initials:'NC', bg:'#EDE8FF', color:'var(--violet-t)', name:'Dr. Ngozi Chukwu', role:'Medical Officer · LUTH',              badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:'Senior physician at LUTH who mentors medical students on navigating clinical rotations and house job applications.' },
      { id:2, initials:'AH', bg:'#ECFDF5', color:'var(--green-t)',  name:'Amina Hassan',     role:'Public Health Consultant · WHO Nigeria', badge:'Good match', badgeCls:'badge-teal',   connected:false, reason:'Works at WHO Nigeria and shares insights on global health careers for African graduates.' },
      { id:3, initials:'SA', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Seun Adeyinka',    role:'HR & Recruitment · GSK Nigeria',     badge:'Recruiter',    badgeCls:'badge-amber',  connected:false, reason:'Recruits for GSK Nigeria and actively encourages applications from top medical graduates.' },
    ],
    drafts: [
      { id:1, initials:'NC', bg:'#EDE8FF', color:'var(--violet-t)', name:'Dr. Ngozi Chukwu', role:'LUTH · Medical Officer', status:'Ready', statusCls:'badge-teal',
        message:"Hi Dr. Ngozi, I came across your profile while researching career paths in clinical medicine.\n\nYour journey at LUTH is very inspiring. I'd love to hear your advice on making the most of my final year and preparing for house job applications. Would you be open to a short conversation?" },
      { id:2, initials:'SA', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Seun Adeyinka', role:'GSK Nigeria · HR & Recruitment', status:'Draft', statusCls:'badge-amber',
        message:"Hi Seun, I saw that GSK Nigeria recruits health science graduates and I'm very interested in pharmaceutical careers after my programme.\n\nI'd love to learn what GSK looks for in candidates and how to best position myself. Would you be open to connecting?" },
    ],
  },
  finance: {
    contacts: [
      { id:1, initials:'CE', bg:'#EDE8FF', color:'var(--violet-t)', name:'Chisom Eze',      role:'Audit Associate · PwC Nigeria',       badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:'Started at PwC straight from university and openly shares how she navigated the Big 4 application process.' },
      { id:2, initials:'AL', bg:'#ECFDF5', color:'var(--green-t)',  name:'Abiodun Lawal',  role:'Investment Analyst · Stanbic IBTC',   badge:'Good match',   badgeCls:'badge-teal',   connected:false, reason:'Works in investment banking and regularly mentors finance students on breaking into capital markets.' },
      { id:3, initials:'YF', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Yetunde Fashola', role:'Talent Acquisition · GTBank',         badge:'Recruiter',    badgeCls:'badge-amber',  connected:false, reason:'Recruits for GTBank graduate programmes. Responds quickly to well-prepared applicants.' },
    ],
    drafts: [
      { id:1, initials:'CE', bg:'#EDE8FF', color:'var(--violet-t)', name:'Chisom Eze', role:'PwC Nigeria · Audit Associate', status:'Ready', statusCls:'badge-teal',
        message:"Hi Chisom, I came across your profile while researching Big 4 careers in Nigeria.\n\nYour path from university into PwC is exactly what I'm aiming for. I'd love 15 minutes to hear your advice on the application and interview process. Would you be open to a chat?" },
      { id:2, initials:'YF', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Yetunde Fashola', role:'GTBank · Talent Acquisition', status:'Draft', statusCls:'badge-amber',
        message:"Hi Yetunde, I'm a finance student looking to apply for GTBank's graduate programme and I noticed you work in recruitment there.\n\nI'd love to understand what the team looks for and how to put my best foot forward. Would you be open to a quick conversation?" },
    ],
  },
  business: {
    contacts: [
      { id:1, initials:'EO', bg:'#EDE8FF', color:'var(--violet-t)', name:'Emeka Okafor',   role:'Brand Manager · Unilever Nigeria',    badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:'Brand manager at Unilever who actively mentors business students on FMCG career paths in Nigeria.' },
      { id:2, initials:'KA', bg:'#ECFDF5', color:'var(--green-t)',  name:'Kemi Adebisi',   role:'Marketing Executive · MTN Nigeria',   badge:'Good match',   badgeCls:'badge-teal',   connected:false, reason:'Recently joined MTN from a graduate scheme and shares openly about her journey in the telecoms industry.' },
      { id:3, initials:'ON', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Obinna Nwachukwu', role:'HR Business Partner · Nestlé Nigeria', badge:'Recruiter', badgeCls:'badge-amber', connected:false, reason:"Recruits for Nestlé's graduate programme and often engages with students who show genuine interest in the company." },
    ],
    drafts: [
      { id:1, initials:'EO', bg:'#EDE8FF', color:'var(--violet-t)', name:'Emeka Okafor', role:'Unilever Nigeria · Brand Manager', status:'Ready', statusCls:'badge-teal',
        message:"Hi Emeka, I came across your profile while researching brand management careers at FMCG companies in Nigeria.\n\nYour work at Unilever is exactly the kind of role I'm working towards. I'd love 15 minutes to hear about your career path and any advice you have for students entering the field." },
      { id:2, initials:'ON', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Obinna Nwachukwu', role:'Nestlé Nigeria · HR Business Partner', status:'Draft', statusCls:'badge-amber',
        message:"Hi Obinna, I'm a business student interested in Nestlé's graduate programme and I noticed you work in HR there.\n\nI'd love to hear what the team values in candidates and how best to prepare. Would you be open to a quick conversation?" },
    ],
  },
  law: {
    contacts: [
      { id:1, initials:'OB', bg:'#EDE8FF', color:'var(--violet-t)', name:'Oluwaseun Babatunde', role:'Associate · Aluko & Oyebode',         badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:"Associate at one of Nigeria's top commercial law firms. Mentors law students on breaking into elite practice." },
      { id:2, initials:'NK', bg:'#ECFDF5', color:'var(--green-t)',  name:'Nkechi Okonkwo',     role:'Legal Counsel · Access Bank',          badge:'Good match',   badgeCls:'badge-teal',   connected:false, reason:'In-house legal counsel who shares insights on transitioning from private practice to banking & finance law.' },
      { id:3, initials:'AF', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Adebayo Fashola',    role:'Graduate Recruitment · Banwo & Ighodalo', badge:'Recruiter', badgeCls:'badge-amber', connected:false, reason:'Handles pupillage and associate recruitment at Banwo & Ighodalo. Responsive to well-prepared enquiries.' },
    ],
    drafts: [
      { id:1, initials:'OB', bg:'#EDE8FF', color:'var(--violet-t)', name:'Oluwaseun Babatunde', role:'Aluko & Oyebode · Associate', status:'Ready', statusCls:'badge-teal',
        message:"Hi Oluwaseun, I came across your profile while researching commercial law careers in Nigeria.\n\nYour journey into Aluko & Oyebode is exactly what I'm working towards. I'd love a quick chat to hear your advice on pupillage applications and standing out in a competitive field." },
      { id:2, initials:'AF', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Adebayo Fashola', role:'Banwo & Ighodalo · Graduate Recruitment', status:'Draft', statusCls:'badge-amber',
        message:"Hi Adebayo, I'm a law student interested in applying for a pupillage at Banwo & Ighodalo and I noticed you handle graduate recruitment there.\n\nI'd love to understand what the firm looks for and how best to approach my application. Would you be open to a quick conversation?" },
    ],
  },
  media: {
    contacts: [
      { id:1, initials:'CO', bg:'#EDE8FF', color:'var(--violet-t)', name:'Chiamaka Obi',  role:'Broadcast Journalist · Channels TV',  badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:'Journalist at Channels TV who mentors communication students on breaking into Nigerian media.' },
      { id:2, initials:'TA', bg:'#ECFDF5', color:'var(--green-t)',  name:'Tobi Adewale',  role:'Digital Editor · TechCabal',          badge:'Good match',   badgeCls:'badge-teal',   connected:false, reason:'Editor at TechCabal with a background in mass communication. Shares tips on digital media careers.' },
      { id:3, initials:'UN', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Uche Nwosu',    role:'HR Coordinator · BBC Africa',         badge:'Recruiter',    badgeCls:'badge-amber',  connected:false, reason:'Handles early-career recruitment at BBC Africa. Responds well to applicants who know the newsroom.' },
    ],
    drafts: [
      { id:1, initials:'CO', bg:'#EDE8FF', color:'var(--violet-t)', name:'Chiamaka Obi', role:'Channels TV · Broadcast Journalist', status:'Ready', statusCls:'badge-teal',
        message:"Hi Chiamaka, I came across your profile while researching journalism careers in Nigeria.\n\nYour work at Channels TV is exactly the kind of trajectory I'm aiming for. I'd love 15 minutes to hear your advice on breaking into broadcast media and what skills matter most early on." },
      { id:2, initials:'UN', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Uche Nwosu', role:'BBC Africa · HR Coordinator', status:'Draft', statusCls:'badge-amber',
        message:"Hi Uche, I'm a mass communication student very interested in opportunities at BBC Africa after graduation.\n\nI'd love to hear about the kinds of roles available for graduates and what the team looks for. Would you be open to a quick chat?" },
    ],
  },
  agriculture: {
    contacts: [
      { id:1, initials:'IM', bg:'#EDE8FF', color:'var(--violet-t)', name:'Ibrahim Musa',   role:'Agribusiness Analyst · Olam Group',   badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:'Analyst at Olam Group working across Nigerian agricultural supply chains. Mentors graduates on agribusiness careers.' },
      { id:2, initials:'AO', bg:'#ECFDF5', color:'var(--green-t)',  name:'Adaora Obiora',  role:'Research Fellow · IITA Nigeria',      badge:'Good match',   badgeCls:'badge-teal',   connected:false, reason:'Research scientist at IITA who shares openly about postgraduate research and development sector opportunities.' },
      { id:3, initials:'MA', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Musa Abdullahi', role:'HR Lead · Dangote Agri',              badge:'Recruiter',    badgeCls:'badge-amber',  connected:false, reason:"Handles graduate recruitment for Dangote's agricultural division. Active on LinkedIn and responsive to students." },
    ],
    drafts: [
      { id:1, initials:'IM', bg:'#EDE8FF', color:'var(--violet-t)', name:'Ibrahim Musa', role:'Olam Group · Agribusiness Analyst', status:'Ready', statusCls:'badge-teal',
        message:"Hi Ibrahim, I came across your profile while researching agribusiness careers in Nigeria.\n\nYour work at Olam Group is exactly what I'm aiming for. I'd love 15 minutes to hear your advice on breaking into the agricultural value chain and what skills matter most." },
      { id:2, initials:'MA', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Musa Abdullahi', role:'Dangote Agri · HR Lead', status:'Draft', statusCls:'badge-amber',
        message:"Hi Musa, I'm an agriculture student very interested in Dangote's graduate opportunities in the agricultural sector.\n\nI'd love to understand what the team looks for and how to best position my application. Would you be open to a quick conversation?" },
    ],
  },
  social: {
    contacts: [
      { id:1, initials:'BE', bg:'#EDE8FF', color:'var(--violet-t)', name:'Blessing Eze',    role:'Policy Analyst · UNDP Nigeria',       badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:'Policy professional at UNDP who mentors social science graduates on development sector careers.' },
      { id:2, initials:'KA', bg:'#ECFDF5', color:'var(--green-t)',  name:'Kolade Adeyemo',  role:'Programme Officer · UNICEF Nigeria',  badge:'Good match',   badgeCls:'badge-teal',   connected:false, reason:'Programme officer at UNICEF who shares insights on getting into international development organisations.' },
      { id:3, initials:'FO', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Funke Ogunleye',  role:'Talent Acquisition · World Bank',     badge:'Recruiter',    badgeCls:'badge-amber',  connected:false, reason:'Recruits for World Bank programmes and actively engages with Nigerian social science graduates.' },
    ],
    drafts: [
      { id:1, initials:'BE', bg:'#EDE8FF', color:'var(--violet-t)', name:'Blessing Eze', role:'UNDP Nigeria · Policy Analyst', status:'Ready', statusCls:'badge-teal',
        message:"Hi Blessing, I came across your profile while researching development sector careers in Nigeria.\n\nYour work at UNDP is exactly what I'm working towards. I'd love 15 minutes to hear your advice on breaking into international development and what experience matters most." },
      { id:2, initials:'FO', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Funke Ogunleye', role:'World Bank · Talent Acquisition', status:'Draft', statusCls:'badge-amber',
        message:"Hi Funke, I'm a social sciences student very interested in World Bank programmes for African graduates.\n\nI'd love to learn about the kinds of roles available and how to best prepare my application. Would you be open to a quick chat?" },
    ],
  },
  general: {
    contacts: [
      { id:1, initials:'CO', bg:'#EDE8FF', color:'var(--violet-t)', name:'Chidi Okonkwo',  role:'Senior Manager · Deloitte Nigeria',   badge:'Strong match', badgeCls:'badge-purple', connected:false, reason:'Senior professional at Deloitte who mentors Nigerian graduates across multiple fields on career strategy.' },
      { id:2, initials:'NN', bg:'#ECFDF5', color:'var(--green-t)',  name:'Ngozi Nwankwo',  role:'Graduate Programme Lead · MTN Nigeria', badge:'Good match', badgeCls:'badge-teal',   connected:false, reason:'Runs MTN Nigeria\'s graduate trainee programme and shares tips for standout applications.' },
      { id:3, initials:'AE', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Aisha Emmanuel', role:'Talent Acquisition · McKinsey Nigeria', badge:'Recruiter',  badgeCls:'badge-amber',  connected:false, reason:'Recruits across functions for McKinsey Nigeria. Responds well to students who demonstrate curiosity.' },
    ],
    drafts: [
      { id:1, initials:'CO', bg:'#EDE8FF', color:'var(--violet-t)', name:'Chidi Okonkwo', role:'Deloitte Nigeria · Senior Manager', status:'Ready', statusCls:'badge-teal',
        message:"Hi Chidi, I came across your profile while researching professional career paths in Nigeria.\n\nYour experience at Deloitte is genuinely inspiring. I'd love 15 minutes to hear your advice on building a strong career foundation straight from university." },
      { id:2, initials:'AE', bg:'#FFFBEB', color:'var(--amber-t)',  name:'Aisha Emmanuel', role:'McKinsey Nigeria · Talent Acquisition', status:'Draft', statusCls:'badge-amber',
        message:"Hi Aisha, I'm a final-year student very interested in opportunities at McKinsey Nigeria after graduation.\n\nI'd love to understand what the firm looks for in candidates from my background and how best to approach an application. Would you be open to a quick chat?" },
    ],
  },
};

function _getDefaultsForCourse(course) {
  const cat = _getCourseCategory(course);
  return _COURSE_NETWORK[cat] || _COURSE_NETWORK.general;
}

const State = {
  _data: {
    loggedIn: false,
    page: 'landing',
    user: {
      id: '',
      firstName: '',
      lastName:  '',
      email:     '',
      uni:       '',
      course:    '',
      year:      '',
      goalTag:   '',
      goals:     [],       
      companies: [],       
      timeline:  '6 months',
      workStyle:    '',
      motivation:   '',
      challenge:    '',
      coachStyle:   '',
      urgency:      '',
      careAbout:    '',
      careerTarget: '',
      nextStep:     '',
      goalDeadline: '',
      strengths:    '',
      improving:    '',
      cvFileName:   '',
      linkedinUrl:  '',
    },
    showGuide: true,
    appGoals: [],
    network: _COURSE_NETWORK.general.contacts,
    drafts:  _COURSE_NETWORK.general.drafts,
    notifications: { daily:true, deadlines:true, weekly:true, network:false, tasks:true, progress:true },
    notifTime: '8:00 AM',
    analyticsEnabled: true,
    chatMessages: [],
    taskStats: { total: 0, done: 0, pct: 0 },
    pendingTasks: [],
    nudges: [],
    prepPerson: { initials:'TK', bg:'#EDE8FF', color:'var(--violet-t)', name:'Tunde Kemi', role:'Software Engineer · Google Nigeria', callTime:'Tomorrow, 4:00 PM' },
  },

  get(k)          { return this._data[k]; },
  set(k,v)        { this._data[k] = v; },
  setUser(f,v)    { this._data.user[f] = v; },
  getUser(f)      { return this._data.user[f]; },
  getFullName()   { const u=this._data.user; return u.firstName ? `${u.firstName} ${u.lastName}`.trim() : 'there'; },
  getFirstName()  { return this._data.user.firstName || 'there'; },
  getInitials()   { const u=this._data.user; if(!u.firstName) return 'U'; return `${u.firstName[0]}${u.lastName?u.lastName[0]:''}`.toUpperCase(); },
  getSuggestedCompanies() { return getCompanies(this._data.user.course); },

  /* ── Load user from API response ─────────────────── */
  loadUser(apiUser) {
    this._data.user.id        = apiUser.id || '';
    this._data.user.firstName = apiUser.firstName || '';
    this._data.user.lastName  = apiUser.lastName || '';
    this._data.user.email     = apiUser.email || '';
    this._data.user.uni       = apiUser.university || '';
    this._data.user.course    = apiUser.course || '';
    this._data.user.year      = apiUser.year || '';
    if (apiUser.preferences) {
      this._data.user.workStyle  = apiUser.preferences.workStyle || '';
      this._data.user.motivation = apiUser.preferences.motivation || '';
      this._data.user.challenge  = apiUser.preferences.challenge || '';
      this._data.user.coachStyle = apiUser.preferences.coachStyle || '';
      this._data.user.urgency    = apiUser.preferences.urgency || '';
      this._data.user.timeline   = apiUser.preferences.timeline || '6 months';
    }
    if (apiUser.goals)     this._data.user.goals     = apiUser.goals;
    if (apiUser.companies) this._data.user.companies = apiUser.companies;
    if (apiUser.goals?.length) {
      this._data.user.goalTag = '🎯 ' + apiUser.goals[0];
    }
    
    // Personalise default network/drafts to the user's course as a fallback
    const defaults = _getDefaultsForCourse(apiUser.course || '');
    this.set('network', defaults.contacts);
    this.set('drafts',  defaults.drafts);

    this._data.loggedIn = true;
  },

  /* ── Restore session from stored token ─────────────── */
  async init() {
    if (!API.isLoggedIn()) { 
      if(typeof Router !== 'undefined') Router.navigate('landing'); 
      return; 
    }
    try {
      const { user } = await API.auth.me();
      this.loadUser(user);
      if(typeof Router !== 'undefined') Router.navigate('dashboard');
    } catch (err) {
      API.clearToken();
      if(typeof Router !== 'undefined') Router.navigate('landing');
    }
  },

  /* ── Load all dashboard data from API ────────────── */
  async loadDashboardData() {
    try {
      const [goalsData, statsData, tasksData, networkData, draftsData, nudgesData] = await Promise.all([
        API.getGoals(),
        API.getTaskStats(),
        API.getTasks('done=false&limit=5'),
        API.getContacts(),
        API.getDrafts(),
        API.getNudges().catch(() => null),
      ]);

      if (goalsData)   this._data.appGoals      = goalsData.goals || [];
      if (statsData)   this._data.taskStats     = statsData;
      if (tasksData)   this._data.pendingTasks  = tasksData.tasks || [];
      // If API provides data, overwrite the hardcoded course defaults
      if (networkData && networkData.contacts && networkData.contacts.length > 0) this._data.network = networkData.contacts;
      if (draftsData && draftsData.drafts && draftsData.drafts.length > 0) this._data.drafts = draftsData.drafts;
      if (nudgesData)  this._data.nudges        = nudgesData.nudges || [];

      return true;
    } catch (err) {
      console.warn('Failed to load dashboard data:', err.message);
      return false;
    }
  },

  /* ── Load chat history from API ──────────────────── */
  async loadChatHistory() {
    try {
      const data = await API.getChatHistory();
      if (data) this._data.chatMessages = data.messages || [];
    } catch (err) {
      console.warn('Failed to load chat history:', err.message);
    }
  },

  /* ── Clear everything on logout ────────────────────── */
  reset() {
    API.clearToken();
    this.set('loggedIn', false);
    this._data.user = {
      id:'', firstName:'', lastName:'', email:'', uni:'', course:'', year:'',
      goalTag:'', goals:[], companies:[], timeline:'6 months',
      workStyle:'', motivation:'', challenge:'', coachStyle:'', urgency:'',
      careAbout:'', careerTarget:'', nextStep:'', goalDeadline:'', strengths:'', improving:'', cvFileName:'', linkedinUrl:'',
    };
  },
};

// AI reply engine
const AI = {
  replies: {
    interview: [
      (course) => {
        const c = (course||'').toLowerCase();
        if (c.includes('law')) return "Great — let's practise right now. **Walk me through how you'd approach a client who needs advice on a commercial contract dispute.** Think out loud and I'll give you real, specific feedback. Ready?";
        if (c.includes('medicine')||c.includes('nurs')||c.includes('pharm')) return "Great — let's practise right now. **How would you manage a patient presenting with chest pain in an emergency setting?** Walk through your reasoning and I'll give you specific feedback. Ready?";
        if (c.includes('account')||c.includes('finance')||c.includes('banking')||c.includes('econ')) return "Great — let's practise right now. **Walk me through how you'd value a company using discounted cash flow analysis.** Think out loud and I'll give you real, specific feedback. Ready?";
        if (c.includes('market')||c.includes('business')||c.includes('management')) return "Great — let's practise right now. **How would you launch a new product in a competitive market with a limited budget?** Walk through your thinking and I'll give you real, specific feedback. Ready?";
        if (c.includes('engineer')) return "Great — let's practise right now. **Walk me through how you'd approach a structural or systems problem in your engineering discipline.** Think out loud and I'll give you real, specific feedback. Ready?";
        return "Great — let's practise right now. **Tell me about a time you solved a complex problem under pressure — what was your approach?** Walk me through it and I'll give you real, specific feedback. Ready?";
      }
    ],
    cover: [
      (course, uni) => {
        const c = (course||'').toLowerCase();
        const u = uni || 'my university';
        let snippet;
        if (c.includes('law')) snippet = `As a final-year Law student at ${u}, I have developed strong analytical, research, and advocacy skills through moot competitions, legal clinics, and internships in commercial practice.`;
        else if (c.includes('medicine')||c.includes('nurs')||c.includes('pharm')) snippet = `As a final-year ${course||'Health Sciences'} student at ${u}, I have built clinical competence through rotations across multiple specialties, developing a patient-centred approach grounded in evidence-based practice.`;
        else if (c.includes('account')||c.includes('finance')||c.includes('banking')) snippet = `As a final-year ${course||'Finance'} student at ${u}, I have developed strong analytical and financial modelling skills through academic projects and internship experience in the Nigerian financial services sector.`;
        else if (c.includes('market')||c.includes('business')||c.includes('management')) snippet = `As a final-year ${course||'Business'} student at ${u}, I have built skills in strategy, marketing, and stakeholder management through case competitions and hands-on projects with real organisations.`;
        else if (c.includes('engineer')) snippet = `As a final-year ${course||'Engineering'} student at ${u}, I have applied technical problem-solving skills through design projects, lab work, and a hands-on industry attachment.`;
        else snippet = `As a final-year ${course||'student'} at ${u}, I have built strong academic foundations and practical skills that I'm eager to apply in a professional environment.`;
        return `Here's a strong opening for your cover letter:\n\n*"${snippet} I'm applying because..."*\n\nWant me to complete the full letter?`;
      }
    ],
    reminder:  ["Done! I've set reminders for your upcoming deadlines and daily check-ins.\n\nI'll nudge you if you fall behind. 💪"],
    progress:  [n => `You're making real progress, ${n}! Here's your snapshot:\n\n• **Primary goal** — 60% complete ↑\n• **Network** — 12 connections built\n• **Applications** — 3 in progress\n\nYou're ahead of where most students are at this stage. Keep going! 🔥`],
    default: [
      n => `That's a great question, ${n}! Based on your profile and goals, let's focus on what matters most right now. Want me to help you prepare for an upcoming application or review your materials?`,
      n => `I hear you, ${n}. Consistency beats perfection every time. Even 30 focused minutes a day compounds into something remarkable. What's the one thing standing in your way right now?`,
      n => `Solid progress! You're ahead of where most students are at this stage. Let's keep the momentum. What's your biggest challenge this week, ${n}?`,
      n => `Networking at your stage is incredibly valuable. I've flagged 3 people in your field worth reaching out to. Want me to draft personalised messages for each of them?`,
      n => `That's a great question, ${n}! Based on your profile, I'd focus on your top goal first. Want me to help you prepare?` // Fallback from CareerPath version
    ],
  },
  getReply(text, firstName) {
    const t    = text.toLowerCase();
    const course = State.getUser('course') || '';
    const uni    = State.getUser('uni')    || '';
    if (t.includes('interview')||t.includes('mock')) return { text: this.replies.interview[0](course) };
    if (t.includes('cover')||t.includes('letter'))  return { text: this.replies.cover[0](course, uni) };
    if (t.includes('remind'))  return { text: this.replies.reminder[0] };
    if (t.includes('progress')||t.includes('how am i')) return { text: this.replies.progress[0](firstName) };
    const pool = this.replies.default;
    return { text: pool[Math.floor(Math.random()*pool.length)](firstName) };
  },
};