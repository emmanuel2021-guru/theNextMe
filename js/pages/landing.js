// ════════════════════════════════════════════════════════════
// landing.js — Sophisticated homepage with student photos
// ════════════════════════════════════════════════════════════
Router.register('landing', () => `
<div class="page landing-page">
  <nav class="landing-nav" id="lnav">
    <div class="landing-logo">
      <div class="logo-mark">C</div>
      <span>theNextMe</span>
    </div>
    <div class="nav-links">
      <a onclick="Land.scrollTo('how')">How it works</a>
      <a onclick="Land.scrollTo('features')">Features</a>
      <a onclick="Land.scrollTo('universities')">Universities</a>
      <a onclick="Land.scrollTo('pricing')">Pricing</a>
    </div>
    <div class="nav-actions">
      ${UI.btn('Sign in','btn btn-ghost btn-sm',"go('login')")}
      ${UI.btn('Get started →','btn btn-primary btn-sm',"go('signup')")}
    </div>
    <button class="hamburger" id="ham" onclick="Land.toggle()" aria-label="Menu">
      <span></span><span></span><span></span>
    </button>
    <div class="mobile-menu" id="mmenu">
      <a onclick="Land.scrollTo('how');Land.close()">How it works</a>
      <a onclick="Land.scrollTo('features');Land.close()">Features</a>
      <a onclick="Land.scrollTo('universities');Land.close()">Universities</a>
      <a onclick="Land.scrollTo('pricing');Land.close()">Pricing</a>
      <div class="menu-btns">
        ${UI.btn('Sign in','btn btn-ghost btn-full',"go('login');Land.close()")}
        ${UI.btn('Get started →','btn btn-primary btn-full',"go('signup');Land.close()")}
      </div>
    </div>
  </nav>

  <section class="hero">
    <div class="hero-orbs" aria-hidden="true">
      <div class="h-orb h-orb-1"></div>
      <div class="h-orb h-orb-2"></div>
      <div class="h-orb h-orb-3"></div>
    </div>
    <div class="hero-left">
      <div class="hero-eyebrow">✦ Trusted by 2,400+ African students</div>
      <h1>Turn your career<br/>goals into <span class="hl">reality.</span></h1>
      <p class="hero-sub">theNextMe tracks your goals, suggests who to connect with, and drafts personalised messages — your partner for every step of your career journey.</p>
      <div class="hero-actions">
        ${UI.btn("Start for free →",'btn btn-primary btn-lg',"go('signup')")}
        ${UI.btn('View demo','btn btn-ghost btn-lg',"go('dashboard')")}
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><div class="val">2,400+</div><div class="lbl">Students active</div></div>
        <div class="hero-stat"><div class="val">89%</div><div class="lbl">Hit their goals</div></div>
        <div class="hero-stat"><div class="val">4.9 ★</div><div class="lbl">User rating</div></div>
      </div>
    </div>
    <div class="hero-photos">
      <div class="hp-main">
        <img src="assets/s1.jpg" alt="Student on campus"/>
        <div class="hp-badge hp-badge-top">
          <span style="font-size:15px">🎯</span>
          <div>
            <div style="font-size:11px;font-weight:800;color:var(--primary-t)">Goal achieved!</div>
            <div style="font-size:10px;color:var(--text2)">Google interview scheduled</div>
          </div>
        </div>
      </div>
      <div class="hp-stack">
        <div class="hp-sm">
          <img src="assets/s4.jpg" alt="Student with books"/>
          <div class="hp-sm-overlay">
            <div style="font-size:10px;font-weight:800;color:#fff">98 students</div>
            <div style="font-size:9px;color:rgba(255,255,255,.8)">got internships this month</div>
          </div>
        </div>
        <div class="hp-sm">
          <img src="assets/s2.jpg" alt="Student with phone"/>
          <div class="hp-sm-overlay">
            <div style="font-size:10px;font-weight:800;color:#fff">🤝 Connected!</div>
            <div style="font-size:9px;color:rgba(255,255,255,.8)">Tunde Kemi replied</div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <div class="proof-strip" id="universities">
    <span class="proof-label">Students from</span>
    ${['UNILAG','OAU','UI','LASU','Covenant','UniAbuja','FUTA','UNIPORT'].map(u=>`<span class="proof-uni">${u}</span>`).join('')}
  </div>

  <section class="how-section" id="how">
    <div class="how-text">
      <div class="section-eyebrow">HOW IT WORKS</div>
      <h2>From zero to hired,<br/>step by step.</h2>
      <p style="color:var(--text2);font-size:16px;line-height:1.7;margin:12px 0 28px">theNextMe guides you through the entire journey — from setting your first goal to landing the role.</p>
      <div class="how-steps">
        ${[
          ['01','Set your goals','Tell us what you want — internship, scholarship, job, or startup.'],
          ['02','Get matched','AI finds the exact people and opportunities for your profile.'],
          ['03','Take action','Draft messages, prep for calls, and track every milestone.'],
          ['04','Land the role','Celebrate wins and keep growing with your AI coach.'],
        ].map(([n,t,d])=>`
        <div class="how-step">
          <div class="how-num">${n}</div>
          <div><div class="how-title">${t}</div><div class="how-desc">${d}</div></div>
        </div>`).join('')}
      </div>
      ${UI.btn("Get started free →",'btn btn-primary btn-lg mt-16',"go('signup')")}
    </div>
    <div class="how-photo">
      <img src="assets/s3.jpg" alt="Student in class"/>
      <div class="how-photo-card">
        <div style="font-size:18px;margin-bottom:5px">💬</div>
        <div style="font-size:13px;font-weight:800;color:var(--text1);margin-bottom:3px">"Just got my Google internship!"</div>
        <div style="font-size:11px;color:var(--text2)">Emeka O. · Computer Science, UNILAG</div>
        <div style="color:var(--amber);margin-top:5px;font-size:13px">★★★★★</div>
      </div>
    </div>
  </section>

  <section class="features-section" id="features">
    <div class="section-eyebrow" style="text-align:center">FEATURES</div>
    <h2>Everything you need to launch your career</h2>
    <p>Built from the ground up for African students who mean business.</p>
    <div class="features-grid">
      ${[
        ['var(--primary)','🎯','Goal Accountability',['Set goals with deadlines and milestones','AI tracks your daily progress','Weekly check-ins keep you honest','Create tasks and track projects live']],
        ['var(--violet)', '🤝','Smart Networking',   ['AI suggests exactly who to connect with','Matched to your specific field of study','Get personalised intro scripts','Follow-up reminders built in']],
        ['var(--teal)',   '💬','AI Career Coach',    ['Available 24/7 via chat','Drafts outreach messages for you','Preps you for every conversation','Celebrates every win with you']],
      ].map(([col,icon,title,pts])=>`
      <div class="feature-card">
        <div class="f-accent" style="background:linear-gradient(90deg,${col},transparent)"></div>
        <div class="f-top"><span class="f-icon">${icon}</span><h3>${title}</h3></div>
        <ul>${pts.map(p=>`<li><div class="f-dot" style="background:${col}"></div>${p}</li>`).join('')}</ul>
      </div>`).join('')}
    </div>
  </section>

  <section class="testimonials-section">
    <div class="section-eyebrow" style="text-align:center">STUDENT STORIES</div>
    <h2>Real students, real results.</h2>
    <div class="testimonials-grid">
      <div class="testimonial-card">
        <img src="assets/s5.jpg" class="t-photo" alt="Student"/>
        <div class="t-stars">★★★★★</div>
        <p class="t-quote">"theNextMe helped me connect with a Google engineer in Lagos. Within 3 months I had my internship offer. The AI coach kept me accountable when I wanted to give up."</p>
        <div class="t-name">Chidi Okonkwo</div>
        <div class="t-role">Software Engineering Intern · Google</div>
      </div>
      <div class="testimonial-card">
        <img src="assets/s4.jpg" class="t-photo" alt="Student"/>
        <div class="t-stars">★★★★★</div>
        <p class="t-quote">"I was struggling to know where to even start. theNextMe gave me a clear roadmap, suggested companies I'd never thought of, and helped me write my first cold email."</p>
        <div class="t-name">Fatima Aliyu</div>
        <div class="t-role">Finance Analyst · Stanbic IBTC</div>
      </div>
      <div class="testimonial-card featured">
        <img src="assets/s2.jpg" class="t-photo" alt="Student"/>
        <div class="t-stars">★★★★★</div>
        <p class="t-quote">"The scholarship tab was exactly what I needed. I found 4 opportunities I qualified for and won a full scholarship to study abroad."</p>
        <div class="t-name">Blessing Nwosu</div>
        <div class="t-role">MSc Student · University of Edinburgh</div>
      </div>
    </div>
  </section>

  <section class="pricing-section" id="pricing">
    <div class="section-eyebrow" style="text-align:center">PRICING</div>
    <h2 style="text-align:center">Simple, honest pricing.</h2>
    <p style="text-align:center;color:var(--text2);font-size:16px;margin:8px auto 40px;max-width:480px">Start free. Upgrade when you're ready. No hidden fees, no credit card required.</p>
    <div class="pricing-grid">

      <div class="pricing-card">
        <div class="pc-badge" style="background:var(--card3);color:var(--text2)">Free</div>
        <div class="pc-price"><span class="pc-amount">₦0</span><span class="pc-per">/month</span></div>
        <div class="pc-desc">Everything you need to get started on your career journey.</div>
        <ul class="pc-features">
          ${['Up to 2 career goals','AI Coach (10 msgs/day)','Smart network matching','3 outreach drafts/month','Goal & task tracking','CV upload'].map(f=>`<li><div class="pc-check">✓</div>${f}</li>`).join('')}
        </ul>
        ${UI.btn('Get started free →','btn btn-secondary btn-full',"go('signup')")}
      </div>

      <div class="pricing-card pc-featured">
        <div class="pc-popular">Most popular</div>
        <div class="pc-badge" style="background:var(--primary-bg);color:var(--primary)">Pro</div>
        <div class="pc-price"><span class="pc-amount">₦2,500</span><span class="pc-per">/month</span></div>
        <div class="pc-desc">For students who are serious about landing their dream role.</div>
        <ul class="pc-features">
          ${['Unlimited career goals','Unlimited AI Coach','Priority network matching','Unlimited outreach drafts','Advanced analytics','LinkedIn profile sync','Convo prep AI','Deadline reminders'].map(f=>`<li><div class="pc-check pc-check-pro">✓</div>${f}</li>`).join('')}
        </ul>
        ${UI.btn('Start Pro free for 7 days →','btn btn-primary btn-full',"go('signup')")}
        <div style="text-align:center;font-size:11px;color:var(--text3);margin-top:8px">Cancel anytime · No card needed for trial</div>
      </div>

      <div class="pricing-card">
        <div class="pc-badge" style="background:var(--violet-bg);color:var(--violet-t)">Institution</div>
        <div class="pc-price"><span class="pc-amount">Custom</span></div>
        <div class="pc-desc">For universities and career centres supporting their students at scale.</div>
        <ul class="pc-features">
          ${['Everything in Pro','Bulk student licences','Admin dashboard & reporting','Branded experience','Dedicated onboarding','Priority support','API access'].map(f=>`<li><div class="pc-check" style="background:var(--violet-bg);color:var(--violet-t)">✓</div>${f}</li>`).join('')}
        </ul>
        ${UI.btn('Contact us →','btn btn-ghost btn-full',"Land.contactUs()")}
      </div>

    </div>
  </section>

  <section class="cta-section">
    <div class="cta-overlay"></div>
    <img src="assets/s1.jpg" class="cta-bg-img" alt=""/>
    <div class="cta-content">
      <h2>Your career starts<br/>with one decision.</h2>
      <p>Join 2,400+ African students already using theNextMe to land internships, win scholarships, and build their futures.</p>
      ${UI.btn("Create your free account →",'btn btn-primary btn-xl',"go('signup')")}
      <div class="cta-note">No credit card needed · Free forever for students</div>
    </div>
  </section>

</div>
`);

