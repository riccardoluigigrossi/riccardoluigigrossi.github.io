/* =========================================================
   Oma prototype runtime
   - screen registry + hash router (#/screen-id)
   - crossfade transitions with staggered element reveal
   - animated nav indicator, modal, toast, hotspot hints
   Screens register themselves with Oma.screen(id, def).
   ========================================================= */
(function () {
  'use strict';

  const DESIGN_W = 1440;
  // Running inside the iPad mockup (index.html) instead of full window (prototype.html)
  const EMBED = window.self !== window.top;
  const post = (msg) => { if (EMBED) { try { window.parent.postMessage(msg, '*'); } catch (e) { /* ignore */ } } };
  const NAV_H = 85;
  const screens = {};
  const order = [];
  const state = {
    user: 'Valo',
    visit: 'review',          // 'review' | 'confirmed' (home "Upcoming visits" card)
    booked: false,            // set once the user books from the options screen
  };
  const stateListeners = new Set();
  let current = null;         // { id, def, el, cleanup }
  let transitioning = false;
  let queued = null;

  /* Tabs in the Oma header. x = icon centre in the 1440 frame. */
  const TABS = [
    { id: 'home',   label: 'How Are You?',     icon: 'nav-home',   x: 259.66, go: 'home' },
    { id: 'book',   label: 'Book Appointment', icon: 'nav-book',   x: 418.0,  go: 'chat' },
    { id: 'health', label: 'Your Health',      icon: 'nav-health', x: 575.88, go: 'health' },
    { id: 'visits', label: 'Your Visits',      icon: 'nav-visits', x: 705.92, go: 'visits' },
    { id: 'info',   label: 'Info',             icon: 'nav-info',   x: 809.92, go: 'email' },
  ];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const raf2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  /* ---------- scale the 1440 canvas to the window ---------- */
  function fit() {
    const w = document.documentElement.clientWidth || window.innerWidth;
    document.documentElement.style.setProperty('--zoom', String(w / DESIGN_W));
  }
  const zoom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--zoom')) || 1;
  // ratio between getBoundingClientRect px and #app local px (depends on how the engine reports zoom)
  function rectScale() {
    const app = document.getElementById('app');
    return app.getBoundingClientRect().width / DESIGN_W || 1;
  }

  /* ---------- header ---------- */
  function buildNav() {
    const nav = document.createElement('header');
    nav.className = 'oma-nav';
    nav.id = 'omaNav';
    nav.innerHTML = `
      <a class="oma-nav__logo" data-go="home" aria-label="Oma, home">
        <img src="assets/brand/oma-logo.svg" width="92.3854" height="29.8732" alt="Oma">
      </a>
      <nav class="oma-nav__tabs" aria-label="Main">
        ${TABS.map((t) => `
          <a class="oma-nav__tab" data-tab="${t.id}" data-go="${t.go}" style="--x:${t.x}px">
            <img src="assets/icons/${t.icon}.svg" width="24" height="24" alt="">
            <span>${t.label}</span>
          </a>`).join('')}
        <span class="oma-nav__ind oma-nav__ind--top"></span>
        <span class="oma-nav__ind oma-nav__ind--bottom"></span>
      </nav>
      <div class="oma-nav__login" data-action="noop" title="Signed in as Valo">
        <img src="assets/icons/login.svg" width="24" height="24" alt=""><span>${state.user}</span>
      </div>
      <div class="oma-nav__lang" data-action="noop" title="Language">
        <span>EN</span><img src="assets/icons/chevron-down-sm.svg" width="24" height="24" alt="">
      </div>`;
    return nav;
  }

  function setNav(def, instant) {
    const nav = $('#omaNav');
    if (!nav) return;
    const show = def.nav !== false;
    nav.classList.toggle('is-hidden', !show);
    nav.className = nav.className.split(' ').filter((c) => !c.startsWith('oma-nav--')).join(' ');
    if (def.navClass) nav.classList.add(...def.navClass.split(' '));
    const tab = TABS.find((t) => t.id === def.tab);
    nav.classList.toggle('no-tab', !tab);
    $$('.oma-nav__tab', nav).forEach((a) => a.classList.toggle('is-active', a.dataset.tab === def.tab));
    if (tab) {
      const inds = $$('.oma-nav__ind', nav);
      if (instant) inds.forEach((i) => (i.style.transition = 'none'));
      const prev = parseFloat(nav.style.getPropertyValue('--ind-x')) || tab.x;
      // a gentle stretch while travelling, settles back to 57px
      const dist = Math.abs(prev - tab.x);
      nav.style.setProperty('--ind-s', instant || dist < 1 ? '1' : String(1 + Math.min(dist / 400, 0.6)));
      nav.style.setProperty('--ind-x', tab.x + 'px');
      if (instant) {
        void nav.offsetWidth;
        inds.forEach((i) => (i.style.transition = ''));
      } else {
        setTimeout(() => nav.style.setProperty('--ind-s', '1'), 260);
      }
    }
  }

  /* ---------- reveal stagger ---------- */
  function prepareReveal(el, base = 170, step = 70, max = 14) {
    $$('[data-reveal]', el).forEach((node, i) => {
      if (node.style.getPropertyValue('--d')) return; // author-defined delay wins
      const d = node.dataset.delay != null ? Number(node.dataset.delay) : base + Math.min(i, max) * step;
      node.style.setProperty('--d', String(d));
    });
  }

  /* ---------- routing ---------- */
  function ctx(params) {
    return { state, params: params || {}, go, set, toast, modal, wait, $, $$ };
  }

  async function go(id, opts = {}) {
    if (!screens[id]) { console.warn('[Oma] unknown screen', id); return; }
    if (transitioning) { queued = [id, opts]; return; }
    if (current && current.id === id && !opts.force) return;
    transitioning = true;

    const def = screens[id];
    const params = opts.params || {};
    const instant = opts.transition === 'instant' || !current;
    const stage = $('#stage');

    const el = document.createElement('section');
    el.className = 'screen is-entering' + (def.className ? ' ' + def.className : '');
    el.dataset.screen = id;
    if (def.height) el.style.setProperty('--h', String(def.height - (def.nav === false ? 0 : NAV_H)));
    el.innerHTML = def.render(ctx(params));
    prepareReveal(el, def.revealBase, def.revealStep);

    const prev = current;
    let prevTop = 0;
    if (prev) {
      prevTop = prev.el.getBoundingClientRect().top;
      prev.el.classList.add('is-leaving');
      prev.el.style.top = '0px';
      if (instant) prev.el.classList.add('instant');
    }
    if (instant) el.classList.add('instant');
    stage.appendChild(el);
    window.scrollTo(0, 0);
    setNav(def, instant && !prev);
    if (prev) {
      // keep the outgoing screen visually still while the page scrolls to top
      // and the header possibly enters/leaves the flow
      const now = prev.el.getBoundingClientRect().top;
      prev.el.style.top = ((prevTop - now) / rectScale()) + 'px';
    }
    document.title = (def.title ? def.title + ' | ' : '') + 'Oma';
    if (opts.push !== false) {
      const hash = '#/' + id;
      if (location.hash !== hash) history.pushState({ id }, '', hash);
    }
    current = { id, def, el, cleanup: null };
    updateMenu();
    post({ type: 'oma:route', id });

    await raf2();
    el.classList.add('is-in');
    if (prev) prev.el.classList.add('is-out');
    try {
      const c = def.mount ? def.mount(el, ctx(params)) : null;
      current.cleanup = typeof c === 'function' ? c : null;
    } catch (e) { console.error(e); }

    await wait(instant ? 0 : 560);
    if (prev) {
      try { prev.cleanup && prev.cleanup(); } catch (e) { console.error(e); }
      prev.el.remove();
    }
    el.classList.remove('is-entering', 'instant');
    el.classList.add('is-static');
    transitioning = false;
    if (queued) { const q = queued; queued = null; go(q[0], q[1]); }
  }

  /* ---------- state ---------- */
  function set(patch) {
    Object.assign(state, patch);
    stateListeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } });
    if (current && current.def.onState) current.def.onState(current.el, ctx());
  }

  /* ---------- modal ---------- */
  function modal({ html, className = '', onMount, dismissible = true } = {}) {
    const layer = document.createElement('div');
    layer.className = 'oma-modal-layer';
    layer.innerHTML = `<div class="oma-modal-backdrop"></div><div class="oma-modal ${className}" role="dialog" aria-modal="true">${html}</div>`;
    $('#app').appendChild(layer);
    const box = $('.oma-modal', layer);
    prepareReveal(box, 220, 60);
    let closed = false;
    const close = async () => {
      if (closed) return; closed = true;
      layer.classList.add('is-closing');
      layer.classList.remove('is-open');
      await wait(380);
      layer.remove();
    };
    if (dismissible) $('.oma-modal-backdrop', layer).addEventListener('click', close);
    requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-open')));
    if (onMount) onMount(box, close);
    return close;
  }

  /* ---------- toast ---------- */
  function toast({ title, body = '', go: target, duration = 6500 } = {}) {
    const t = document.createElement('div');
    t.className = 'oma-toast';
    t.setAttribute('role', 'status');
    t.innerHTML = `
      <div class="oma-toast__icon"><img src="assets/icons/mail.svg" width="28.7503" height="22.9167" alt=""></div>
      <div><div class="oma-toast__title">${title}</div>${body ? `<div class="oma-toast__body">${body}</div>` : ''}</div>
      <button class="oma-toast__close" aria-label="Dismiss">&times;</button>
      <div class="oma-toast__bar"><i style="animation-duration:${duration}ms"></i></div>`;
    $('#app').appendChild(t);
    let gone = false;
    const dismiss = () => {
      if (gone) return; gone = true;
      t.classList.add('is-out');
      setTimeout(() => t.remove(), 520);
    };
    t.addEventListener('click', (e) => {
      e.stopPropagation();
      dismiss();
      if (target && !e.target.closest('.oma-toast__close')) go(target);
    });
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('is-in')));
    setTimeout(dismiss, duration);
    return dismiss;
  }

  /* ---------- global interactions ---------- */
  const INTERACTIVE = 'a,button,input,textarea,select,label,[data-go],[data-action],[role="button"],.hotspot,.proto-menu';
  function onClick(e) {
    const goEl = e.target.closest('[data-go]');
    if (goEl) {
      e.preventDefault();
      go(goEl.dataset.go, { transition: goEl.dataset.transition });
      return;
    }
    if (!e.target.closest(INTERACTIVE) && current) {
      document.body.classList.remove('hint-hotspots');
      void document.body.offsetWidth;
      document.body.classList.add('hint-hotspots');
      clearTimeout(onClick._t);
      onClick._t = setTimeout(() => document.body.classList.remove('hint-hotspots'), 950);
    }
  }

  /* ---------- prototype screen menu ---------- */
  function buildMenu() {
    const m = document.createElement('div');
    m.className = 'proto-menu';
    m.innerHTML = `
      <button class="proto-menu__btn" aria-label="Prototype screens" title="Screens">
        <svg viewBox="0 0 18 18" fill="none" stroke="#0066a1" stroke-width="1.8" stroke-linecap="round"><path d="M3 5h12M3 9h12M3 13h12"/></svg>
      </button>
      <div class="proto-menu__panel" role="menu"></div>`;
    document.body.appendChild(m);
    $('.proto-menu__btn', m).addEventListener('click', (e) => { e.stopPropagation(); m.classList.toggle('is-open'); });
    document.addEventListener('click', (e) => { if (!e.target.closest('.proto-menu')) m.classList.remove('is-open'); });
    m.addEventListener('click', (e) => {
      const item = e.target.closest('.proto-menu__item');
      if (!item) return;
      m.classList.remove('is-open');
      if (item.dataset.reset) { restart(); return; }
      go(item.dataset.id, { force: true });
    });
  }
  function updateMenu() {
    const panel = $('.proto-menu__panel');
    if (!panel) return;
    panel.innerHTML = `<div class="proto-menu__head">Oma prototype screens</div>` +
      order.filter((id) => !screens[id].hidden).map((id, i) => `
        <button class="proto-menu__item${current && current.id === id ? ' is-current' : ''}" data-id="${id}">
          <small>${String(i + 1).padStart(2, '0')}</small><span>${screens[id].title || id}</span>
        </button>`).join('') +
      `<button class="proto-menu__item" data-reset="1"><small>&#8635;</small><span>Restart prototype</span></button>`;
  }

  function restart() {
    set({ visit: 'review', booked: false, confirmationScheduled: false });
    document.querySelectorAll('.oma-toast, .oma-modal-layer').forEach((n) => n.remove());
    go(order[0], { force: true });
  }

  /* ---------- boot ---------- */
  // #/screen-id?key=value  (params are handy for deep links, e.g. #/chat?final=1)
  function parseHash() {
    const m = location.hash.match(/^#\/([\w-]+)(?:\?(.*))?$/) || [];
    const params = {};
    if (m[2]) new URLSearchParams(m[2]).forEach((v, k) => (params[k] = v));
    return { id: m[1], params };
  }

  function start(first) {
    fit();
    window.addEventListener('resize', fit);
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const app = $('#app');
    app.insertBefore(buildNav(), app.firstChild);
    if (EMBED) {
      document.documentElement.classList.add('is-embed');
      window.addEventListener('message', (e) => {
        if (e.source !== window.parent) return;
        const d = e.data || {};
        if (d.type === 'oma:go' && screens[d.id]) go(d.id, { force: true });
        if (d.type === 'oma:restart') restart();
      });
      post({ type: 'oma:ready', screens: order.filter((id) => !screens[id].hidden).map((id) => ({ id, title: screens[id].title || id })) });
    } else {
      buildMenu();
    }
    document.addEventListener('click', onClick);
    window.addEventListener('popstate', () => {
      const r = parseHash();
      if (r.id && screens[r.id]) go(r.id, { push: false, params: r.params });
    });
    const r = parseHash();
    const id = r.id && screens[r.id] ? r.id : (first || order[0]);
    history.replaceState({ id }, '', location.hash && r.id === id ? location.hash : '#/' + id);
    go(id, { push: false, transition: 'instant', params: r.params });
  }

  function screen(id, def) {
    screens[id] = def;
    if (!order.includes(id)) order.push(id);
  }

  window.Oma = { screen, go, set, restart, embed: EMBED, state, onState: (fn) => stateListeners.add(fn), modal, toast, start, wait, prepareReveal, $, $$, screens, order };
})();
