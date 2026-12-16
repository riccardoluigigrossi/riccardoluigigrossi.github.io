/* =========================================================
   EnergyLM prototype - YOU section (preferences)
   Figma: You 17:708, Saved insights 21:5209, Your notes 21:5346,
          Notifications 21:5491, Insight preferences 21:5595,
          Data sources 21:5709, Privacy 21:5834
   ========================================================= */
(function () {
  'use strict';

  const A = 'assets/you/';
  const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

  /* Settings live for the whole session, so they survive pop + push. */
  const state = {
    freq: 0,                                   // Never / Weekly summary / Daily insight
    notify: { patterns: false, unusual: true, monthly: false },
    detail: 0,                                 // Minimal / Balanced / Detailed
    paused: false,
  };

  /* ---------------- shared pieces ---------------- */

  // Push page header: back arrow (40x40 at x16 y48), title, subtitle
  function pushHead(title, sub, opts) {
    opts = opts || {};
    const cls = 'yo-head' + (opts.tall ? ' yo-head--tall' : '') + (opts.ink ? ' yo-head--ink' : '');
    return `
      <header class="${cls}">
        <button class="yo-back" type="button" data-back aria-label="Back">
          <img src="${A}ic-back.svg" alt="" width="24" height="24" />
        </button>
        <h1 class="yo-h1">${title}</h1>
        <p class="yo-sub">${sub}</p>
      </header>`;
  }

  const label = (t) => `<h3 class="yo-label">${t}</h3>`;

  // Wrapper whose bottom padding makes the scroll height equal the Figma frame height
  const page = (extra, html) => `<div class="yo-page" style="padding-bottom:${extra}px">${html}</div>`;

  /* Radio group (component Radio Group 149:4573, variants Up / Mid / Down).
     The black selection is an "ink" copy of the rows clipped to the selected
     row; changing --sel slides the clip, so the fill and the inverted text
     move together. */
  function radioGroup(key, title, opts, sel) {
    const row = (o, i, ink) => {
      const tag = ink ? 'div' : 'button';
      const attrs = ink ? '' : ` type="button" role="radio" aria-checked="${i === sel}" data-i="${i}"`;
      return `<${tag} class="yo-opt${i === sel ? ' is-sel' : ''}"${attrs}>
          <span class="yo-opt-txt"><span class="yo-opt-t">${o.t}</span><span class="yo-opt-s">${o.s}</span></span>
          <span class="yo-ring"><span class="yo-dot"></span></span>
        </${tag}>`;
    };
    return `
      <section class="yo-sec">
        ${label(title)}
        <div class="yo-radios" role="radiogroup" aria-label="${title}" data-radio="${key}" style="--sel:${sel};--n:${opts.length}">
          ${opts.map((o, i) => row(o, i, false)).join('')}
          <div class="yo-ink" aria-hidden="true">${opts.map((o, i) => row(o, i, true)).join('')}</div>
        </div>
      </section>`;
  }

  function wireRadio(view, onChange) {
    view.querySelectorAll('.yo-radios').forEach((group) => {
      group.addEventListener('click', (e) => {
        const btn = e.target.closest('.yo-opt[data-i]');
        if (!btn) return;
        const i = +btn.dataset.i;
        if (+group.style.getPropertyValue('--sel') === i) return;
        group.style.setProperty('--sel', i);
        group.querySelectorAll(':scope > .yo-opt').forEach((b, k) => {
          b.setAttribute('aria-checked', String(k === i));
          b.classList.toggle('is-sel', k === i);
        });
        group.querySelectorAll('.yo-ink .yo-opt').forEach((b, k) => b.classList.toggle('is-sel', k === i));
        onChange && onChange(i, group.dataset.radio);
      });
    });
  }

  // Switch (component Switch 131:2202, On / Off)
  const sw = (key, on) =>
    `<span class="yo-switch" role="switch" aria-checked="${on}" data-switch="${key}"><span class="yo-knob"></span></span>`;

  // White card list with dividers (data sources / privacy)
  function infoList(items) {
    return `<div class="yo-card yo-info">${items
      .map((it) => `<div class="yo-info-item"><h4 class="yo-info-t">${it.t}</h4><p class="yo-info-p" style="width:${it.w}px">${it.p}</p></div>`)
      .join('<div class="yo-sep"></div>')}</div>`;
  }

  // Intro card (big pastel card at the top of the settings pages)
  const intro = (bg, title, tw, body, bw) => `
    <div class="yo-intro" style="background:${bg}">
      <p class="yo-intro-t" style="width:${tw}px">${title}</p>
      <p class="yo-intro-p" style="width:${bw}px">${body}</p>
    </div>`;

  /* =========================================================
     1. You (root) 17:708
     ========================================================= */
  const ROWS = [
    { sec: 'SAVED CONTENT', rows: [
      { id: 'saved-insights', bg: '#fef3c6', icon: 'ic-bookmark-amber.svg', t: 'Saved insights', s: '8 items' },
      { id: 'your-notes', bg: '#dbeafe', icon: 'ic-notes-blue.svg', t: 'Your notes', s: '12 entries' },
    ] },
    { sec: 'SETTINGS', rows: [
      { id: 'notifications', bg: '#f3e8ff', icon: 'ic-bell-purple.svg', t: 'Notifications', s: 'How often to notify you' },
      { id: 'insight-preferences', bg: '#d0fae5', icon: 'ic-gear-green.svg', t: 'Insight preferences', s: 'Tone and frequency' },
    ] },
    { sec: 'DATA &amp; PRIVACY', rows: [
      { id: 'data-sources', bg: '#dff2fe', icon: 'ic-database-sky.svg', t: 'Data sources', s: 'Where information comes from' },
      { id: 'privacy', bg: '#ffe4e6', icon: 'ic-help-rose.svg', t: 'Privacy', s: 'How your data is used' },
    ] },
  ];

  App.register('you', {
    tab: 'you',
    root: true,
    title: 'You',
    bg: '#fafafa',
    className: 'yo-view yo-root',
    render: () => page(141, `
      <header class="yo-head yo-head--root">
        <h1 class="yo-h1">You</h1>
        <p class="yo-sub">How this app works for you</p>
      </header>
      <div class="yo-body">
        ${ROWS.map((g) => `
          <section class="yo-sec">
            ${label(g.sec)}
            <div class="yo-stack">
              ${g.rows.map((r) => `
                <button class="yo-row tappable" type="button" data-push="${r.id}">
                  <span class="yo-tile" style="background:${r.bg}"><img src="${A}${r.icon}" alt="" /></span>
                  <span class="yo-row-txt"><span class="yo-row-t">${r.t}</span><span class="yo-row-s">${r.s}</span></span>
                  <img class="yo-chev" src="${A}chevron-right.svg" alt="" />
                </button>`).join('')}
            </div>
          </section>`).join('')}
        <button class="yo-signout tappable" type="button">
          <img src="${A}ic-signout.svg" alt="" />
          <span>Sign out</span>
        </button>
      </div>`),
  });

  /* =========================================================
     2. Saved insights 21:5209
     ========================================================= */
  const INSIGHTS = [
    { bg: '#ffccd3', chip: '#ff637e', tag: 'Pattern', w: 242, cat: 'Heating', date: 'Jan 12, 2025',
      text: 'Your heating patterns follow the rhythm of winter mornings,<br>more active when temperatures drop, especially between 6-8am.' },
    { bg: '#ffd6a8', chip: '#ff8904', tag: 'Activity', w: 297, cat: 'Cooking', date: 'Jan 10, 2025',
      text: 'Evening cooking peaks around 7pm, slightly later than your usual 6pm routine. Life shifted a bit this week.' },
    { bg: '#bedbff', chip: '#51a2ff', tag: 'Activity', w: 243, cat: 'Devices', date: 'Jan 8, 2025',
      text: 'Higher daytime device usage suggests more time working from home. Your space adapted to support you.' },
    { bg: '#a2f4fd', chip: '#00d3f3', tag: 'Pattern', w: 224, cat: 'Laundry', date: 'Jan 7, 2025',
      text: 'Wednesday saw concentrated laundry activity, typical for your routine. Consistency in how you organize your week.' },
    { bg: '#fff085', chip: '#fdc700', tag: 'Activity', w: 250, cat: 'Lighting', date: 'Jan 5, 2025',
      text: 'Lighting creates a gentle baseline throughout the day. Steady and undemanding, just there when you need it.' },
    { bg: '#e9d4ff', chip: '#c27aff', tag: 'Pattern', w: 266, cat: 'Weekly patterns', date: 'Jan 3, 2025',
      text: 'Your weekday energy reflects a working rhythm, active during<br>office hours, quieter in the evenings.' },
    { bg: '#c6d2ff', chip: '#7c86ff', tag: 'Pattern', w: 236, cat: 'Weekend patterns', date: 'Jan 1, 2025',
      text: 'Weekend energy looks different: later mornings, more spread-out activity, time unfolding at its own pace.' },
    { bg: '#96f7e4', chip: '#00d5be', tag: 'Context', w: 250, cat: 'Weather context', date: 'Dec 28, 2024',
      text: "Cold weather means heating takes up more of your energy footprint. It's about staying comfortable, not being wasteful." },
  ];

  const foot = (cat, date, muted) => `
    <div class="yo-foot">
      <span class="yo-foot-cat${muted ? ' is-muted' : ''}">${cat}</span>
      <span class="yo-foot-date">${date}</span>
    </div>`;

  App.register('saved-insights', {
    tab: 'you',
    via: 'push',
    title: 'Saved insights',
    bg: '#fafafa',
    className: 'yo-view yo-push yo-saved',
    render: () => page(129, `
      ${pushHead('Saved insights', 'Observations worth remembering', { tall: true })}
      <div class="yo-body yo-body--list">
        ${INSIGHTS.map((c) => `
          <article class="yo-ins" style="background:${c.bg}">
            <span class="yo-chip" style="background:${c.chip}">${c.tag}</span>
            <p class="yo-ins-p" style="width:${c.w}px">${c.text}</p>
            ${foot(c.cat, c.date)}
          </article>`).join('')}
      </div>`),
  });

  /* =========================================================
     3. Your notes 21:5346
     ========================================================= */
  const NOTES = [
    { bg: '#bedbff', w: 226, cat: 'Devices', date: 'Jan 12, 2025',
      text: "Noticed I've been working from home more this week. Makes sense that device energy is higher." },
    { bg: '#ffccd3', w: 226, cat: 'Heating', date: 'Jan 11, 2025',
      text: 'The heating pattern really does match when I wake up. Never thought about it that way before.' },
    { bg: '#ffd6a8', w: 210, cat: 'Cooking', date: 'Jan 10, 2025',
      text: "Started batch cooking on Sundays. Wonder if I'll see a shift in the cooking patterns next week." },
    { bg: '#e9d4ff', w: 224, cat: 'Personal note', muted: true, date: 'Jan 9, 2025',
      text: 'Interesting to see how different weekends look from weekdays. Less structured but not necessarily less energy.' },
    { bg: '#a2f4fd', w: 297, cat: 'Laundry', date: 'Jan 8, 2025',
      text: 'The laundry spike on Wednesday is so consistent. I like having a routine that works.' },
    { bg: '#96f7e4', w: 247, cat: 'Personal note', muted: true, date: 'Jan 7, 2025',
      text: "Weather has been colder. The app isn't judging the heating increase, just showing it. That feels right." },
    { bg: '#fff085', w: 224, cat: 'Lighting', date: 'Jan 5, 2025',
      text: "Lights really don't use that much. Good to know that leaving one on isn't a big deal." },
    { bg: '#c6d2ff', w: 250, cat: 'Personal note', muted: true, date: 'Jan 3, 2025',
      text: "This app feels like looking in a mirror, showing me patterns I was already living but couldn't quite see." },
    { bg: '#ffccd3', w: 226, cat: 'Personal note', muted: true, date: 'Jan 1, 2025',
      text: 'Thinking about getting a more efficient heater, but maybe later. For now, understanding is enough.' },
    { bg: '#b9f8cf', w: 275, cat: 'Personal note', muted: true, date: 'Dec 30, 2024',
      text: 'Nice to have a place to write these thoughts down. Makes the observations feel more real.' },
    { bg: '#ffd6a8', w: 209, cat: 'Cooking', date: 'Dec 28, 2024',
      text: "Friday's cooking energy was high, had friends over for dinner. Energy used for connection." },
    { bg: '#e9d4ff', w: 269, cat: 'Personal note', muted: true, date: 'Dec 25, 2024',
      text: "The app said my energy went toward everyday living. That's exactly what it is. Nothing to fix." },
  ];

  App.register('your-notes', {
    tab: 'you',
    via: 'push',
    title: 'Your notes',
    bg: '#fafafa',
    className: 'yo-view yo-push yo-notes',
    render: () => page(122.5, `
      ${pushHead('Your notes', 'Thoughts and reflections along the way', { tall: true })}
      <div class="yo-body yo-body--list">
        ${NOTES.map((n) => `
          <article class="yo-note" style="background:${n.bg}">
            <p class="yo-ins-p" style="width:${n.w}px">${n.text}</p>
            ${foot(n.cat, n.date, n.muted)}
          </article>`).join('')}
      </div>`),
  });

  /* =========================================================
     4. Notifications 21:5491
     ========================================================= */
  const FREQ = [
    { t: 'Never', s: 'I’ll check the app when I want to' },
    { t: 'Weekly summary', s: 'A gentle recap every Sunday evening' },
    { t: 'Daily insight', s: 'One observation each evening' },
  ];
  const TOPICS = [
    { key: 'patterns', t: 'New patterns noticed', s: 'When we spot emerging patterns in your energy use', w: 230 },
    { key: 'unusual', t: 'Unusual observations', s: 'When something different happens worth knowing about', w: 227 },
    { key: 'monthly', t: 'Monthly reflections', s: "A longer look at the month's energy story", w: 231 },
  ];

  App.register('notifications', {
    tab: 'you',
    via: 'push',
    title: 'Notifications',
    bg: '#fafafa',
    className: 'yo-view yo-push yo-notif',
    render: () => page(126.3, `
      ${pushHead('Notifications', 'How often to notify you', { ink: true })}
      <div class="yo-body">
        ${intro('#e9d4ff', "We only notify when there's something worth noticing", 267,
          'No alerts, no urgency. Just gentle observations when patterns shift or something interesting appears in your energy use.', 273)}
        ${radioGroup('freq', 'NOTIFICATION FREQUENCY', FREQ, state.freq)}
        <section class="yo-sec">
          ${label('WHAT TO NOTIFY ABOUT')}
          <div class="yo-stack">
            ${TOPICS.map((t) => `
              <div class="yo-tog" data-toggle="${t.key}">
                <span class="yo-tog-txt">
                  <span class="yo-row-t">${t.t}</span>
                  <span class="yo-tog-s" style="width:${t.w}px">${t.s}</span>
                </span>
                ${sw(t.key, state.notify[t.key])}
              </div>`).join('')}
          </div>
        </section>
      </div>`),
    init: (view) => {
      wireRadio(view, (i) => { state.freq = i; });
      view.querySelectorAll('.yo-tog').forEach((row) => {
        row.addEventListener('click', () => {
          const key = row.dataset.toggle;
          const on = !state.notify[key];
          state.notify[key] = on;
          row.querySelector('.yo-switch').setAttribute('aria-checked', String(on));
        });
      });
    },
  });

  /* =========================================================
     5. Insight preferences 21:5595
     ========================================================= */
  const LEVELS = [
    { t: 'Minimal', s: 'Just the main observation, nothing extra' },
    { t: 'Balanced', s: 'Main point plus some helpful context' },
    { t: 'Detailed', s: 'More explanation and connections' },
  ];
  /* The design shows only the Minimal example. Balanced and Detailed extend
     the same observation (same facts, same tone) so the level reads at a glance. */
  const EX_BASE = 'Heating ran longer between 6-9am, about 40% more than yesterday. The colder outdoor temperature meant your system needed more time to warm up.';
  const EX_CTX = ' On cold mornings like this, a longer warm-up is simply how your home keeps you comfortable.';
  const EX_LINK = ' It also lines up with when you usually wake up, so the extra energy went toward a warm start to your day.';
  const EXAMPLES = [EX_BASE, EX_BASE + EX_CTX, EX_BASE + EX_CTX + EX_LINK];

  function swapExample(card, text) {
    const body = card.querySelector('.yo-ex-p:not(.yo-ex-ghost)');
    if (!body || body.textContent === text) return;
    card.getAnimations().forEach((a) => a.cancel());
    card.querySelectorAll('.yo-ex-ghost').forEach((g) => g.remove());
    const k = (card.getBoundingClientRect().width / card.offsetWidth) || 1;
    const h0 = card.getBoundingClientRect().height / k;
    const ghost = body.cloneNode(true);
    ghost.classList.add('yo-ex-ghost');
    ghost.style.top = body.offsetTop + 'px';
    card.appendChild(ghost);
    body.textContent = text;
    const h1 = card.getBoundingClientRect().height / k;
    card.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 320, easing: EASE_OUT });
    // overlapping fades keep the shared opening sentences steady while the rest crossfades
    const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    fade.finished.then(() => ghost.remove()).catch(() => ghost.remove());
    body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }

  App.register('insight-preferences', {
    tab: 'you',
    via: 'push',
    title: 'Insight preferences',
    bg: '#fafafa',
    className: 'yo-view yo-push yo-prefs',
    render: () => page(88, `
      ${pushHead('Insight preferences', 'Tone and frequency', { ink: true })}
      <div class="yo-body">
        ${intro('#a4f4cf', 'Insights that match how you think', 262,
          'Some people prefer just the essentials. Others want more context and connections. Tell us what works for you.', 276)}
        ${radioGroup('detail', 'LEVEL OF DETAIL', LEVELS, state.detail)}
        <section class="yo-sec">
          ${label('EXAMPLE INSIGHT')}
          <div class="yo-ex">
            <p class="yo-ex-k">THIS MORNING</p>
            <p class="yo-ex-h">Your apartment used more energy than usual</p>
            <p class="yo-ex-p">${EXAMPLES[state.detail]}</p>
          </div>
        </section>
      </div>`),
    init: (view) => {
      const card = view.querySelector('.yo-ex');
      wireRadio(view, (i) => { state.detail = i; swapExample(card, EXAMPLES[i]); });
    },
  });

  /* =========================================================
     6. Data sources 21:5709
     ========================================================= */
  App.register('data-sources', {
    tab: 'you',
    via: 'push',
    title: 'Data sources',
    bg: '#fafafa',
    className: 'yo-view yo-push yo-data',
    render: () => page(161, `
      ${pushHead('Data sources', 'Where information comes from', { ink: true })}
      <div class="yo-body">
        ${intro('#b8e6fe', 'Your energy data comes from your smart meter', 292,
          "We connect to your energy provider's system to read your meter data. Everything you see in this app is based on your actual energy use, updated throughout the day.", 281)}
        <section class="yo-sec">
          ${label('CONNECTED SOURCES')}
          <div class="yo-card yo-dev">
            <span class="yo-tile" style="background:#dff2fe"><img src="${A}ic-bolt-sky.svg" alt="" /></span>
            <div class="yo-dev-main">
              <div class="yo-dev-top">
                <p class="yo-dev-name">Name of the monitoring dev.</p>
                <span class="yo-ok"><img src="${A}ic-check-green.svg" alt="" />Connected</span>
              </div>
              <p class="yo-dev-desc">Lorem ipsum dolor sit amet consectetur. Gravida et.</p>
              <dl class="yo-kv">
                <div><dt>Provider</dt><dd>Name</dd></div>
                <div><dt>Update frequency</dt><dd>Value</dd></div>
                <div><dt>Last updated</dt><dd>Value</dd></div>
              </dl>
            </div>
          </div>
        </section>
        <section class="yo-sec">
          ${label('WHAT WE COLLECT')}
          ${infoList([
            { t: 'Energy consumption', w: 286, p: 'How much electricity your apartment uses, measured every 30 minutes. This lets us show you patterns by time of day and day of week.' },
            { t: 'Timing information', w: 260, p: 'When energy is used, so we can identify patterns like morning peaks or weekend differences.' },
            { t: "What we don't collect", w: 284, p: "We can't see which specific devices you're using. We only see total household consumption. Your meter doesn't track individual appliances." },
          ])}
        </section>
        <section class="yo-sec">
          ${label('ADDITIONAL CONTEXT')}
          ${infoList([
            { t: 'Weather data', w: 296, p: 'We use local weather information to help explain heating patterns. This comes from public weather services and helps connect your energy use to outdoor temperatures.' },
            { t: 'Your notes', w: 298, p: 'Any notes you add about your life events (guests visiting, working from home, etc.) are stored only on your device to help you understand your own patterns.' },
          ])}
        </section>
      </div>`),
  });

  /* =========================================================
     7. Privacy 21:5834
     ========================================================= */
  const PRINCIPLES = [
    { bg: '#ffe4e6', icon: 'ic-eye-rose.svg', t: 'Complete transparency', w: 234,
      p: "We'll always be clear about what data we collect, why we need it, and how we use it. No hidden purposes, no vague language." },
    { bg: '#d0fae5', icon: 'ic-shield-green.svg', t: 'Your data serves you', w: 223,
      p: "Everything we do with your energy data is to help you understand it better. We don't use it for advertising, profiling, or selling to third parties." },
    { bg: '#dbeafe', icon: 'ic-lock-blue.svg', t: 'Secure and encrypted', w: 236,
      p: 'Your energy data is encrypted in transit and at rest. We use industry-standard security practices to protect your information.' },
  ];
  const INFO_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.25" stroke="#fff" stroke-width="1.4"/><path d="M8 7.2v3.6" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="5.1" r=".85" fill="#fff"/></svg>';

  App.register('privacy', {
    tab: 'you',
    via: 'push',
    title: 'Privacy',
    bg: '#fafafa',
    className: 'yo-view yo-push yo-privacy',
    render: () => page(137.4, `
      ${pushHead('Privacy', 'How your data is used', { ink: true })}
      <div class="yo-body">
        ${intro('#ffccd3', 'Your energy data is private and stays yours', 281,
          'We believe energy data reveals intimate details about how you live. We treat it with care, use it only to serve you, and never sell it to anyone.', 281)}
        <section class="yo-sec">
          ${label('OUR PRINCIPLES')}
          <div class="yo-stack yo-stack--12">
            ${PRINCIPLES.map((p) => `
              <div class="yo-card yo-prin">
                <span class="yo-tile" style="background:${p.bg}"><img src="${A}${p.icon}" alt="" /></span>
                <div class="yo-prin-txt">
                  <h4 class="yo-info-t">${p.t}</h4>
                  <p class="yo-info-p" style="width:${p.w}px">${p.p}</p>
                </div>
              </div>`).join('')}
          </div>
        </section>
        <section class="yo-sec">
          ${label('HOW WE USE YOUR DATA')}
          ${infoList([
            { t: 'To show you insights', w: 284, p: 'We analyze your energy patterns to create the observations and insights you see in the app. This happens on our servers, but only for your benefit.' },
            { t: 'To improve the app', w: 275, p: 'We look at aggregated, anonymized usage patterns to make the app better at recognizing meaningful patterns. Your individual data is never shared.' },
            { t: "What we don't do", w: 300, p: "We don't sell your data. We don't share it with advertisers. We don't use it to target you with products. We don't share it with your energy provider beyond what's needed to access your meter." },
          ])}
        </section>
        <section class="yo-sec">
          ${label('AI &amp; PATTERN RECOGNITION')}
          <div class="yo-card yo-ai">
            <p class="yo-info-p" style="width:300px">The insights you see are generated using AI<br>that analyzes your energy patterns. This<br>processing happens securely on our servers.<br>The AI learns from aggregated patterns<br>across many homes (without identifying<br>you) to get better at spotting meaningful<br>observations.</p>
            <p class="yo-info-p" style="width:296px">When you use the "Ask AI" feature, your questions and our responses are stored to improve the experience, but they're tied to your account and never shared publicly.</p>
          </div>
        </section>
        <section class="yo-sec">
          ${label('YOUR CONTROL')}
          <div class="yo-stack">
            <button class="yo-ctl tappable" type="button" data-yo-act="export">
              <span class="yo-row-txt"><span class="yo-row-t">Download your data</span><span class="yo-row-s">Get a copy of everything we have</span></span>
              <span class="yo-ctl-act">Export</span>
            </button>
            <button class="yo-ctl tappable${state.paused ? ' is-paused' : ''}" type="button" data-yo-act="pause" aria-pressed="${state.paused}">
              <span class="yo-row-txt"><span class="yo-row-t">Pause data collection</span><span class="yo-row-s">Stop collecting new energy data</span></span>
              <span class="yo-ctl-act yo-swap"><span class="yo-swap-a">Pause</span><span class="yo-swap-b">Resume</span></span>
            </button>
            <button class="yo-ctl yo-ctl--danger tappable" type="button" data-yo-act="delete">
              <img class="yo-ctl-ico" src="${A}ic-trash-red.svg" alt="" />
              <span class="yo-row-txt"><span class="yo-row-t">Delete all data</span><span class="yo-row-s">Permanently remove everything</span></span>
              <span class="yo-ctl-act">Delete</span>
            </button>
          </div>
        </section>
        <section class="yo-sec">
          ${label('LEGAL DETAILS')}
          <div class="yo-card yo-legal">
            <button class="yo-legal-a" type="button">Privacy Policy →</button>
            <div class="yo-sep"></div>
            <button class="yo-legal-a" type="button">Terms of Service →</button>
            <div class="yo-sep"></div>
            <button class="yo-legal-a" type="button">Data Processing Agreement →</button>
          </div>
        </section>
      </div>`),
    init: (view, params, App) => {
      view.querySelectorAll('[data-yo-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.yoAct;
          if (act === 'export') App.toast('Preparing your data export');
          else if (act === 'delete') App.toast('Demo only: nothing was deleted', INFO_ICON);
          else if (act === 'pause') {
            state.paused = !state.paused;
            btn.classList.toggle('is-paused', state.paused);
            btn.setAttribute('aria-pressed', String(state.paused));
            App.toast(state.paused ? 'Data collection paused' : 'Data collection resumed');
          }
        });
      });
    },
  });
})();
