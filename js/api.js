/* ═══════════════════════════════════════════════════════
   api.js — Unified API client 
   ═══════════════════════════════════════════════════════
   Handles all fetch calls, dual JWT token management 
   (CareerPath & theNextMe compatibility), and provides 
   a clean interface for every feature.
   ═══════════════════════════════════════════════════════ */

const API = {
  BASE: 'http://localhost:3001/api',

  /* ── Token management ────────────────────────────── */
  // Checks for either token to retain session state across both patterns
  getToken()      { return localStorage.getItem('cp_token') || localStorage.getItem('tnm_token'); },
  // theNextMe alias
  token()         { return this.getToken(); }, 
  
  // Sets both to ensure functionality isn't lost regardless of which app reads it
  setToken(t) { 
    localStorage.setItem('cp_token', t); 
    localStorage.setItem('tnm_token', t);
  },
  
  clearToken() { 
    localStorage.removeItem('cp_token'); 
    localStorage.removeItem('tnm_token');
  },
  
  isLoggedIn()    { return !!this.getToken(); },

  /* ── Core fetch wrapper ──────────────────────────── */
  async request(method, path, body = null) {
    // Normalizes paths in case old calls used the full '/api/...' path
    const normalizedPath = path.startsWith('/api/') ? path.slice(4) : path;
      
    const headers = { 'Content-Type': 'application/json' };
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const opts = { method, headers };
    if (body !== null && body !== undefined) opts.body = JSON.stringify(body);

    try {
      const res = await fetch(`${this.BASE}${normalizedPath}`, opts);

      // Handle token expiry
      if (res.status === 401) {
        this.clearToken();
        if (typeof State !== 'undefined') State.set('loggedIn', false);
        if (typeof App !== 'undefined' && App.toast) App.toast('Session expired — please sign in again');
        if (typeof go === 'function') go('login');
        return null;
      }

      // theNextMe graceful JSON fallback
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      return data;
    } catch (err) {
      if (err.message.includes('Failed to fetch') || err.message.includes('NetworkError') || err.message.includes('Cannot reach the server')) {
        console.warn('API unreachable — using offline mode. Is the server running?');
        return null;
      }
      throw err;
    }
  },

  /* ── Shorthand methods ───────────────────────────── */
  get(path)        { return this.request('GET', path); },
  post(path, body) { return this.request('POST', path, body); },
  put(path, body)  { return this.request('PUT', path, body); },
  patch(path, body){ return this.request('PATCH', path, body); },
  del(path)        { return this.request('DELETE', path); },

  /* ═══════════════════════════════════════════════════
     FLAT METHODS (CareerPath Compatibility)
     ═══════════════════════════════════════════════════ */
  async register(data) {
    const res = await this.post('/auth/register', data);
    if (res?.token) this.setToken(res.token);
    return res;
  },
  async login(email, password) {
    const res = await this.post('/auth/login', { email, password });
    if (res?.token) this.setToken(res.token);
    return res;
  },
  async getMe() { return this.get('/auth/me'); },
  logout() { this.clearToken(); },

  async updateProfile(data)      { return this.put('/profile', data); },
  async savePreferences(data)    { return this.put('/profile/preferences', data); },
  async saveUserGoals(goals)     { return this.put('/profile/goals', { goals }); },
  async saveUserCompanies(cos)   { return this.put('/profile/companies', { companies: cos }); },

  async getGoals()               { return this.get('/goals'); },
  async createGoal(data)         { return this.post('/goals', data); },
  async updateGoal(id, data)     { return this.put(`/goals/${id}`, data); },
  async deleteGoal(id)           { return this.del(`/goals/${id}`); },

  async getTasks(query = '')     { return this.get(`/tasks${query ? '?' + query : ''}`); },
  async getTaskStats()           { return this.get('/tasks/stats'); },
  async createTask(data)         { return this.post('/tasks', data); },
  async updateTask(id, data)     { return this.put(`/tasks/${id}`, data); },
  async toggleTask(id)           { return this.patch(`/tasks/${id}/toggle`); },
  async deleteTask(id)           { return this.del(`/tasks/${id}`); },

  async getContacts()            { return this.get('/network'); },
  async toggleConnect(id)        { return this.patch(`/network/${id}/connect`); },
  async addContact(data)         { return this.post('/network', data); },

  async getDrafts()              { return this.get('/outreach'); },
  async createDraft(data)        { return this.post('/outreach', data); },
  async updateDraft(id, data)    { return this.put(`/outreach/${id}`, data); },
  async improveDraft(id)         { return this.post(`/outreach/${id}/improve`); },
  async deleteDraft(id)          { return this.del(`/outreach/${id}`); },

  async getChatHistory()         { return this.get('/chat/history'); },
  async sendMessage(message)     { return this.post('/chat', { message }); },
  async clearChat()              { return this.del('/chat'); },

  async getPrep(contactId)       { return this.get(`/prep/${contactId}`); },
  async discoverProfessionals(goalTitle) { return this.post('/discover', { goalTitle }); },
  async getCheckin()             { return this.get('/checkin'); },

  async getNudges()              { return this.get('/nudges'); },
  async dismissNudge(id)         { return this.patch(`/nudges/${id}/read`); },
  async clearNudges()            { return this.del('/nudges'); },

  /* ── Resume AI (course-to-bullet translation) ───── */
  async translateCourses(courses, targetRole) {
    return this.post('/ai/resume-translate', { courses, targetRole });
  },

  /* ═══════════════════════════════════════════════════
     NESTED NAMESPACES (theNextMe Compatibility)
     ═══════════════════════════════════════════════════ */
  auth: {
    login(email, password) { return API.login(email, password); },
    register(data)         { return API.register(data); },
    me()                   { return API.getMe(); },
  },

  profile: {
    update(data)         { return API.updateProfile(data); },
    saveGoals(goals)     { return API.saveUserGoals(goals); },
    saveCompanies(cos)   { return API.saveUserCompanies(cos); },
    savePrefs(prefs)     { return API.savePreferences(prefs); },
  },

  goals: {
    list()          { return API.getGoals(); },
    create(data)    { return API.createGoal(data); },
    update(id, data){ return API.updateGoal(id, data); },
    remove(id)      { return API.deleteGoal(id); },
  },

  chat: {
    send(message)   { return API.sendMessage(message); },
    history()       { return API.getChatHistory(); },
    clear()         { return API.clearChat(); },
  },

  tasks: {
    list()              { return API.getTasks(); },
    create(data)        { return API.createTask(data); },
    toggle(id, done)    { return API.put(`/tasks/${id}`, { done }); }, // Retained specific PUT behavior from theNextMe
    remove(id)          { return API.deleteTask(id); },
  },

  resume: {
    translate(courses, targetRole) { return API.translateCourses(courses, targetRole); },
  },
};