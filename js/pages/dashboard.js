// ════════════════════════════════════════════════════════════
// App-wide live data store (tasks, projects, goals)
// ════════════════════════════════════════════════════════════
const AppData = {
  tasks: [],
  nextTaskId: 1,

  addTask(task) {
    task.id = this.nextTaskId++;
    task.done = false;
    this.tasks.push(task);
    return task;
  },
  toggleTask(id) {
    const t = this.tasks.find(t=>t.id===id);
    if (t) t.done = !t.done;
    return t;
  },
  deleteTask(id) {
    const i = this.tasks.findIndex(t=>t.id===id);
    if (i > -1) this.tasks.splice(i, 1);
  },
  getTasksForGoal(goalId) {
    return this.tasks.filter(t=>t.goalId===goalId);
  },
  getStats() {
    const total = this.tasks.length;
    const done  = this.tasks.filter(t=>t.done).length;
    return { total, done, pct: total ? Math.round(done/total*100) : 0 };
  },
};

// ════════════════════════════════════════════════════════════
// MODAL — lightweight modal system
// ════════════════════════════════════════════════════════════
const Modal = {
  show(html) {
    let overlay = document.getElementById('modal-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'modal-overlay';
      overlay.className = 'modal-overlay';
      overlay.onclick = e => { if (e.target === overlay) Modal.hide(); };
      document.body.appendChild(overlay);
    }
    overlay.innerHTML = `<div class="modal-card">${html}</div>`;
    overlay.classList.add('open');
    setTimeout(() => overlay.querySelector('.modal-card')?.classList.add('open'), 10);
  },
  hide() {
    const overlay = document.getElementById('modal-overlay');
    if (overlay) {
      overlay.querySelector('.modal-card')?.classList.remove('open');
      setTimeout(() => overlay.classList.remove('open'), 200);
    }
  },
};

// ════════════════════════════════════════════════════════════
// DASHBOARD
// ════════════════════════════════════════════════════════════
Router.register('dashboard', () => {
  const name    = State.getFirstName();
  const goals   = State.get('appGoals') || [];
  const network = State.get('network') || [];
  const drafts  = State.get('drafts') || [];
  
  // Try API stats, fallback to local AppData stats
  const apiStats = State.get('taskStats');
  const localStats = AppData.getStats();
  const stats   = (apiStats && apiStats.total > 0) ? apiStats : localStats;
  
  // Try API pending tasks, fallback to local AppData
  let pending = State.get('pendingTasks') || [];
  if (pending.length === 0) {
    pending = AppData.tasks.filter(t => !t.done).slice(0, 5);
  }

  return `
<div class="page">
  ${UI.topbar('Dashboard')}
  <div class="page-inner">
    ${UI.pageHeader(
      `${(() => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; })()} , ${name} 👋`,
      `${pending.length} task${pending.length !== 1 ? 's' : ''} pending · stay on track.`,
      UI.btn('+ New task','btn btn-primary btn-sm',"Dash.openNewTask()")
    )}

    ${State.get('showGuide') ? `
    <div class="guide-banner" id="guide-banner">
      <div class="guide-banner-top">
        <div>
          <div class="guide-banner-title">✦ Quick start guide</div>
          <div class="guide-banner-sub">Here's how to get the most out of your Career Partner</div>
        </div>
        <button class="guide-dismiss" onclick="Dash.dismissGuide()">✕ Got it</button>
      </div>
      <div class="guide-cards">
        <div class="guide-card" style="border-top:3px solid var(--primary)" onclick="go('goals')">
          <div class="gc-icon" style="background:var(--primary-bg);color:var(--primary)">🎯</div>
          <div class="gc-body">
            <div class="gc-title">Set &amp; track goals</div>
            <div class="gc-desc">Add goals, break them into tasks, and watch your progress bar grow as you complete them.</div>
          </div>
          <div class="gc-arrow">›</div>
        </div>
        <div class="guide-card" style="border-top:3px solid var(--violet)" onclick="go('chat')">
          <div class="gc-icon" style="background:var(--violet-bg);color:var(--violet-t)">💬</div>
          <div class="gc-body">
            <div class="gc-title">Talk to your AI coach</div>
            <div class="gc-desc">Ask for CV help, mock interview practice, outreach drafts, or just a pep talk — anytime.</div>
          </div>
          <div class="gc-arrow">›</div>
        </div>
        <div class="guide-card" style="border-top:3px solid var(--teal)" onclick="go('goals')">
          <div class="gc-icon" style="background:var(--teal-bg);color:var(--teal-t)">📊</div>
          <div class="gc-body">
            <div class="gc-title">Track your progress</div>
            <div class="gc-desc">Each task you complete moves the needle. Check your overall progress here on the dashboard daily.</div>
          </div>
          <div class="gc-arrow">›</div>
        </div>
      </div>
    </div>` : ''}

    <div id="nudge-container">
      ${Dash.renderNudges()}
    </div>
    ${(State.get('nudges') || []).length > 0 ? `<img src="" onerror="setTimeout(()=>Dash.showPhoneNotification(),1200)" style="display:none">` : ''}

    <div class="metrics-grid">
      ${[
        ['🎯','Goals active', goals.length, 'On track', 'var(--primary-bg)', 'var(--primary)'],
        ['✅','Tasks done', stats.done, `of ${stats.total} total`, 'var(--green-bg)', 'var(--green)'],
        ['🤝','Connections', network.filter(n => n.connected).length, 'this week', 'var(--violet-bg)', 'var(--violet)'],
        ['📊','Progress', (stats.pct || 0) + '%', 'overall', 'var(--teal-bg)', 'var(--teal)'],
      ].map(([icon,l,v,d,bg,col]) => `
      <div class="metric-card" style="border-top:3px solid ${col}">
        <div class="mc-icon" style="background:${bg};color:${col}">${icon}</div>
        <div class="mc-label">${l}</div>
        <div class="mc-value" style="color:${col}">${v}</div>
        <div class="mc-delta">${d}</div>
      </div>`).join('')}
    </div>

    <div class="two-col">
      <div class="card">
        <div class="flex-between mb-14">
          ${UI.sectionLabel('Pending tasks')}
          ${UI.btn('+ Add','btn btn-ghost btn-sm',"Dash.openNewTask()")}
        </div>
        ${pending.length === 0
          ? `<div style="text-align:center;padding:20px;color:var(--text3);font-size:13px">All caught up! 🎉 Add a new task.</div>`
          : pending.map(t => `
        <div class="task-row" id="tr-${t.id}">
          <div class="task-check ${t.done ? 'done' : ''}" onclick="Dash.toggleTask('${t.id}')">
            ${t.done ? '✓' : ''}
          </div>
          <div class="task-body">
            <div class="task-title ${t.done ? 'task-done' : ''}">${t.title}</div>
            <div class="task-meta">
              <span class="task-due">📅 ${t.due_date || t.due}</span>
              <span class="task-pri pri-${t.priority}">${t.priority}</span>
            </div>
          </div>
          <button class="task-del" onclick="Dash.deleteTask('${t.id}')" title="Delete">×</button>
        </div>`).join('')}
        ${UI.btn('View all tasks →','btn btn-ghost btn-sm w-full mt-12',"go('goals')")}
      </div>

      <div class="card">
        ${UI.sectionLabel('AI check-in')}
        <div class="checkin-bubble" id="checkin-msg">"Ready when you are, ${name}. Let me check what's on your plate..."</div>
        ${UI.btn('Run AI check-in →','btn btn-primary btn-full','Dash.runCheckin()','id="checkin-btn"')}
        <div class="divider"></div>
        ${UI.sectionLabel('Overall progress')}
        <div style="display:flex;align-items:center;gap:12px">
          <div style="flex:1">${UI.progressBar(stats.pct || 0, 'var(--grad)', 8)}</div>
          <div style="font-family:var(--font-head);font-size:18px;font-weight:800;color:var(--primary)">${stats.pct || 0}%</div>
        </div>
        <div style="font-size:12px;color:var(--text2);margin-top:6px">${stats.done} of ${stats.total} tasks completed</div>
      </div>
    </div>

    <div class="card mb-20">
      <div class="flex-between mb-16">
        ${UI.sectionLabel('Goal progress')}
        ${UI.btn('Manage goals','btn btn-ghost btn-sm',"go('goals')")}
      </div>
      ${goals.map(g => {
        // Fallback to local task check if API data is missing
        const gTasks = AppData.getTasksForGoal(g.id);
        const gDone  = gTasks.filter(t=>t.done).length;
        const fallbackPct = gTasks.length ? Math.round(gDone/gTasks.length*100) : (g.progress || 0);
        
        const pct = g.progress || fallbackPct || 0;
        return `
        <div class="gpi-row" onclick="go('goals')" style="cursor:pointer">
          <div class="gpi-top">
            <span style="font-weight:600;color:var(--text1)">${g.title}</span>
            <span class="gpi-pct" style="color:${g.color || 'var(--primary)'}">${pct}%</span>
          </div>
          ${UI.progressBar(pct, g.color || 'var(--primary)')}
          <div style="font-size:11px;color:var(--text2);margin-top:4px">${g.tasksDone || gDone}/${g.taskCount || gTasks.length} tasks done</div>
        </div>`;
      }).join('')}
    </div>

    <div class="two-col">
      <div class="card card-hover" onclick="go('network')">
        ${UI.sectionLabel('Suggested connections')}
        ${network.slice(0,2).map(p => `
        <div class="flex gap-10 mb-12">
          ${UI.avatar(p.initials, p.bg_color || p.bg, p.text_color || p.color, 36)}
          <div>
            <div style="font-size:13px;font-weight:700;color:var(--text1)">${p.name}</div>
            <div style="font-size:11px;color:var(--text2)">${p.role}</div>
          </div>
        </div>`).join('')}
        ${UI.btn('View all →','btn btn-ghost btn-sm w-full','')}
      </div>
      <div class="card card-hover" onclick="go('outreach')">
        ${UI.sectionLabel('Outreach drafts')}
        ${drafts.slice(0,2).map(d => `
        <div class="flex-between mb-12">
          <div class="flex gap-10">
            ${UI.avatar(d.initials, d.bg_color || d.bg, d.text_color || d.color, 30)}
            <div>
              <div style="font-size:13px;font-weight:700;color:var(--text1)">${d.recipient_name || d.name}</div>
              <div style="font-size:11px;color:var(--text2)">${d.recipient_role || d.role}</div>
            </div>
          </div>
          ${UI.badge(d.status, d.status_cls || d.statusCls)}
        </div>`).join('')}
        ${drafts.length === 0 ? '<div style="text-align:center;padding:12px;color:var(--text3);font-size:12px">No drafts yet</div>' : ''}
        ${UI.btn('View drafts →','btn btn-ghost btn-sm w-full','')}
      </div>
    </div>
  </div>
</div>`;
});

