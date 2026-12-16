/* =========================================================
   EnergyLM prototype - TODAY section (prefix td-)
   Screens: today (root, Figma 17:3)
            obs-now      (Recent Observations - Y, 17:2059)
            obs-heating  (Recent Observations - R, 17:1744)
            obs-mornings (Recent Observations - B, 17:2206)
   ========================================================= */
(function () {
  'use strict';

  const ICONS = 'assets/icons/';
  const ASSETS = 'assets/today/';

  /* Bookmark state per observation (kept for the session, so reopening a
     detail shows the state the user left it in). */
  const saved = new Set();

  /* ---------------- Today root ---------------- */
  const CARDS = [
    {
      expand: 'obs-now', tone: 'yellow', label: 'RIGHT NOW',
      title: 'Your apartment is using less power than usual',
      body: 'Most of your devices are in standby mode. Just the fridge and a few background systems are running.',
    },
    {
      expand: 'obs-heating', tone: 'pink', label: 'LAST 30 DAYS',
      title: 'Heating has shaped your energy use lately',
      body: 'On colder days, your heating system ran more frequently, especially in early mornings and evenings.',
    },
    {
      expand: 'obs-mornings', tone: 'blue', label: 'THIS WEEK',
      title: 'Mornings used the most energy',
      body: "Between 6am and 9am, your apartment used about 18 kilowatt-hours. That's when heating and device all run together.",
    },
  ];

  function renderRoot() {
    const cards = CARDS.map((c) => `
      <article class="td-obs td-obs--${c.tone} tappable" data-expand="${c.expand}" role="button" tabindex="0">
        <p class="td-caps">${c.label}</p>
        <h4 class="td-obs-title">${c.title}</h4>
        <p class="td-obs-body">${c.body}</p>
        <span class="td-obs-more">Learn more<img src="${ICONS}chevron-right-sm.svg" alt="" width="15.991" height="15.991"></span>
      </article>`).join('');

    return `
      <header class="td-head">
        <div class="td-head-text">
          <h1 class="td-title">Today</h1>
          <p class="td-date">Sunday, January 11</p>
        </div>
        <button class="td-ask tappable" type="button" data-overlay="ask-ai">Ask AI</button>
      </header>

      <div class="td-col">
        <section class="td-status">
          <p class="td-caps">STATUS</p>
          <h2 class="td-status-title">A quiet Sunday afternoon</h2>
          <p class="td-status-body">Your apartment is using minimal power right now. Just the essentials running in the background.</p>
          <button class="td-more tappable" type="button" data-overlay="ask-ai" data-params='{"prompt":"Tell me more about today"}'>Tell me more</button>
        </section>

        <div class="td-stats">
          <div class="td-stat">
            <p class="td-stat-k">Used today</p>
            <p class="td-stat-v">8.2 kWh</p>
            <p class="td-stat-k">Below average</p>
          </div>
          <div class="td-stat">
            <p class="td-stat-k">Right now</p>
            <p class="td-stat-v">0.4 kW</p>
            <p class="td-stat-k">Standby mode</p>
          </div>
        </div>

        <div class="td-sec-head">
          <h3 class="td-sec-title">Recent observations</h3>
          <button class="td-seeall press" type="button" data-go-tab="patterns">See all</button>
        </div>

        <div class="td-obs-list">${cards}</div>

        <button class="td-note tappable" type="button" data-overlay="add-note">
          <img src="${ICONS}plus.svg" alt="" width="19.993" height="19.993">
          <span>Add a note about today</span>
        </button>
      </div>`;
  }

  App.register('today', {
    tab: 'today',
    root: true,
    title: 'Today',
    bg: '#fafafa',
    className: 'td-view td-root',
    render: renderRoot,
    init: (view) => {
      // keyboard access for the observation cards (they are role="button")
      view.addEventListener('keydown', (e) => {
        const card = e.target.closest && e.target.closest('.td-obs');
        if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); card.click(); }
      });
    },
  });

  /* ---------------- Charts ---------------- */

  /* obs-now: stacked vertical bars (Figma draws three overlapping pills per hour:
     Other on the bottom layer, Devices above it, Heating on top). Values are
     [otherTop, otherH, devicesTop, devicesH, heatingTop, heatingH] in the
     191.995px chart area; every bar ends on the 172.33px baseline. */
  const STACK_BASE = 172.33;
  const STACK = [
    ['09', 12.01, [40.33, 52, 70.33, 52, 98.33, 74]],
    ['10', 50.01, [31.33, 50, 62.33, 49, 81.33, 91]],
    ['11', 87.01, [40.33, 54, 70.33, 54, 98.33, 74]],
    ['12', 125.01, [28.33, 53, 58.33, 53, 76.33, 96]],
    ['13', 163.01, [38.33, 43, 69.33, 42, 95.33, 77]],
    ['14', 200.01, [28.33, 53, 58.33, 53, 76.33, 96]],
    ['15', 238.01, [20.33, 61, 50.33, 61, 61.33, 111]],
    ['16', 276.01, [28.33, 53, 58.33, 53, 76.33, 96]],
  ];
  const STACK_LABEL_X = [0, 37.68, 75.36, 113.04, 150.72, 188.39, 226.07, 263.75];

  function chartStacked() {
    const seg = (cls, top, h) => `<span class="td-seg ${cls}" style="bottom:${(STACK_BASE - top - h).toFixed(2)}px;height:${h}px"></span>`;
    const bars = STACK.map(([, x, v], i) => {
      const [oT, oH, dT, dH, hT, hH] = v;
      return `<div class="td-stack grow-y" style="--i:${i};left:${x}px;bottom:${(191.995 - STACK_BASE).toFixed(3)}px;height:${(STACK_BASE - oT).toFixed(2)}px">
          ${seg('td-seg--other', oT, oH)}${seg('td-seg--devices', dT, dH)}${seg('td-seg--heating', hT, hH)}
        </div>`;
    }).join('');
    const labels = STACK.map(([t], i) => `<span class="td-xlab" style="left:${STACK_LABEL_X[i]}px;width:33.686px;top:177px">${t}</span>`).join('');
    return `
      <div class="td-card td-chart">
        <h3 class="td-card-h">Today</h3>
        <div class="td-legend">
          <span class="td-leg"><i style="background:#ff2056"></i>Heating</span>
          <span class="td-leg"><i style="background:#2b7fff"></i>Devices</span>
          <span class="td-leg"><i style="background:#fe9a00"></i>Other</span>
        </div>
        <div class="td-plot" role="img" aria-label="Energy use today by hour, split into heating, devices and other">${bars}${labels}</div>
      </div>`;
  }

  /* obs-heating: horizontal day bars. Heating share (px of the 209.47 track) and
     the left edge of the Other segment, which always ends at 209.02px. */
  const DAYS = [
    ['Mon', 87.968, 60.02, '42%'],
    ['Tue', 94.259, 66.02, '45%'],
    ['Wed', 100.541, 67.02, '48%'],
    ['Thu', 92.162, 49.02, '44%'],
    ['Fri', 83.784, 42.02, '40%'],
    ['Sat', 79.59, 39.02, '38%'],
    ['Sun', 85.881, 42.02, '41%'],
  ];

  function chartDays() {
    const rows = DAYS.map(([d, heat, otherX, pct], i) => `
      <div class="td-hrow">
        <span class="td-hlab">${d}</span>
        <span class="td-track">
          <span class="td-hfill grow-x" style="--i:${i};width:209.02px">
            <span class="td-hother" style="left:${otherX}px;width:${(209.02 - otherX).toFixed(2)}px"></span>
            <span class="td-hheat" style="width:${heat}px"></span>
          </span>
        </span>
        <span class="td-hlab td-hpct" style="--i:${i}">${pct}</span>
      </div>`).join('');
    return `
      <div class="td-card td-chart">
        <h3 class="td-card-h">Today</h3>
        <div class="td-legend">
          <span class="td-leg"><i style="background:#ff2056"></i>Heating</span>
          <span class="td-leg"><i style="background:#ffccd3"></i>Other</span>
        </div>
        <div class="td-hrows" role="img" aria-label="Share of energy used by heating for each day of the week">${rows}</div>
      </div>`;
  }

  /* obs-mornings: single series vertical bars with values (baseline 138.08px). */
  const MORN = [
    ['06', 0, 13.01, 85, '4.2'],
    ['07', 43.63, 56.01, 124, '5.8'],
    ['08', 87.27, 100.01, 78, '4.1'],
    ['09', 130.9, 144.01, 42, '2.3'],
    ['10', 174.54, 187.01, 23, '1.2'],
    ['11', 218.17, 231.01, 18, '0.8'],
    ['12', 261.81, 275.01, 13, '0.2'],
  ];

  function chartMornings() {
    const bars = MORN.map(([, , x, h], i) => `<span class="td-vbar grow-y" style="--i:${i};left:${x}px;bottom:53.915px;height:${h}px"></span>`).join('');
    const vals = MORN.map(([, cx, , , v], i) => `<span class="td-xval" style="--i:${i};left:${cx}px;width:35.639px;top:145px">${v}</span>`).join('');
    const labs = MORN.map(([t, cx]) => `<span class="td-xlab" style="left:${cx}px;width:35.639px;top:177px">${t}</span>`).join('');
    return `
      <div class="td-card td-chart">
        <h3 class="td-card-h">Today</h3>
        <p class="td-chart-sub">Grid energy used (kWh)</p>
        <div class="td-plot" role="img" aria-label="Grid energy used each morning hour, in kilowatt-hours">${bars}${vals}${labs}</div>
      </div>`;
  }

  /* ---------------- Observation details ---------------- */
  const HOW = 'Your smart meter measures total energy use every 30 seconds. We analyze these patterns to understand which activities are happening when, comparing them with typical appliance signatures and your historical patterns.';

  const DETAILS = {
    'obs-now': {
      title: 'Right now', bg: '#fee685', tone: 'yellow', padBottom: 137.71,
      label: 'RIGHT NOW',
      h1: 'Your apartment is using less power than usual', h1W: 345,
      lead: 'Most of your devices are in standby mode. Just the fridge and a few background systems are running.', leadW: 340,
      chart: chartStacked,
      means: "This happens during quiet hours when you're away or asleep and major appliances aren't active.", meansW: 277,
    },
    'obs-heating': {
      title: 'Heating', bg: '#ffccd3', tone: 'pink', padBottom: 210.77,
      label: 'THIS MONTH',
      h1: 'Heating has shaped your energy use lately', h1W: 324,
      lead: 'On colder days, your heating system ran more frequently, especially in early mornings and evenings.', leadW: 323,
      chart: chartDays,
      means: 'When temperatures dropped below 5°C, heating use doubled compared to milder days.', meansW: 293,
    },
    'obs-mornings': {
      title: 'Mornings', bg: '#b8e6fe', tone: 'blue', padBottom: 172.46,
      label: 'THIS WEEK',
      h1: 'Mornings used the most energy', h1W: 302,
      lead: "Between 6am and 9am, your apartment used about 18 kilowatt-hours. That's when heating, hot water, and devices all run together.", leadW: 341,
      chart: chartMornings,
      means: "This is typical for winter mornings when heating runs longer and you're getting ready for the day.", meansW: 287,
    },
  };

  function renderDetail(id) {
    const d = DETAILS[id];
    const on = saved.has(id);
    return `
      <div class="td-dtop">
        <button class="td-iconbtn td-close tappable" type="button" data-back aria-label="Close">
          <img src="${ASSETS}close.svg" alt="" width="19.993" height="19.993">
        </button>
        <button class="td-iconbtn td-save${on ? ' is-saved' : ''}" type="button" aria-label="Save to insights" aria-pressed="${on}">
          <img class="off" src="${ASSETS}bookmark.svg" alt="" width="19.993" height="19.993">
          <img class="on" src="${ASSETS}bookmark-filled.svg" alt="" width="19.993" height="19.993">
        </button>
      </div>

      <div class="td-dcol" style="padding-bottom:${d.padBottom}px">
        <div class="td-dtext">
          <p class="td-caps">${d.label}</p>
          <h1 class="td-dh1" style="width:${d.h1W}px">${d.h1}</h1>
          <p class="td-dlead" style="width:${d.leadW}px">${d.lead}</p>
        </div>

        ${d.chart()}

        <div class="td-card td-means td-means--${d.tone}">
          <h3 class="td-card-h">What this means</h3>
          <p style="width:${d.meansW}px">${d.means}</p>
        </div>

        <div class="td-card td-how">
          <h3 class="td-card-h">How we know this</h3>
          <p>${HOW}</p>
        </div>

        <div class="td-dbtns">
          <button class="td-btn td-btn--dark tappable" type="button" data-overlay="add-note">Add a note about this</button>
          <button class="td-btn td-btn--pale tappable" type="button" data-go-tab="patterns">See all patterns</button>
        </div>
      </div>`;
  }

  function initDetail(id) {
    return (view, params, app) => {
      const btn = view.querySelector('.td-save');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const on = !saved.has(id);
        if (on) saved.add(id); else saved.delete(id);
        btn.classList.toggle('is-saved', on);
        btn.setAttribute('aria-pressed', String(on));
        btn.classList.remove('is-popping');
        void btn.offsetWidth; // restart the pop
        btn.classList.add('is-popping');
        app.toast(on ? 'Saved to insights' : 'Removed from saved');
      });
      btn.addEventListener('animationend', () => btn.classList.remove('is-popping'));
    };
  }

  Object.keys(DETAILS).forEach((id) => {
    const d = DETAILS[id];
    App.register(id, {
      tab: 'today',
      via: 'expand',
      title: d.title,
      bg: d.bg,
      className: 'td-view td-detail td-detail--' + d.tone,
      render: () => renderDetail(id),
      init: initDetail(id),
    });
  });
})();
