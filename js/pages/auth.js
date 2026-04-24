// ════════════════════════════════════════════════════════
// LOGIN
// ════════════════════════════════════════════════════════
Router.register('login', () => `
<div class="page">
  <div class="auth-wrapper">
    <div class="auth-card">
      <div style="margin-bottom:18px"><button class="btn-back" onclick="go('landing')">← Back</button></div>
      <div class="auth-logo"><div class="auth-mark">C</div><small>CareerPath AI / theNextMe</small></div>
      <h2 class="auth-title">Welcome back</h2>
      <p class="auth-sub">Sign in to continue your journey</p>
      <div class="social-row">
        <button class="social-btn" onclick="Auth.social('Google')">🌐 Google</button>
        <button class="social-btn" onclick="Auth.social('LinkedIn')">💼 LinkedIn</button>
      </div>
      <div class="or-divider"><span>or sign in with email</span></div>
      ${UI.inputGroup('Email address',{id:'l-email',type:'email',placeholder:'you@example.com'})}
      <div class="input-group">
        <label>Password</label>
        <div class="pass-wrap">
          <input class="input-field" id="l-pass" type="password" placeholder="Your password"/>
          <button class="pass-toggle" onclick="Auth.togglePass('l-pass',this)">Show</button>
        </div>
      </div>
      <div style="text-align:right;margin:-4px 0 16px">
        <a style="font-size:12px;color:var(--primary);font-weight:700;cursor:pointer">Forgot password?</a>
      </div>
      ${UI.btn('Sign in','btn btn-primary btn-full','Auth.login()','id="login-btn"')}
      <div class="auth-footer">No account? <a onclick="go('signup')">Create one free →</a></div>
      <div class="auth-footer"><a onclick="go('dashboard')" style="color:var(--text3);font-size:12px">Skip — view demo →</a></div>
    </div>
  </div>
</div>`);

// ════════════════════════════════════════════════════════
// SIGN UP
// ════════════════════════════════════════════════════════
Router.register('signup', () => `
<div class="page">
  <div class="auth-wrapper">
    <div class="auth-card">
      <div style="margin-bottom:18px"><button class="btn-back" onclick="go('landing')">← Back</button></div>
      <div class="auth-logo"><div class="auth-mark">C</div><small>CareerPath AI / theNextMe</small></div>
      <h2 class="auth-title">Create your account</h2>
      <p class="auth-sub">Join thousands of Nigerian students</p>
      ${Auth.steps(0)}
      <div class="social-row">
        <button class="social-btn" onclick="Auth.social('Google')">🌐 Google</button>
        <button class="social-btn" onclick="Auth.social('LinkedIn')">💼 LinkedIn</button>
      </div>
      <div class="or-divider"><span>or fill in your details</span></div>
      <div class="input-row-2">
        ${UI.inputGroup('First name',{id:'s-first',placeholder:'e.g. Amara'})}
        ${UI.inputGroup('Last name',{id:'s-last',placeholder:'e.g. Adeyemi'})}
      </div>
      ${UI.inputGroup('Email address',{id:'s-email',type:'email',placeholder:'you@example.com'})}
      ${UI.combobox('University / Institution','s-uni','UNIVERSITY_LIST','Search your university...')}
      ${UI.combobox('Course of study','s-course','COURSE_LIST','Search your course...','Auth.onCourseChange')}
      <div class="input-group">
        <label>Year of study</label>
        <select class="input-field" id="s-year">
          <option value="">Select year</option>
          <option>Year 1</option><option>Year 2</option><option>Year 3</option>
          <option>Year 4</option><option>Year 5 (Final)</option><option>Postgraduate</option><option>Graduate</option>
        </select>
      </div>
      <div class="input-group">
        <label>Password</label>
        <div class="pass-wrap">
          <input class="input-field" id="s-pass" type="password" placeholder="Create a strong password"/>
          <button class="pass-toggle" onclick="Auth.togglePass('s-pass',this)">Show</button>
        </div>
      </div>
      ${UI.btn('Create account & set goals →','btn btn-primary btn-full','Auth.signup()','id="signup-btn"')}
      <div class="auth-footer" style="font-size:11px;color:var(--text3)">
        By signing up you agree to our <a style="color:var(--primary)">Terms</a> & <a style="color:var(--primary)">Privacy Policy</a>
      </div>
      <div class="auth-footer">Already have an account? <a onclick="go('login')">Sign in</a></div>
    </div>
  </div>
</div>`);

