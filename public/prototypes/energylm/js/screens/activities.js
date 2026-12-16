/* =========================================================
   EnergyLM prototype - ACTIVITIES section (prefix ac-)
   Screens: activities         (root, Figma 21:3047)
            activity-heating   (21:3337)
            activity-cooking   (21:3507)
            activity-devices   (21:3675)
            activity-laundry   (21:3844)
            activity-lighting  (21:4013)
   All values below are copied from the Figma frames (px).
   ========================================================= */
(function () {
  'use strict';

  const A = 'assets/activities/';
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const HOURS_AMPM = ['12am', '3am', '6am', '9am', '12pm', '3pm', '6pm', '9pm'];
  const HOURS_24 = ['00', '03', '06', '09', '12', '15', '18', '21']; // Heating frame only
  const HOUR_BARS = [48, 79, 138, 155, 100, 73, 141, 115];          // same on all five frames
  const TRACK_W = 241.461;                                          // day-by-day track width

  /* card: root list card (Figma components 187:2757, 189:2907, 189:3051, 189:3227, 189:3655)
     detail: the matching detail frame. days = [label value, fill width px of a 241.461px track] */
  const ACTS = [
    {
      key: 'heating', name: 'Heating', bg: '#ffccd3', accent: '#ff637e', pct: '42%',
      card: {
        desc: 'Your heating system has\nbeen the main driver of\nenergy use this week',
        bars: [27, 34, 40, 34, 26, 40, 26], lift: 0,
      },
      detail: {
        desc: 'Your heating system has\nbeen the main driver of\nenergy use this week',
        obs: 'More active in early mornings when\ntemperatures drop. This is typical for\nwinter patterns.',
        days: [['45%', 208.953], ['48%', 222.885], ['52%', 241.461], ['47%', 218.241], ['43%', 199.665], ['40%', 185.732], ['44%', 204.309]],
        hours: HOURS_24, frameH: 1786,
      },
    },
    {
      key: 'cooking', name: 'Cooking', bg: '#ffd6a8', accent: '#ff8904', pct: '18%',
      card: {
        desc: 'Oven and stovetop usage\nhas been concentrated in the\nevenings',
        bars: [43, 34, 26, 26, 43, 21, 32], lift: 0,
      },
      detail: {
        desc: 'Oven and stovetop usage\nhas been concentrated in the\nevenings',
        obs: 'Peak usage around 7pm, slightly\nlater than your usual 6pm pattern.',
        days: [['16%', 175.602], ['19%', 208.531], ['15%', 164.628], ['20%', 219.505], ['22%', 241.461], ['21%', 230.478], ['18%', 197.558]],
        hours: HOURS_AMPM, frameH: 1779,
      },
    },
    {
      key: 'devices', name: 'Devices', bg: '#bedbff', accent: '#51a2ff', pct: '22%',
      card: {
        desc: 'Computers, monitors, and\nelectronics stayed active\nthroughout the day',
        bars: [27, 34, 40, 34, 26, 40, 26], lift: 0,
      },
      detail: {
        desc: 'Computers, monitors,\nand electronics stayed\nactive throughout the day',
        obs: 'Higher daytime usage suggests more\ntime working from home this week.',
        days: [['24%', 222.885], ['26%', 241.461], ['23%', 213.597], ['25%', 232.163], ['20%', 184.363], ['15%', 135.558], ['18%', 157.667]],
        hours: HOURS_AMPM, frameH: 1777,
      },
    },
    {
      key: 'laundry', name: 'Laundry', bg: '#a2f4fd', accent: '#00d3f3', pct: '8%',
      card: {
        desc: 'Washing machine and dryer\nactivity was concentrated\nmid-week',
        bars: [43, 34, 26, 26, 43, 21, 32], lift: 0,
      },
      detail: {
        desc: 'Washing machine and dryer\nactivity was concentrated\nmid-week',
        obs: 'Wednesday saw the highest laundry\nactivity, typical for your routine.',
        days: [['5%', 67.066], ['6%', 80.481], ['18%', 241.461], ['7%', 93.896], ['5%', 67.066], ['8%', 107.311], ['4%', 53.651]],
        hours: HOURS_AMPM, frameH: 1790,
      },
    },
    {
      key: 'lighting', name: 'Lighting', bg: '#fff085', accent: '#fdc700', pct: '10%',
      card: {
        desc: 'Lights throughout the\nhome, more active during\nevening hours',
        // Figma: the Lighting card bars sit 3.1px higher than on the other cards
        bars: [43, 34, 26, 26, 43, 21, 32], lift: 3.1,
      },
      detail: {
        desc: 'Lights throughout the\nhome, more active during\nevening hours',
        obs: 'Consistent baseline usage with peaks\nin early mornings and evenings.',
        days: [['11%', 221.334], ['10%', 201.216], ['12%', 241.461], ['9%', 181.088], ['10%', 201.216], ['11%', 221.334], ['10%', 201.216]],
        hours: HOURS_AMPM, frameH: 1748,
      },
    },
  ];

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* Multi-line copy keeps Figma's exact line breaks ("\n"), one nowrap line per span */
  const lines = (s) => s.split('\n').map((l) => `<span class="ac-ln">${esc(l)}</span>`).join('');
  const flat = (s) => s.replace(/\n/g, ' ');
  const NUMBERS = 'These patterns are estimated by analyzing\nyour total energy use and comparing it with\ntypical signatures of different appliances.\nThe exact values may vary by \u00B115-20%, but\nthe overall shape of the pattern is reliable.';

  /* Pause grow-in animations until a block scrolls into view, so bars below
     the fold still animate when the user reaches them. */
  function revealOnScroll(view) {
    const scroller = view.querySelector('.view-scroll');
    const items = Array.from(view.querySelectorAll('[data-ac-reveal]'));
    if (!('IntersectionObserver' in window)) { items.forEach((n) => n.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { root: scroller, rootMargin: '0px 0px -40px 0px', threshold: 0.15 });
    items.forEach((n) => io.observe(n));
  }

  /* ---------------- Activities root ---------------- */
  function cardHTML(a, idx) {
    const c = a.card;
    const cols = DAYS.map((d, i) => `
          <div class="ac-mini-col">
            <span class="ac-mini-bar grow-y" style="height:${c.bars[i]}px;--i:${i}"></span>
            <span class="ac-mini-lbl">${d}</span>
          </div>`).join('');
    return `
      <div class="ac-item" data-key="${a.key}" data-search="${esc((a.name + ' ' + flat(c.desc)).toLowerCase())}">
        <div class="ac-item-in">
          <article class="ac-card tappable" role="button" tabindex="0" aria-label="${esc(a.name)}, ${esc(a.pct)} this week"
                   data-expand="activity-${a.key}" data-ac-reveal style="--ac-bg:${a.bg};--ac-accent:${a.accent}">
            <div class="ac-card-top">
              <span class="ac-card-tile"><img src="${A}card-${a.key}.svg" alt="" width="24" height="24" /></span>
              <div class="ac-card-text">
                <h3 class="ac-card-title">${esc(a.name)}</h3>
                <p class="ac-card-desc">${lines(c.desc)}</p>
              </div>
              <img class="ac-card-chev" src="${A}chevron.svg" alt="" width="20" height="20" />
            </div>
            <div class="ac-mini" style="--ac-lift:${c.lift}px">${cols}
            </div>
            <div class="ac-card-foot">
              <span class="ac-card-foot-lbl">Contribution this week</span>
              <span class="ac-card-pct">${esc(a.pct)}</span>
            </div>
          </article>
        </div>
      </div>`;
  }

  function rootHTML() {
    return `
      <div class="ac-root-wrap">
        <header class="ac-head">
          <h1 class="ac-title">Activities</h1>
          <label class="ac-search">
            <img class="ac-search-ico" src="${A}search.svg" alt="" width="18" height="18" />
            <input class="ac-search-input" type="text" inputmode="search" enterkeyhint="search"
                   placeholder="Search activities..." autocomplete="off" autocorrect="off" spellcheck="false"
                   aria-label="Search activities" />
            <button class="ac-search-clear" type="button" aria-label="Clear search" tabindex="-1">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="8" fill="#a1a1a1"/>
                <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>
              </svg>
            </button>
          </label>
        </header>
        <div class="ac-list">
          ${ACTS.map(cardHTML).join('')}
          <p class="ac-empty" aria-live="polite"></p>
        </div>
      </div>`;
  }

  function initRoot(view) {
    revealOnScroll(view);

    const input = view.querySelector('.ac-search-input');
    const field = view.querySelector('.ac-search');
    const clear = view.querySelector('.ac-search-clear');
    const items = Array.from(view.querySelectorAll('.ac-item'));
    const empty = view.querySelector('.ac-empty');

    function apply() {
      const q = input.value.trim().toLowerCase();
      const words = q.split(/\s+/).filter(Boolean);
      let shown = 0;
      items.forEach((it) => {
        const hay = it.dataset.search;
        const match = words.every((w) => hay.includes(w));
        it.classList.toggle('is-hidden', !match);
        it.setAttribute('aria-hidden', match ? 'false' : 'true');
        const card = it.querySelector('.ac-card');
        card.tabIndex = match ? 0 : -1;
        if (match) shown++;
      });
      field.classList.toggle('has-value', input.value.length > 0);
      if (!shown) empty.textContent = `No activities match “${input.value.trim()}”`;
      empty.classList.toggle('is-shown', shown === 0);
    }

    input.addEventListener('input', apply);
    input.addEventListener('focus', () => field.classList.add('is-focus'));
    input.addEventListener('blur', () => field.classList.remove('is-focus'));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        input.value = ''; apply(); input.blur();
      } else if (e.key === 'Enter') {
        input.blur();
      }
    });
    // keep focus in the field while clearing
    clear.addEventListener('pointerdown', (e) => e.preventDefault());
    clear.addEventListener('click', (e) => {
      e.preventDefault();
      input.value = ''; apply(); input.focus();
    });

    // keyboard access for the cards (core handles the click)
    view.addEventListener('keydown', (e) => {
      const card = e.target.closest && e.target.closest('.ac-card');
      if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); card.click(); }
    });
  }

  App.register('activities', {
    tab: 'activities', root: true, title: 'Activities', bg: '#fafafa',
    className: 'ac-view ac-root',
    render: rootHTML,
    init: initRoot,
  });

  /* ---------------- Activity details ---------------- */
  function detailHTML(a) {
    const d = a.detail;
    const days = DAYS.map((day, i) => `
            <li class="ac-d-row">
              <span class="ac-d-day">${day}</span>
              <span class="ac-d-track">
                <span class="ac-d-fill grow-x" style="width:${(d.days[i][1] / TRACK_W * 100).toFixed(3)}%;--i:${i}">
                  <span class="ac-d-val">${d.days[i][0]}</span>
                </span>
              </span>
            </li>`).join('');
    const hours = d.hours.map((h, i) => `
            <div class="ac-d-hcol">
              <span class="ac-d-hbar grow-y" style="height:${HOUR_BARS[i]}px;--i:${i}"></span>
              <span class="ac-d-hlbl">${h}</span>
            </div>`).join('');
    return `
      <div class="ac-d" style="--ac-accent:${a.accent};min-height:${d.frameH}px">
        <div class="ac-d-top">
          <button class="ac-d-close tappable" type="button" data-back aria-label="Close">
            <img src="${A}close.svg" alt="" width="20" height="20" />
          </button>
          <span class="ac-d-pill">${esc(a.pct)} this week</span>
        </div>
        <div class="ac-d-body">
          <section class="ac-d-hero">
            <span class="ac-d-tile"><img src="${A}detail-${a.key}.svg" alt="" width="32" height="32" /></span>
            <div class="ac-d-hero-text">
              <h1 class="ac-d-title">${esc(a.name)}</h1>
              <p class="ac-d-desc">${lines(d.desc)}</p>
            </div>
          </section>

          <section class="ac-d-obs">
            <div class="ac-d-head">
              <img src="${A}trend.svg" alt="" width="20" height="20" />
              <h3 class="ac-d-h3">Pattern observation</h3>
            </div>
            <p class="ac-d-obs-text">${lines(d.obs)}</p>
          </section>

          <section class="ac-d-card ac-d-week" data-ac-reveal>
            <h3 class="ac-d-h3">This week, day by day</h3>
            <ul class="ac-d-days">${days}
            </ul>
          </section>

          <section class="ac-d-card ac-d-when" data-ac-reveal>
            <div class="ac-d-head ac-d-head--2">
              <img src="${A}clock.svg" alt="" width="20" height="20" />
              <div>
                <h3 class="ac-d-h3">When this happens</h3>
                <p class="ac-d-sub">Typical pattern throughout the day</p>
              </div>
            </div>
            <div class="ac-d-hours">${hours}
            </div>
          </section>

          <section class="ac-d-card ac-d-numbers">
            <h3 class="ac-d-h3">Understanding the numbers</h3>
            <p class="ac-d-numbers-text">${lines(NUMBERS)}</p>
          </section>

          <div class="ac-d-actions">
            <button class="ac-d-btn ac-d-btn--dark tappable" type="button" data-overlay="add-note">Add a note about this activity</button>
            <button class="ac-d-btn ac-d-btn--soft tappable" type="button" data-go-tab="patterns">See monthly trends</button>
          </div>
        </div>
      </div>`;
  }

  ACTS.forEach((a) => {
    App.register('activity-' + a.key, {
      tab: 'activities', via: 'expand', title: a.name, bg: a.bg,
      className: 'ac-view ac-detail',
      render: () => detailHTML(a),
      init: (view) => revealOnScroll(view),
    });
  });
})();
