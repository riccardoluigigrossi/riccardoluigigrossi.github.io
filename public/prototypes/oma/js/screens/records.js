/* Records group
   11. Your Health (dashboard)  Figma 5:100  -> 'health'
   12. Your Visits              Figma 5:189  -> 'visits'
   (Figma 226:125 inside 5:100 is the "Your Visits" header tab: the shell nav
   already routes it to 'visits'.) */
(function () {
  const ARROW = '<img class="arrow-link__arrow" src="assets/records/arrow-right.svg" width="35.5" height="14.7279" alt="">';
  const REDUCED = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arrowLink = (label, ax, extra = '') =>
    `<a class="arrow-link" data-action="noop" style="--ax:${ax}px" ${extra}><span>${label}</span>${ARROW}</a>`;

  /* ---------------------------------------------------------------
     11. Your Health
     --------------------------------------------------------------- */
  // bar x (card coords) and height from Figma; baseline at card y 363
  const BARS = [
    { m: 'Jan', x: 32, h: 49, lx: 36, sys: 117, dia: 75 },
    { m: 'Feb', x: 80, h: 90, lx: 82, sys: 124, dia: 79 },
    { m: 'Mar', x: 128, h: 57, lx: 129, sys: 119, dia: 76 },
    { m: 'Apr', x: 176, h: 162, lx: 176, sys: 134, dia: 86 },
    { m: 'May', x: 224, h: 107, lx: 222, sys: 126, dia: 81 },
    { m: 'Jun', x: 275, h: 135, lx: 279, sys: 130, dia: 84 },
    { m: 'Jul', x: 323, h: 170, lx: 329, sys: 136, dia: 87 },
    { m: 'Aug', x: 371, h: 216, lx: 372, sys: 142, dia: 92 },
  ];

  const prescription = (name, chips, isNew, delay) => `
    <article class="card rx-card" data-reveal data-delay="${delay}">
      <h3 class="t-card-title">${name}</h3>
      <div class="rx-card__chips">${chips}</div>
      ${isNew ? '<span class="chip rx-card__new">New</span>' : ''}
    </article>`;

  const report = (name, taken, tw, issuer, iw, delay) => `
    <article class="card rx-card report-card" data-reveal data-delay="${delay}">
      <h3 class="t-card-title">${name}</h3>
      <div class="rx-card__chips report-card__chips">
        <span class="chip" style="width:${tw}px">${taken}</span>
        <span class="chip" style="width:${iw}px">${issuer}</span>
      </div>
    </article>`;

  Oma.screen('health', {
    title: 'Your Health',
    tab: 'health',
    height: 1794,
    className: 'health',
    render: () => `
      <h1 class="t-h1 rec-title health__title" data-reveal data-delay="60">You have <span class="t-accent">1 new prescription</span></h1>

      <div class="health__grid">
        <section class="health__cell health__cell--diag">
          <h2 class="t-h2" data-reveal data-delay="160">Recent Diagnosis</h2>
          <article class="card diag-card" data-reveal data-delay="260">
            <div class="diag-card__head">
              <h3 class="t-card-title">Hypertension</h3>
              <span class="chip" style="width:118px">2 May 2024</span>
            </div>
            <p class="diag-card__body">After reviewing your recent blood pressure readings and overall health, you seem to have hypertension. This means that the force of the blood against your artery walls is consistently too high, which can put extra strain on your heart and blood vessels. It&rsquo;s important to manage this condition to reduce your risk of serious health issues like heart disease or stroke.</p>
            <span class="chip diag-card__issuer" style="width:298px">Issued by Doctor Hanna Kippinen</span>
            <a class="text-link diag-card__ask" data-go="chat">Ask Oma about this diagnosis or re-open case</a>
          </article>
          <div class="health__more" data-reveal="fade" data-delay="520">${arrowLink('View the full history', 175)}</div>
        </section>

        <section class="health__cell health__cell--rx">
          <h2 class="t-h2" data-reveal data-delay="200">Prescriptions</h2>
          <div class="rx-stack">
            ${prescription('Lisinopril (10mg)',
              '<span class="chip" style="width:80px">Active</span><span class="chip chip--confirmed" style="width:223px">Take 1/day until 26 June</span>',
              true, 300)}
            ${prescription('Losartan (20mg)', '<span class="chip chip--expired" style="width:167px">Expired on 03 Jan</span>', false, 370)}
            ${prescription('Hydrochlorothiazide (15mg)', '<span class="chip chip--expired" style="width:167px">Expired on 07 Jan</span>', false, 440)}
          </div>
          <div class="health__more" data-reveal="fade" data-delay="540">${arrowLink('View the all your prescription', 276)}</div>
        </section>

        <section class="health__cell health__cell--meas">
          <h2 class="t-h2" data-reveal data-delay="580">Measurements</h2>
          <article class="card bp-card" data-reveal data-delay="660">
            <h3 class="t-card-title bp-card__title">Blood Pressure</h3>
            <div class="bp-card__value">
              <span class="bp-card__num" aria-label="120 over 72">120/72</span>
              <span class="bp-card__unit">mmHg</span>
            </div>
            <div class="bp-chart" role="img" aria-label="Blood pressure, January to August">
              ${BARS.map((b, i) => `
                <i class="bp-chart__bar" style="--i:${i};left:${b.x}px;height:${b.h}px" title="${b.m}: ${b.sys}/${b.dia} mmHg"></i>
                <span class="bp-chart__label" style="left:${b.lx}px">${b.m}</span>`).join('')}
            </div>
            <button class="text-link bp-card__details" data-action="bp-details" aria-expanded="false">View details</button>
            <div class="acc bp-card__acc" aria-hidden="true">
              <div class="acc__inner">
                <table class="bp-table">
                  <thead><tr><th>Month</th><th>Systolic</th><th>Diastolic</th></tr></thead>
                  <tbody>${BARS.map((b) => `<tr><td>${b.m}</td><td>${b.sys}</td><td>${b.dia}</td></tr>`).join('')}</tbody>
                </table>
              </div>
            </div>
          </article>
        </section>

        <section class="health__cell health__cell--reports">
          <h2 class="t-h2" data-reveal data-delay="620">Medical Reports</h2>
          <div class="report-stack">
            ${report('Complete Blood Count (CBC)', 'Taken on 14 April', 168, 'Issued by Doctor Antti Salovara', 286, 700)}
            ${report('Electrocardiogram (ECG)', 'Taken on 9 April', 159, 'Issued by Doctor Aino Uttinen', 273, 770)}
          </div>
        </section>
      </div>`,

    mount(el, { wait, params }) {
      const t0 = performance.now();
      const card = el.querySelector('.bp-card');
      const chart = el.querySelector('.bp-chart');
      const num = el.querySelector('.bp-card__num');
      let raf = 0;
      let done = false;
      let alive = true;

      const countUp = () => {
        const D = 1100;
        const start = performance.now();
        const ease = (p) => 1 - Math.pow(1 - p, 3);
        const tick = (now) => {
          // Portfolio page: at least 0, since a frame's time can come before start (it showed negative numbers).
          const p = Math.max(0, Math.min(1, (now - start) / D));
          const e = ease(p);
          num.textContent = `${Math.round(120 * e)}/${Math.round(72 * e)}`;
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      };

      const draw = async () => {
        if (done) return;
        done = true;
        // let the card finish its own entrance before the bars rise
        const rest = 1000 - (performance.now() - t0);
        if (rest > 0) await wait(rest);
        if (!alive) return;
        chart.classList.add('is-drawn');
        countUp();
      };

      let io = null;
      if (params.final || REDUCED()) {
        // end state at once (screenshots, reduced motion)
        done = true;
        chart.classList.add('is-drawn', 'is-instant');
      } else if ('IntersectionObserver' in window) {
        num.textContent = '0/0';
        io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) { io.disconnect(); draw(); }
        }, { threshold: 0.35 });
        io.observe(card);
      } else {
        draw();
      }

      const onClick = (e) => {
        const btn = e.target.closest('[data-action="bp-details"]');
        if (!btn) return;
        const open = toggleAcc(el.querySelector('.bp-card__acc'));
        btn.setAttribute('aria-expanded', String(open));
        btn.textContent = open ? 'Hide details' : 'View details';
      };
      el.addEventListener('click', onClick);

      return () => {
        if (io) io.disconnect();
        cancelAnimationFrame(raf);
        alive = false;
        el.removeEventListener('click', onClick);
      };
    },
  });

  /* ---------------------------------------------------------------
     12. Your Visits
     --------------------------------------------------------------- */
  const details = (rows) => `
    <div class="acc" aria-hidden="true">
      <div class="acc__inner">
        <dl class="visit-details">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
      </div>
    </div>`;

  const visitCard = ({ cls = '', chips, rows, delay }) => `
    <article class="card visit-row-card ${cls}" data-reveal data-delay="${delay}">
      <h3 class="t-card-title">Consultation</h3>
      <div class="visit-row-card__chips">${chips}</div>
      <button class="text-link visit-row-card__link" data-action="details" aria-expanded="false">View all details</button>
      ${details(rows)}
    </article>`;

  Oma.screen('visits', {
    title: 'Your Visits',
    tab: 'visits',
    height: 1794,
    className: 'visits',
    render: () => `
      <h1 class="t-h1 rec-title visits__title" data-reveal data-delay="60">You have <span class="t-accent">2 upcoming visits</span></h1>

      <h2 class="t-h2 visits__h2 visits__h2--processing" data-reveal data-delay="160">Processing</h2>
      <article class="card visit-row-card visits__processing" data-reveal data-delay="230">
        <h3 class="t-card-title">Consultation</h3>
        <div class="visit-row-card__chips visit-row-card__chips--processing">
          <span class="chip chip--review" style="width:140px">Under Review</span>
          <span class="chip" style="width:212px">Nearest health station</span>
        </div>
        <div class="manage">
          <button class="text-link manage__btn" data-action="manage" aria-haspopup="menu" aria-expanded="false">Manage</button>
          <div class="manage__menu" role="menu">
            <button role="menuitem" data-action="manage-item">Reschedule</button>
            <button role="menuitem" data-action="manage-item" class="is-danger">Cancel request</button>
          </div>
        </div>
      </article>

      <h2 class="t-h2 visits__h2 visits__h2--confirmed" data-reveal data-delay="320">Confirmed</h2>
      <div class="visits__confirmed">
        <div class="tl-cell">
          <p class="tl-date" data-reveal="left" data-delay="420">Tuesday, 24 May<br>14:30</p>
          <span class="tl-line" aria-hidden="true"></span>
        </div>
        ${visitCard({
          cls: 'visits__confirmed-card',
          delay: 400,
          chips: `<span class="chip chip--confirmed" style="width:112px">Confirmed</span>
                  <span class="chip" style="width:210px">Atlantikatu 5, Helsinki</span>
                  <span class="chip" style="width:153px">Doc. Meri Suola</span>`,
          rows: [
            ['Time', 'Tuesday 24 May, 14:30 (30 min)'],
            ['Address', 'Atlantikatu 5, 00580 Helsinki, 2nd floor'],
            ['Doctor', 'Meri Suola, general practitioner'],
            ['Bring', 'Kela card and a list of your current medicines'],
          ],
        })}
        <div class="tl-cell">
          <p class="tl-date" data-reveal="left" data-delay="500">Monday, 31 May<br>17:45</p>
        </div>
        ${visitCard({
          cls: 'visits__confirmed-card',
          delay: 480,
          chips: `<span class="chip chip--confirmed" style="width:112px">Confirmed</span>
                  <span class="chip" style="width:210px">Atlantikatu 5, Helsinki</span>
                  <span class="chip" style="width:158px">Doc. Albert Uusi</span>`,
          rows: [
            ['Time', 'Monday 31 May, 17:45 (20 min)'],
            ['Address', 'Atlantikatu 5, 00580 Helsinki, 2nd floor'],
            ['Doctor', 'Albert Uusi, general practitioner'],
            ['Bring', 'Your blood pressure readings from home'],
          ],
        })}
      </div>

      <h2 class="t-h2 visits__h2 visits__h2--past" data-reveal data-delay="580">Past Visits</h2>
      ${visitCard({
        cls: 'visits__past',
        delay: 650,
        chips: `<button class="chip chip--followup" style="width:220px" data-go="chat">Request Follow-up Care</button>
                <span class="chip" style="width:158px">Doc. Carla Terve</span>`,
        rows: [
          ['Date', 'Thursday 2 May, 10:15'],
          ['Place', 'Kallio health station, Helsinki'],
          ['Doctor', 'Carla Terve, general practitioner'],
          ['Outcome', 'Hypertension diagnosed, Lisinopril prescribed'],
        ],
      })}
      <div class="visits__more" data-reveal="fade" data-delay="720">${arrowLink('View the all your visits', 213)}</div>`,

    mount(el, { wait, params }) {
      let alive = true;
      const line = el.querySelector('.tl-line');
      const manage = el.querySelector('.manage');

      // the timeline draws once both confirmed cards have landed
      (async () => {
        if (!params.final && !REDUCED()) await wait(1150);
        if (alive) line.classList.add('is-drawn');
      })();

      const closeManage = () => {
        manage.classList.remove('is-open');
        manage.querySelector('.manage__btn').setAttribute('aria-expanded', 'false');
      };

      const onClick = (e) => {
        const t = e.target;
        if (t.closest('[data-action="manage"]')) {
          const open = !manage.classList.contains('is-open');
          manage.classList.toggle('is-open', open);
          manage.querySelector('.manage__btn').setAttribute('aria-expanded', String(open));
          return;
        }
        if (t.closest('[data-action="manage-item"]')) { closeManage(); return; }
        if (!t.closest('.manage')) closeManage();

        const det = t.closest('[data-action="details"]');
        if (det) {
          const card = det.closest('.visit-row-card');
          const open = toggleAcc(card.querySelector('.acc'));
          card.classList.toggle('is-open', open);
          det.setAttribute('aria-expanded', String(open));
          det.textContent = open ? 'Hide details' : 'View all details';
        }
      };
      const onKey = (e) => { if (e.key === 'Escape') closeManage(); };
      el.addEventListener('click', onClick);
      document.addEventListener('keydown', onKey);

      return () => {
        alive = false;
        el.removeEventListener('click', onClick);
        document.removeEventListener('keydown', onKey);
      };
    },
  });

  /* ---------- shared: smooth height accordion ---------- */
  function toggleAcc(acc) {
    const inner = acc.firstElementChild;
    const open = !acc.classList.contains('is-open');
    if (acc._end) acc.removeEventListener('transitionend', acc._end);
    acc.style.height = acc.offsetHeight + 'px';
    void acc.offsetHeight;
    acc.classList.toggle('is-open', open);
    acc.setAttribute('aria-hidden', String(!open));
    acc.style.height = open ? inner.offsetHeight + 'px' : '0px';
    acc._end = (e) => {
      if (e.target !== acc || e.propertyName !== 'height') return;
      if (open) acc.style.height = 'auto';
      acc.removeEventListener('transitionend', acc._end);
      acc._end = null;
    };
    acc.addEventListener('transitionend', acc._end);
    return open;
  }
})();