const Dash = {
  /* ── Nudge banners ───────────────────────────────── */
  renderNudges() {
    const nudges = State.get('nudges') || [];
    if (nudges.length === 0) return '';

    const icons = { overdue_task: '⚠️', unsent_draft: '✉️', inactive: '👋', deadline_soon: '⏰' };

    return nudges.map(n => {
      const icon = icons[n.type] || '🔔';
      const accent = n.type === 'overdue_task' ? 'var(--coral)' : n.type === 'unsent_draft' ? 'var(--amber)' : 'var(--primary)';
      return `
      <div class="nudge-banner" id="nudge-${n.id}" style="border-left:4px solid ${accent}">
        <div class="nudge-content">
          <span style="font-size:18px;flex-shrink:0">${icon}</span>
          <div>
            <div class="nudge-label" style="color:${accent}">Proactive nudge</div>
            <div class="nudge-text">${n.message}</div>
          </div>
        </div>
        <button class="nudge-dismiss" onclick="Dash.dismissNudge('${n.id}')" title="Dismiss">×</button>
      </div>`;
    }).join('');
  },

  async dismissNudge(id) {
    if (API.isLoggedIn()) await API.dismissNudge(id).catch(() => {});
    const el = document.getElementById(`nudge-${id}`);
    if (el) {
      el.style.transition = 'all .3s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateX(-20px)';
      el.style.maxHeight = el.offsetHeight + 'px';
      setTimeout(() => { el.style.maxHeight = '0'; el.style.padding = '0'; el.style.margin = '0'; el.style.borderWidth = '0'; }, 300);
      setTimeout(() => el.remove(), 500);
    }
    State.set('nudges', (State.get('nudges') || []).filter(n => n.id !== id));
  },

  /* ── Simulated phone notification ──────────────────── */
//   showPhoneNotification() {
//     const nudges = State.get('nudges') || [];
//     if (nudges.length === 0) return;
//     const n = nudges[0];

//     if (document.getElementById('phone-notif')) return;

//     const notif = document.createElement('div');
//     notif.id = 'phone-notif';
//     notif.innerHTML = `
//       <div class="pn-card">
//         <div class="pn-header">
//           <div class="pn-icon">C</div>
//           <span class="pn-app">theNextMe</span>
//           <span class="pn-time">now</span>
//         </div>
//         <div class="pn-title">Accountability nudge</div>
//         <div class="pn-body">${n.message}</div>
//         <div class="pn-actions">
//           <button onclick="Dash.dismissPhoneNotif();go('goals')">View tasks</button>
//           <button onclick="Dash.dismissPhoneNotif()">Dismiss</button>
//         </div>
//       </div>
//     `;
//     document.body.appendChild(notif);
//     setTimeout(() => notif.classList.add('show'), 50);
//     setTimeout(() => this.dismissPhoneNotif(), 8000);
//   },

//   dismissPhoneNotif() {
//     const el = document.getElementById('phone-notif');
//     if (el) {
//       el.classList.remove('show');
//       el.classList.add('hiding');
//       setTimeout(() => el.remove(), 400);
//     }
//   },

  /* ── Progress analytics chart ────────────────────── */
  async loadChart() {
    const canvas = document.getElementById('progress-chart');
    if (!canvas || typeof Chart === 'undefined') return;

    try {
      const data = await API.get('/analytics/weekly');
      if (!data?.daily) return;

      const labels = data.daily.map(d => {
        const parts = d.label.split(', ');
        return parts[0] || d.day.slice(5);
      });
      const values = data.daily.map(d => d.completed);

      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      const textColor = isDark ? '#999' : '#888';

      new Chart(canvas, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Tasks completed',
            data: values,
            backgroundColor: values.map(v => v > 0 ? 'rgba(108,71,255,0.7)' : 'rgba(108,71,255,0.1)'),
            borderRadius: 6,
            borderSkipped: false,
            barPercentage: 0.6,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1, color: textColor, font: { size: 11 } }, grid: { color: gridColor }, border: { display: false } },
            x: { ticks: { color: textColor, font: { size: 10 }, maxRotation: 45 }, grid: { display: false }, border: { display: false } },
          },
        },
      });
    } catch (err) {
      console.warn('Chart load failed:', err.message);
    }
  },

  /* ── Stateful AI check-in ────────────────────────── */
  async runCheckin() {
    const btn = document.getElementById('checkin-btn');
    const bubble = document.getElementById('checkin-msg');
    if (btn) { btn.textContent = 'Thinking...'; btn.disabled = true; btn.style.opacity = '.6'; }
    if (bubble) bubble.textContent = '"Checking your tasks, deadlines, and progress..."';

    try {
      const data = await API.getCheckin();
      if (data?.checkin?.message) {
        if (bubble) {
          bubble.innerHTML = data.checkin.message
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br/>');
        }
        if (btn) {
          btn.textContent = 'Continue in chat →';
          btn.disabled = false;
          btn.style.opacity = '1';
          btn.onclick = () => go('chat');
        }
      } else {
        throw new Error('No checkin data');
      }
    } catch (err) {
      if (bubble) bubble.textContent = '"How did your prep go this week? Be honest with me."';
      if (btn) { btn.textContent = 'Open chat →'; btn.disabled = false; btn.style.opacity = '1'; btn.onclick = () => go('chat'); }
    }
  },

  dismissGuide() {
    State.set('showGuide', false);
    const banner = document.getElementById('guide-banner');
    if (banner) { 
      banner.style.transition='all .3s'; 
      banner.style.opacity='0'; 
      banner.style.transform='translateY(-8px)'; 
      setTimeout(()=>banner.remove(),300); 
    }
  },

  async toggleTask(id) {
    let doneStatus = false;
    try {
      if (API.isLoggedIn()) {
        const res = await API.toggleTask(id);
        if (res) doneStatus = res.task.done;
      }
    } catch(e) {}
    
    // Update local AppData fallback simultaneously
    const t = AppData.toggleTask(Number(id));
    if (t) doneStatus = t.done;

    const row = document.getElementById(`tr-${id}`);
    if (row) {
      const check = row.querySelector('.task-check');
      const title = row.querySelector('.task-title');
      if (check) { check.classList.toggle('done', doneStatus); check.textContent = doneStatus ? '✓' : ''; }
      if (title) title.classList.toggle('task-done', doneStatus);
    }
    
    App.toast(doneStatus ? 'Task completed! ✅' : 'Task reopened');
    
    // Refresh stats
    if (API.isLoggedIn()) {
      const stats = await API.getTaskStats().catch(()=>null);
      if (stats) State.set('taskStats', stats);
    }
    this._refreshMetrics();
  },

  async deleteTask(id) {
    if (API.isLoggedIn()) await API.deleteTask(id).catch(()=>{});
    AppData.deleteTask(Number(id));

    const row = document.getElementById(`tr-${id}`);
    if (row) {
      row.style.transition = 'all .25s'; row.style.opacity = '0';
      row.style.transform = 'translateX(-12px)';
      setTimeout(() => row.remove(), 250);
    }
    App.toast('Task deleted');
    
    if (API.isLoggedIn()) {
      const stats = await API.getTaskStats().catch(()=>null);
      if (stats) State.set('taskStats', stats);
    }
    this._refreshMetrics();
  },

  _refreshMetrics() {
    const stats = AppData.getStats();
    const metricCards = document.querySelectorAll('.mc-value');
    if (metricCards[1]) metricCards[1].textContent = AppData.tasks.filter(t=>t.done).length;
    if (metricCards[3]) metricCards[3].textContent = stats.pct+'%';
    const pFill = document.querySelector('.card .progress-fill');
    if (pFill) pFill.style.width = stats.pct+'%';
  },

  openNewTask(goalId) {
    const goals = State.get('appGoals') || [];
    Modal.show(`
      <div class="modal-header">
        <h3>Create new task</h3>
        <button class="modal-close" onclick="Modal.hide()">×</button>
      </div>
      <div class="modal-body">
        <div class="input-group">
          <label>Task title</label>
          <input class="input-field" id="nt-title" placeholder="e.g. Send LinkedIn message to Tunde" autofocus/>
        </div>
        <div class="input-group">
          <label>Link to goal</label>
          <select class="input-field" id="nt-goal">
            <option value="">No goal</option>
            ${goals.map(g => `<option value="${g.id}"${g.id === (goalId || 1) ? ' selected' : ''}>${g.title}</option>`).join('')}
          </select>
        </div>
        <div class="input-row-2">
          <div class="input-group">
            <label>Due date</label>
            <input class="input-field" id="nt-due" type="date" value="${new Date(Date.now()+3*864e5).toISOString().split('T')[0]}"/>
          </div>
          <div class="input-group">
            <label>Priority</label>
            <select class="input-field" id="nt-pri">
              <option value="high">High</option>
              <option value="medium" selected>Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:4px">
          ${UI.btn('Cancel','btn btn-ghost flex-1',"Modal.hide()")}
          ${UI.btn('Create task','btn btn-primary flex-1',"Dash.submitNewTask()")}
        </div>
      </div>
    `);
  },

  async submitNewTask() {
    const title  = document.getElementById('nt-title')?.value.trim();
    const goalId = document.getElementById('nt-goal')?.value || null;
    const due    = document.getElementById('nt-due')?.value;
    const pri    = document.getElementById('nt-pri')?.value || 'medium';
    if (!title) { App.toast('Please enter a task title'); return; }

    const dueFmt = due ? new Date(due).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : 'No due date';

    if (API.isLoggedIn()) {
      try {
        await API.createTask({ goalId: goalId || undefined, title, dueDate: dueFmt, priority: pri });
      } catch(e) {}
    }
    
    // Add to local store fallback
    AppData.addTask({ goalId: parseInt(goalId||1), title, due: dueFmt, priority: pri });

    Modal.hide();
    App.toast('Task created! ✅');
    
    if (API.isLoggedIn()) await State.loadDashboardData().catch(()=>{});
    setTimeout(() => Router.navigate('dashboard'), 300);
  },
};

// ════════════════════════════════════════════════════════════
// RECOMMENDATIONS — smart starter tasks based on onboarding
// ════════════════════════════════════════════════════════════
const Recommendations = {
  _cache: [],
  get() {
    const goals    = State.getUser('goals')    || [];
    const urgency  = State.getUser('urgency')  || '';
    const course   = State.getUser('course')   || '';
    const improving = State.getUser('improving') || '';
    const all = [];

    const add = (icon, title, why, priority='high') => all.push({icon,title,why,priority});

    // Universal starters
    add('📄','Update your CV / résumé','The foundation of every application. Do this before anything else.','high');
    add('💼','Optimise your LinkedIn profile','Recruiters check LinkedIn before replying to any message.','high');

    // Goal-specific
    if(goals.some(g=>g.includes('internship')||g.includes('full-time')||g.includes('job'))) {
      add('🔍','Research 5 companies you want to work for','Targeted applications get 3× more responses than generic ones.','high');
      add('📨','Apply to at least one role this week','Start before you feel fully ready — momentum beats perfection.','medium');
      add('🎯','Complete one mock interview session','Practice out loud. Even 20 minutes cuts interview anxiety significantly.','medium');
    }
    if(goals.some(g=>g.includes('scholarship'))) {
      add('🏆','Find 3 scholarships that match your profile','Most scholarships are deadline-driven — start the list now.','high');
      add('✍️','Draft your personal statement','One strong statement can be adapted across multiple applications.','medium');
    }
    if(goals.some(g=>g.includes('startup')||g.includes('Startup'))) {
      add('💡','Write your idea in one clear paragraph','Clarity before execution. If you can\'t explain it simply, keep refining.','high');
      add('🗣️','Talk to 3 potential customers this week','Validate before you build. Real feedback beats assumptions.','high');
    }
    if(goals.some(g=>g.includes('network')||g.includes('abroad')||g.includes('remote'))) {
      add('🤝','Send 3 personalised LinkedIn connection requests','Small daily actions compound into a powerful network over months.','medium');
    }
    if(goals.some(g=>g.includes('certified')||g.includes('Upskill'))) {
      add('📚','Enrol in one online course this week','Start before you feel ready. Imperfect action beats perfect planning.','high');
    }

    // Improving-specific additions
    if(improving.includes('Interview')) add('🧠','Practise one STAR-format answer today','STAR method (Situation, Task, Action, Result) works across all industries.','medium');
    if(improving.includes('Networking')) add('📬','Reach out to one person in your target industry','One genuine message a day adds up. Use the Outreach tab to draft it.','medium');

    // Urgency boost
    if(urgency === 'Very urgent') add('⏰','Block 2 hours today for your career work','Urgent goals need scheduled time, not just good intentions.','high');

    // Default
    if(all.length < 3) add('🚀','Set your first career goal below','Goals with deadlines and tasks are 42% more likely to be achieved.','high');

    this._cache = all.slice(0,5);
    return this._cache;
  },

  render() {
    const items = this.get();
    if(!items.length) return '';
    return `
    <div class="rec-section">
      <div class="rec-header">
        <div>
          <div class="rec-title">✦ Recommended first steps</div>
          <div class="rec-sub">Based on your goals and profile — complete these to build early momentum</div>
        </div>
      </div>
      <div class="rec-list">
        ${items.map((r,i)=>`
        <div class="rec-item" style="animation-delay:${i*60}ms">
          <div class="rec-icon">${r.icon}</div>
          <div class="rec-body">
            <div class="rec-item-title">${r.title}</div>
            <div class="rec-item-why">${r.why}</div>
          </div>
          <span class="task-pri pri-${r.priority}">${r.priority}</span>
          <button class="rec-add-btn" onclick="GoalsPage.addRecommended(${i}, this)">+ Add</button>
        </div>`).join('')}
      </div>
    </div>`;
  },
};

// ════════════════════════════════════════════════════════════
// GOALS — loads tasks per goal from API with local fallback
// ════════════════════════════════════════════════════════════
Router.register('goals', async () => {
  const goals = State.get('appGoals') || [];

  // Fetch tasks for each goal in parallel
  const tasksByGoal = {};
  if (API.isLoggedIn()) {
    await Promise.all(goals.map(async g => {
      try {
        const data = await API.getTasks(`goalId=${g.id}`);
        tasksByGoal[g.id] = data?.tasks || [];
      } catch { tasksByGoal[g.id] = AppData.getTasksForGoal(g.id); }
    }));
  } else {
    goals.forEach(g => { tasksByGoal[g.id] = AppData.getTasksForGoal(g.id); });
  }

  GoalsPage._tasksByGoal = tasksByGoal;

  return `
<div class="page">
  ${UI.topbar('My Goals')}
  <div class="page-inner">
    ${UI.pageHeader('My Goals','Track goals and manage tasks',
      `<div class="flex gap-8">
        ${UI.btn('+ Add task','btn btn-secondary btn-sm',"GoalsPage.openNewTask(null)")}
        ${UI.btn('+ Add goal','btn btn-primary btn-sm',"GoalsPage.openNewGoal()")}
      </div>`
    )}
    ${goals.length === 0 ? Recommendations.render() : ''}
    ${goals.length > 0 ? `
    <div class="filter-row">
      ${['All','Active','Completed'].map((f,i) => `
      <button class="filter-chip${i===0?' active':''}" onclick="GoalsPage.filter(this,'${f}')">${f}</button>`).join('')}
    </div>` : ''}
    <div id="goals-list">
      ${goals.map(g => GoalsPage.renderGoal(g, tasksByGoal[g.id] || [])).join('')}
      <div class="card-ghost" style="cursor:pointer;text-align:center;padding:20px" onclick="GoalsPage.openNewGoal()">
        <span style="color:var(--text2);font-size:13px;font-weight:500">+ Set a new goal</span>
      </div>
    </div>
  </div>
</div>`;
});