// ════════════════════════════════════════════════════════
// CAREER GOALS SETUP
// ════════════════════════════════════════════════════════
Router.register('goals-setup', () => {
  const companies = State.getSuggestedCompanies();
  return `
<div class="page">
  <div class="auth-wrapper">
    <div class="auth-card" style="max-width:520px">
      <div style="margin-bottom:18px"><button class="btn-back" onclick="go('signup')">← Back</button></div>
      <h2 class="auth-title">What are your career goals?</h2>
      <p class="auth-sub">Pick up to <strong>2 goals</strong> that matter most to you right now</p>
      ${Auth.steps(1)}
      <div class="max-note" id="max-note">0 of 2 selected — choose what drives you</div>
      <div class="goals-grid" id="goals-grid">
        ${[
          ['🎯','Land an internship','2026 intake'],
          ['💼','Get a full-time job','After graduation'],
          ['🎓','Win a scholarship','Fund my studies'],
          ['🌍','Work abroad or remotely','Global opportunity'],
          ['🚀','Build my own startup','Entrepreneurship'],
          ['📚','Upskill & get certified','Grow my expertise'],
        ].map(([icon,title,sub])=>`
        <div class="goal-opt" onclick="Auth.toggleGoal(this)" data-title="${title}">
          <div class="go-check"></div>
          <div class="go-icon">${icon}</div>
          <div class="go-title">${title}</div>
          <div class="go-sub">${sub}</div>
        </div>`).join('')}
      </div>
      ${UI.inputGroup('Target companies',{id:'gs-companies',placeholder:'Type to add companies...'})}
      <div id="company-suggestions" class="company-tags" style="margin-top:-8px;margin-bottom:14px">
        ${companies.slice(0,8).map(c=>`<span class="company-tag" onclick="Auth.toggleCompany(this,'${c}')">${c}</span>`).join('')}
      </div>
      <div class="input-group">
        <label>Target timeline</label>
        <div class="timeline-row">
          ${['3 months','6 months','1 year'].map((t,i)=>`
          <button class="tl-btn${i===1?' active':''}" onclick="Auth.selectTl(this)">${t}</button>`).join('')}
        </div>
      </div>
      ${UI.btn('Continue →','btn btn-primary btn-full mt-8','Auth.saveGoals()','style="padding:14px"')}
    </div>
  </div>
</div>`;
});

// ════════════════════════════════════════════════════════
// GET TO KNOW YOU
// ════════════════════════════════════════════════════════
Router.register('get-to-know', () => {
  Auth.Onboard.step = 0;
  return Auth.Onboard.render();
});

