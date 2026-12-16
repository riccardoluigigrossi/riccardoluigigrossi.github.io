/* =========================================================
   EnergyLM prototype - PATTERNS section (prefix pt-)
   Figma: Patterns - Month 17:412 / Year 147:2254 / All time 147:3505
          Patterns - G 21:4184, V 21:4526, P 21:7393
   Screens: patterns (root, period state month | year | all),
            pattern-weeknights, pattern-mornings, pattern-heating
   Dev deep link for the period: #screen=patterns&period=year
   ========================================================= */
(function () {
  'use strict';

  const A = 'assets/patterns/';

  /* ---------------- data ---------------- */

  // Period Selection (component 196:3759): widths from Figma, gap 7.997
  const PERIODS = [
    { id: 'month', label: 'This month', w: 105.913 },
    { id: 'year', label: 'This year', w: 92.249 },
    { id: 'all', label: 'All time', w: 81.352 },
  ];
  const SEG_GAP = 7.997;

  // Only the OVERVIEW card changes between the three period frames
  const OVERVIEW = {
    month: {
      title: 'Your energy use follows a natural rhythm',
      body: 'Active mornings and evenings, quiet afternoons. Weekends look different from weekdays. It all makes sense.',
      l1: 'This week', v1: '131 kWh', l2: 'vs. last week', v2: '+5.6%',
    },
    year: {
      title: 'Your year showed typical seasonal patterns',
      body: 'Summer cooling, winter heating, and gentle rhythms in between. Each season brought its own energy story.',
      l1: 'This year', v1: '5.4 MWh', l2: 'vs last year', v2: '+12.3%',
    },
    all: {
      title: 'Energy use has evolved with your life',
      body: 'Over time, small changes in routine, seasons, and home comfort shaped how your apartment uses energy.',
      l1: 'All time', v1: '18 MWh', l2: 'Average year', v2: '6.1 MWh',
    },
  };

  // March 2025 calendar, Monday first. g = lower, y = typical, p = higher
  const DAYS = 'ygggg yy pyypypp ppyppyp ygpggpy ppp'.replace(/ /g, '');
  const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const WEEKS = [
    { l: 'Week 1', v: '118 kWh', w: 195.882 },
    { l: 'Week 2', v: '124 kWh', w: 205.841 },
    { l: 'Week 3', v: '131 kWh', w: 217.465 },
    { l: 'Week 4', v: '128 kWh', w: 212.476 },
  ];
  const INSIGHT = 'The consistency in your patterns suggests stable routines. The peaks align with typical daily activities,<br>waking up, cooking, and winding down. When you see variations, they usually correspond to changes in weather, schedule, or household activity.';

  const PATTERNS = [
    {
      key: 'weeknights', id: 'pattern-weeknights', mod: 'g',
      page: '#a4f4cf', sat: '#00d492',
      cap: 'THIS WEEK',
      title: 'Weeknights used less energy than weekends',
      body: 'Monday through Thursday showed lower energy use, especially during daytime hours when you were away.',
      cardTitleW: 268, cardBodyW: 261, leadW: 327,
      cardStats: [['Weekday avg', '11.2 kWh'], ['Weekend avg', '15.8 kWh'], ['Difference', '+41%']],
      keys: [{ v: '11.2 kWh', l: 'Weekday avg', wrap: 62 }, { v: '15.8 kWh', l: 'Weekend avg', wrap: 69 }, { v: '+41%', l: 'Difference' }],
      keysH: 167.942,
    },
    {
      key: 'mornings', id: 'pattern-mornings', mod: 'v',
      page: '#ddd6ff', sat: '#a684ff',
      cap: 'THIS MONTH',
      title: 'Weekday mornings showed consistent patterns',
      body: 'Monday through Friday, your apartment used energy in similar ways: peak at 7am, quiet midday, then another peak around 6pm.',
      cardTitleW: 273, cardBodyW: 255, leadW: 331,
      cardStats: [['Morning peak', '6-8am'], ['Evening peak', '6-9pm'], ['Consistency', '87%']],
      keys: [{ v: '6-8am', l: 'Morning peak' }, { v: '6-9pm', l: 'Evening peak' }, { v: '87%', l: 'Consistency' }],
      keysH: 135.95,
    },
    {
      key: 'heating', id: 'pattern-heating', mod: 'p',
      page: '#f6cfff', sat: '#ed6aff',
      cap: 'THIS MONTH',
      title: 'Heating ramped up during cold snaps',
      body: 'When outdoor temperatures dropped below freezing, your heating system worked harder to maintain comfort.',
      cardTitleW: 268, cardBodyW: 261, leadW: 326,
      cardStats: [['Cold days', '8 of 30'], ['Avg heating', '18.2 kWh/day'], ['vs mild days', '+120%']],
      keys: [{ v: '21 of 30', l: 'Below-zero days' }, { v: '18.2', l: 'kWh/day' }, { v: '+120%', l: 'vs mild days' }],
      keysH: 144,
    },
  ];

  // Bookmark state survives closing and reopening a detail during the session
  const saved = {};

  /* ---------------- root: Patterns ---------------- */

  // Stacked layers (one per period) so swapped copy can crossfade in place
  function layers(tag, cls, field) {
    return `<${tag} class="pt-x ${cls}">` + PERIODS.map((p) =>
      `<span class="pt-x-l${p.id === 'month' ? ' is-on' : ''}" data-p="${p.id}"${p.id === 'month' ? '' : ' aria-hidden="true"'}>${OVERVIEW[p.id][field]}</span>`
    ).join('') + `</${tag}>`;
  }

  function renderRoot() {
    const seg = PERIODS.map((p) =>
      `<button class="pt-seg-btn${p.id === 'month' ? ' is-on' : ''}" data-period="${p.id}" role="tab" aria-selected="${p.id === 'month'}" style="width:${p.w}px"><span>${p.label}</span></button>`
    ).join('');

    const days = DAYS.split('').map((c, i) => `<span class="pt-day pt-day--${c}">${i + 1}</span>`).join('');

    const cards = PATTERNS.map((p) => `
      <article class="pt-card pt-card--${p.mod} tappable" data-expand="${p.id}" style="background:${p.page}">
        <div class="pt-card-top">
          <div class="pt-card-text">
            <p class="pt-cap">${p.cap}</p>
            <h4 class="pt-card-title" style="width:${p.cardTitleW}px">${p.title}</h4>
            <p class="pt-card-body" style="width:${p.cardBodyW}px">${p.body}</p>
          </div>
          <img class="pt-card-ico" src="${A}trend-up.svg" alt="" />
        </div>
        <div class="pt-card-stats">
          ${p.cardStats.map(([l, v]) => `<div class="pt-card-stat"><span>${l}</span><b>${v}</b></div>`).join('')}
        </div>
      </article>`).join('');

    return `
      <header class="pt-head">
        <h1 class="pt-h1">Patterns</h1>
        <div class="pt-seg" role="tablist" aria-label="Period">
          <span class="pt-seg-pill" aria-hidden="true"></span>
          ${seg}
        </div>
      </header>

      <div class="pt-body">
        <section class="pt-ov">
          <p class="pt-cap">OVERVIEW</p>
          ${layers('h2', 'pt-ov-title', 'title')}
          ${layers('p', 'pt-ov-text', 'body')}
          <div class="pt-ov-stats">
            <div class="pt-tile" style="width:134.725px">${layers('p', 'pt-tile-lbl', 'l1')}${layers('p', 'pt-tile-val', 'v1')}</div>
            <div class="pt-tile" style="width:134.734px">${layers('p', 'pt-tile-lbl', 'l2')}${layers('p', 'pt-tile-val', 'v2')}</div>
          </div>
        </section>

        <section class="pt-cal">
          <div class="pt-cal-head">
            <h3 class="pt-cal-title">March 2025</h3>
            <button class="pt-cal-btn" aria-label="Calendar"><img src="${A}calendar.svg" alt="" /></button>
          </div>
          <div class="pt-cal-grid">
            ${DOW.map((d) => `<span class="pt-dow">${d}</span>`).join('')}
            ${days}
          </div>
          <div class="pt-legend">
            <span class="pt-leg"><i class="pt-day--g"></i>Lower use</span>
            <span class="pt-leg"><i class="pt-day--y"></i>Typical</span>
            <span class="pt-leg"><i class="pt-day--p"></i>Higher use</span>
          </div>
        </section>

        <section class="pt-recent">
          <h3 class="pt-recent-h">Recent patterns</h3>
          <div class="pt-cards">${cards}</div>
        </section>

        <button class="pt-note tappable" data-overlay="add-note">
          <img src="${A}plus.svg" alt="" />
          <span>Add a note about this week</span>
        </button>
      </div>`;
  }

  function setPeriod(view, period, animate) {
    const seg = view.querySelector('.pt-seg');
    const pill = seg.querySelector('.pt-seg-pill');
    const idx = Math.max(0, PERIODS.findIndex((p) => p.id === period));
    const x = PERIODS.slice(0, idx).reduce((s, p) => s + p.w + SEG_GAP, 0);
    if (!animate) pill.style.transition = 'none';
    pill.style.width = PERIODS[idx].w + 'px';
    pill.style.transform = `translateX(${x}px)`;
    if (!animate) { void pill.offsetWidth; pill.style.transition = ''; }

    seg.querySelectorAll('.pt-seg-btn').forEach((b) => {
      const on = b.dataset.period === period;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });

    view.classList.toggle('pt-no-anim', !animate);
    view.querySelectorAll('.pt-x-l').forEach((l) => {
      const on = l.dataset.p === period;
      l.classList.toggle('is-on', on);
      if (on) l.removeAttribute('aria-hidden'); else l.setAttribute('aria-hidden', 'true');
    });
    if (!animate) { void view.offsetWidth; view.classList.remove('pt-no-anim'); }
    view.dataset.period = period;
  }

  function initRoot(view) {
    let period = 'month';
    try {
      const h = new URLSearchParams(location.hash.replace(/^#/, '')).get('period');
      if (h && PERIODS.some((p) => p.id === h)) period = h;
    } catch (e) { /* ignore */ }
    setPeriod(view, period, false);

    view.querySelector('.pt-seg').addEventListener('click', (e) => {
      const b = e.target.closest('.pt-seg-btn');
      if (!b || b.dataset.period === view.dataset.period) return;
      setPeriod(view, b.dataset.period, true);
    });
  }

  App.register('patterns', {
    tab: 'patterns', root: true, title: 'Patterns', bg: '#fafafa',
    className: 'pt-view pt-root',
    render: renderRoot,
    init: initRoot,
  });

  /* ---------------- details: Patterns - G / V / P ---------------- */

  function renderDetail(p) {
    const share = `data-overlay="share" data-params='{"variant":"${p.key}"}'`;
    return `
      <div class="pt-d-top">
        <button class="pt-rbtn tappable" data-back aria-label="Close"><img src="${A}close.svg" alt="" /></button>
        <div class="pt-d-acts">
          <button class="pt-rbtn tappable" ${share} aria-label="Share"><img src="${A}share.svg" alt="" /></button>
          <button class="pt-rbtn pt-save" aria-pressed="false" aria-label="Save">
            <img class="pt-save-off" src="${A}bookmark.svg" alt="" />
            <img class="pt-save-on" src="${A}bookmark-filled.svg" alt="" />
          </button>
        </div>
      </div>

      <div class="pt-d-main">
        <section class="pt-d-intro">
          <p class="pt-cap">${p.cap}</p>
          <h1 class="pt-d-title">${p.title}</h1>
          <p class="pt-d-lead" style="width:${p.leadW}px">${p.body}</p>
        </section>

        <section class="pt-d-card" style="height:${p.keysH}px">
          <h3 class="pt-d-h3">Key numbers</h3>
          <div class="pt-keys">
            ${p.keys.map((k) => `<div class="pt-key"><b${k.wrap ? ` class="is-wrap" style="width:${k.wrap}px"` : ''}>${k.v}</b><span>${k.l}</span></div>`).join('')}
          </div>
        </section>

        <section class="pt-d-card">
          <h3 class="pt-d-h3">Weekly comparison</h3>
          <div class="pt-weeks">
            ${WEEKS.map((w, i) => `
              <div class="pt-wk">
                <span class="pt-wk-lbl">${w.l}</span>
                <div class="pt-wk-track"><div class="pt-wk-fill grow-x" style="width:${w.w}px;--i:${i + 2}"><span>${w.v}</span></div></div>
              </div>`).join('')}
          </div>
        </section>

        <section class="pt-d-card pt-d-card--sat">
          <h3 class="pt-d-h3">What this tells us</h3>
          <p class="pt-d-insight">${INSIGHT}</p>
        </section>

        <section class="pt-d-card">
          <h3 class="pt-d-h3">Your notes from this period</h3>
          <div class="pt-d-notebox">
            <p class="pt-d-date">January 8</p>
            <p class="pt-d-quote">"Worked from home Tuesday and Thursday"</p>
          </div>
        </section>

        <div class="pt-d-btns">
          <button class="pt-d-btn pt-d-btn--export tappable" ${share}>Export this data</button>
          <button class="pt-d-btn pt-d-btn--soft tappable" data-go-tab="activities">See activities</button>
        </div>
      </div>`;
  }

  function initDetail(p) {
    return (view, params, App) => {
      const btn = view.querySelector('.pt-save');
      const paint = () => {
        btn.classList.toggle('is-saved', !!saved[p.key]);
        btn.setAttribute('aria-pressed', String(!!saved[p.key]));
        btn.setAttribute('aria-label', saved[p.key] ? 'Remove from saved' : 'Save');
      };
      paint();
      btn.addEventListener('click', () => {
        saved[p.key] = !saved[p.key];
        paint();
        btn.animate([
          { transform: 'scale(1)' },
          { transform: 'scale(0.86)', offset: 0.3 },
          { transform: 'scale(1.08)', offset: 0.68 },
          { transform: 'scale(1)' },
        ], { duration: 340, easing: 'ease-out' });
        App.toast(saved[p.key] ? 'Saved to insights' : 'Removed from saved');
      });
    };
  }

  PATTERNS.forEach((p) => {
    App.register(p.id, {
      tab: 'patterns', via: 'expand',
      title: p.title,
      bg: p.page,
      className: `pt-view pt-detail pt-detail--${p.mod}`,
      render: () => renderDetail(p),
      init: initDetail(p),
    });
  });
})();