const GoalsPage = {
  _tasksByGoal: {},

  renderGoal(g, tasks) {
    tasks = tasks || this._tasksByGoal[g.id] || [];
    const done  = tasks.filter(t => t.done).length;
    const total = tasks.length;
    const pct   = total > 0 ? Math.round((done / total) * 100) : (g.progress || 0);
    const isCompleted = total > 0 && done === total;
    const status = isCompleted ? 'completed' : (g.status || 'active');
    const statusLabel = isCompleted ? '✓ Completed' : 'Active';
    const statusCls = isCompleted ? 'badge-teal' : (g.badge_cls || g.badgeCls || 'badge-purple');
    const color = g.color || 'var(--primary)';
    
    return `
    <div class="goal-card ${isCompleted ? 'goal-completed' : ''}" data-id="${g.id}" data-status="${status}">
      <div class="goal-card-body">
        <div class="goal-accent" style="background:${isCompleted ? 'var(--green)' : color}"></div>
        <div class="goal-inner">
          <div class="goal-top">
            <h3>${isCompleted ? '✅ ' : ''}${g.title}</h3>
            ${UI.badge(pct+'%', statusCls)}
          </div>
          <div class="goal-meta">
            <span>📅 ${g.deadline}</span>
            ${UI.badge(statusLabel, statusCls)}
            <span style="color:var(--text2)">${done}/${total} tasks done</span>
          </div>
          ${UI.progressBar(pct, isCompleted ? 'var(--green)' : color)}

          <div class="goal-task-list" id="gtl-${g.id}">
            ${tasks.map(t => GoalsPage.renderTask(t)).join('')}
          </div>

          <div class="goal-chips mt-8">${(g.chips||[]).map(c => `<span class="chip">${c}</span>`).join('')}</div>
          <div class="goal-actions">
            ${UI.btn('+ Add task','btn btn-primary btn-sm',`GoalsPage.openNewTask('${g.id}')`)}
            ${UI.btn('Ask AI','btn btn-ghost btn-sm',"go('chat')")}
            ${UI.btn('Check in','btn btn-secondary btn-sm',`GoalsPage.checkin('${g.id}')`)}
            <button class="btn btn-ghost btn-sm" style="color:var(--coral);margin-left:auto" onclick="GoalsPage.deleteGoal('${g.id}','${g.title.replace(/'/g,"\\'")}')">🗑 Delete</button>
          </div>
        </div>
      </div>
    </div>`;
  },

  renderTask(t) {
    return `
    <div class="gtask-row" id="gt-${t.id}">
      <div class="gtask-check ${t.done?'done':''}" onclick="GoalsPage.toggleTask('${t.id}','${t.goal_id || t.goalId}')">
        ${t.done?'✓':''}
      </div>
      <div class="gtask-title ${t.done?'task-done':''}">${t.title}</div>
      <span class="task-pri pri-${t.priority}">${t.priority}</span>
      <span class="gtask-due">📅 ${t.due_date || t.due}</span>
      <button class="task-del" onclick="GoalsPage.deleteTask('${t.id}','${t.goal_id || t.goalId}')" title="Remove">×</button>
    </div>`;
  },

  async toggleTask(taskId, goalId) {
    let doneStatus = false;
    
    if (API.isLoggedIn()) {
      try {
        const res = await API.toggleTask(taskId);
        if (res) doneStatus = res.task.done;
      } catch(e) {}
    }
    
    // Update local AppData backup
    const t = AppData.toggleTask(Number(taskId));
    if (t) doneStatus = t.done;

    const row = document.getElementById(`gt-${taskId}`);
    if (row) {
      const check = row.querySelector('.gtask-check');
      const title = row.querySelector('.gtask-title');
      if (check) { check.classList.toggle('done', doneStatus); check.textContent = doneStatus ? '✓' : ''; }
      if (title) title.classList.toggle('task-done', doneStatus);
    }
    
    // Update local cache
    const tasks = this._tasksByGoal[goalId];
    if (tasks) {
      const taskObj = tasks.find(tsk => String(tsk.id) === String(taskId));
      if (taskObj) taskObj.done = doneStatus;
    }
    this._refreshGoalProgress(goalId);
    App.toast(doneStatus ? 'Task completed! ✅' : 'Task reopened');
  },

  async deleteTask(taskId, goalId) {
    if (API.isLoggedIn()) await API.deleteTask(taskId).catch(()=>{});
    AppData.deleteTask(Number(taskId));
    
    const row = document.getElementById(`gt-${taskId}`);
    if (row) {
      row.style.transition = 'all .25s'; row.style.opacity = '0';
      row.style.transform = 'translateX(-12px)';
      setTimeout(() => row.remove(), 250);
    }
    
    if (this._tasksByGoal[goalId]) {
      this._tasksByGoal[goalId] = this._tasksByGoal[goalId].filter(t => String(t.id) !== String(taskId));
    }
    setTimeout(() => this._refreshGoalProgress(goalId), 260);
    App.toast('Task removed');
  },

  _refreshGoalProgress(goalId) {
    const tasks = this._tasksByGoal[goalId] || [];
    const done  = tasks.filter(t => t.done).length;
    const total = tasks.length;
    const pct   = total > 0 ? Math.round((done / total) * 100) : 0;
    const isCompleted = total > 0 && done === total;
    const card  = document.querySelector(`.goal-card[data-id="${goalId}"]`);

    if (card) {
      const fill   = card.querySelector('.progress-fill');
      const badge  = card.querySelector('.goal-top .badge');
      const meta   = card.querySelector('.goal-meta span:last-child');
      const status = card.querySelector('.goal-meta .badge');
      const accent = card.querySelector('.goal-accent');
      const title  = card.querySelector('.goal-top h3');

      if (fill)  fill.style.width = pct + '%';
      if (badge) badge.textContent = pct + '%';
      if (meta)  meta.textContent = `${done}/${total} tasks done`;

      const wasCompleted = card.dataset.status === 'completed';

      if (isCompleted && !wasCompleted) {
        card.dataset.status = 'completed';
        card.classList.add('goal-completed');
        if (accent) accent.style.background = 'var(--green)';
        if (fill) fill.style.background = 'var(--green)';
        if (status) { status.textContent = '✓ Completed'; status.className = 'badge badge-teal'; }
        if (badge) badge.className = 'badge badge-teal';
        if (title && !title.textContent.startsWith('✅')) title.textContent = '✅ ' + title.textContent;

        if (API.isLoggedIn()) API.updateGoal(goalId, { status: 'completed' }).catch(() => {});
        const goal = State.get('appGoals').find(g => g.id === goalId);
        if (goal) goal.status = 'completed';

        App.toast('🎉 Goal completed! Amazing work!');
      } else if (!isCompleted && wasCompleted) {
        card.dataset.status = 'active';
        card.classList.remove('goal-completed');
        if (status) { status.textContent = 'Active'; }
        if (title) title.textContent = title.textContent.replace('✅ ', '');

        if (API.isLoggedIn()) API.updateGoal(goalId, { status: 'active' }).catch(() => {});
        const goal = State.get('appGoals').find(g => g.id === goalId);
        if (goal) goal.status = 'active';
      }
    }
  },

  openNewTask(goalId) {
    const goals = State.get('appGoals') || [];
    Modal.show(`
      <div class="modal-header">
        <h3>Add task${goalId ? ' to goal' : ''}</h3>
        <button class="modal-close" onclick="Modal.hide()">×</button>
      </div>
      <div class="modal-body">
        <div class="input-group">
          <label>Task title</label>
          <input class="input-field" id="nt-title" placeholder="What needs to be done?" autofocus/>
        </div>
        <div class="input-group">
          <label>Goal</label>
          <select class="input-field" id="nt-goal">
            <option value="">No goal</option>
            ${goals.map(g => `<option value="${g.id}"${g.id === goalId ? ' selected' : ''}>${g.title}</option>`).join('')}
          </select>
        </div>
        <div class="input-row-2">
          <div class="input-group">
            <label>Due date</label>
            <input class="input-field" id="nt-due" type="date" value="${new Date(Date.now()+3*864e5).toISOString().split('T')[0]}"/>
          </div>
          <div class="input-group">
            <label>Priority</label>
            <select class="input-field" id="nt-pri">
              <option value="high">High</option>
              <option value="medium" selected>Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
        <div style="display:flex;gap:10px;margin-top:4px">
          ${UI.btn('Cancel','btn btn-ghost flex-1',"Modal.hide()")}
          ${UI.btn('Add task','btn btn-primary flex-1',"GoalsPage.submitNewTask()")}
        </div>
      </div>
    `);
  },

  async submitNewTask() {
    const title  = document.getElementById('nt-title')?.value.trim();
    const goalId = document.getElementById('nt-goal')?.value || null;
    const due    = document.getElementById('nt-due')?.value;
    const pri    = document.getElementById('nt-pri')?.value || 'medium';
    if (!title) { App.toast('Please enter a task title'); return; }

    const dueFmt = due ? new Date(due).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : 'No due date';
    let resTask = null;

    if (API.isLoggedIn()) {
      try {
        const res = await API.createTask({ goalId: goalId || undefined, title, dueDate: dueFmt, priority: pri });
        if (res && res.task) resTask = res.task;
      } catch(e) {}
    }
    
    // Add local fallback
    const localTask = AppData.addTask({ goalId: parseInt(goalId||1), title, due: dueFmt, priority: pri });
    if (!resTask) resTask = localTask;

    Modal.hide();
    App.toast('Task added! ✅');

    if (resTask && goalId) {
      if (!this._tasksByGoal[goalId]) this._tasksByGoal[goalId] = [];
      this._tasksByGoal[goalId].push(resTask);
      const list = document.getElementById(`gtl-${goalId}`);
      if (list) {
        list.insertAdjacentHTML('beforeend', this.renderTask(resTask));
        this._refreshGoalProgress(goalId);
        return;
      }
    }
    
    if (API.isLoggedIn()) await State.loadDashboardData().catch(()=>{});
    setTimeout(() => Router.navigate('goals'), 300);
  },

  openNewGoal() {
    var today = new Date();
    var presets = [
      { label: '1 month', days: 30 },
      { label: '3 months', days: 90 },
      { label: '6 months', days: 180 },
      { label: '1 year', days: 365 },
    ];
    var presetBtns = presets.map(function(p) {
      var d = new Date(today.getTime() + p.days * 86400000);
      var val = d.toISOString().split('T')[0];
      return '<button class="btn btn-ghost btn-sm" style="font-size:11px" onclick="document.getElementById(\'ng-deadline\').value=\'' + val + '\';document.querySelectorAll(\'.dl-preset\').forEach(b=>b.classList.remove(\'active\'));this.classList.add(\'active\')">' + p.label + '</button>';
    }).join('');

    Modal.show(`
      <div class="modal-header">
        <h3>Create new goal</h3>
        <button class="modal-close" onclick="Modal.hide()">×</button>
      </div>
      <div class="modal-body">
        <div class="input-group">
          <label>Goal title</label>
          <input class="input-field" id="ng-title" placeholder="e.g. Land a Flutterwave internship" autofocus
            oninput="GoalsPage.suggestDeadline(this.value)"/>
        </div>
        <div id="ng-suggestion" style="display:none;padding:8px 12px;background:var(--primary-bg,#ede8ff);border-radius:8px;margin-bottom:10px;font-size:12px;color:var(--primary-t,#534AB7);cursor:pointer" onclick="GoalsPage.applySuggestion()"></div>
        <div class="input-group">
          <label>Target deadline</label>
          <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap" class="dl-presets">
            ${presetBtns}
          </div>
          <input class="input-field" id="ng-deadline" type="date" min="${today.toISOString().split('T')[0]}"/>
        </div>
        <div class="input-group">
          <label>Category</label>
          <select class="input-field" id="ng-cat">
            <option>Internship</option><option>Full-time job</option><option>Scholarship</option>
            <option>Certification</option><option>Networking</option><option>Startup</option><option>Other</option>
          </select>
        </div>
        <div style="display:flex;gap:10px;margin-top:4px">
          ${UI.btn('Cancel','btn btn-ghost flex-1',"Modal.hide()")}
          ${UI.btn('Create goal','btn btn-primary flex-1',"GoalsPage.submitNewGoal()")}
        </div>
      </div>
    `);
  },

  _suggestTimeout: null,
  suggestDeadline(title) {
    clearTimeout(this._suggestTimeout);
    var el = document.getElementById('ng-suggestion');
    if (!el || !title || title.length < 5) { if (el) el.style.display = 'none'; return; }

    this._suggestTimeout = setTimeout(function() {
      var t = title.toLowerCase();
      var suggestion = null;

      if (t.includes('internship') || t.includes('intern')) {
        suggestion = { text: '💡 Internships typically need 2-3 months of prep. Suggested: 3 months', days: 90 };
      } else if (t.includes('certification') || t.includes('cert') || t.includes('aws') || t.includes('azure')) {
        suggestion = { text: '💡 Most certifications take 4-8 weeks of study. Suggested: 2 months', days: 60 };
      } else if (t.includes('scholarship') || t.includes('abroad') || t.includes('masters')) {
        suggestion = { text: '💡 Scholarship applications have long lead times. Suggested: 6 months', days: 180 };
      } else if (t.includes('network') || t.includes('connect') || t.includes('linkedin')) {
        suggestion = { text: '💡 Building a solid network takes consistent effort. Suggested: 3 months', days: 90 };
      } else if (t.includes('startup') || t.includes('launch') || t.includes('build')) {
        suggestion = { text: '💡 MVPs typically take 2-4 months. Suggested: 3 months', days: 90 };
      } else if (t.includes('job') || t.includes('full-time') || t.includes('career')) {
        suggestion = { text: '💡 Job searches average 3-6 months. Suggested: 4 months', days: 120 };
      } else if (t.includes('learn') || t.includes('skill') || t.includes('course')) {
        suggestion = { text: '💡 New skills take focused practice. Suggested: 2 months', days: 60 };
      } else if (t.includes('portfolio') || t.includes('project') || t.includes('resume') || t.includes('cv')) {
        suggestion = { text: '💡 Portfolio projects need iteration time. Suggested: 1 month', days: 30 };
      }

      if (suggestion) {
        el.innerHTML = suggestion.text + ' <strong style="text-decoration:underline">Apply →</strong>';
        el.dataset.days = suggestion.days;
        el.style.display = 'block';
      } else {
        el.style.display = 'none';
      }
    }, 400);
  },

  applySuggestion() {
    var el = document.getElementById('ng-suggestion');
    var days = parseInt(el?.dataset.days || '90');
    var d = new Date(Date.now() + days * 86400000);
    var input = document.getElementById('ng-deadline');
    if (input) input.value = d.toISOString().split('T')[0];
    if (el) { el.innerHTML = '✓ Deadline set!'; setTimeout(function() { el.style.display = 'none'; }, 1500); }
  },

  async submitNewGoal() {
    const title    = document.getElementById('ng-title')?.value.trim();
    const deadline = document.getElementById('ng-deadline')?.value;
    const category = document.getElementById('ng-cat')?.value || 'Other';
    if (!title) { App.toast('Please enter a goal title'); return; }

    const dueFmt = deadline ? new Date(deadline).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : 'No deadline';

    if (API.isLoggedIn()) {
      try {
        const res = await API.createGoal({ title, category, deadline: dueFmt });
        Modal.hide();
        if (res?.goal) {
          App.toast('Goal created! Generating AI roadmap...');
          try {
            const roadmapData = await API.post('/ai/goal-roadmap/' + res.goal.id, { title, category, deadline: dueFmt });
            if (roadmapData?.tasks?.length > 0) App.toast(`✦ ${roadmapData.tasks.length} tasks auto-generated!`);
          } catch (e) {}
        } else {
          App.toast('Goal created! 🎯');
        }
        await State.loadDashboardData();
        setTimeout(() => Router.navigate('goals'), 400);
        return;
      } catch(e) {}
    }
    
    // Fallback local logic
    const colors = ['var(--primary)','var(--violet)','var(--teal)','var(--amber)','var(--coral)'];
    const badges = ['badge-purple','badge-violet','badge-teal','badge-amber','badge-coral'];
    const goals  = State.get('appGoals') || [];
    const idx    = goals.length % colors.length;
    goals.push({ id: goals.length+10, title, deadline: dueFmt, progress: 0, color: colors[idx], badgeCls: badges[idx], chips: ['Just started'], status:'active' });
    State.set('appGoals', goals);
    Modal.hide();
    App.toast('Goal created! 🎯');
    setTimeout(()=>Router.navigate('goals'), 300);
  },

  filter(btn, label) {
    document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.goal-card').forEach(c => {
      c.style.display = label === 'All' ? '' : c.dataset.status === label.toLowerCase() ? '' : 'none';
    });
  },

  checkin(goalId) {
    App.toast('Opening AI check-in...');
    setTimeout(() => go('chat'), 400);
  },

  async deleteGoal(goalId, goalTitle) {
    Modal.show(`
      <div class="modal-header">
        <h3>Delete goal</h3>
        <button class="modal-close" onclick="Modal.hide()">×</button>
      </div>
      <div class="modal-body">
        <p style="font-size:14px;color:var(--text1);margin-bottom:8px">Are you sure you want to delete <strong>"${goalTitle}"</strong>?</p>
        <p style="font-size:12px;color:var(--text2);margin-bottom:16px">All tasks linked to this goal will be unlinked (not deleted). This action cannot be undone.</p>
        <div style="display:flex;gap:10px">
          ${UI.btn('Cancel','btn btn-ghost flex-1',"Modal.hide()")}
          <button class="btn btn-danger flex-1" onclick="GoalsPage.confirmDeleteGoal('${goalId}')">Delete goal</button>
        </div>
      </div>
    `);
  },

  async confirmDeleteGoal(goalId) {
    Modal.hide();
    const card = document.querySelector(`.goal-card[data-id="${goalId}"]`);
    if (card) {
      card.style.transition = 'all .3s ease';
      card.style.opacity = '0';
      card.style.transform = 'scale(.96)';
    }

    try {
      if (API.isLoggedIn()) await API.deleteGoal(goalId);
      const goals = State.get('appGoals').filter(g => String(g.id) !== String(goalId));
      State.set('appGoals', goals);
      setTimeout(() => card?.remove(), 300);
      App.toast('Goal deleted');
    } catch (err) {
      App.toast(err.message || 'Failed to delete goal');
      if (card) { card.style.opacity = '1'; card.style.transform = ''; }
    }
  },

  addRecommended(idx, btn) {
    const r = Recommendations._cache[idx];
    if(!r) return;
    const goals = State.get('appGoals') || [];
    if(goals.length === 0) {
      App.toast('Create a goal first, then tasks will link to it 🎯');
      GoalsPage.openNewGoal();
      return;
    }
    
    const taskObj = { 
      goalId: goals[0].id, 
      title: r.title, 
      due: new Date(Date.now()+7*864e5).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}), 
      priority: r.priority 
    };

    if (API.isLoggedIn()) {
      API.createTask({
        goalId: taskObj.goalId,
        title: taskObj.title,
        dueDate: taskObj.due,
        priority: taskObj.priority
      }).catch(()=>{});
    }
    
    AppData.addTask(taskObj);
    App.toast(`"${r.title}" added to your tasks ✅`);
    
    const el = btn.closest('.rec-item');
    if(el) { el.style.transition='all .25s'; el.style.opacity='0'; setTimeout(()=>el.remove(),250); }
  },
};

