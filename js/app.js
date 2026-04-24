/* ═══════════════════════════════════════════════════════
   app.js — Shell, sidebar, bottom nav, boot
   ═══════════════════════════════════════════════════════
   Merged shell handling for both CareerPath AI and 
   theNextMe, combining all navigation routes, session 
   handling, and layout rendering.
   ═══════════════════════════════════════════════════════ */

const Shell = {
  // Union of nav items from both apps
  navItems: [
    { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
    { id: 'goals',     icon: '🎯', label: 'My Goals' },
    { id: 'chat',      icon: '💬', label: 'AI Coach' },
    { id: 'network',   icon: '🤝', label: 'Networking' },
    { id: 'outreach',  icon: '✉️', label: 'Outreach' },
    { id: 'prep',      icon: '🎭', label: 'Convo Prep' },
    { id: 'resume',    icon: '📄', label: 'Resume AI' },
    { id: 'analytics', icon: '📊', label: 'Analytics' }, // From app1.js
    { id: 'profile',   icon: '👤', label: 'Profile' },
  ],
  
  // Union of bottom items from both apps
  bottomItems: [
    { id: 'dashboard', icon: '🏠', label: 'Home' },
    { id: 'goals',     icon: '🎯', label: 'Goals' },
    { id: 'chat',      icon: '💬', label: 'AI Chat' },
    { id: 'network',   icon: '🤝', label: 'Network' },   // From app.js
    { id: 'analytics', icon: '📊', label: 'Analytics' }, // From app1.js
    { id: 'profile',   icon: '👤', label: 'Profile' },
  ],

  // Map sub-pages to their parent nav item (From app1.js)
  _navParent(active) {
    if (active.startsWith('profile-')) return 'profile';
    return active;
  },

  render(active, html) {
    return `
      ${this.sidebar(active)}
      <div class="app-layout">
        <main class="main-content">${html}</main>
      </div>
      ${this.bottomNav(active)}`;
  },

  sidebar(active) {
    const navActive = this._navParent(active);
    const init = State.getInitials(), name = State.getFirstName();
    return `
    <aside class="sidebar">
      <div class="sidebar-logo">
        <div class="logo-mark">T</div>
        <span>theNextMe</span>
      </div>
      <nav class="sidebar-nav">
        ${this.navItems.map(n => `
        <button class="nav-item${n.id === navActive ? ' active' : ''}" onclick="go('${n.id}')">
          <span class="nav-icon">${n.icon}</span>${n.label}
        </button>`).join('')}
      </nav>
      <div class="sidebar-footer">
        <div class="user-pill" onclick="go('profile')">
          <div class="avatar" style="width:34px;height:34px;background:var(--primary-bg);color:var(--primary-t);font-size:11px;font-family:var(--font-head)">${init || 'U'}</div>
          <div><div class="u-name">${name !== 'there' ? name : 'My Account'}</div><div class="u-role">View profile →</div></div>
        </div>
      </div>
    </aside>`;
  },

  bottomNav(active) {
    const navActive = this._navParent(active);
    return `
    <nav class="bottom-nav">
      ${this.bottomItems.map(n => `
      <button class="bn-item${n.id === navActive ? ' active' : ''}" onclick="go('${n.id}')">
        <div class="bn-bar"></div>
        <span class="bn-icon">${n.icon}</span>
        <span>${n.label}</span>
      </button>`).join('')}
    </nav>`;
  },
};

const App = {
  async init() {
    // Retain synchronous init from app1.js if State.init exists
    if (typeof State.init === 'function') {
      State.init();
    }

    // Retain async session restore logic from app.js
    if (API.isLoggedIn()) {
      try {
        const data = await API.getMe();
        if (data?.user) {
          State.loadUser(data.user);
          await State.loadDashboardData();
          Router.navigate('dashboard');
          return;
        }
      } catch (e) {
        console.warn('Session restore failed:', e.message);
        API.clearToken();
      }
    }
    // No valid session — show landing
    Router.navigate('landing');
  },

  // Retain logout logic from app1.js
  logout() {
    if (typeof State.reset === 'function') State.reset();
    API.clearToken(); // Added to ensure API tokens are fully cleared
    App.toast('Signed out successfully');
    Router.navigate('landing');
  },

  toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this._t);
    this._t = setTimeout(() => el.classList.remove('show'), 2800);
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());