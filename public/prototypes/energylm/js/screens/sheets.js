/* =========================================================
   EnergyLM prototype - Sheets section (overlays)
   ask-ai   : AI Chat sheet (Figma 17:851 Ask, 17:1004 Wait, 17:1153 Answer,
              17:1301 / 17:1450 Tell Me More)
   add-note : Add a note sheet (Figma 17:1887)
   share    : Share modal (Figma 149:4952 G, 149:5342 V, 149:5732 P)
   ========================================================= */
(function () {
  'use strict';

  const A = 'assets/sheets/';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => esc(s).replace(/\n/g, '<br>');
  // keep ranges like "6-9am" on one line
  const keepRanges = (h) => h.replace(/\b(\d+-\d+(?:am|pm)?)/g, '<span class="sh-nb">$1</span>');
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  /* Defensive guard: never let a click that resolves to the overlay wrapper itself reach
     the core navigation delegation (core now tags wrappers with data-overlay-id). */
  const NAV_SEL = '[data-go-tab],[data-push],[data-expand],[data-back],[data-overlay],[data-close-overlay],[data-toast]';
  function guardWrapper(ctrl) {
    const wrap = ctrl.overlay;
    if (!wrap || wrap.__shGuard) return;
    wrap.__shGuard = true;
    wrap.addEventListener('click', (e) => {
      if (e.target.closest(NAV_SEL) === wrap) e.stopPropagation();
    });
  }

  const closeBtn = (src) =>
    `<button class="sh-close" type="button" data-close-overlay aria-label="Close"><img src="${A}${src}" alt="" /></button>`;

  /* ---------------------------------------------------------
     Ask AI
     --------------------------------------------------------- */
  // Figma breaks before "What" (sentence break); Chrome's Inter metrics need the explicit <br> to match
  const GREETING = 'Hi! I can help you understand your energy patterns and answer questions about your usage.<br>What would you like to know?';
  // [question, chip width in the Figma frame]
  const SUGGESTIONS = [
    ['Why was my energy use high yesterday?', 252.712],
    ['How does my weekend compare to weekdays?', 286.149],
    ["What's using the most energy right now?", 255.182],
    ['How can I understand my heating patterns?', 269.545],
  ];
  const ANSWERS = {
    yesterday: "Looking at yesterday's data, your energy use was elevated mainly during the evening hours. Your heating system ran more frequently due to the cold weather, and there was increased appliance use between 6-9pm. This pattern is typical for winter weekdays.",
    today: "Today has been a calm Sunday afternoon in your apartment. You've used 8.2 kWh so far, which is below your typical daily average. Most of this energy came from your morning routine, heating running from 6-9am, hot water for your shower, and breakfast preparation. Since then, only essential systems like your fridge and standby devices have been drawing power. The quiet afternoon means your apartment is in minimal energy mode, using just 0.4 kW right now. This kind of pattern is common for lazy Sundays when you're relaxing rather than cooking, cleaning, or running appliances.",
    weekend: 'Your weekends use noticeably more energy than weekdays. On average you use 15.8 kWh on a weekend day compared to 11.2 kWh on a weekday, about 41% more. Most of the difference comes from being home all day: longer heating periods, more cooking around 7pm, and more devices running in the afternoon.',
    now: "Right now your apartment is drawing just 0.4 kW, which is mostly standby power. Your fridge and devices on standby, like the TV, router and chargers, make up nearly all of it. Nothing big like heating or cooking is running at the moment, so this is close to your lowest level of the day.",
    heating: 'Heating is your biggest energy use, about 42% of your consumption this week. It follows a clear rhythm: it ramps up in the mornings between 6-9am to warm the apartment, eases off during the day, and runs longer on cold days. The Patterns tab shows how it changes with the outdoor temperature over the month.',
    cooking: "Cooking shows up as a clear peak around 7pm most evenings, when the oven and stove run for dinner. It's a shorter burst than heating, but it's one of the main reasons your evenings use more energy than the middle of the day. On weekends cooking spreads across more of the day, which adds to the 41% weekend difference.",
    fallback: "Good question. Based on your recent data, heating is your biggest energy use (about 42% this week), with clear peaks in the mornings between 6-9am and around 7pm when you cook. You've used 8.2 kWh today so far and you're drawing just 0.4 kW right now. Try asking about a specific day, activity or device for more detail.",
  };
  function pickAnswer(q) {
    const t = q.toLowerCase();
    if (/yesterday/.test(t)) return ANSWERS.yesterday;
    if (/weekend|weekday/.test(t)) return ANSWERS.weekend;
    if (/heat/.test(t)) return ANSWERS.heating;
    if (/cook|dinner|oven|stove/.test(t)) return ANSWERS.cooking;
    if (/right now|most energy|using|standby/.test(t)) return ANSWERS.now;
    if (/today/.test(t)) return ANSWERS.today;
    return ANSWERS.fallback;
  }

  const TYPING = '<div class="sh-typing" role="status" aria-label="AI is typing"><span></span><span></span><span></span></div>';
  const AI_THINK_MS = 2000; // Figma: AFTER_TIMEOUT 2s

  App.registerOverlay('ask-ai', {
    presentation: 'sheet',
    title: 'Ask AI',
    className: 'sh-sheet sh-ask',
    render: (p) => `
      <header class="sh-head" data-sheet-grab>
        <h2 class="sh-title">Ask AI</h2>
        ${closeBtn('close.svg')}
      </header>
      <div class="sh-chat">
        <div class="sh-msgs" role="log" aria-live="polite">
          <div class="sh-msg sh-msg--ai sh-greet"><p>${GREETING}</p></div>
          ${p.prompt ? `<div class="sh-msg sh-msg--user"><p>${fmt(p.prompt)}</p></div>${TYPING}` : ''}
        </div>
      </div>
      ${p.prompt ? '' : `
      <div class="sh-sugg">
        <p class="sh-sugg-label">Suggested questions:</p>
        <div class="sh-chips">
          ${SUGGESTIONS.map(([q, w]) => `<button type="button" class="sh-chip" style="width:${w}px">${esc(q)}</button>`).join('')}
        </div>
      </div>`}
      <div class="sh-compose">
        <div class="sh-compose-row">
          <textarea class="sh-input" rows="1" enterkeyhint="send" placeholder="Ask about your energy use..." aria-label="Ask about your energy use"></textarea>
          <button type="button" class="sh-send" disabled>Send</button>
        </div>
        <p class="sh-hint">Press Enter to send, Shift + Enter for new line</p>
      </div>`,
    init: initAsk,
  });

  function initAsk(panel, params, ctrl) {
    guardWrapper(ctrl);
    const chat = panel.querySelector('.sh-chat');
    const list = panel.querySelector('.sh-msgs');
    const input = panel.querySelector('.sh-input');
    const sendBtn = panel.querySelector('.sh-send');
    let busy = false;
    let gen = 0; // latest grow() wins the scroll position

    const syncSend = () => { sendBtn.disabled = busy || !input.value.trim(); };

    /* Textarea grows with its content (1 line = Figma's 47.992px), the sheet follows smoothly */
    const MIN_H = 47.992, MAX_H = 107.992;
    function fitInput() {
      input.style.height = 'auto';
      const border = input.offsetHeight - input.clientHeight;
      const h = Math.min(MAX_H, Math.max(MIN_H, input.scrollHeight + border));
      input.style.height = h + 'px';
      input.style.overflowY = input.scrollHeight + border > MAX_H ? 'auto' : 'hidden';
    }
    const resizeInput = () => ctrl.animateHeight(fitInput, 220);

    /* Height change of the sheet around a DOM change (FLIP via ctrl.animateHeight),
       with the message list gliding to its newest message in sync. */
    function grow(mutate, ms) {
      const hNow = () => panel.getBoundingClientRect().height;
      const s0 = chat.scrollTop;
      const h0 = hNow();
      let h1 = h0, s1 = 0;
      ctrl.animateHeight(() => {
        mutate();
        h1 = hNow();
        s1 = Math.max(0, chat.scrollHeight - chat.clientHeight);
      }, ms);
      chat.scrollTop = s0;
      const byHeight = Math.abs(h1 - h0) >= 1;
      const t0 = performance.now();
      const id = ++gen;
      return new Promise((res) => {
        const step = () => {
          if (!panel.isConnected || id !== gen) return res();
          const t = Math.min(1, (performance.now() - t0) / ms);
          const p = byHeight ? Math.min(1, Math.max(0, (hNow() - h0) / (h1 - h0))) : 1 - Math.pow(1 - t, 3);
          chat.scrollTop = s0 + (s1 - s0) * p;
          if (t < 1) requestAnimationFrame(step);
          else { chat.scrollTop = s1; res(); }
        };
        requestAnimationFrame(step);
      });
    }

    async function reply(question, typing) {
      await wait(AI_THINK_MS);
      if (!panel.isConnected) return;
      typing.classList.add('is-out');
      await wait(150);
      if (!panel.isConnected) return;
      const answer = el(`<div class="sh-msg sh-msg--ai sh-in sh-in--answer"><p>${keepRanges(fmt(pickAnswer(question)))}</p></div>`);
      // resolves once the answer is in place; the sheet keeps growing while the user can already ask again
      grow(() => { typing.remove(); list.appendChild(answer); }, 560);
    }

    async function send(text) {
      text = text.trim();
      if (!text || busy) return;
      busy = true;
      syncSend();
      const sugg = panel.querySelector('.sh-sugg');
      if (sugg) {
        sugg.classList.add('is-leaving');
        await wait(190);
        if (!panel.isConnected) return;
      }
      const user = el(`<div class="sh-msg sh-msg--user sh-in"><p>${fmt(text)}</p></div>`);
      const typing = el(TYPING);
      typing.classList.add('sh-in', 'sh-in--typing');
      grow(() => { if (sugg) sugg.remove(); list.appendChild(user); list.appendChild(typing); }, 480);
      await reply(text, typing); // AI_THINK_MS counts from the moment the typing indicator is in
      busy = false;
      syncSend();
    }

    function submit() {
      const v = input.value;
      if (!v.trim() || busy) return;
      input.value = '';
      resizeInput();
      syncSend();
      send(v);
    }

    panel.querySelectorAll('.sh-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        if (busy) return;
        chip.classList.add('is-picked');
        send(chip.textContent);
      });
    });
    input.addEventListener('input', () => { syncSend(); resizeInput(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
    });
    sendBtn.addEventListener('click', submit);

    // "Tell me more": opens already sent, in the Wait state, then answers
    if (params.prompt) {
      busy = true;
      syncSend();
      const typing = panel.querySelector('.sh-typing');
      reply(params.prompt, typing).then(() => { busy = false; syncSend(); });
    }
  }

  /* ---------------------------------------------------------
     Add a note
     --------------------------------------------------------- */
  // [tag, width in the Figma frame]
  const TAGS = [
    ['Home all day', 117.068], ['Had guests', 106.956], ['Cold weather', 119.462], ['Working from home', 161.66],
    ['Cooked a lot', 114.55], ['Laundry day', 113.439], ['Away most of day', 147.929], ['Weekend', 92.976], ['Unusual activity', 137.645],
  ];

  App.registerOverlay('add-note', {
    presentation: 'sheet',
    title: 'Add a note',
    className: 'sh-sheet sh-note',
    render: () => `
      <header class="sh-head" data-sheet-grab>
        <h2 class="sh-title">Add a note</h2>
        ${closeBtn('close.svg')}
      </header>
      <div class="sh-note-body">
        <div class="sh-info">
          <img class="sh-info-ico" src="${A}info.svg" alt="" />
          <p>The context you provide will be used by AI to create richer observations and spot patterns that matter to you.</p>
        </div>
        <div class="sh-field">
          <label class="sh-label" for="sh-note-text">What happened today?</label>
          <textarea id="sh-note-text" class="sh-note-input" placeholder="E.g., Had friends over for dinner, worked from home all day, left heating on while away..."></textarea>
          <p class="sh-count" aria-live="polite">0 characters</p>
        </div>
        <div class="sh-tags-block">
          <p class="sh-label">Add context tags (optional)</p>
          <div class="sh-tags">
            ${TAGS.map(([t, w]) => `<button type="button" class="sh-tag" style="min-width:${w}px" aria-pressed="false">${t}</button>`).join('')}
          </div>
        </div>
        <div class="sh-note-actions">
          <button type="button" class="sh-btn sh-btn--ghost" data-close-overlay>Cancel</button>
          <button type="button" class="sh-btn sh-btn--primary sh-save">Save note</button>
        </div>
      </div>`,
    init: (panel, params, ctrl) => {
      guardWrapper(ctrl);
      const input = panel.querySelector('.sh-note-input');
      const count = panel.querySelector('.sh-count');
      input.addEventListener('input', () => {
        const n = input.value.length;
        count.textContent = n + (n === 1 ? ' character' : ' characters');
      });
      panel.querySelectorAll('.sh-tag').forEach((tag) => {
        tag.addEventListener('click', () => {
          const on = !tag.classList.contains('is-on');
          tag.classList.toggle('is-on', on);
          tag.setAttribute('aria-pressed', String(on));
        });
      });
      panel.querySelector('.sh-save').addEventListener('click', () => {
        ctrl.close();
        ctrl.toast('Note saved');
      });
    },
  });

  /* ---------------------------------------------------------
     Share (modal)
     --------------------------------------------------------- */
  const SHARE = {
    weeknights: {
      bg: '#a4f4cf', box: '#00d492',
      title: 'Weeknights used less energy than weekend',
      rows: [['Weekday avg', '11.2 kWh'], ['Weekend avg', '15.8 kWh'], ['Difference', '+41%']],
      summary: 'Monday through Thursday showed lower energy use, especially during daytime hours when you were away.',
      sw: 225,
    },
    mornings: {
      bg: '#ddd6ff', box: '#a684ff',
      title: 'Weekday mornings showed consistent patterns',
      rows: [['Morning peak', '6-8am'], ['Evening peak', '6-9pm'], ['Consistency', '87%']],
      summary: 'Monday through Friday, your apartment used energy in similar ways: peak at 7am, quiet midday, then another peak around 6pm.',
      sw: 207,
    },
    heating: {
      bg: '#f6cfff', box: '#ed6aff',
      title: 'Heating ramped up during cold snaps',
      rows: [['Cold days', '8 of 30'], ['Avg heating', '18.2 kWh/day'], ['vs mild days', '+120%']],
      summary: 'When outdoor temperatures dropped below freezing, your heating system worked harder to maintain comfort.',
      sw: 219,
    },
  };
  const DATE = 'Jan 20, 2025';
  const variantOf = (p) => (SHARE[p && p.variant] ? p.variant : 'weeknights');

  App.registerOverlay('share', {
    presentation: 'modal',
    title: 'Share',
    className: 'sh-share',
    render: (p) => {
      const v = SHARE[variantOf(p)];
      return `
      <header class="sh-share-head">
        <h3 class="sh-share-title">Share</h3>
        ${closeBtn('share-close.svg')}
      </header>
      <div class="sh-share-body">
        <p class="sh-share-lead">Download this insight as an image to share with others.</p>
        <div class="sh-pic" style="--pic-bg:${v.bg};--pic-box:${v.box}">
          <h2 class="sh-pic-title">${v.title}</h2>
          <dl class="sh-pic-rows">
            ${v.rows.map((r) => `<div class="sh-pic-row"><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}
          </dl>
          <div class="sh-pic-box"><p style="width:${v.sw}px">${v.summary}</p></div>
          <p class="sh-pic-date">${DATE}</p>
        </div>
      </div>
      <div class="sh-share-foot">
        <button type="button" class="sh-dl"><img src="${A}download.svg" alt="" /><span>Download Image</span></button>
      </div>`;
    },
    init: (panel, params, ctrl) => {
      guardWrapper(ctrl);
      const variant = variantOf(params);
      const btn = panel.querySelector('.sh-dl');
      btn.addEventListener('click', async () => {
        if (btn.disabled) return;
        btn.disabled = true;
        let ok = false;
        try {
          const blob = await renderCard(panel.querySelector('.sh-pic'));
          if (blob) { saveBlob(blob, `energylm-insight-${variant}.png`); ok = true; }
        } catch (e) { console.warn('[share] image export failed', e); }
        btn.disabled = false;
        if (ok) { ctrl.close(); ctrl.toast('Image downloaded'); }
        else ctrl.toast('Could not create image');
      });
    },
  });

  /* Draws the preview card into a PNG: rounded card, summary box and every
     word of text at the exact position the browser laid it out. */
  async function renderCard(card) {
    if (document.fonts) {
      try { await Promise.all([document.fonts.load('400 16px Inter'), document.fonts.load('500 24px Inter')]); } catch (e) {}
    }
    const S = 3;
    const W = card.offsetWidth, H = card.offsetHeight;
    const cr = card.getBoundingClientRect();
    const k = cr.width / W || 1;
    const rel = (r) => ({ x: (r.left - cr.left) / k, y: (r.top - cr.top) / k, w: r.width / k, h: r.height / k });

    const cv = document.createElement('canvas');
    cv.width = Math.round(W * S);
    cv.height = Math.round(H * S);
    const ctx = cv.getContext('2d');
    ctx.scale(S, S);

    const rrect = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };
    const cs = getComputedStyle(card);
    rrect(0, 0, W, H, parseFloat(cs.borderTopLeftRadius) || 16);
    ctx.fillStyle = cs.backgroundColor;
    ctx.fill();

    const box = card.querySelector('.sh-pic-box');
    const b = rel(box.getBoundingClientRect());
    const bs = getComputedStyle(box);
    rrect(b.x, b.y, b.w, b.h, parseFloat(bs.borderTopLeftRadius) || 14);
    ctx.fillStyle = bs.backgroundColor;
    ctx.fill();

    ctx.textBaseline = 'alphabetic';
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let node;
    while ((node = walker.nextNode())) {
      const st = getComputedStyle(node.parentElement);
      ctx.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      ctx.fillStyle = st.color;
      if ('letterSpacing' in ctx) ctx.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing;
      const re = /\S+/g;
      let m;
      while ((m = re.exec(node.data))) {
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const r = range.getClientRects()[0];
        if (!r) continue;
        const p = rel(r);
        const mt = ctx.measureText(m[0]);
        const asc = mt.fontBoundingBoxAscent || parseFloat(st.fontSize) * 0.96875;
        ctx.fillText(m[0], p.x, p.y + asc);
      }
    }
    return new Promise((res) => cv.toBlob(res, 'image/png'));
  }

  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
})();