// ════════════════════════════════════════════════════════
// WELCOME SCREEN
// ════════════════════════════════════════════════════════
Router.register('welcome', () => {
  const name  = State.getFirstName();
  const goals = State.getUser('goals');
  const cos   = State.getUser('companies');
  const tl    = State.getUser('timeline');
  const coach = State.getUser('coachStyle') || 'Warm & encouraging';
  const dots  = [
    {c:'#6C47FF',x:'12%',y:'15%',w:8,h:12,d:'0s'},
    {c:'#A855F7',x:'85%',y:'10%',w:12,h:8,d:'.4s'},
    {c:'#0EA5E9',x:'8%', y:'75%',w:10,h:10,d:'.8s'},
    {c:'#10B981',x:'88%',y:'70%',w:8, h:14,d:'1.2s'},
    {c:'#F59E0B',x:'50%',y:'5%', w:14,h:8, d:'.6s'},
    {c:'#EF4444',x:'20%',y:'90%',w:10,h:10,d:'1.4s'},
    {c:'#6C47FF',x:'75%',y:'85%',w:8, h:12,d:'.3s'},
    {c:'#A855F7',x:'40%',y:'92%',w:12,h:8, d:'1s'},
  ].map(d=>`<div class="confetti-dot" style="background:${d.c};left:${d.x};top:${d.y};width:${d.w}px;height:${d.h}px;animation-delay:${d.d};animation-duration:${2+Math.random()*2}s"></div>`).join('');

  return `
<div class="page">
  <div class="welcome-wrap">
    ${dots}
    <div class="welcome-card">
      <div class="welcome-icon">🎉</div>
      <h1>You're all set, ${name}!</h1>
      <p class="wc-sub">Your personalised AI career partner is ready. Here's what we've set up for you:</p>
      <div class="welcome-summary">
        <div class="ws-row"><span class="ws-label">Your goals</span><span class="ws-value">${goals.length ? goals.join(' · ') : 'Career growth'}</span></div>
        <div class="ws-row"><span class="ws-label">Top companies</span><span class="ws-value">${cos.slice(0,3).join(', ') || 'Google, Microsoft, Deloitte'}</span></div>
        <div class="ws-row"><span class="ws-label">Timeline</span><span class="ws-value">${tl}</span></div>
        <div class="ws-row"><span class="ws-label">Coach style</span><span class="ws-value">${coach}</span></div>
      </div>
      ${UI.btn("Let's go →",'btn btn-primary btn-full btn-lg','Auth.enterDashboard()','style="font-size:16px;padding:16px"')}
    </div>
  </div>
</div>`;
});

