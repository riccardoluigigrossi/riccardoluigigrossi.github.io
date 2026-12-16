/* AI symptom assessment
   - listening: "Animation op1" (Figma 5:11 donut, 92:911 thin ring), Oma preparing the assessment
   - chat:      8. Book Appointment / AI Interaction / chat (Figma 9:180), played as a live conversation
   Deep links: #/listening?still=1|2 (static Figma keyframes), #/chat?final=1 (whole conversation, no playback). */
(function () {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const zoom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--zoom')) || 1;
  const NAV_H = 85;

  /* ======================= listening ======================= */
  const LISTEN_MS = 2450; // donut appears, morphs into the ring, two breaths, then the chat

  Oma.screen('listening', {
    title: 'Oma is listening',
    tab: 'book',
    className: 'listening',
    render: ({ params }) => {
      const still = params.still === '1' || params.still === '2' ? params.still : '';
      const prompt = (params.prompt || '').trim();
      return `
        <div class="lst${still ? ` is-still is-still-${still}` : ''}${prompt ? ' has-caption' : ''}" data-action="skip">
          <div class="lst__group">
            <span class="lst__halo"></span>
            <span class="lst__halo lst__halo--2"></span>
            <div class="lst__disc"><div class="lst__hole"></div></div>
            <img class="lst__icon" src="assets/assist/chat-bubbles.svg" width="85.4" height="59.7" alt="">
            ${prompt ? `<p class="lst__caption">&ldquo;${esc(prompt)}&rdquo;</p>` : ''}
          </div>
          <p class="sr-only" role="status">Oma is preparing your assessment</p>
        </div>`;
    },
    mount(el, { go, params }) {
      const root = el.querySelector('.lst');
      // keep the Figma sizes; only shrink when the viewport is too short for ring + icon (+ caption)
      const fit = () => {
        const avail = window.innerHeight / zoom() - NAV_H;
        const h = root.classList.contains('has-caption') ? 802.5 : 750.5;
        root.style.setProperty('--fit', String(Math.min(1, (avail - 24) / h)));
      };
      fit();
      window.addEventListener('resize', fit);

      let done = false;
      const next = () => {
        if (done) return;
        done = true;
        go('chat', { params: { from: 'listening' } });
      };
      const timer = params.still ? null : setTimeout(next, LISTEN_MS);
      root.addEventListener('click', next); // click anywhere skips ahead

      return () => {
        done = true;
        clearTimeout(timer);
        window.removeEventListener('resize', fit);
      };
    },
  });

  /* ========================= chat ========================= */
  // h = Figma bubble height, gap = space above, ny = text offset from the bubble centre, tw = text width
  const CONVO = [
    { who: 'user', h: 213, gap: 0, ny: -2.5, tw: 737, shadow: false,
      text: 'I’ve been feeling really awful lately and I think I might have the flu. I’ve got a high fever, body aches, a sore throat, and a pounding headache. My cough has gotten pretty bad, and I’m just exhausted all the time. It’s been a few days now and it’s not getting any better. Should I see a doctor about this? What do you think?' },
    { who: 'oma', h: 137, gap: 65, ny: 0.5, typing: 1150,
      text: 'Hi! I’m sorry to hear you’re feeling this way. Those do sound like classic flu symptoms. Have you been able to rest and stay hydrated?' },
    { who: 'user', h: 155, gap: 65, ny: 2.5, tw: 737, shadow: true,
      text: 'Yeah, I’ve been trying to rest as much as I can and drinking plenty of fluids, but nothing seems to be helping. I’m also taking some over-the-counter meds for the fever and pain, but they only provide temporary relief.' },
    { who: 'oma', h: 151, gap: 70, ny: 0.5, typing: 1350,
      text: 'It sounds like you’re doing the right things, but since it’s been a few days and you’re not seeing any improvement, it might be time to see a doctor. They can check for complications or prescribe something more effective.' },
    { who: 'user', h: 155, gap: 65, ny: 2.5, tw: 748, shadow: true,
      text: 'Yeah, I’m starting to think that too. I want to go ahead and book an appointment with a doctor' },
    { who: 'oma', h: 143, gap: 57, ny: 4.5, typing: 950,
      text: 'Yes, I’d recommend booking a doctor’s visit as soon as possible. They’ll be able to provide a thorough evaluation and help you get the right treatment to start feeling better.' },
  ];

  // [label, left margin, text dx, text dy] reproduce the Figma chip and label positions
  const CHIP_ROWS = [
    [['Flu', 235, -0.5, 0.84], ['Fatigue', 22, 0.5, 0.5], ['Fever', 19, 6.5, 0.5], ['Cough', 19, 0.5, -1.5]],
    [['Nausea', 491, -3.5, 0.5], ['Headache', 22, -3.5, -1.5]],
  ];

  const REPLIES = [
    'Thanks for telling me. With symptoms like these I’d still suggest seeing a doctor. You can book a visit at your nearest health station with “Book the appointment” below.',
    'Noted, I’ve added that to your assessment. A doctor can look at everything together, so booking a visit is the best next step.',
  ];

  let played = false; // replay only when arriving from the listening animation

  const DOTS = '<span class="msg__dots" aria-hidden="true"><i></i><i></i><i></i></span>';

  function msgHTML(m, i, play) {
    const user = m.who === 'user';
    const slotStyle = `--h:${m.h}px;--gap:${m.gap}px`;
    const msgStyle = `--bh:${m.h}px;--ny:${m.ny}px${m.tw ? `;--tw:${m.tw}px` : ''}`;
    const cls = ['msg', user ? 'msg--user' : 'msg--oma'];
    if (user && m.shadow) cls.push('has-shadow');
    if (play) cls.push('is-pending');
    if (play && !user) cls.push('is-typing');
    const reveal = play ? '' : ` data-reveal="${user ? 'right' : 'left'}"`;
    return `
      <div class="msg-slot msg-slot--${m.who}" style="${slotStyle}" data-i="${i}">
        <div class="${cls.join(' ')}" style="${msgStyle}"${reveal}>
          ${user ? '' : DOTS}
          <p class="msg__text">${m.text}</p>
        </div>
      </div>`;
  }

  Oma.screen('chat', {
    title: 'Chat with Oma',
    tab: 'book',
    height: 1940,
    className: 'chat-screen',
    render: ({ params }) => {
      const play = params.final !== '1' && (params.from === 'listening' || !played);
      return `
        <div class="chat${play ? ' is-playing' : ''}" data-play="${play ? 1 : 0}">
          <div class="chat__log" aria-live="polite">
            ${CONVO.map((m, i) => msgHTML(m, i, play)).join('')}
          </div>
          <button class="chat__book${play ? ' is-pending' : ''}" data-action="book"${play ? '' : ' data-reveal'}><span>Book the appointment</span></button>
          <label class="chat__ask" data-reveal>
            <input type="text" placeholder="Ask Oma..." aria-label="Ask Oma" autocomplete="off">
          </label>
          <div class="chat__chips" data-reveal>
            ${CHIP_ROWS.map((row) => `
              <div class="chat__row">
                ${row.map(([c, ml, dx, dy]) => `<button class="chat-chip" data-symptom="${c}" style="--ml:${ml}px;--dx:${dx}px;--dy:${dy}px"><span>${c}</span></button>`).join('')}
              </div>`).join('')}
          </div>
        </div>`;
    },

    mount(el, { go }) {
      const root = el.querySelector('.chat');
      const log = el.querySelector('.chat__log');
      const book = el.querySelector('.chat__book');
      const ask = el.querySelector('.chat__ask');
      const input = ask.querySelector('input');
      const slots = Array.from(log.querySelectorAll('.msg-slot'));
      const timers = new Set();
      let alive = true;
      let playing = root.dataset.play === '1';
      let replyIx = 0;
      let busy = false;

      const sleep = (ms) => new Promise((resolve) => {
        const t = setTimeout(() => { timers.delete(t); resolve(); }, ms);
        timers.add(t);
      });

      // keep `target` (its bottom, plus `extra` design px still to come) in view; only ever scrolls down
      const follow = (target, extra = 0) => {
        if (!alive || !target) return;
        const z = zoom();
        const r = target.getBoundingClientRect();
        const bottom = r.bottom + window.scrollY + (extra + 40) * z;
        const top = Math.max(0, bottom - window.innerHeight);
        if (top > window.scrollY + 2) window.scrollTo({ top, behavior: 'smooth' });
      };

      const showUser = (bubble) => {
        bubble.classList.remove('is-pending');
        bubble.classList.add('is-in-right');
      };
      const showTyping = (bubble) => {
        bubble.classList.add('is-typing');
        bubble.classList.remove('is-pending');
        bubble.classList.add('is-in-left');
      };
      const expand = (bubble) => bubble.classList.remove('is-typing');
      const revealBook = () => {
        book.classList.remove('is-pending');
        book.classList.add('is-revealed');
      };

      /* ----- scripted playback of the Figma conversation ----- */
      async function playback() {
        await sleep(320);
        for (let k = 0; k < CONVO.length; k += 2) {
          if (!playing) return;
          const userSlot = slots[k];
          const omaSlot = slots[k + 1];
          showUser(userSlot.firstElementChild);
          follow(userSlot);
          await sleep(560);
          if (!playing) return;
          showTyping(omaSlot.firstElementChild);
          follow(omaSlot); // the slot already has the reply's final height
          await sleep(CONVO[k + 1].typing);
          if (!playing) return;
          expand(omaSlot.firstElementChild);
          await sleep(k < CONVO.length - 2 ? 1000 : 700);
        }
        if (!playing) return;
        revealBook();
        follow(ask);
        playing = false;
        played = true;
      }

      // jump to the end state (used when the user types during playback)
      const finishNow = () => {
        if (!playing) return;
        playing = false;
        played = true;
        timers.forEach(clearTimeout);
        timers.clear();
        root.classList.add('no-anim');
        log.querySelectorAll('.msg').forEach((b) => b.classList.remove('is-pending', 'is-typing', 'is-in-left', 'is-in-right'));
        book.classList.remove('is-pending');
        void root.offsetWidth;
        requestAnimationFrame(() => root.classList.remove('no-anim'));
      };

      /* ----- free typing: user bubble, Oma types, short canned reply ----- */
      async function send(text) {
        finishNow();
        busy = true;
        const userSlot = document.createElement('div');
        userSlot.className = 'msg-slot msg-slot--user';
        userSlot.style.setProperty('--gap', '65px');
        userSlot.innerHTML = `<div class="msg msg--user msg--dyn has-shadow is-in-right" style="--tw:737px"><p class="msg__text">${esc(text)}</p></div>`;
        log.appendChild(userSlot);
        follow(ask);

        await sleep(520);
        if (!alive) return;
        const omaSlot = document.createElement('div');
        omaSlot.className = 'msg-slot msg-slot--oma';
        omaSlot.style.setProperty('--gap', '65px');
        omaSlot.innerHTML = `<div class="msg msg--oma msg--dyn is-typing is-in-left">${DOTS}<p class="msg__text">${esc(REPLIES[replyIx % REPLIES.length])}</p></div>`;
        replyIx += 1;
        log.appendChild(omaSlot);
        follow(ask);

        await sleep(1100 + Math.random() * 300);
        if (!alive) return;
        const bubble = omaSlot.firstElementChild;
        const textH = bubble.querySelector('.msg__text').offsetHeight; // design px
        const h = Math.round(textH + 84);
        bubble.style.setProperty('--bh', h + 'px');
        void bubble.offsetWidth;
        expand(bubble);
        follow(ask, h - 60);
        await sleep(700);
        if (!alive) return;
        book.classList.remove('is-nudge');
        void book.offsetWidth;
        book.classList.add('is-nudge');
        busy = false;
      }

      input.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        const text = input.value.trim();
        if (!text || busy) return;
        input.value = '';
        send(text);
      });

      el.addEventListener('click', async (e) => {
        const chip = e.target.closest('[data-symptom]');
        if (chip) {
          const label = chip.dataset.symptom;
          const cur = input.value.trim();
          if (!cur) input.value = label;
          else if (!cur.toLowerCase().includes(label.toLowerCase())) input.value = `${cur.replace(/[,.\s]+$/, '')}, ${label.toLowerCase()}`;
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
          return;
        }
        if (e.target.closest('[data-action="book"]')) {
          if (book.classList.contains('is-pending')) return;
          book.classList.add('is-pressed');
          await sleep(170);
          if (!alive) return;
          go('options');
          await sleep(400);
          book.classList.remove('is-pressed');
        }
      });

      if (playing) playback();
      else played = true;

      return () => {
        alive = false;
        playing = false;
        timers.forEach(clearTimeout);
        timers.clear();
      };
    },
  });
})();