const Land = {
  toggle() {
    const h=document.getElementById('ham'),m=document.getElementById('mmenu');
    if(!h||!m)return;
    const open=m.classList.toggle('open');
    h.classList.toggle('open',open);
  },
  close() {
    document.getElementById('ham')?.classList.remove('open');
    document.getElementById('mmenu')?.classList.remove('open');
  },
  scrollTo(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior:'smooth', block:'start' });
  },
  contactUs() {
    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(30,18,69,.5);backdrop-filter:blur(4px);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';
    modal.innerHTML = `
      <div style="background:#fff;border-radius:20px;padding:32px;max-width:420px;width:100%;box-shadow:0 20px 60px rgba(108,71,255,.2)">
        <h3 style="font-size:20px;font-weight:800;color:#1E1245;margin-bottom:6px">Talk to us</h3>
        <p style="font-size:13px;color:#5D5A7A;margin-bottom:20px">We'll get back to you within 24 hours.</p>
        <input id="ci-name"  class="input-field" placeholder="Your name" style="margin-bottom:10px"/>
        <input id="ci-email" class="input-field" placeholder="Work email" type="email" style="margin-bottom:10px"/>
        <input id="ci-uni"   class="input-field" placeholder="University or institution name" style="margin-bottom:20px"/>
        <div style="display:flex;gap:10px">
          <button class="btn btn-ghost" onclick="this.closest('div[style*=fixed]').remove()" style="flex:1">Cancel</button>
          <button class="btn btn-primary" onclick="Land._submitContact()" style="flex:2">Send message →</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', e=>{ if(e.target===modal) modal.remove(); });
  },
  _submitContact() {
    const name=document.getElementById('ci-name')?.value?.trim();
    const email=document.getElementById('ci-email')?.value?.trim();
    if(!name||!email){ alert('Please fill in your name and email.'); return; }
    document.querySelector('div[style*="position:fixed"][style*="9999"]')?.remove();
    const toast=document.createElement('div');
    toast.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#1E1245;color:#fff;padding:12px 24px;border-radius:40px;font-size:13px;font-weight:600;z-index:9999;box-shadow:0 4px 20px rgba(0,0,0,.2)';
    toast.textContent='Message sent! We\'ll be in touch within 24 hours. ✅';
    document.body.appendChild(toast);
    setTimeout(()=>toast.remove(),3500);
  },
};
document.addEventListener('click', e=>{
  const nav=document.getElementById('lnav');
  if(nav&&!nav.contains(e.target))Land.close();
});