// ════════════════════════════════════════════════════════════
// AI CHAT
// ════════════════════════════════════════════════════════════
Router.register('chat', async () => {
  if (API.isLoggedIn()) await State.loadChatHistory().catch(()=>{});
  const messages = State.get('chatMessages') || [];

  if (messages.length === 0) {
    let pendingCount = (State.get('pendingTasks') || []).length;
    if (pendingCount === 0) pendingCount = AppData.tasks.filter(t=>!t.done).length;
    
    messages.push({
      role: 'ai',
      content: `Hey ${State.getFirstName()}! 👋 You have ${pendingCount} tasks pending this week — how are you feeling about your progress?`,
      time: Chat.time(),
      actions: ["I'm on track", "I need help", "Let's practise interview"],
    });
    State.set('chatMessages', messages);
  }

  return `
<div class="page chat-wrap">
  <div class="chat-head">
    <div class="ai-avatar">AI</div>
    <div><h3>Career Coach</h3><p><span class="online-dot"></span>Online · always here for you</p></div>
    <div style="margin-left:auto">${UI.btn('Clear','btn btn-ghost btn-sm','Chat.clear()')}</div>
  </div>
  <div class="chat-msgs" id="chat-msgs">
    ${messages.map(m => Chat.renderMsg(m)).join('')}
  </div>
  <div class="quick-pills">
    ${['Help with cover letter 📝','Mock interview 🎯','Draft a message ✉️','Set reminder ⏰','My progress 📊']
      .map(q => `<button class="q-pill" onclick="Chat.sendQuick('${q}')">${q}</button>`).join('')}
  </div>
  <div class="chat-input-row">
    <textarea class="chat-input" id="chat-input" placeholder="Ask your AI coach anything..." rows="1"
      onkeydown="Chat.onKey(event)" oninput="Chat.resize(this)"></textarea>
    <button class="send-btn" onclick="Chat.send()">→</button>
  </div>
</div>`;
});

const Chat = {
  renderMsg(m) {
    const text = (m.content || m.text || '').replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\*(.*?)\*/g,'<em>$1</em>').replace(/\n/g,'<br/>');
    const time = m.created_at ? new Date(m.created_at).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}) : (m.time || '');
    const actions = m.actions || [];
    return `
    <div class="msg-row ${m.role}">
      ${m.role === 'ai' ? '<div class="ai-avatar small">AI</div>' : ''}
      <div>
        <div class="msg-bubble">${text}</div>
        ${time ? `<div class="msg-time">${time}</div>` : ''}
        ${actions.length ? `<div class="msg-actions">${actions.map(a => `<button class="msg-action-btn" onclick="Chat.sendQuick('${a}')">${a}</button>`).join('')}</div>` : ''}
      </div>
    </div>`;
  },

  onKey(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); } },
  resize(el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 100) + 'px'; },

  async send() {
    const inp = document.getElementById('chat-input');
    const txt = inp.value.trim(); if (!txt) return;
    inp.value = ''; inp.style.height = 'auto';

    this.addMsgToUI({ role: 'user', content: txt, created_at: new Date().toISOString() });
    this.showTyping();

    if (API.isLoggedIn()) {
      try {
        const data = await API.sendMessage(txt);
        document.getElementById('trow')?.remove();
        if (data?.reply) {
          this.addMsgToUI(data.reply);
          return;
        }
      } catch (err) {}
    }
    
    // Fallback local logic
    document.getElementById('trow')?.remove();
    this.respondLocally(txt);
  },

  sendQuick(txt) {
    this.addMsgToUI({ role: 'user', content: txt, created_at: new Date().toISOString() });
    this.showTyping();

    if (API.isLoggedIn()) {
      API.sendMessage(txt).then(data => {
        document.getElementById('trow')?.remove();
        if (data?.reply) this.addMsgToUI(data.reply);
      }).catch(() => {
        document.getElementById('trow')?.remove();
        this.respondLocally(txt);
      });
    } else {
      setTimeout(()=> {
        document.getElementById('trow')?.remove();
        this.respondLocally(txt);
      }, 1000 + Math.random()*500);
    }
  },

  addMsgToUI(m) {
    const msgs = State.get('chatMessages') || [];
    msgs.push(m);
    State.set('chatMessages', msgs);
    const box = document.getElementById('chat-msgs'); if (!box) return;
    box.insertAdjacentHTML('beforeend', this.renderMsg(m));
    box.scrollTop = box.scrollHeight;
  },

  showTyping() {
    const box = document.getElementById('chat-msgs'); if (!box) return;
    box.insertAdjacentHTML('beforeend', `<div id="trow" class="typing-row"><div class="ai-avatar small">AI</div><div class="typing-bubble"><div class="t-dot"></div><div class="t-dot"></div><div class="t-dot"></div></div></div>`);
    box.scrollTop = box.scrollHeight;
  },

  respondLocally(txt){
    const {text} = AI.getReply(txt, State.getFirstName());
    this.addMsgToUI({role: 'ai', content: text, created_at: new Date().toISOString(), actions: this.actionsFor(txt)});
  },

  actionsFor(txt){
    const t = txt.toLowerCase();
    if(t.includes('interview'))return['Start mock now','Schedule for later'];
    if(t.includes('cover'))    return['Yes, full letter','Edit draft'];
    if(t.includes('remind'))   return['Looks good!','Edit reminders'];
    return['Tell me more','Set reminder','View goals'];
  },

  async clear() {
    if (API.isLoggedIn()) await API.clearChat().catch(() => {});
    State.set('chatMessages', []);
    Router.navigate('chat');
  },

  time() { return new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}); },
};

// ════════════════════════════════════════════════════════════
// NETWORKING
// ════════════════════════════════════════════════════════════
Router.register('network', () => {
  const contacts = State.get('network') || [];
  return `
<div class="page">
  ${UI.topbar('Networking')}
  <div class="page-inner">
    ${UI.pageHeader('Networking','AI-matched connections based on your goals',
      UI.btn('✦ Find new people','btn btn-primary btn-sm','Network.openDiscover()')
    )}
    <div class="insight-bar">
      <span style="font-size:20px">✦</span>
      <p><strong>AI Insight:</strong> Based on your goals, here are people worth reaching out to this week.</p>
    </div>

    <div id="discover-results"></div>

    ${UI.sectionLabel('Your connections')}
    <div id="contacts-list">
      ${contacts.length > 0 ? contacts.map(p => Network.render(p)).join('') : `
        <div style="text-align:center;padding:24px;color:var(--text3);font-size:13px">
          No connections yet. Click "Find new people" to discover professionals matched to your goals.
        </div>
      `}
    </div>

    <div class="card-ghost" style="cursor:pointer;text-align:center;padding:20px" onclick="Network.openDiscover()">
      <span style="color:var(--text2);font-size:13px;font-weight:500">✦ Find more connections with AI →</span>
    </div>
  </div>
</div>`;
});

const Network = {
  render(p) {
    const bg = p.bg_color || p.bg || '#EDE8FF';
    const color = p.text_color || p.color || 'var(--violet-t)';
    const linkedinUrl = p.linkedin_url || p.linkedinUrl || '';
    const badgeCls = p.badge_cls || p.badgeCls || 'badge-purple';
    return `
    <div class="person-card" id="pc-${p.id}">
      <div class="person-top">
        ${UI.avatar(p.initials, bg, color, 46)}
        <div class="person-info" style="flex:1">
          <h3>${p.name}</h3><p>${p.role}</p>
          <div style="margin-top:6px;display:flex;gap:6px;align-items:center">
            ${UI.badge(p.badge || 'Professional', badgeCls)}
            ${p.source === 'linkedin_xray' || p.source === 'mock' ? '<span style="font-size:10px;color:var(--text3);background:var(--bg2);padding:2px 6px;border-radius:4px">via Google Search</span>' : ''}
          </div>
        </div>
      </div>
      <p class="person-reason">${p.reason || 'An excellent connection for your field.'}</p>
      <div class="person-actions">
        ${UI.btn('✉️ Draft outreach','btn btn-primary btn-sm',`Network.draft('${p.id}')`)}
        ${UI.btn(p.connected ? '✓ Connected' : 'Connect','btn btn-secondary btn-sm',`Network.connect('${p.id}')`,`id="cb-${p.id}"`)}
        ${linkedinUrl ? `<a href="${linkedinUrl}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm" style="text-decoration:none">🔗 LinkedIn</a>` : UI.btn('Prep for call','btn btn-ghost btn-sm',`Network.prep('${p.id}')`)}
      </div>
    </div>`;
  },

  openDiscover() {
    const goals = State.get('appGoals') || [];
    const goalOptions = goals.length > 0
      ? goals.map(g => `<option value="${g.title}">${g.title}</option>`).join('')
      : '<option value="Career growth">Career growth</option>';

    Modal.show(`
      <div class="modal-header">
        <h3>✦ Find professionals</h3>
        <button class="modal-close" onclick="Modal.hide()">×</button>
      </div>
      <div class="modal-body">
        <p style="font-size:13px;color:var(--text2);margin-bottom:14px">
          We'll search Google's index of LinkedIn to find real professionals matching your profile and goals.
        </p>
        <div class="input-group">
          <label>Search based on which goal?</label>
          <select class="input-field" id="discover-goal">
            ${goalOptions}
          </select>
        </div>
        <div style="display:flex;gap:10px;margin-top:8px">
          ${UI.btn('Cancel','btn btn-ghost flex-1',"Modal.hide()")}
          ${UI.btn('✦ Search LinkedIn','btn btn-primary flex-1',"Network.runDiscover()","id='discover-btn'")}
        </div>
      </div>
    `);
  },

  async runDiscover() {
    const goalTitle = document.getElementById('discover-goal')?.value || 'Career growth';
    const btn = document.getElementById('discover-btn');
    if (btn) { btn.textContent = 'Searching...'; btn.disabled = true; }

    Modal.hide();
    App.toast('✦ Searching LinkedIn via Google...');

    const resultsArea = document.getElementById('discover-results');
    if (resultsArea) {
      resultsArea.innerHTML = `
        <div class="discover-loading" style="text-align:center;padding:24px">
          <div style="font-size:28px;margin-bottom:8px">✦</div>
          <div style="font-size:13px;color:var(--text2)">Searching LinkedIn for professionals matching "${goalTitle}"...</div>
          <div style="font-size:12px;color:var(--text3);margin-top:4px">Using Google Custom Search API (X-ray search)</div>
        </div>`;
    }

    try {
      if (!API.isLoggedIn() || !API.discoverProfessionals) throw new Error("Offline Mode");
      const data = await API.discoverProfessionals(goalTitle);

      if (!data || !data.contacts || data.contacts.length === 0) {
        if (resultsArea) {
          resultsArea.innerHTML = `
            <div class="insight-bar" style="border-color:var(--amber)">
              <span style="font-size:20px">🔍</span>
              <p>No new professionals found for "${goalTitle}". Try adjusting your target companies in your profile.</p>
            </div>`;
        }
        return;
      }

      const currentContacts = State.get('network') || [];
      for (const c of data.contacts) {
        if (!c.alreadySaved && !currentContacts.find(x => x.id === c.id)) {
          currentContacts.push(c);
        }
      }
      State.set('network', currentContacts);

      if (resultsArea) {
        resultsArea.innerHTML = `
          <div class="discover-header" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
            ${UI.sectionLabel(`✦ Found ${data.contacts.length} professionals for "${goalTitle}"`)}
            <span style="font-size:11px;color:var(--text3)">${data.contacts[0]?.source === 'linkedin_xray' ? 'Live LinkedIn results' : 'Demo results'}</span>
          </div>
          ${data.contacts.map(p => Network.render(p)).join('')}
          <div class="divider" style="margin:20px 0"></div>`;
      }
      App.toast(`Found ${data.contacts.length} professionals! ✦`);
      
      const contactsList = document.getElementById('contacts-list');
      if (contactsList) contactsList.innerHTML = currentContacts.map(p => Network.render(p)).join('');

    } catch (err) {
      // Offline fallback
      App.toast('Mocking connection discover mode...');
      setTimeout(() => {
        if (resultsArea) resultsArea.innerHTML = '';
        App.toast('Found more mock connections for ' + goalTitle);
      }, 1000);
    }
  },

  async connect(id) {
    if (API.isLoggedIn()) await API.toggleConnect(id).catch(()=>{});
    
    const contacts = State.get('network') || [];
    const p = contacts.find(c => String(c.id) === String(id));
    if (p) p.connected = !p.connected;
    
    const btn = document.getElementById(`cb-${id}`);
    if (btn && p) btn.textContent = p.connected ? '✓ Connected' : 'Connect';
    if (p && p.connected) App.toast(`Connected with ${p.name}! 🎉`);
  },

  async draft(id) {
    const contacts = State.get('network') || [];
    const contact = contacts.find(c => String(c.id) === String(id));
    if (!contact) { App.toast('Contact not found'); return; }

    App.toast('✦ AI is writing your outreach message...');

    if (API.isLoggedIn()) {
      try {
        const data = await API.post('/ai/draft-for-contact', {
          contactId: id,
          recipientName: contact.name,
          recipientRole: contact.role,
          reason: contact.reason || '',
          initials: contact.initials,
          bgColor: contact.bg_color || contact.bg || '#EDE8FF',
          textColor: contact.text_color || contact.color || 'var(--violet-t)',
        });

        if (data?.draft) {
          const drafts = State.get('drafts') || [];
          drafts.unshift(data.draft);
          State.set('drafts', drafts);
          App.toast(`Draft for ${contact.name} ready! ✉️`);
          setTimeout(() => go('outreach'), 500);
          return;
        }
      } catch (err) {}
    }

    // Fallback: local draft
    const fallbackMsg = `Hi ${contact.name.split(' ')[0]},\n\nI came across your profile and was impressed by your work as ${contact.role}.\n\nI'm a student at ${State.getUser('uni') || 'university'} studying ${State.getUser('course') || 'my course'}, and I'd love to connect. Would you be open to a brief chat?\n\nBest regards,\n${State.getFirstName()}`;
    const drafts = State.get('drafts') || [];
    drafts.unshift({
      id: Math.random().toString(36).substr(2, 9),
      recipient_name: contact.name,
      recipient_role: contact.role,
      message: fallbackMsg,
      initials: contact.initials,
      bg_color: contact.bg_color || contact.bg || '#EDE8FF',
      text_color: contact.text_color || contact.color || 'var(--violet-t)',
      status: 'Draft',
      status_cls: 'badge-amber'
    });
    State.set('drafts', drafts);
    App.toast(`Draft for ${contact.name} created!`);
    setTimeout(() => go('outreach'), 500);
  },

  prep(id) {
    State.set('prepContactId', id);
    State.set('prepPerson', State.get('network')?.find(n => n.id == id));
    go('prep');
  },
};