// ════════════════════════════════════════════════════════
// AUTH LOGIC
// ════════════════════════════════════════════════════════
const Auth = {
  steps(active) {
    const labels = ['Account','Goals','About You','Welcome'];
    return `<div class="steps-bar">
      ${labels.map((l,i) => {
        const done = i < active, isAct = i === active;
        return `
        <div class="step-node">
          <div class="step-circle${done ? ' done' : isAct ? ' active' : ''}">${done ? '✓' : (i+1)}</div>
          <div class="step-label${done ? ' done' : isAct ? ' active' : ''}">${l}</div>
        </div>
        ${i < labels.length - 1 ? `<div class="step-line${done ? ' done' : ''}"></div>` : ''}`
      }).join('')}
    </div>`;
  },

  onCourseChange(course) {
    State.setUser('course', course);
    State.setUser('companies', []);
  },

  val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; },
  togglePass(id, btn) {
    const el = document.getElementById(id);
    el.type = el.type === 'password' ? 'text' : 'password';
    btn.textContent = el.type === 'password' ? 'Show' : 'Hide';
  },

  /* ── LOGIN — calls API ───────────────────────────── */
  async login() {
    const email = this.val('l-email'), pass = this.val('l-pass');
    if (!email || !pass) { App.toast('Please fill in all fields'); return; }

    const btn = document.getElementById('login-btn');
    btn.textContent = 'Signing in...'; btn.disabled = true;

    try {
      // Uses the more robust unified API wrapper (handles both data structures)
      const data = await API.login(email, pass);
      
      if (!data) {
        // API unreachable — fallback to demo mode
        const parts = email.split('@')[0].replace(/[^a-zA-Z]/g,' ').trim().split(' ');
        State.setUser('firstName', parts[0] || 'User');
        State.setUser('lastName', parts[1] || '');
        State.setUser('email', email);
        State.set('loggedIn', true);
        App.toast(`Welcome back (offline mode) 👋`);
        go('dashboard');
        return;
      }
      
      // Handle the object structure variation depending on which backend responded
      const userObj = data.user || data;

      State.loadUser(userObj);
      await State.loadDashboardData();
      App.toast(`Welcome back, ${State.getFirstName()}! 👋`);
      go('dashboard');
    } catch (err) {
      App.toast(err.message || 'Login failed');
      btn.textContent = 'Sign in'; btn.disabled = false;
    }
  },

  /* ── SIGNUP — calls API ──────────────────────────── */
  async signup() {
    const first = this.val('s-first'), last = this.val('s-last'), email = this.val('s-email'),
          uni = this.val('s-uni'), course = this.val('s-course'), year = this.val('s-year'),
          pass = this.val('s-pass');

    if (!first || !email) { App.toast('Please fill in your name and email'); return; }
    if (!pass || pass.length < 6) { App.toast('Password must be at least 6 characters'); return; }

    const btn = document.getElementById('signup-btn');
    btn.textContent = 'Creating account...'; btn.disabled = true;

    try {
      const data = await API.register({
        firstName: first, lastName: last || '', email, password: pass,
        university: uni || '', course: course || '', year: year || '',
      });

      if (!data) {
        // API unreachable — continue in demo mode
        State.setUser('firstName', first);
        State.setUser('lastName', last);
        State.setUser('email', email);
        State.setUser('uni', uni || 'University');
        State.setUser('course', course || '');
        State.setUser('year', year || 'Student');
        go('goals-setup');
        return;
      }

      const userObj = data.user || data;
      State.loadUser(userObj);
      go('goals-setup');
    } catch (err) {
      App.toast(err.message || 'Registration failed');
      btn.textContent = 'Create account & set goals →'; btn.disabled = false;
    }
  },

  social(p) {
    App.toast(`Connecting with ${p}...`);
    setTimeout(()=>{State.set('loggedIn',true);go('goals-setup');},800);
  },

  // ── Goal selection (max 2) ──
  toggleGoal(el) {
    const selected = [...document.querySelectorAll('.goal-opt.selected')];
    const isSelected = el.classList.contains('selected');
    if (!isSelected && selected.length >= 2) {
      App.toast('You can only pick 2 goals — deselect one first');
      return;
    }
    el.classList.toggle('selected', !isSelected);
    el.querySelector('.go-check').textContent = !isSelected ? '✓' : '';
    this._updateGoalNote();
    this._updateDisabled();
  },
  _updateGoalNote() {
    const n = document.querySelectorAll('.goal-opt.selected').length;
    const note = document.getElementById('max-note');
    if (!note) return;
    note.textContent = `${n} of 2 selected${n === 2 ? ' — looking good! ✓' : ' — choose what drives you'}`;
    note.classList.toggle('limit-hit', n >= 2);
  },
  _updateDisabled() {
    const n = document.querySelectorAll('.goal-opt.selected').length;
    document.querySelectorAll('.goal-opt:not(.selected)').forEach(el => {
      el.classList.toggle('disabled', n >= 2);
    });
  },

  // ── Company tags ──
  toggleCompany(el, name) {
    el.classList.toggle('selected');
    const cos = State.getUser('companies') || [];
    if (el.classList.contains('selected')) {
      if (!cos.includes(name)) cos.push(name);
    } else {
      const i = cos.indexOf(name);
      if (i > -1) cos.splice(i, 1);
    }
    State.setUser('companies', cos);
  },

  selectTl(el) {
    document.querySelectorAll('.tl-btn').forEach(b => b.classList.remove('active'));
    el.classList.add('active');
    State.setUser('timeline', el.textContent);
  },

  /* ── Save goals + companies to API ───────────────── */
  async saveGoals() {
    const goals = [...document.querySelectorAll('.goal-opt.selected')].map(el => el.dataset.title);
    if (goals.length === 0) { App.toast('Please select at least one goal'); return; }

    const tagSelected = [...document.querySelectorAll('.company-tag.selected')].map(t => t.textContent.replace('×','').trim());
    const tl=document.querySelector('.tl-btn.active')?.textContent||'6 months';

    State.setUser('goals', goals);
    State.setUser('goalTag', '🎯 ' + goals[0]);
    State.setUser('timeline', tl);
    if (tagSelected.length > 0) State.setUser('companies', tagSelected);

    // Save to API
    if (API.isLoggedIn()) {
      try {
        await API.saveUserGoals(goals);
        if(tagSelected.length>0) await API.saveUserCompanies(tagSelected);
      } catch(err) { console.warn('Could not persist goals:', err.message); }
    }

    go('get-to-know');
  },

  /* ── Enter dashboard — load data ─ */
  async enterDashboard() {
    State.set('loggedIn', true);
    App.toast(`Welcome to your Career Partner, ${State.getFirstName()}! 🚀`);

    // Load dashboard data
    await State.loadDashboardData();
    go('dashboard');
  },

  // ── Onboarding (Get to Know You - 11 Steps) ──
  Onboard: {
    step: 0,
    answers: {},
    questions: [
      {
        key: 'workStyle',
        q: (n) => `How do you prefer to work, ${n}?`,
        hint: 'This helps your AI coach understand how to support you best.',
        opts: [
          { emoji: '🤝', label: 'Team player', desc: 'Thrive collaborating with others' },
          { emoji: '🎯', label: 'Solo achiever', desc: 'Focus best when working alone' },
          { emoji: '⚡', label: 'Mix of both', desc: 'Switch based on what the task needs' },
          { emoji: '🧭', label: 'Natural leader', desc: 'Enjoy guiding and motivating a team' },
        ],
      },
      {
        key: 'motivation',
        q: (n) => `What drives you most, ${n}?`,
        hint: 'We use this to personalise your goal tracking and AI messages.',
        opts: [
          { emoji: '💰', label: 'Financial security', desc: 'Build a stable, well-paid career' },
          { emoji: '🌍', label: 'Making an impact', desc: 'Work that changes lives' },
          { emoji: '📈', label: 'Continuous growth', desc: 'Always learning and improving' },
          { emoji: '🏗️', label: 'Building something', desc: 'Create products or companies' },
        ],
      },
      {
        key: 'challenge',
        q: () => `What's your biggest career challenge right now?`,
        hint: 'Be honest — your AI coach will tailor advice specifically for this.',
        opts: [
          { emoji: '🔍', label: 'Finding opportunities', desc: "I don't know where to look" },
          { emoji: '🤝', label: 'Networking', desc: 'Connecting with the right people' },
          { emoji: '🛠️', label: 'Skills gap', desc: 'Not feeling ready yet' },
          { emoji: '💡', label: 'Staying motivated', desc: 'Hard to keep the momentum' },
        ],
      },
      {
        key: 'coachStyle',
        q: (n) => `How should your AI coach communicate with you, ${n}?`,
        hint: 'You can change this anytime in your profile settings.',
        opts: [
          { emoji: '🎯', label: 'Strict & direct', desc: 'No fluff, just action items' },
          { emoji: '💛', label: 'Warm & encouraging', desc: 'Supportive and celebratory' },
          { emoji: '📊', label: 'Data-driven', desc: 'Metrics, insights and analysis' },
          { emoji: '🔄', label: 'Mix it up', desc: 'Read the room and switch styles' },
        ],
      },
      {
        key: 'urgency',
        q: (n) => `How urgent is your main goal, ${n}?`,
        hint: "We'll pace your check-ins and reminders around this.",
        opts: [
          { emoji: '🔥', label: 'Very urgent', desc: 'I need results within 3 months' },
          { emoji: '🚀', label: 'This year', desc: 'Steady progress over 6–12 months' },
          { emoji: '🌱', label: 'Long game', desc: 'Building towards 1–2 years out' },
          { emoji: '👀', label: 'Just exploring', desc: "I'm figuring out what I want" },
        ],
      },
      {
        key:'careAbout',
        q: (n) => `What do you care about most right now, ${n}?`,
        hint: 'This shapes how your AI coach prioritises advice for you.',
        opts: [
          {emoji:'💼',label:'Career success',desc:'Landing the right role or internship'},
          {emoji:'💰',label:'Financial stability',desc:'Earning and building financial freedom'},
          {emoji:'📈',label:'Personal growth',desc:'Becoming the best version of myself'},
          {emoji:'🌍',label:'Making an impact',desc:'Work that changes something meaningful'},
        ],
      },
      {
        key:'careerTarget',
        q: (n) => `What's the one career you're chasing right now, ${n}?`,
        hint: 'Be specific — your AI coach works best with a clear target.',
        type: 'text',
        placeholder: (() => {
          const c = (State.getUser('course')||'').toLowerCase();
          if (c.includes('law')) return 'e.g. Associate at a top commercial law firm in Lagos';
          if (c.includes('medicine')||c.includes('nurs')||c.includes('pharm')) return 'e.g. Medical Officer at LUTH or a public health role at WHO Nigeria';
          if (c.includes('account')||c.includes('finance')||c.includes('banking')) return 'e.g. Investment Analyst at a top Nigerian bank or Big 4 firm';
          if (c.includes('econ')) return 'e.g. Economist at the World Bank or CBN';
          if (c.includes('market')) return 'e.g. Brand Manager at an FMCG company like Unilever or Nestlé';
          if (c.includes('business')||c.includes('management')) return 'e.g. Management Consultant at a top consulting firm';
          if (c.includes('engineer')) return 'e.g. Graduate Engineer at Shell, Julius Berger, or Dangote Group';
          if (c.includes('mass comm')||c.includes('journalism')||c.includes('communication')) return 'e.g. Journalist or content strategist at a leading media house';
          if (c.includes('computer')||c.includes('software')||c.includes('data sci')||c.includes('information tech')) return 'e.g. Software Engineer at a tech company in Lagos';
          if (c.includes('agriculture')||c.includes('crop')||c.includes('animal')) return 'e.g. Agribusiness Analyst at Olam Group or a development agency';
          if (c.includes('political')||c.includes('sociology')||c.includes('social work')||c.includes('international rel')) return 'e.g. Programme Officer at UNDP, UNICEF, or a leading NGO';
          if (c.includes('education')) return 'e.g. Programme Officer at UNESCO or Teach For Nigeria';
          return 'e.g. a professional role in my field in Nigeria';
        })(),
      },
      {
        key:'nextStep',
        q: () => `What's the smallest step you can take towards it today?`,
        hint: 'One action, however small, builds real momentum.',
        type: 'text',
        placeholder: 'e.g. Spend 30 mins on my CV or send one LinkedIn message',
      },
      {
        key:'goalDeadline',
        q: (n) => `When do you want to achieve this, ${n}?`,
        hint: "We'll build your check-in schedule around this.",
        opts: [
          {emoji:'⚡',label:'Within 1 month',desc:'I need results fast'},
          {emoji:'🎯',label:'1–3 months',desc:'Short-term sprint'},
          {emoji:'🚀',label:'3–6 months',desc:'Steady and focused'},
          {emoji:'🌱',label:'6–12 months',desc:'Playing the long game'},
        ],
      },
      {
        key:'strengths',
        q: (n) => `What are your current strengths, ${n}?`,
        hint: 'Your AI coach will lean into these when crafting advice.',
        opts: [
          {emoji:'💻',label:'Technical skills',desc:'Code, analysis, or domain expertise'},
          {emoji:'🗣️',label:'Communication',desc:'Writing, presenting, persuading'},
          {emoji:'🧩',label:'Problem-solving',desc:'Breaking down hard challenges'},
          {emoji:'🎨',label:'Creativity',desc:'Original thinking and ideation'},
        ],
      },
      {
        key:'improving',
        q: () => `What are you actively working on improving?`,
        hint: 'Knowing this helps your AI coach fill the right gaps.',
        opts: [
          {emoji:'🎤',label:'Interview skills',desc:'Performing well under pressure'},
          {emoji:'🛠️',label:'Technical knowledge',desc:'Coding, tools or subject knowledge'},
          {emoji:'🤝',label:'Networking',desc:'Building genuine relationships'},
          {emoji:'⏱️',label:'Consistency',desc:'Showing up daily without burning out'},
        ],
      },
    ],

    render() {
      const q = this.questions[this.step];
      const name = State.getFirstName();
      const pct = Math.round(((this.step) / this.questions.length) * 100);
      const hasAnswer = !!this.answers[q.key];
      return `
      <div class="page">
        <div class="onboard-wrap">
          <div class="onboard-card">
            <div class="onboard-progress">
              <div class="onboard-progress-fill" style="width:${pct}%"></div>
            </div>
            <div class="onboard-body">
              <div class="onboard-step-info">Question ${this.step+1} of ${this.questions.length}</div>
              <div class="onboard-question">${q.q(name)}</div>
              <div class="onboard-hint">${q.hint}</div>
              ${q.type === 'text' ? `
              <div class="ob-text-wrap">
                <textarea class="ob-textarea" id="ob-text-${q.key}"
                  placeholder="${q.placeholder||'Type your answer...'}"
                  oninput="Auth.Onboard.onTextInput(this,'${q.key}')"
                  rows="3">${this.answers[q.key]||''}</textarea>
              </div>` : `
              <div class="onboard-options" id="ob-opts">
                ${q.opts.map(o=>`
                <div class="ob-opt${this.answers[q.key]===o.label?' selected':''}" onclick="Auth.Onboard.pick(this,'${o.label}','${q.key}')">
                  <div class="ob-emoji">${o.emoji}</div>
                  <div class="ob-label">${o.label}</div>
                  <div class="ob-desc">${o.desc}</div>
                </div>`).join('')}
              </div>`}
              <div class="onboard-nav">
                <button class="btn-back" onclick="Auth.Onboard.back()">← Back</button>
                <span class="skip-link" onclick="Auth.Onboard.skip()">Skip</span>
                <button class="btn btn-primary btn-sm" onclick="Auth.Onboard.next()" id="ob-next" ${(!hasAnswer && q.type !== 'text')?'disabled style="opacity:.4;pointer-events:none"':''}>
                  ${this.step < this.questions.length-1 ? 'Next →' : 'Finish setup →'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>`;
    },

    pick(el, label, key) {
      document.querySelectorAll('.ob-opt').forEach(o => o.classList.remove('selected'));
      el.classList.add('selected');
      this.answers[key] = label;
      State.setUser(key, label);
      const btn = document.getElementById('ob-next');
      if (btn) { btn.disabled = false; btn.style.opacity = '1'; btn.style.pointerEvents = ''; }
    },

    onTextInput(el, key) {
      const val = el.value.trim();
      this.answers[key] = val;
      State.setUser(key, val);
    },

    async next() {
      const q = this.questions[this.step];
      
      if(q.type === 'text') {
        const ta = document.getElementById(`ob-text-${q.key}`);
        if(ta) { this.answers[q.key] = ta.value.trim(); State.setUser(q.key, ta.value.trim()); }
      } else if (!this.answers[q.key]) { 
        App.toast('Please pick an option to continue'); return; 
      }
      
      this.step++;
      
      if (this.step >= this.questions.length) {
        if (API.isLoggedIn()) {
          try {
            await API.savePreferences({
              workStyle:    this.answers.workStyle    || '',
              motivation:   this.answers.motivation   || '',
              challenge:    this.answers.challenge    || '',
              coachStyle:   this.answers.coachStyle   || '',
              urgency:      this.answers.urgency      || '',
              careAbout:    this.answers.careAbout    || '',
              careerTarget: this.answers.careerTarget || '',
              nextStep:     this.answers.nextStep     || '',
              goalDeadline: this.answers.goalDeadline || '',
              strengths:    this.answers.strengths    || '',
              improving:    this.answers.improving    || '',
              timeline:     State.getUser('timeline') || '6 months',
            });
          } catch(err) { console.warn('Could not save preferences:', err.message); }
        }
        go('welcome');
      } else {
        document.getElementById('app').innerHTML = this.render();
      }
    },

    skip() {
      this.step++;
      if (this.step >= this.questions.length) go('welcome');
      else document.getElementById('app').innerHTML = this.render();
    },

    back() {
      if (this.step === 0) go('goals-setup');
      else { this.step--; document.getElementById('app').innerHTML = this.render(); }
    },
  },
};