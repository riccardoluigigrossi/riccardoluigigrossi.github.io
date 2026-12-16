/* 5. Home ("Hello Valo, how are you?")
   Figma 3:2, Confirmed variant 90:730.
   Ask Oma, the mic and the symptom chips lead into the AI assessment
   (listening animation, then chat). */
(function () {
  const CHIPS = [
    ['Flu', 86.57], ['Fatigue', 101.11], ['Fever', 111], ['Cough', 107.04],
    ['Nausea', 105.18], ['Headache', 168.61],
  ];
  const CITIES = ['Helsinki', 'Espoo', 'Vantaa', 'Tampere', 'Turku'];
  const PROMPT = 'I think I might have the flu';

  const visitInner = (s) => s.visit === 'confirmed'
    ? `<div class="visit-card__head">
         <h3 class="t-card-title">Consultation</h3>
         <span class="chip chip--confirmed">Confirmed</span>
       </div>
       <div class="visit-card__tags">
         <span class="chip">Atlantikatu 5, Helsinki</span>
         <span class="chip">Doc. Meri Suola</span>
       </div>`
    : `<div class="visit-card__head">
         <h3 class="t-card-title">Consultation</h3>
         <span class="chip chip--review">Under Review</span>
       </div>
       <div class="visit-card__tags">
         <span class="chip">Nearest health station</span>
       </div>`;

  const inboxCard = (title, target, isNew) => `
    <article class="card inbox-card is-hoverable" data-reveal>
      <div class="mail"><img src="assets/icons/mail.svg" width="28.7503" height="22.9167" alt=""></div>
      <div>
        <h3 class="t-card-title">${title}</h3>
        <div class="inbox-card__actions">
          <button class="chip" data-go="${target}">See details</button>
          <button class="chip chip--danger" data-action="delete">Delete</button>
        </div>
      </div>
      ${isNew ? '<span class="chip chip--new">New</span>' : '<span></span>'}
    </article>`;

  const def = {
    title: 'Home',
    tab: 'home',
    height: 1940,
    className: 'home',
    render: ({ state }) => `
      <div class="home__hero">
        <h1 class="t-h1 home__title" data-reveal>Hello ${state.user}, how are you?</h1>
        <p class="home__lede" data-reveal>Talk to Oma, receive tailored suggestions, and if necessary, directly schedule an appointment at available health stations.</p>
        <div class="home__loc" data-reveal>
          <button class="loc-pill" data-action="loc" aria-haspopup="listbox" aria-expanded="false">
            <img class="pin" src="assets/icons/location.svg" width="24" height="24" alt="">
            <span class="label">Helsinki</span>
            <img class="chev" src="assets/icons/chevron-down-pill.svg" width="24" height="24" alt="">
          </button>
          <div class="loc-menu" role="listbox">
            ${CITIES.map((c, i) => `<button role="option" data-city="${c}" class="${i === 0 ? 'is-on' : ''}">${c}</button>`).join('')}
          </div>
        </div>
        <label class="ask" data-reveal>
          <input type="text" placeholder="Ask Oma..." aria-label="Ask Oma" autocomplete="off">
          <button class="mic" data-action="mic" aria-label="Talk to Oma"><img src="assets/icons/mic.svg" width="18" height="28" alt=""></button>
        </label>
        <div class="home__chips" data-reveal>
          ${CHIPS.map(([c, w]) => `<button class="chip" data-symptom="${c}" style="width:${w}px">${c}</button>`).join('')}
        </div>
      </div>

      <div class="home__grid">
        <section class="home__col">
          <h2 class="t-h2" data-reveal>Upcoming visits</h2>
          <div class="home__stack">
            <article class="card visit-card is-hoverable" data-go="visits" data-reveal>
              <div class="swap">${visitInner(state)}</div>
            </article>
          </div>
        </section>
        <section class="home__col home__col--inbox">
          <h2 class="t-h2" data-reveal>Inbox</h2>
          <div class="home__stack inbox-stack">
            ${inboxCard('New Prescription', 'health', true)}
            ${inboxCard('Consultation Confirmed', 'visits', false)}
          </div>
        </section>
      </div>

      <section class="home__other">
        <h2 class="t-h2" data-reveal>Other Options</h2>
        <article class="card contacts-card" data-reveal>
          <h3 class="t-card-title">Contacts</h3>
          <div class="row row--phone" data-action="noop"><img src="assets/icons/phone.svg" width="32" height="32" alt=""><span>+358 295 535 115</span></div>
          <div class="row row--mail" data-action="noop"><div class="mail-box"><img src="assets/icons/mail.svg" width="28.7503" height="22.9167" alt=""></div><span>omafinland@gmail.com</span></div>
        </article>
      </section>`,

    mount(el, { go, wait }) {
      const ask = el.querySelector('.ask');
      const input = ask.querySelector('input');
      const loc = el.querySelector('.home__loc');
      let typing = null;
      let userTyped = false;
      let leaving = false;

      const submit = (prompt) => {
        if (leaving) return;
        leaving = true;
        input.blur();
        go('listening', { params: { prompt: prompt || input.value || PROMPT } });
      };

      // Clicking "Ask Oma..." (the Figma hotspot) types a sample question, then sends it.
      input.addEventListener('focus', () => {
        ask.classList.add('is-focus');
        if (input.value || typing) return;
        typing = (async () => {
          await wait(260);
          for (const ch of PROMPT) {
            if (userTyped || leaving) return;
            input.value += ch;
            await wait(34 + Math.random() * 46);
          }
          await wait(650);
          if (!userTyped) submit(PROMPT);
        })();
      });
      input.addEventListener('blur', () => ask.classList.remove('is-focus'));
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
        if (!userTyped && e.key.length === 1) { userTyped = true; input.value = ''; }
      });

      el.addEventListener('click', async (e) => {
        const t = e.target;
        if (t.closest('[data-action="mic"]')) { e.preventDefault(); submit(PROMPT); return; }
        const sym = t.closest('[data-symptom]');
        if (sym) { submit(`I have ${sym.dataset.symptom.toLowerCase()}`); return; }

        if (t.closest('[data-action="loc"]')) {
          loc.classList.toggle('is-open');
          loc.querySelector('.loc-pill').setAttribute('aria-expanded', loc.classList.contains('is-open'));
          return;
        }
        const city = t.closest('[data-city]');
        if (city) {
          loc.querySelectorAll('[data-city]').forEach((b) => b.classList.toggle('is-on', b === city));
          loc.querySelector('.label').textContent = city.dataset.city;
          loc.classList.remove('is-open');
          return;
        }
        if (!t.closest('.home__loc')) loc.classList.remove('is-open');

        const del = t.closest('[data-action="delete"]');
        if (del) {
          const card = del.closest('.inbox-card');
          card.classList.add('is-removing');
          await wait(340);
          card.classList.add('is-collapsed');
          await wait(540);
          const stack = card.parentElement;
          card.remove();
          if (!stack.querySelector('.inbox-card')) stack.innerHTML = '<p class="inbox-empty">No new messages.</p>';
        }
      });

      return () => { leaving = true; };
    },

    // live swap when the booking gets confirmed while Home is on screen
    async onState(el, { state, wait }) {
      const swap = el.querySelector('.visit-card .swap');
      if (!swap) return;
      swap.classList.add('is-swapping');
      await wait(360);
      swap.innerHTML = visitInner(state);
      swap.classList.remove('is-swapping');
    },
  };

  Oma.screen('home', def);

  // menu shortcut for the Figma "Confirmed" frame
  Oma.screen('home-confirmed', Object.assign({}, def, {
    title: 'Home (visit confirmed)',
    render(c) { c.state.visit = 'confirmed'; return def.render(c); },
  }));
})();