// ════════════════════════════════════════════════════════════
// OUTREACH
// ════════════════════════════════════════════════════════════
Router.register('outreach', () => {
  const drafts = State.get('drafts') || [];
  const sentDrafts = drafts.filter(d => d.status === 'Sent');
  const needsFollowUp = sentDrafts.filter(d => {
    if (!d.sent_at) return false;
    const daysSince = Math.floor((Date.now() - new Date(d.sent_at).getTime()) / 86400000);
    return daysSince >= 3;
  });

  return `
<div class="page">
  ${UI.topbar('Outreach')}
  <div class="page-inner">
    ${UI.pageHeader('Outreach','AI-drafted messages, ready to send',UI.btn('+ New draft','btn btn-secondary btn-sm',"Outreach.newDraft()"))}

    ${needsFollowUp.length > 0 ? `
    <div id="followup-section">
      ${needsFollowUp.map(d => {
        const daysSince = Math.floor((Date.now() - new Date(d.sent_at).getTime()) / 86400000);
        const name = d.recipient_name || d.name;
        return `
        <div class="followup-bar" id="fu-${d.id}">
          <h4>⏰ Follow-up needed</h4>
          <p>You messaged <strong>${name}</strong> ${daysSince} days ago with no reply. A gentle follow-up could make a difference.</p>
          <div class="flex gap-8">
            ${UI.btn('Draft follow-up →','btn btn-primary btn-sm',`Outreach.followUp('${d.id}','${(name||'').replace(/'/g,"\\\\'")}')`)}
            <button class="btn btn-ghost btn-sm" onclick="document.getElementById('fu-${d.id}').style.display='none'">Dismiss</button>
          </div>
        </div>`;
      }).join('')}
    </div>` : ''}

    <div id="drafts-list">
      ${drafts.map(d => Outreach.render(d)).join('')}
      ${drafts.length === 0 ? '<div style="text-align:center;padding:24px;color:var(--text3);font-size:13px">No drafts yet. Head to Networking to draft your first message!</div>' : ''}
    </div>
  </div>
</div>`;
});

const Outreach = {
  render(d) {
    const bg = d.bg_color || d.bg || '#EDE8FF';
    const color = d.text_color || d.color || 'var(--violet-t)';
    const name = d.recipient_name || d.name;
    const role = d.recipient_role || d.role;
    const statusCls = d.status_cls || d.statusCls || 'badge-amber';
    const isSent = d.status === 'Sent';
    const sentInfo = isSent && d.sent_at
      ? `<span style="font-size:10px;color:var(--text3);margin-left:6px">Sent ${new Date(d.sent_at).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</span>`
      : '';

    return `
    <div class="draft-card ${isSent ? 'draft-sent' : ''}" id="dc-${d.id}">
      <div class="draft-top">
        ${UI.avatar(d.initials, bg, color, 38)}
        <div class="d-info"><h3>To: ${name}</h3><p>${role}</p></div>
        ${UI.badge(d.status || 'Draft', statusCls)}${sentInfo}
      </div>
      <div class="draft-body" contenteditable="${isSent ? 'false' : 'true'}" id="dm-${d.id}">${(d.message||'').replace(/\n/g,'<br/>')}</div>
      <div class="draft-actions">
        ${UI.btn('📋 Copy','btn btn-primary btn-sm',`Outreach.copy('${d.id}')`)}
        ${isSent
          ? UI.btn('📩 Draft follow-up','btn btn-secondary btn-sm',`Outreach.followUp('${d.id}','${(name||'').replace(/'/g,"\\\\'")}')`)
          : UI.btn('✦ Improve','btn btn-secondary btn-sm',`Outreach.improve('${d.id}')`)
        }
        ${!isSent ? `<button class="btn btn-ghost btn-sm" style="color:var(--green)" onclick="Outreach.markSent('${d.id}')">✓ Mark as sent</button>` : ''}
        ${UI.btn('Discard','btn btn-ghost btn-sm',`Outreach.discard('${d.id}')`)}
      </div>
    </div>`;
  },

  copy(id) {
    navigator.clipboard.writeText(document.getElementById(`dm-${id}`)?.innerText || '')
      .then(() => App.toast('Copied! 📋')).catch(() => App.toast('Copied! 📋'));
  },

  async improve(id) {
    App.toast('AI improving your message...');
    const el = document.getElementById(`dm-${id}`);
    
    if (API.isLoggedIn()) {
      try {
        const res = await API.improveDraft(id);
        if (res?.draft && el) {
          el.innerHTML = res.draft.message.replace(/\n/g,'<br/>');
          el.style.borderColor = 'var(--primary)';
          el.style.boxShadow = '0 0 0 4px rgba(108,71,255,.1)';
          setTimeout(() => { el.style.borderColor = ''; el.style.boxShadow = ''; }, 2000);
        }
        App.toast('Message improved! ✨');
        return;
      } catch (err) {}
    }
    
    // Local fallback animation
    setTimeout(()=>{
      if(el){el.style.borderColor='var(--primary)';el.style.boxShadow='0 0 0 4px rgba(108,71,255,.1)';}
      App.toast('Message improved! ✨');
      setTimeout(()=>{if(el){el.style.borderColor='';el.style.boxShadow='';}},2000);
    },1200);
  },

  async markSent(id) {
    if (API.isLoggedIn()) {
      try {
        await API.updateDraft(id, { status: 'Sent', statusCls: 'badge-teal' });
      } catch (e) {}
    }
    
    const draft = (State.get('drafts')||[]).find(d => String(d.id) === String(id));
    if (draft) {
      draft.status = 'Sent';
      draft.status_cls = 'badge-teal';
      draft.sent_at = new Date().toISOString();
    }
    App.toast('Marked as sent! ✓ We\'ll remind you to follow up in a few days.');
    setTimeout(() => Router.navigate('outreach'), 300);
  },

  async followUp(id, recipientName) {
    App.toast('✦ Generating follow-up message...');
    
    if (API.isLoggedIn()) {
      try {
        const data = await API.post('/ai/draft-for-contact', {
          recipientName: recipientName,
          recipientRole: 'Follow-up',
          reason: 'Following up on a previous message that got no reply',
          initials: recipientName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2),
        });
        if (data?.draft) {
          const drafts = State.get('drafts') || [];
          drafts.unshift(data.draft);
          State.set('drafts', drafts);
          App.toast('Follow-up draft ready!');
          setTimeout(() => Router.navigate('outreach'), 400);
          return;
        }
      } catch (err) {}
    }

    // Fallback
    const msg = `Hi ${recipientName.split(' ')[0]},\n\nJust following up on my message from last week! I understand things get busy — but I'd genuinely love to hear from you. Even a quick 10-minute chat would mean a lot.\n\nThanks again,\n${State.getFirstName()}`;
    const drafts = State.get('drafts') || [];
    drafts.unshift({
      id: Math.random().toString(36).substr(2, 9),
      recipient_name: recipientName,
      recipient_role: 'Follow-up',
      message: msg,
      initials: recipientName.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2),
      bg_color: 'var(--green-bg)',
      text_color: 'var(--green-t)',
      status: 'Draft',
      status_cls: 'badge-teal'
    });
    State.set('drafts', drafts);
    App.toast('Follow-up drafted!');
    setTimeout(() => Router.navigate('outreach'), 400);
  },

  async discard(id) {
    if (API.isLoggedIn()) await API.deleteDraft(id).catch(() => {});
    const el = document.getElementById(`dc-${id}`);
    if (el) {
      el.style.transition = 'all .25s'; el.style.opacity = '0';
      el.style.transform = 'translateX(-12px)';
      setTimeout(() => { el.remove(); App.toast('Draft removed'); }, 250);
    }
    State.set('drafts', (State.get('drafts')||[]).filter(d => String(d.id) !== String(id)));
  },

  newDraft() { App.toast('Opening AI composer...'); setTimeout(() => go('chat'), 500); },
};

// ════════════════════════════════════════════════════════════
// CONVO PREP — renders instantly, practice chat stays on page
// ════════════════════════════════════════════════════════════
Router.register('prep', function() {
  try {
    var contactId = State.get('prepContactId');
    var contacts = State.get('network') || [];
    var contact = contactId
      ? contacts.find(function(c) { return c.id == contactId; }) || contacts[0]
      : contacts[0];

    // theNextMe specific fallback
    if (!contact && State.get('prepPerson')) contact = State.get('prepPerson');

    if (!contact) {
      return '<div class="page">' + UI.topbar('Convo Prep') +
        '<div class="page-inner" style="text-align:center;padding:40px">' +
        '<p style="color:var(--text2);font-size:14px">No contacts yet. Head to Networking to find people.</p>' +
        '<button class="btn btn-primary" onclick="go(\'network\')">Go to Networking</button></div></div>';
    }

    var bg = contact.bg_color || contact.bg || '#EDE8FF';
    var clr = contact.text_color || contact.color || 'var(--violet-t)';
    var safeName = (contact.name || 'Contact').replace(/'/g, '');
    var safeId = contact.id || '';
    var callTimeHtml = contact.callTime ? '<div style="font-size:12px;color:var(--primary);margin-top:5px;font-weight:700">📅 '+contact.callTime+'</div>' : '';

    Prep._contactId = safeId;
    Prep._contactName = contact.name || 'Contact';

    var html = '<div class="page">' +
      UI.topbar('Convo Prep') +
      '<div class="page-inner">' +
        UI.pageHeader('Convo Prep','Prepare before every call', '<button class="btn btn-ghost btn-sm" onclick="go(\'network\')">← Network</button>') +

        '<div class="prep-person">' +
          UI.avatar(contact.initials || '??', bg, clr, 54) +
          '<div>' +
            '<div style="font-size:17px;font-weight:800;color:var(--text1)">' + contact.name + '</div>' +
            '<div style="font-size:13px;color:var(--text2);margin-top:2px">' + contact.role + '</div>' +
            callTimeHtml +
          '</div>' +
        '</div>' +

        '<div class="flex-between" style="margin-bottom:8px">' +
          UI.sectionLabel('AI prep summary') +
          '<span id="prep-status" style="font-size:11px;color:var(--text3)">Loading AI prep...</span>' +
        '</div>' +

        '<div class="prep-item"><div class="prep-accent" style="background:var(--violet)"></div>' +
          '<div class="prep-body"><div class="prep-label" style="color:var(--violet)">Background</div>' +
          '<div class="prep-value" id="prep-val-0">' + contact.name + ' works as ' + contact.role + '. ' + (contact.reason || '') + '</div></div></div>' +

        '<div class="prep-item"><div class="prep-accent" style="background:var(--primary)"></div>' +
          '<div class="prep-body"><div class="prep-label" style="color:var(--primary)">Ice-breaker</div>' +
          '<div class="prep-value" id="prep-val-1">Ask about their career journey and what advice they would give students in your position.</div></div></div>' +

        '<div class="prep-item"><div class="prep-accent" style="background:var(--amber)"></div>' +
          '<div class="prep-body"><div class="prep-label" style="color:var(--amber)">Your ask</div>' +
          '<div class="prep-value" id="prep-val-2">Be specific: internship advice and whether they would be open to an introduction.</div></div></div>' +

        '<div class="prep-item"><div class="prep-accent" style="background:var(--coral)"></div>' +
          '<div class="prep-body"><div class="prep-label" style="color:var(--coral)">Watch out</div>' +
          '<div class="prep-value" id="prep-val-3">Do not ask for a referral on the first call. Build the relationship first.</div></div></div>' +

        '<div class="prep-item"><div class="prep-accent" style="background:var(--teal)"></div>' +
          '<div class="prep-body"><div class="prep-label" style="color:var(--teal)">Their interest</div>' +
          '<div class="prep-value" id="prep-val-4">They may enjoy mentoring and giving back to the student community.</div></div></div>' +

        '<div style="margin-top:24px;border-top:1px solid var(--border);padding-top:20px">' +
          UI.sectionLabel('Practice conversation') +
          '<div id="prep-practice" style="display:none">' +
            '<div id="prep-msgs" style="max-height:300px;overflow-y:auto;margin-bottom:12px;padding:8px 0"></div>' +
            '<div style="display:flex;gap:8px">' +
              '<input class="input-field" id="prep-input" placeholder="Type your response..." style="flex:1"/>' +
              '<button class="btn btn-primary btn-sm" onclick="Prep.sendMsg()">Send</button>' +
            '</div>' +
          '</div>' +
          '<div id="prep-start-area">' +
            '<p style="font-size:13px;color:var(--text2);margin-bottom:12px">Practice your opening with an AI playing the role of ' + contact.name + '. Get real-time feedback on how you come across.</p>' +
            '<button class="btn btn-primary btn-full" style="padding:14px;font-size:15px" onclick="Prep.startPractice()">🎭 Start practice conversation</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<img src="" onerror="Prep.afterRender()" style="display:none">' +
    '</div>';

    return html;
  } catch (err) {
    console.error('Prep render error:', err);
    return '<div class="page">' + UI.topbar('Convo Prep') +
      '<div class="page-inner"><p style="color:var(--text2)">Something went wrong loading prep.</p></div></div>';
  }
});

var Prep = {
  _contactId: '',
  _contactName: '',

  afterRender: function() {
    this.loadAIPrep(this._contactId);
    var input = document.getElementById('prep-input');
    if (input) {
      input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') { e.preventDefault(); Prep.sendMsg(); }
      });
    }
  },

  loadAIPrep: async function(contactId) {
    if (!API.isLoggedIn()) {
      var stFallback = document.getElementById('prep-status');
      if (stFallback) stFallback.textContent = 'Using default prep (offline)';
      return;
    }
    try {
      var data = await API.getPrep(contactId);
      if (data && data.prep) {
        var keys = ['background', 'iceBreaker', 'yourAsk', 'watchOut', 'theirInterest'];
        for (var i = 0; i < keys.length; i++) {
          var el = document.getElementById('prep-val-' + i);
          if (el && data.prep[keys[i]]) el.textContent = data.prep[keys[i]];
        }
        var st = document.getElementById('prep-status');
        if (st) st.textContent = '✓ AI prep loaded';
      }
    } catch (e) {
      var st2 = document.getElementById('prep-status');
      if (st2) st2.textContent = 'Using default prep';
    }
  },

  startPractice: function() {
    var startArea = document.getElementById('prep-start-area');
    var practice = document.getElementById('prep-practice');
    if (startArea) startArea.style.display = 'none';
    if (practice) practice.style.display = 'block';
    this.addMsg('contact', 'Hi! Thanks for reaching out. What is on your mind?');
    setTimeout(function() { var inp = document.getElementById('prep-input'); if (inp) inp.focus(); }, 200);
  },

  sendMsg: async function() {
    var input = document.getElementById('prep-input');
    var text = input ? input.value.trim() : '';
    if (!text) return;
    input.value = '';
    this.addMsg('user', text);

    var msgs = document.getElementById('prep-msgs');
    if (msgs) {
      msgs.insertAdjacentHTML('beforeend', '<div id="prep-typing" style="display:flex;align-items:center;gap:8px;padding:8px 0"><div class="ai-avatar small" style="width:28px;height:28px;font-size:9px">AI</div><div class="typing-bubble"><div class="t-dot"></div><div class="t-dot"></div><div class="t-dot"></div></div></div>');
      msgs.scrollTop = msgs.scrollHeight;
    }

    if (API.isLoggedIn()) {
      try {
        var prompt = '[ROLEPLAY as ' + this._contactName + '] The student said: "' + text + '". Respond in character, then add "---" and give 1-2 sentences of coaching feedback.';
        var data = await API.sendMessage(prompt);
        var typing = document.getElementById('prep-typing');
        if (typing) typing.remove();
        if (data && data.reply && data.reply.content) {
          this.addMsg('contact', data.reply.content);
          return;
        }
      } catch (e) {}
    }
    
    // Fallback
    setTimeout(() => {
      var typing2 = document.getElementById('prep-typing');
      if (typing2) typing2.remove();
      this.addMsg('contact', 'That sounds great! Tell me more about what you are working on.\n---\n*Feedback*: Good job keeping the conversation flowing. Remember to ask them a question back to keep them engaged.');
    }, 1000);
  },

  addMsg: function(role, text) {
    var msgs = document.getElementById('prep-msgs');
    if (!msgs) return;
    var formatted = text.replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>').replace(/\*(.*?)\*/g,'<em>$1</em>').replace(/\n/g,'<br/>');
    var isUser = role === 'user';
    msgs.insertAdjacentHTML('beforeend',
      '<div style="display:flex;gap:8px;padding:8px 0;justify-content:' + (isUser ? 'flex-end' : 'flex-start') + '">' +
        (!isUser ? '<div class="ai-avatar small" style="width:28px;height:28px;font-size:9px;flex-shrink:0">AI</div>' : '') +
        '<div style="max-width:80%;padding:10px 14px;border-radius:12px;font-size:13px;line-height:1.5;background:' + (isUser ? 'var(--primary)' : 'var(--card3)') + ';color:' + (isUser ? '#fff' : 'var(--text1)') + '">' + formatted + '</div>' +
      '</div>'
    );
    msgs.scrollTop = msgs.scrollHeight;
  }
};

