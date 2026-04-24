/* ═══════════════════════════════════════════════════════
   components.js — Reusable UI primitives
   ═══════════════════════════════════════════════════════ */
const UI = {
  avatar(initials, bg, color, size=44) {
    const fs = Math.round(size*.3);
    return `<div class="avatar" style="width:${size}px;height:${size}px;background:${bg};color:${color};font-size:${fs}px">${initials}</div>`;
  },
  btn(label, cls, onclick='', extra='') {
    return `<button class="btn ${cls}" onclick="${onclick}" ${extra}>${label}</button>`;
  },
  badge(label, cls) {
    return `<span class="badge ${cls}">${label}</span>`;
  },
  progressBar(pct, color='var(--grad)', h=6) {
    return `<div class="progress-bar" style="height:${h}px"><div class="progress-fill" style="width:${pct}%;background:${color}"></div></div>`;
  },
  inputGroup(label, opts={}) {
    const {id='',type='text',placeholder='',value='',extra=''} = opts;
    return `<div class="input-group"><label>${label}</label><input class="input-field" id="${id}" type="${type}" placeholder="${placeholder}" value="${value}" ${extra}/></div>`;
  },
  sectionLabel(text) { return `<div class="section-label">${text}</div>`; },
  divider()          { return `<div class="divider"></div>`; },

  combobox(label, id, listVar, placeholder='', onpick='') {
    return `<div class="input-group">
      <label>${label}</label>
      <div class="combobox" id="${id}-combo" data-onpick="${onpick}">
        <input class="input-field combobox-input" id="${id}" type="text"
          placeholder="${placeholder}" autocomplete="off"
          oninput="UI._comboFilter('${id}-combo',${listVar})"
          onfocus="UI._comboFilter('${id}-combo',${listVar})"
          onblur="setTimeout(()=>UI._comboClose('${id}-combo'),160)"
          onkeydown="UI._comboKey(event,'${id}-combo',${listVar})"
        />
        <button class="combobox-chevron" tabindex="-1"
          onmousedown="event.preventDefault();UI._comboToggle('${id}-combo',${listVar})">▾</button>
        <div class="combobox-dropdown"></div>
      </div>
    </div>`;
  },

  _comboFilter(id, list) {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    const input = wrap.querySelector('.combobox-input');
    const q = input.value.trim().toLowerCase();
    const matches = q ? list.filter(i => i.toLowerCase().includes(q)) : list;
    this._comboRender(wrap, matches, q);
    wrap.classList.add('open');
  },

  _comboClose(id) {
    const wrap = document.getElementById(id);
    if (wrap) wrap.classList.remove('open');
  },

  _comboToggle(id, list) {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    if (wrap.classList.contains('open')) {
      wrap.classList.remove('open');
    } else {
      const q = wrap.querySelector('.combobox-input').value.trim().toLowerCase();
      const matches = q ? list.filter(i => i.toLowerCase().includes(q)) : list;
      this._comboRender(wrap, matches, q);
      wrap.classList.add('open');
    }
  },

  _comboRender(wrap, items, q) {
    const dropdown = wrap.querySelector('.combobox-dropdown');
    const shown = items.slice(0, 10);
    if (!shown.length) {
      dropdown.innerHTML = '<div class="combo-empty">No universities found</div>';
      return;
    }
    dropdown.innerHTML = shown.map(item => {
      let label = item;
      if (q) {
        const idx = item.toLowerCase().indexOf(q);
        if (idx >= 0)
          label = item.slice(0, idx)
            + `<mark class="combo-mark">${item.slice(idx, idx + q.length)}</mark>`
            + item.slice(idx + q.length);
      }
      return `<div class="combo-item" onmousedown="event.preventDefault();UI._comboPick('${wrap.id}','${item.replace(/'/g,"\\'")}')">${label}</div>`;
    }).join('');
  },

  _comboPick(id, value) {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    wrap.querySelector('.combobox-input').value = value;
    wrap.classList.remove('open');
    const cb = wrap.dataset.onpick;
    if (cb) (new Function('v', `(${cb})(v)`))(value);
  },

  _comboKey(e, id, list) {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    const items = [...wrap.querySelectorAll('.combo-item')];
    const activeIdx = items.findIndex(el => el.classList.contains('kb-active'));
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[activeIdx]?.classList.remove('kb-active');
      items[Math.min(activeIdx + 1, items.length - 1)]?.classList.add('kb-active');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[activeIdx]?.classList.remove('kb-active');
      items[Math.max(activeIdx - 1, 0)]?.classList.add('kb-active');
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      this._comboPick(id, items[activeIdx].textContent);
    } else if (e.key === 'Escape') {
      wrap.classList.remove('open');
    }
  },

  topbar(title, right='') {
    return `<div class="topbar">
      <div class="logo-mark" style="width:30px;height:30px;font-size:13px;border-radius:9px">T</div>
      <span class="tb-title">${title}</span>
      ${right || `<div class="avatar" style="width:30px;height:30px;background:var(--primary-bg);color:var(--primary-t);font-size:10px;cursor:pointer" onclick="go('profile')">${State.getInitials()}</div>`}
    </div>`;
  },

  pageHeader(title, sub='', action='') {
    return `<div class="page-header"><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${action}</div>`;
  },
};

/* ═══════════════════════════════════════════════════════
   router.js
   ═══════════════════════════════════════════════════════ */
// Combined APP_PAGES from both files
const APP_PAGES = [
  'dashboard', 'goals', 'chat', 'network', 'outreach', 'prep', 'resume', 'profile', 
  'analytics', 'profile-goals', 'profile-notifications', 'profile-linkedin', 
  'profile-coach', 'profile-privacy'
];

const Router = {
  _routes: {},
  register(name, fn) { this._routes[name] = fn; },
  navigate(page, params={}) {
    State.set('page', page);
    const app = document.getElementById('app');
    const old = app.querySelector('.page,.chat-wrap,.onboard-wrap,.welcome-wrap');
    
    const render = async () => {
      const fn = this._routes[page];
      if (!fn) return;
      const result = fn(params);
      
      // Retained from components.js: Support both sync and async page functions
      const html = (result instanceof Promise) ? await result : result;
      
      if (APP_PAGES.includes(page)) {
        app.innerHTML = Shell.render(page, html);
      } else {
        app.innerHTML = html;
      }
      window.scrollTo(0,0);
    };
    
    if (old) { old.classList.add('page-exit'); setTimeout(render, 190); }
    else render();
  },
};

function go(page) { Router.navigate(page); }