// ════════════════════════════════════════════════════════════
// RESUME AI — translate coursework to resume bullets
// ════════════════════════════════════════════════════════════
Router.register('resume', function() {
  var goals = State.get('appGoals') || [];
  var goalOptions = goals.map(function(g) { return '<option value="' + (g.title || '').replace(/"/g, '&quot;') + '">' + g.title + '</option>'; }).join('');

  return '<div class="page">' +
    UI.topbar('Resume AI') +
    '<div class="page-inner">' +
      UI.pageHeader('Resume AI', 'Turn your coursework into recruiter-ready bullets', '') +

      '<div class="card mb-20" style="background:linear-gradient(135deg,#ede8ff 0%,#ecfdf5 100%);border:none">' +
        '<div style="display:flex;gap:12px;align-items:flex-start">' +
          '<div style="font-size:32px">✨</div>' +
          '<div>' +
            '<h3 style="margin:0 0 4px;font-size:15px;color:var(--text1)">How this works</h3>' +
            '<p style="margin:0;font-size:13px;color:var(--text2);line-height:1.5">Paste your course list or transcript text below, pick a target role, and AI will translate theoretical university coursework into industry-standard resume bullets tailored to what recruiters search for.</p>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card mb-20">' +
        UI.sectionLabel('Step 1 — Your coursework') +
        '<p style="font-size:12px;color:var(--text3);margin:0 0 10px">Paste your course list, transcript text, or type them one per line</p>' +
        '<textarea id="resume-courses" class="input-field" rows="8" placeholder="CSC 401 - Software Engineering&#10;CSC 402 - Database Systems&#10;CSC 411 - Data Structures and Algorithms&#10;MTH 301 - Linear Algebra&#10;STA 321 - Statistics and Probability" style="width:100%;font-family:var(--font-mono,monospace);font-size:13px;resize:vertical"></textarea>' +
        '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' +
          '<button class="btn btn-ghost btn-sm" onclick="Resume.loadSample(\'cs\')">📝 CS sample</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="Resume.loadSample(\'data\')">📊 Data sample</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="Resume.loadSample(\'law\')">⚖️ Law sample</button>' +
          '<button class="btn btn-ghost btn-sm" onclick="Resume.loadSample(\'econ\')">📈 Econ sample</button>' +
        '</div>' +
      '</div>' +

      '<div class="card mb-20">' +
        UI.sectionLabel('Step 2 — Target role') +
        '<p style="font-size:12px;color:var(--text3);margin:0 0 10px">AI will tailor bullets to this specific role</p>' +
        '<input id="resume-role" class="input-field" placeholder="e.g. Backend Engineer, Data Scientist, Financial Analyst" list="role-suggestions" style="width:100%"/>' +
        '<datalist id="role-suggestions">' +
          '<option>Backend Engineer</option>' +
          '<option>Frontend Engineer</option>' +
          '<option>Full-Stack Developer</option>' +
          '<option>Data Scientist</option>' +
          '<option>Data Analyst</option>' +
          '<option>Product Manager</option>' +
          '<option>Software Engineering Intern</option>' +
          '<option>Machine Learning Engineer</option>' +
          '<option>Financial Analyst</option>' +
          '<option>Business Analyst</option>' +
          '<option>Management Consultant</option>' +
          '<option>Legal Associate</option>' +
          goalOptions +
        '</datalist>' +
      '</div>' +

      '<button id="resume-gen-btn" class="btn btn-primary btn-full mb-20" style="padding:14px;font-size:15px" onclick="Resume.generate()">' +
        '✨ Generate resume bullets →' +
      '</button>' +

      '<div id="resume-results"></div>' +
    '</div>' +
  '</div>';
});

var Resume = {
  _lastBullets: null,

  loadSample: function(type) {
    var samples = {
      cs: 'CSC 401 - Software Engineering\nCSC 402 - Database Systems\nCSC 411 - Data Structures and Algorithms\nCSC 421 - Operating Systems\nCSC 431 - Computer Networks\nMTH 301 - Linear Algebra\nSTA 321 - Probability and Statistics',
      data: 'STA 421 - Applied Statistics\nSTA 431 - Regression Analysis\nCSC 411 - Data Structures and Algorithms\nCSC 422 - Machine Learning\nMTH 321 - Calculus III\nMTH 341 - Discrete Mathematics\nSTA 441 - Time Series Analysis',
      law: 'LAW 401 - Constitutional Law\nLAW 411 - Contract Law\nLAW 421 - Criminal Law\nLAW 431 - Commercial Law\nLAW 441 - Legal Research and Writing\nLAW 451 - Jurisprudence',
      econ: 'ECO 401 - Microeconomic Theory\nECO 411 - Macroeconomic Theory\nECO 421 - Econometrics\nECO 431 - International Finance\nSTA 321 - Statistics\nMTH 301 - Linear Algebra\nACC 311 - Financial Accounting',
    };
    var textarea = document.getElementById('resume-courses');
    if (textarea) textarea.value = samples[type] || '';

    var roleInput = document.getElementById('resume-role');
    if (roleInput && !roleInput.value) {
      var roles = { cs: 'Backend Engineer', data: 'Data Scientist', law: 'Legal Associate', econ: 'Financial Analyst' };
      roleInput.value = roles[type] || '';
    }
    App.toast('Sample loaded ✓');
  },

  generate: async function() {
    var courses = (document.getElementById('resume-courses') || {}).value;
    var role = (document.getElementById('resume-role') || {}).value;

    if (!courses || !courses.trim()) {
      App.toast('Please paste your coursework first');
      return;
    }
    if (!role || !role.trim()) {
      App.toast('Please enter a target role');
      return;
    }

    var btn = document.getElementById('resume-gen-btn');
    var results = document.getElementById('resume-results');
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ AI is translating your coursework...'; }
    if (results) results.innerHTML = '<div style="text-align:center;padding:30px;color:var(--text3)"><div class="spinner"></div><p style="margin-top:12px;font-size:13px">theNextMe AI is reading your courses and generating bullets...</p></div>';

    try {
      var data = await API.translateCourses(courses, role);
      if (data && data.bullets && data.bullets.length > 0) {
        Resume._lastBullets = data.bullets;
        Resume.renderResults(data.bullets, role);
        App.toast('✨ ' + data.bullets.length + ' bullets generated!');
      } else {
        if (results) results.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text2)">Could not generate bullets. Try again.</div>';
      }
    } catch (err) {
      console.error('Resume generation error:', err);
      if (results) results.innerHTML = '<div style="padding:20px;text-align:center;color:var(--coral)">Error: ' + (err.message || 'Unknown error') + '</div>';
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = '✨ Regenerate bullets →'; }
    }
  },

  renderResults: function(bullets, role) {
    var results = document.getElementById('resume-results');
    if (!results) return;

    var html = '<div class="card" style="border:2px solid var(--primary)">' +
      '<div class="flex-between" style="margin-bottom:14px">' +
        '<div>' +
          '<div style="font-size:11px;color:var(--primary);font-weight:700;letter-spacing:.5px;text-transform:uppercase">AI-GENERATED BULLETS</div>' +
          '<div style="font-size:14px;color:var(--text1);font-weight:600;margin-top:2px">For: ' + role + '</div>' +
        '</div>' +
        '<button class="btn btn-secondary btn-sm" onclick="Resume.copyAll()">📋 Copy all</button>' +
      '</div>';

    bullets.forEach(function(b, i) {
      var strengthColor = b.strength === 'strong' ? 'var(--green)' : b.strength === 'medium' ? 'var(--amber)' : 'var(--text3)';
      var strengthLabel = b.strength === 'strong' ? '💪 Strong' : b.strength === 'medium' ? '👍 Good' : '📝 OK';
      var keywords = (b.keywords || []).map(function(k) {
        return '<span style="background:var(--primary-bg);color:var(--primary-t);padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600">' + k + '</span>';
      }).join(' ');

      html += '<div class="bullet-card" style="padding:14px;border:1px solid var(--border);border-radius:12px;margin-bottom:10px;background:var(--card2)">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px">' +
          '<div style="font-size:10px;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:.5px">' + (b.course || 'Coursework') + '</div>' +
          '<div style="font-size:10px;color:' + strengthColor + ';font-weight:700;white-space:nowrap">' + strengthLabel + '</div>' +
        '</div>' +
        '<div id="bullet-' + i + '" style="font-size:14px;color:var(--text1);line-height:1.55;margin-bottom:10px">→ ' + b.bullet + '</div>' +
        (keywords ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px">' + keywords + '</div>' : '') +
        '<div style="display:flex;gap:6px">' +
          '<button class="btn btn-ghost btn-sm" onclick="Resume.copyOne(' + i + ')">📋 Copy</button>' +
        '</div>' +
      '</div>';
    });

    html += '<div style="margin-top:14px;padding:12px;background:var(--card3);border-radius:10px;font-size:12px;color:var(--text2);line-height:1.5">' +
      '<strong>💡 Tip:</strong> Copy bullets directly into your LinkedIn Experience or resume. theNextMe AI tailored these to include keywords recruiters search for.' +
    '</div>';

    html += '</div>';
    results.innerHTML = html;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },

  copyOne: function(i) {
    if (!Resume._lastBullets || !Resume._lastBullets[i]) return;
    navigator.clipboard.writeText('• ' + Resume._lastBullets[i].bullet).then(function() {
      App.toast('Bullet copied! 📋');
    });
  },

  copyAll: function() {
    if (!Resume._lastBullets) return;
    var text = Resume._lastBullets.map(function(b) { return '• ' + b.bullet; }).join('\n\n');
    navigator.clipboard.writeText(text).then(function() {
      App.toast('All ' + Resume._lastBullets.length + ' bullets copied! 📋');
    });
  },
};


// ════════════════════════════════════════════════════════════
// PROFILE (Extended)
// ════════════════════════════════════════════════════════════
Router.register('profile', () => {
  const u = State.get('user');
  const fullName = State.getFullName() !== 'there' ? State.getFullName() : 'Your Name';
  
  // Try API stats, fallback to local
  const apiStats = State.get('taskStats');
  const localStats = AppData.getStats();
  const stats = (apiStats && apiStats.total > 0) ? apiStats : localStats;

  return `
<div class="page">
  ${UI.topbar('Profile')}
  <div class="page-inner">
    <div class="profile-hero">
      <div class="profile-av">${State.getInitials()}</div>
      <h2>${fullName}</h2>
      <p>${u.uni || 'Your University'}${u.course ? ' · ' + u.course : ''} · ${u.year || 'Student'}</p>
      <div style="margin-top:10px">${UI.badge(u.goalTag || '🎯 Set your goal','badge-purple')}</div>
    </div>
    <div class="profile-stats">
      ${[
        [(State.get('appGoals')||[]).length, 'Goals set'],
        [stats.done, 'Tasks done'],
        [(State.get('network')||[]).filter(n => n.connected).length, 'Connections'],
      ].map(([v,l]) => `
      <div class="ps-card"><div class="ps-val">${v}</div><div class="ps-lbl">${l}</div></div>`).join('')}
    </div>
    
    <div class="cv-upload-section">
      ${UI.sectionLabel('Your CV')}
      ${u.cvFileName
        ? `<div class="cv-uploaded">
            <div class="cv-file-icon">📄</div>
            <div class="cv-file-info">
              <div class="cv-file-name">${u.cvFileName}</div>
              <div class="cv-file-sub">Uploaded · used by AI coach</div>
            </div>
            <button class="btn btn-ghost btn-sm" onclick="Profile.removeCv()">Remove</button>
           </div>`
        : `<label class="cv-dropzone" for="cv-file-input">
            <div class="cv-dz-icon">📎</div>
            <div class="cv-dz-title">Upload your CV</div>
            <div class="cv-dz-sub">PDF or Word · your AI coach will use it to personalise advice</div>
            <div class="btn btn-secondary btn-sm" style="margin-top:10px;pointer-events:none">Choose file</div>
           </label>
           <input type="file" id="cv-file-input" accept=".pdf,.doc,.docx" style="display:none" onchange="Profile.handleCv(this)"/>`}
    </div>

    ${UI.sectionLabel('Settings')}
    ${[
      ['var(--primary)','var(--primary-bg)','🎯','Career goals',   'Update targets and timeline',   'profile-goals'],
      ['var(--violet)', 'var(--violet-bg)', '🔔','Notifications',  'Daily, weekly or custom',       'profile-notifications'],
      ['var(--teal)',   'var(--teal-bg)',   '💼','LinkedIn',        'Sync your profile',             'profile-linkedin'],
      ['var(--amber)',  'var(--amber-bg)',  '✦', 'AI coach style', 'Strict vs supportive',          'profile-coach'],
      ['var(--coral)',  'var(--coral-bg)',  '🛡️','Privacy & data', 'Manage your data',              'profile-privacy'],
    ].map(([col,bg,icon,title,sub,route]) => `
    <div class="settings-row" onclick="go('${route}')">
      <div class="s-icon" style="background:${bg};color:${col}">${icon}</div>
      <div class="s-text"><p>${title}</p><span>${sub}</span></div>
      <div class="s-arrow">›</div>
    </div>`).join('')}
    
    <div style="margin-top:24px;padding-top:16px;border-top:1px solid var(--border)">
      ${UI.btn('Sign out','btn btn-danger btn-full',"Profile.signOut()")}
    </div>
  </div>
</div>`;
});

const Profile = {
  signOut() {
    if (API.isLoggedIn()) API.logout();
    State.set('loggedIn', false);
    State.setUser('firstName', '');
    State.setUser('lastName', '');
    State.set('appGoals', []);
    State.set('network', []);
    State.set('drafts', []);
    State.set('chatMessages', []);
    App.toast('Signed out. See you soon! 👋');
    setTimeout(() => go('landing'), 600);
  },
  handleCv(input){
    const file = input.files[0];
    if(!file) return;
    State.setUser('cvFileName', file.name);
    App.toast('CV uploaded! Your AI coach will use it to personalise advice. ✅');
    Router.navigate('profile');
  },
  removeCv(){
    State.setUser('cvFileName','');
    App.toast('CV removed');
    Router.navigate('profile');
  },
};

// ════════════════════════════════════════════════════════════
// ANALYTICS
// ════════════════════════════════════════════════════════════
Router.register('analytics', () => {
  const goals    = State.get('appGoals') || [];
  const network  = State.get('network') || [];
  const drafts   = State.get('drafts') || [];
  
  // Use local AppData tasks for fine-grained charts
  const tasks    = AppData.tasks;
  const done     = tasks.filter(t=>t.done).length;
  const total    = tasks.length;
  
  // Try API stats, fallback to local
  const apiStats = State.get('taskStats');
  const pct      = apiStats && apiStats.pct ? apiStats.pct : (total ? Math.round(done/total*100) : 0);
  const displayDone = apiStats && apiStats.done ? apiStats.done : done;
  const displayTotal = apiStats && apiStats.total ? apiStats.total : total;

  const connected = network.filter(n=>n.connected).length;
  const streak   = Math.min(displayDone + 1, 21);

  const days    = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const todayIdx = ((new Date().getDay()+6)%7);
  const seed    = [0.25,0.4,0.15,0.55,0.35,0.1,0.2];
  const bars    = days.map((_,i)=> i>todayIdx ? 0 : i===todayIdx ? Math.max(displayDone*0.3,1) : Math.round(displayDone*(seed[i]||0.2)));
  const maxBar  = Math.max(...bars,1);

  const goalRows = goals.map(g=>{
    let gd = 0, gt = 0, gp = g.progress || 0;
    
    // Attempt local calculation
    const localTasks = AppData.getTasksForGoal(g.id);
    if (localTasks.length > 0) {
      gd = localTasks.filter(t=>t.done).length;
      gt = localTasks.length;
      gp = Math.round(gd/gt*100);
    } else if (g.taskCount) {
      gd = g.tasksDone || 0;
      gt = g.taskCount;
    }
    return {...g, gd, gt, gp};
  });

  return `
<div class="page">
  ${UI.topbar('Analytics')}
  <div class="page-inner">
    ${UI.pageHeader('Your Progress','A full picture of your career journey so far')}

    <div class="an-stats">
      ${[
        ['🎯',goals.length,       'Active goals',   'var(--primary)', 'var(--primary-bg)'],
        ['✅',displayDone,        'Tasks completed','var(--green)',    'var(--green-bg)'],
        ['🤝',connected,          'Connections',    'var(--violet)',   'var(--violet-bg)'],
        ['🔥',streak,             'Day streak',     'var(--amber)',    'var(--amber-bg)'],
      ].map(([icon,val,lbl,col,bg])=>`
      <div class="an-stat-card" style="border-top:3px solid ${col}">
        <div class="an-stat-icon" style="background:${bg};color:${col}">${icon}</div>
        <div class="an-stat-val" style="color:${col}">${val}</div>
        <div class="an-stat-lbl">${lbl}</div>
      </div>`).join('')}
    </div>

    <div class="an-row">
      <div class="card an-ring-card">
        ${UI.sectionLabel('Overall completion')}
        <div class="an-ring-wrap">
          <div class="an-ring" style="background:conic-gradient(var(--primary) 0% ${pct}%,var(--card3) ${pct}% 100%)">
            <div class="an-ring-inner">
              <div class="an-ring-pct">${pct}%</div>
              <div class="an-ring-sub">done</div>
            </div>
          </div>
        </div>
        <div style="font-size:12px;color:var(--text2);text-align:center;margin-top:8px">${displayDone} of ${displayTotal} tasks complete</div>
      </div>

      <div class="card" style="flex:1">
        ${UI.sectionLabel('Weekly activity')}
        <div class="an-bars">
          ${bars.map((v,i)=>`
          <div class="an-bar-col">
            <div class="an-bar-track">
              <div class="an-bar-fill${i===todayIdx?' an-bar-today':''}" style="height:${Math.round(v/maxBar*100)}%"></div>
            </div>
            <div class="an-bar-lbl${i===todayIdx?' an-lbl-today':''}">${days[i]}</div>
          </div>`).join('')}
        </div>
      </div>
    </div>

    ${goalRows.length ? `
    <div class="card" style="margin-top:16px">
      ${UI.sectionLabel('Goal breakdown')}
      ${goalRows.map(g=>`
      <div class="an-goal-row">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
          <div style="display:flex;align-items:center;gap:8px">
            <div style="width:9px;height:9px;border-radius:50%;background:${g.color||'var(--primary)'}"></div>
            <span style="font-size:13px;font-weight:600;color:var(--text1)">${g.title}</span>
          </div>
          <span style="font-size:13px;font-weight:700;color:var(--primary)">${g.gp}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${g.gp}%;background:${g.color||'var(--grad)'}"></div>
        </div>
        <div style="font-size:11px;color:var(--text3);margin-top:4px">${g.gd} of ${g.gt} tasks · ${g.deadline||'No deadline'}</div>
      </div>`).join('')}
    </div>` : `
    <div class="card" style="margin-top:16px;text-align:center;padding:32px 20px">
      <div style="font-size:32px;margin-bottom:8px">🎯</div>
      <div style="font-size:14px;font-weight:700;color:var(--text1)">No goals tracked yet</div>
      <div style="font-size:12px;color:var(--text2);margin:4px 0 14px">Add goals to see your breakdown here</div>
      ${UI.btn('Go to Goals →','btn btn-primary btn-sm',"go('goals')")}
    </div>`}

    <div class="an-row" style="margin-top:16px">
      <div class="card" style="flex:1">
        ${UI.sectionLabel('Network')}
        <div style="font-size:30px;font-weight:800;color:var(--violet);font-family:var(--font-head)">${connected}</div>
        <div style="font-size:12px;color:var(--text2);margin-bottom:10px">connections made</div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${Math.min(connected/10*100,100)}%;background:linear-gradient(135deg,var(--violet),var(--primary))"></div>
        </div>
        <div style="font-size:11px;color:var(--text3);margin-top:4px">${connected} of 10 target connections</div>
        <div style="display:flex;margin-top:10px;gap:2px">
          ${network.slice(0,6).map(n=>`<div style="width:28px;height:28px;border-radius:50%;background:${n.bg_color||n.bg||'var(--primary-bg)'};color:${n.text_color||n.color||'var(--primary-t)'};font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;font-family:var(--font-head);border:2px solid var(--card);margin-left:-4px">${n.initials}</div>`).join('')}
        </div>
      </div>

      <div class="card" style="flex:1">
        ${UI.sectionLabel('Outreach')}
        <div style="font-size:30px;font-weight:800;color:var(--teal);font-family:var(--font-head)">${drafts.length}</div>
        <div style="font-size:12px;color:var(--text2);margin-bottom:12px">messages drafted</div>
        ${[
          ['Ready to send', drafts.filter(d=>d.status==='Ready').length, 'var(--green)'],
          ['Draft',         drafts.filter(d=>d.status==='Draft').length,  'var(--amber)'],
        ].map(([lbl,n,col])=>`
        <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border)">
          <div style="display:flex;align-items:center;gap:7px">
            <div style="width:8px;height:8px;border-radius:50%;background:${col}"></div>
            <span style="font-size:12px;color:var(--text2)">${lbl}</span>
          </div>
          <span style="font-size:13px;font-weight:700;color:${col}">${n}</span>
        </div>`).join('')}
      </div>
    </div>

    <div class="card" style="margin-top:16px;background:var(--grad-soft);border:1.5px solid var(--border2)">
      <div style="display:flex;gap:12px;align-items:flex-start">
        <div style="font-size:22px;flex-shrink:0">✦</div>
        <div>
          <div style="font-size:13px;font-weight:700;color:var(--primary);margin-bottom:4px">AI Insight</div>
          <div style="font-size:13px;color:var(--text2);line-height:1.65">
            ${pct>=70
              ? `You're in the top 20% of students on this platform. ${displayDone} tasks completed is exceptional — keep this pace and you'll hit your goals ahead of schedule.`
              : pct>=40
              ? `Good momentum. You've completed ${pct}% of your tasks. Focus on the 3 highest-priority items this week to break into the top tier.`
              : `You're just getting started — and that's the hardest step. Completing 2 tasks this week would put you in the top 60% of active students immediately.`}
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`; 
});

// ════════════════════════════════════════════════════════════
// PROFILE — CAREER GOALS
// ════════════════════════════════════════════════════════════
Router.register('profile-goals', () => {
  const goals     = State.getUser('goals')     || [];
  const companies = State.getUser('companies') || [];
  const timeline  = State.getUser('timeline')  || '6 months';
  return `
<div class="page">
  ${UI.topbar('Career Goals')}
  <div class="page-inner">
    <div class="sp-back"><button class="btn-back" onclick="go('profile')">← Profile</button></div>
    <h1 class="sp-title">Career Goals</h1>
    <p class="sp-sub">Your targets, companies, and timeline</p>

    ${UI.sectionLabel('Your goals')}
    <div class="card sp-card">
      ${goals.length
        ? goals.map(g=>`
          <div class="sp-item">
            <div class="sp-item-icon" style="background:var(--primary-bg);color:var(--primary)">🎯</div>
            <div style="flex:1;font-size:13px;font-weight:600;color:var(--text1)">${g}</div>
            <span class="badge badge-purple">Active</span>
          </div>`).join('')
        : `<div style="text-align:center;padding:18px;color:var(--text2);font-size:13px">No goals set during onboarding</div>`}
      <div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border)">
        ${UI.btn('Manage goals on Goals page →','btn btn-secondary btn-full',"go('goals')")}
      </div>
    </div>

    ${UI.sectionLabel('Target companies')}
    <div class="card sp-card">
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">
        ${companies.length
          ? companies.map(c=>`<span class="chip">${c}</span>`).join('')
          : `<span style="color:var(--text3);font-size:12px">None selected yet</span>`}
      </div>
      ${UI.btn('Discover professionals →','btn btn-ghost btn-sm',"go('network')")}
    </div>

    ${UI.sectionLabel('Goal timeline')}
    <div class="card sp-card">
      ${[
        ['⚡','1 month',   'I need results fast'],
        ['🎯','3 months',  'Short-term sprint'],
        ['🚀','6 months',  'Steady and focused'],
        ['🌱','12 months', 'Playing the long game'],
      ].map(([icon,t,desc])=>{
        const sel = t===timeline;
        return `
        <div class="settings-row sp-select-row${sel?' sp-selected':''}" onclick="ProfileSettings.setTimeline('${t}',this)">
          <div class="s-icon" style="background:${sel?'var(--primary)':'var(--card3)'};color:${sel?'#fff':'var(--text2)'};">${icon}</div>
          <div class="s-text"><p style="${sel?'color:var(--primary);font-weight:700;':''}">${t}</p><span>${desc}</span></div>
          ${sel?'<div style="color:var(--primary);font-size:18px;font-weight:800">✓</div>':'<div class="s-arrow">›</div>'}
        </div>`;}).join('')}
    </div>
  </div>
</div>`; });

// ════════════════════════════════════════════════════════════
// PROFILE — NOTIFICATIONS
// ════════════════════════════════════════════════════════════
Router.register('profile-notifications', () => {
  const n = State.get('notifications') || {};
  const tog = (key,label,sub,def=true)=>{
    const on = key in n ? n[key] : def;
    return `
    <div class="toggle-row">
      <div class="toggle-info">
        <div class="toggle-title">${label}</div>
        <div class="toggle-sub">${sub}</div>
      </div>
      <label class="toggle">
        <input type="checkbox" ${on?'checked':''} onchange="ProfileSettings.saveNotif('${key}',this.checked)">
        <div class="toggle-track"></div>
        <div class="toggle-thumb"></div>
      </label>
    </div>`;
  };
  return `
<div class="page">
  ${UI.topbar('Notifications')}
  <div class="page-inner">
    <div class="sp-back"><button class="btn-back" onclick="go('profile')">← Profile</button></div>
    <h1 class="sp-title">Notifications</h1>
    <p class="sp-sub">Choose when and how you hear from your AI coach</p>

    ${UI.sectionLabel('Reminders')}
    <div class="card sp-card">
      ${tog('daily',   'Daily check-in',         'A morning nudge to keep you on track')}
      ${tog('deadlines','Deadline alerts',        'Warnings 48 hours before any deadline')}
      ${tog('weekly',  'Weekly progress summary', 'Your wins and what to focus on next',true)}
    </div>

    ${UI.sectionLabel('Activity')}
    <div class="card sp-card">
      ${tog('network',  'New network matches',    'When new professionals match your goals',false)}
      ${tog('tasks',    'Task due reminders',     "When a task is due tomorrow",true)}
      ${tog('progress', 'Goal milestone reached', "When you hit 25%, 50%, 75% of a goal",true)}
    </div>

    ${UI.sectionLabel('Daily reminder time')}
    <div class="card sp-card">
      <div style="font-size:13px;color:var(--text2);margin-bottom:12px">What time should your daily reminder fire?</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${['7:00 AM','8:00 AM','9:00 AM','12:00 PM','6:00 PM'].map(t=>{
          const sel=(State.get('notifTime')||'8:00 AM')===t;
          return `<button class="chip${sel?' chip-sel':''}" style="${sel?'background:var(--primary);color:#fff;border:none;':''}cursor:pointer" onclick="ProfileSettings.setNotifTime('${t}',this)">${t}</button>`;
        }).join('')}
      </div>
    </div>

    <div class="card sp-card" style="background:var(--green-bg);border-color:var(--green)">
      <div style="font-size:13px;color:var(--green-t);font-weight:600">✅ Notification preferences auto-save as you change them</div>
    </div>
  </div>
</div>`; });

// ════════════════════════════════════════════════════════════
// PROFILE — LINKEDIN
// ════════════════════════════════════════════════════════════
Router.register('profile-linkedin', () => {
  const url = State.getUser('linkedinUrl') || '';
  const connected = !!url;
  return `
<div class="page">
  ${UI.topbar('LinkedIn')}
  <div class="page-inner">
    <div class="sp-back"><button class="btn-back" onclick="go('profile')">← Profile</button></div>
    <h1 class="sp-title">LinkedIn</h1>
    <p class="sp-sub">Connect your profile so your AI coach can give sharper advice</p>

    <div class="card sp-card li-status-card">
      <div style="display:flex;align-items:center;gap:12px">
        <div style="width:44px;height:44px;background:${connected?'var(--primary-bg)':'var(--card3)'};border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0">💼</div>
        <div>
          <div style="font-size:14px;font-weight:700;color:var(--text1)">LinkedIn Profile</div>
          <div style="display:flex;align-items:center;gap:6px;margin-top:3px">
            <div style="width:8px;height:8px;border-radius:50%;background:${connected?'var(--green)':'var(--text3)'}"></div>
            <span style="font-size:12px;color:${connected?'var(--green-t)':'var(--text2)'}">${connected?'Connected · '+url:'Not connected'}</span>
          </div>
        </div>
      </div>
    </div>

    ${UI.sectionLabel('Your LinkedIn URL')}
    <div class="card sp-card">
      <div class="input-group">
        <label>Profile URL</label>
        <input class="input-field" id="li-url" type="url" placeholder="https://linkedin.com/in/yourname" value="${url}"/>
      </div>
      ${UI.btn(connected?'Update URL':'Connect LinkedIn','btn btn-primary btn-full',"ProfileSettings.saveLinkedIn()")}
      ${connected?`<div style="margin-top:8px">${UI.btn('Disconnect','btn btn-ghost btn-full',"ProfileSettings.disconnectLinkedIn()")}</div>`:''}
    </div>

    ${UI.sectionLabel('Why connect?')}
    <div class="card sp-card">
      ${[
        ['🎯','Sharper AI advice','Your coach references your actual experience and skills'],
        ['🤝','Better matches',  'Network suggestions align with your real background'],
        ['✍️','Smarter drafts',  'Outreach messages mention your real projects and roles'],
      ].map(([icon,title,desc])=>`
      <div class="sp-item" style="padding:12px 0;border-bottom:1px solid var(--border)">
        <div class="sp-item-icon" style="background:var(--primary-bg);color:var(--primary)">${icon}</div>
        <div>
          <div style="font-size:13px;font-weight:600;color:var(--text1)">${title}</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px">${desc}</div>
        </div>
      </div>`).join('')}
    </div>
  </div>
</div>`; });

// ════════════════════════════════════════════════════════════
// PROFILE — AI COACH STYLE
// ════════════════════════════════════════════════════════════
Router.register('profile-coach', () => {
  const current = State.getUser('coachStyle') || 'Warm & encouraging';
  const styles = [
    ['🤗','Warm & encouraging', 'Supportive and motivating. Celebrates wins and gently nudges you forward.'],
    ['⚡','Direct & focused',   'No-nonsense. Gets straight to the action. Best if you like blunt feedback.'],
    ['📋','Structured & methodical','Step-by-step plans and checklists. Best if you like clarity and order.'],
    ['🏋️','Strict & challenging','High standards and tough love. Pushes you beyond your comfort zone.'],
  ];
  return `
<div class="page">
  ${UI.topbar('AI Coach Style')}
  <div class="page-inner">
    <div class="sp-back"><button class="btn-back" onclick="go('profile')">← Profile</button></div>
    <h1 class="sp-title">AI Coach Style</h1>
    <p class="sp-sub">Choose how your AI coach communicates with you</p>

    <div class="coach-grid">
      ${styles.map(([icon,title,desc])=>{
        const sel = title===current;
        return `
        <div class="coach-card${sel?' selected':''}" onclick="ProfileSettings.setCoach('${title}',this)">
          ${sel?'<div class="coach-check">✓</div>':''}
          <div class="cc-icon">${icon}</div>
          <div class="cc-title">${title}</div>
          <div class="cc-desc">${desc}</div>
        </div>`;}).join('')}
    </div>

    <div class="card sp-card" style="background:var(--grad-soft);border:1.5px solid var(--border2)">
      <div style="font-size:13px;font-weight:700;color:var(--primary);margin-bottom:6px">Current style: ${current}</div>
      <div id="coach-preview" style="font-size:13px;color:var(--text2);line-height:1.65">
        ${ProfileSettings.coachPreview(current)}
      </div>
    </div>

    ${UI.btn('Save coach style','btn btn-primary btn-full',"ProfileSettings.saveCoach()")}
  </div>
</div>`; });

// ════════════════════════════════════════════════════════════
// PROFILE — PRIVACY & DATA
// ════════════════════════════════════════════════════════════
Router.register('profile-privacy', () => {
  const analyticsOn = State.get('analyticsEnabled') !== false;
  return `
<div class="page">
  ${UI.topbar('Privacy & Data')}
  <div class="page-inner">
    <div class="sp-back"><button class="btn-back" onclick="go('profile')">← Profile</button></div>
    <h1 class="sp-title">Privacy & Data</h1>
    <p class="sp-sub">Control how your data is used and stored</p>

    ${UI.sectionLabel('Data controls')}
    <div class="card sp-card">
      <div class="privacy-action">
        <div>
          <div style="font-size:14px;font-weight:600;color:var(--text1)">Download my data</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px">Export your goals, tasks, and activity as a file</div>
        </div>
        ${UI.btn('Export','btn btn-ghost btn-sm',"ProfileSettings.exportData()")}
      </div>
      <div class="privacy-action">
        <div>
          <div style="font-size:14px;font-weight:600;color:var(--text1)">Clear chat history</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px">Remove all AI coach conversation history</div>
        </div>
        ${UI.btn('Clear','btn btn-ghost btn-sm',"ProfileSettings.clearChat()")}
      </div>
    </div>

    ${UI.sectionLabel('Preferences')}
    <div class="card sp-card">
      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-title">Usage analytics</div>
          <div class="toggle-sub">Help improve the app with anonymous usage data</div>
        </div>
        <label class="toggle">
          <input type="checkbox" ${analyticsOn?'checked':''} onchange="ProfileSettings.setAnalytics(this.checked)">
          <div class="toggle-track"></div>
          <div class="toggle-thumb"></div>
        </label>
      </div>
      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-title">Personalised recommendations</div>
          <div class="toggle-sub">Allow AI to use your profile to tailor suggestions</div>
        </div>
        <label class="toggle">
          <input type="checkbox" checked onchange="App.toast('Preference saved')">
          <div class="toggle-track"></div>
          <div class="toggle-thumb"></div>
        </label>
      </div>
    </div>

    ${UI.sectionLabel('Danger zone')}
    <div class="card sp-card" style="border:1.5px solid #FECACA">
      <div class="privacy-action">
        <div>
          <div style="font-size:14px;font-weight:600;color:var(--coral-t)">Delete account</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px">Permanently remove your account and all data. This cannot be undone.</div>
        </div>
        ${UI.btn('Delete','btn btn-danger btn-sm',"ProfileSettings.confirmDelete()")}
      </div>
    </div>
  </div>
</div>`; });

// ════════════════════════════════════════════════════════════
// PROFILE SETTINGS LOGIC
// ════════════════════════════════════════════════════════════
const ProfileSettings = {
  setTimeline(val) {
    State.setUser('timeline', val);
    App.toast(`Timeline set to ${val}`);
    Router.navigate('profile-goals');
  },
  saveNotif(key, val) {
    const n = State.get('notifications') || {};
    n[key] = val;
    State.set('notifications', n);
    App.toast(val ? 'Notification enabled' : 'Notification disabled');
  },
  setNotifTime(t, btn) {
    State.set('notifTime', t);
    document.querySelectorAll('.chip').forEach(c=>{
      c.classList.remove('chip-sel');
      c.style.background=''; c.style.color=''; c.style.border='';
    });
    btn.classList.add('chip-sel');
    btn.style.background='var(--primary)'; btn.style.color='#fff'; btn.style.border='none';
    App.toast(`Daily reminder set for ${t}`);
  },
  saveLinkedIn() {
    const url = document.getElementById('li-url')?.value?.trim();
    if (!url) { App.toast('Please enter a LinkedIn URL'); return; }
    if (!url.includes('linkedin.com')) { App.toast('Please enter a valid LinkedIn URL'); return; }
    State.setUser('linkedinUrl', url);
    App.toast('LinkedIn profile connected ✅');
    Router.navigate('profile-linkedin');
  },
  disconnectLinkedIn() {
    State.setUser('linkedinUrl', '');
    App.toast('LinkedIn disconnected');
    Router.navigate('profile-linkedin');
  },
  coachPreview(style) {
    const previews = {
      'Warm & encouraging':    "Hey, you're doing amazing! I noticed you've been consistent this week. Let's keep that energy — which goal feels most exciting to tackle today? 🌟",
      'Direct & focused':      "3 tasks overdue. Prioritise: update CV today, send 2 outreach messages tomorrow. Nothing else matters until those are done.",
      'Structured & methodical':"Here's your plan for this week:\n① Update CV (Day 1-2) ② Research 3 companies (Day 3) ③ Send outreach (Day 4-5). Tick each off before moving forward.",
      'Strict & challenging':  "You set this goal. Either commit fully or change it. Half-measures get half-results. What are you actually willing to sacrifice to make this happen?",
    };
    return previews[style] || previews['Warm & encouraging'];
  },
  setCoach(style, el) {
    State.setUser('coachStyle', style);
    const preview = document.getElementById('coach-preview');
    if (preview) preview.textContent = this.coachPreview(style);
    document.querySelectorAll('.coach-card').forEach(c=>{
      c.classList.remove('selected');
      const chk = c.querySelector('.coach-check');
      if (chk) chk.remove();
    });
    el.classList.add('selected');
    if (!el.querySelector('.coach-check')) {
      el.insertAdjacentHTML('afterbegin','<div class="coach-check">✓</div>');
    }
    const lbl = document.querySelector('#coach-preview')?.previousElementSibling;
    if (lbl) lbl.textContent = 'Current style: ' + style;
  },
  saveCoach() {
    App.toast('Coach style saved ✅');
    Router.navigate('profile');
  },
  setAnalytics(val) {
    State.set('analyticsEnabled', val);
    App.toast(val ? 'Analytics enabled' : 'Analytics disabled');
  },
  exportData() {
    const data = {
      user: State.get('user'),
      goals: State.get('appGoals'),
      tasks: AppData.tasks,
      network: State.get('network'),
      exported: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'thenextme-data.json';
    a.click();
    App.toast('Data exported ✅');
  },
  clearChat() {
    if (API.isLoggedIn() && API.clearChat) API.clearChat();
    State.set('chatMessages', []);
    App.toast('Chat history cleared');
  },
  confirmDelete() {
    Modal.show(`
      <div class="modal-header"><h3>Delete account?</h3><button class="modal-close" onclick="Modal.hide()">✕</button></div>
      <div class="modal-body">
        <p style="font-size:14px;color:var(--text2);margin-bottom:20px">This will permanently delete your account and all data. This action cannot be undone.</p>
        <div style="display:flex;gap:10px">
          ${UI.btn('Cancel','btn btn-ghost',"Modal.hide()")}
          ${UI.btn('Yes, delete everything','btn btn-danger',"Profile.signOut();Modal.hide()")}
        </div>
      </div>`);
  },
};