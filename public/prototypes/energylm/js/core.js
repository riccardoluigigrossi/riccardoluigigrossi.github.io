/* =========================================================
   EnergyLM prototype - core router + transitions
   ---------------------------------------------------------
   Screens register themselves:

     App.register('today', {
       tab: 'today',            // tab this screen lives in (tab bar state)
       root: true,              // true for the 4 tab roots
       bg: '#fafafa',           // view background colour
       className: 'td-root',    // extra class on the .view element
       render: (params) => `...html for the scroll area...`,
       chrome: (params) => `...optional html placed OUTSIDE the scroll area (fixed)...`,
       init: (viewEl, params, App) => {}   // optional: wire up local interactions
     });

     App.registerOverlay('ask-ai', {
       presentation: 'sheet' | 'modal',
       className: 'sh-ask',
       render: (params) => `...`,
       init: (panelEl, params, ctrl) => {}  // ctrl: { close, animateHeight(fn), panel, overlay }
     });

   Navigation (declarative, via event delegation):
     data-go-tab="activities"           switch tab
     data-push="saved-insights"         iOS push from the right (back arrow pages)
     data-expand="activity-heating"     card -> full screen expansion (X close pages)
     data-back                          pop the top view (reverses push or expand)
     data-overlay="ask-ai"              open sheet / modal
     data-close-overlay                 close the top overlay
     data-toast="Saved"                 show a toast
     data-params='{"k":"v"}'            JSON params for push / expand / overlay

   Imperative: App.push(id, params), App.expand(id, params, sourceEl), App.back(),
               App.showTab(tab), App.openOverlay(id, params), App.closeOverlay(),
               App.toast(text)
   Deep link:  index.html#screen=activity-heating   |   #overlay=ask-ai   |   #menu
   ========================================================= */
(function () {
  'use strict';

  const TABS = ['today', 'activities', 'patterns', 'you'];
  const screens = {};
  const overlays = {};
  const state = {
    tab: null,
    stacks: { today: [], activities: [], patterns: [], you: [] },
    overlays: [],
    busy: false,
  };

  const EASE_IOS = 'cubic-bezier(0.32, 0.72, 0, 1)';
  const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const DUR_PUSH = 520;
  const DUR_TAB = 400;
  const DUR_EXPAND = 620;
  const DUR_COLLAPSE = 540;

  let screenEl, tabsEl, tabbarEl, overlaysEl, toastsEl, pillEl;

  /* ---------------- helpers ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const stackEl = (tab) => tabsEl.querySelector(`.tab-stack[data-stack="${tab}"]`);
  const topOf = (tab) => { const s = state.stacks[tab]; return s[s.length - 1]; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const finished = (anim) => (anim && anim.finished ? anim.finished.catch(() => {}) : Promise.resolve());

  function parseParams(node) {
    const raw = node && node.getAttribute('data-params');
    if (!raw) return {};
    try { return JSON.parse(raw); } catch (e) { console.warn('Bad data-params', raw); return {}; }
  }

  /* Device scale (desktop frame is scaled to fit the window) */
  function fitDevice() {
    const device = $('#device');
    if (window.innerWidth <= 500) { device.style.transform = ''; return; }
    const s = Math.min(1, (window.innerHeight - 40) / device.offsetHeight, (window.innerWidth - 40) / device.offsetWidth);
    device.style.transform = `translate(-50%, -50%)` + (s < 1 ? ` scale(${s})` : '');
  }
  function screenScale() {
    const r = screenEl.getBoundingClientRect();
    return r.width / screenEl.offsetWidth || 1;
  }
  /* Rect of an element in unscaled screen coordinates */
  function localRect(node) {
    const sr = screenEl.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    const k = screenScale();
    return { top: (r.top - sr.top) / k, left: (r.left - sr.left) / k, width: r.width / k, height: r.height / k };
  }

  /* ---------------- views ---------------- */
  function buildView(id, params) {
    const def = screens[id];
    if (!def) { console.warn('[App] unknown screen:', id); return null; }
    params = params || {};
    const view = document.createElement('div');
    view.className = 'view' + (def.className ? ' ' + def.className : '');
    view.dataset.view = id;
    if (def.bg) view.style.setProperty('--view-bg', def.bg);
    const scroll = document.createElement('div');
    scroll.className = 'view-scroll';
    scroll.innerHTML = def.render ? def.render(params) : '';
    view.appendChild(scroll);
    if (def.chrome) view.insertAdjacentHTML('beforeend', def.chrome(params));
    return view;
  }
  function initView(view, id, params) {
    const def = screens[id];
    if (def && typeof def.init === 'function') {
      try { def.init(view, params || {}, App); } catch (e) { console.error('[App] init failed for', id, e); }
    }
  }
  function ensureRoot(tab) {
    const stack = state.stacks[tab];
    if (stack.length) return stack[0];
    const view = buildView(tab, {});
    if (!view) return null;
    view.classList.add('is-root');
    stackEl(tab).appendChild(view);
    const entry = { id: tab, el: view, params: {}, kind: 'root' };
    stack.push(entry);
    initView(view, tab, {});
    return entry;
  }

  /* ---------------- tab bar ---------------- */
  function updateTabbar(animate) {
    $$('.tab-btn', tabbarEl).forEach((b) => b.classList.toggle('is-active', b.dataset.tab === state.tab));
    const btn = $(`.tab-btn[data-tab="${state.tab}"]`, tabbarEl);
    if (!btn) return;
    pillEl.classList.toggle('no-anim', !animate);
    pillEl.style.width = btn.offsetWidth + 'px';
    pillEl.style.transform = `translateX(${btn.offsetLeft}px)`;
    if (!animate) { void pillEl.offsetWidth; pillEl.classList.remove('no-anim'); }
    syncChrome();
  }
  function syncChrome() {
    const top = state.tab && topOf(state.tab);
    const def = top && screens[top.id];
    tabbarEl.classList.toggle('is-hidden', !!(def && def.hideTabbar));
  }

  function showTab(tab, opts) {
    opts = opts || {};
    if (!TABS.includes(tab)) return;
    if (state.tab === tab) {
      if (opts.fromTabbar) {
        // iOS: tapping the active tab pops to root, or scrolls root to top
        const stack = state.stacks[tab];
        if (stack.length > 1) popToRoot(tab);
        else { const sc = $('.view-scroll', stack[0].el); sc && sc.scrollTo({ top: 0, behavior: 'smooth' }); }
      }
      return;
    }
    if (state.busy && !opts.instant) return;
    const prev = state.tab;
    // Figma: a tab tap always lands on that tab's root screen
    if (!opts.keepStack) resetStack(tab);
    ensureRoot(tab);
    const next = stackEl(tab);
    state.tab = tab;
    next.classList.add('is-active');
    updateTabbar(!!prev && !opts.instant);
    writeHash();
    if (!prev) return;
    const prevEl = stackEl(prev);
    prevEl.classList.remove('is-active');
    if (opts.instant) return;
    // Figma: PUSH left/right following the tab order, nav bar stays put
    const dir = TABS.indexOf(tab) > TABS.indexOf(prev) ? 1 : -1;
    state.busy = true;
    prevEl.classList.add('is-leaving');
    const o = { duration: DUR_TAB, easing: EASE_IOS };
    const a = next.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: 'translateX(0)' }], o);
    prevEl.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-dir * 100}%)` }], o);
    finished(a).then(() => {
      prevEl.classList.remove('is-leaving');
      state.busy = false;
    });
  }

  /* Drop everything above the root of a tab (no animation) */
  function resetStack(tab) {
    const stack = state.stacks[tab];
    while (stack.length > 1) stack.pop().el.remove();
    const root = stack[0];
    if (root) {
      root.el.getAnimations().forEach((a) => a.cancel());
      root.el.style.transform = '';
      root.el.style.visibility = '';
      const dim = $(':scope > .view-dim', root.el);
      if (dim) { dim.getAnimations().forEach((a) => a.cancel()); dim.style.opacity = ''; }
    }
  }

  async function popToRoot(tab) {
    const stack = state.stacks[tab];
    while (stack.length > 2) { const e = stack.splice(1, 1)[0]; e.el.remove(); }
    // reset under-view styles left by push
    if (stack.length > 1) await back();
  }

  /* ---------------- push / back (iOS navigation) ---------------- */
  function addDim(view) {
    let dim = $(':scope > .view-dim', view);
    if (!dim) { dim = document.createElement('div'); dim.className = 'view-dim'; view.appendChild(dim); }
    return dim;
  }

  async function push(id, params, opts) {
    opts = opts || {};
    if (state.busy && !opts.instant) return;
    const def = screens[id];
    const tab = (def && def.tab && opts.ownTab !== false && !opts.stayInTab) ? state.tab : state.tab;
    const under = topOf(tab);
    const view = buildView(id, params);
    if (!view) return;
    view.classList.add('is-pushed');
    stackEl(tab).appendChild(view);
    state.stacks[tab].push({ id, el: view, params: params || {}, kind: 'push' });
    initView(view, id, params);
    syncChrome();
    writeHash();
    if (opts.instant) { under.el.style.transform = 'translateX(-30%)'; under.el.style.visibility = 'hidden'; return; }

    state.busy = true;
    const dim = addDim(under.el);
    const o = { duration: DUR_PUSH, easing: EASE_IOS, fill: 'forwards' };
    const a1 = view.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], o);
    under.el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-30%)' }], o);
    dim.animate([{ opacity: 0 }, { opacity: 0.1 }], o);
    await finished(a1);
    commit(view, 'translateX(0)');
    commit(under.el, 'translateX(-30%)');
    under.el.style.visibility = 'hidden';
    state.busy = false;
  }

  function commit(node, transform) {
    node.getAnimations().forEach((a) => a.cancel());
    node.style.transform = transform === 'translateX(0)' ? '' : transform;
  }

  async function back() {
    if (state.overlays.length) return closeOverlay();
    if (state.busy) return;
    const stack = state.stacks[state.tab];
    if (stack.length <= 1) return;
    const top = stack[stack.length - 1];
    const under = stack[stack.length - 2];
    if (top.kind === 'expand') return collapse(top, under);
    state.busy = true;
    under.el.style.visibility = '';
    const dim = addDim(under.el);
    const o = { duration: 440, easing: EASE_IOS, fill: 'forwards' };
    const cur = currentX(top.el);
    const curU = currentX(under.el);
    const a1 = top.el.animate([{ transform: `translateX(${cur}px)` }, { transform: 'translateX(100%)' }], o);
    under.el.animate([{ transform: `translateX(${curU}px)` }, { transform: 'translateX(0)' }], o);
    dim.animate([{ opacity: parseFloat(getComputedStyle(dim).opacity) || 0.1 }, { opacity: 0 }], o);
    await finished(a1);
    stack.pop();
    top.el.remove();
    commit(under.el, 'translateX(0)');
    dim.getAnimations().forEach((a) => a.cancel());
    dim.style.opacity = '';
    state.busy = false;
    syncChrome();
    writeHash();
  }
  function currentX(node) {
    const t = getComputedStyle(node).transform;
    if (!t || t === 'none') return 0;
    const m = t.match(/matrix\(([^)]+)\)/);
    return m ? parseFloat(m[1].split(',')[4]) : 0;
  }

  /* Interactive edge-swipe back (iOS) for pushed views */
  function setupEdgeSwipe() {
    let drag = null;
    screenEl.addEventListener('pointerdown', (e) => {
      if (state.busy || state.overlays.length) return;
      const stack = state.stacks[state.tab];
      const top = stack[stack.length - 1];
      if (!top || top.kind !== 'push') return;
      const k = screenScale();
      const x = (e.clientX - screenEl.getBoundingClientRect().left) / k;
      if (x > 22) return;
      const under = stack[stack.length - 2];
      under.el.style.visibility = '';
      drag = { id: e.pointerId, x0: e.clientX, t0: performance.now(), top, under, dim: addDim(under.el), k, dx: 0, lastX: e.clientX, lastT: performance.now(), v: 0 };
      [top.el, under.el, drag.dim].forEach((n) => n.getAnimations().forEach((a) => a.cancel()));
      screenEl.setPointerCapture(e.pointerId);
    });
    screenEl.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const W = screenEl.offsetWidth;
      const dx = Math.max(0, (e.clientX - drag.x0) / drag.k);
      const now = performance.now();
      drag.v = ((e.clientX - drag.lastX) / drag.k) / Math.max(1, now - drag.lastT);
      drag.lastX = e.clientX; drag.lastT = now; drag.dx = dx;
      const p = Math.min(1, dx / W);
      drag.top.el.style.transform = `translateX(${dx}px)`;
      drag.under.el.style.transform = `translateX(${-30 * (1 - p)}%)`;
      drag.dim.style.opacity = String(0.1 * (1 - p));
    });
    const end = async (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      const W = screenEl.offsetWidth;
      if (d.dx > W * 0.35 || d.v > 0.45) {
        await back();
      } else {
        const o = { duration: 320, easing: EASE_IOS, fill: 'forwards' };
        const a = d.top.el.animate([{ transform: `translateX(${d.dx}px)` }, { transform: 'translateX(0)' }], o);
        d.under.el.animate([{ transform: getComputedStyle(d.under.el).transform }, { transform: 'translateX(-30%)' }], o);
        d.dim.animate([{ opacity: d.dim.style.opacity || 0 }, { opacity: 0.1 }], o);
        await finished(a);
        commit(d.top.el, 'translateX(0)');
        commit(d.under.el, 'translateX(-30%)');
        d.dim.getAnimations().forEach((x) => x.cancel()); d.dim.style.opacity = '0.1';
        d.under.el.style.visibility = 'hidden';
      }
    };
    screenEl.addEventListener('pointerup', end);
    screenEl.addEventListener('pointercancel', end);
  }

  /* ---------------- expand / collapse (card -> full screen) ---------------- */
  async function expand(id, params, sourceEl, opts) {
    opts = opts || {};
    if (state.busy && !opts.instant) return;
    const tab = state.tab;
    const view = buildView(id, params);
    if (!view) return;
    view.classList.add('is-expanded');
    stackEl(tab).appendChild(view);
    const entry = { id, el: view, params: params || {}, kind: 'expand', source: sourceEl || null };
    state.stacks[tab].push(entry);
    initView(view, id, params);
    syncChrome();
    writeHash();
    if (opts.instant || !sourceEl) {
      if (!opts.instant) {
        view.animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE_OUT });
      }
      return;
    }
    state.busy = true;
    const W = screenEl.offsetWidth, H = screenEl.offsetHeight;
    const r = localRect(sourceEl);
    const rad = parseFloat(getComputedStyle(sourceEl).borderTopLeftRadius) || 24;
    entry.rect = r; entry.radius = rad;
    const from = `inset(${r.top}px ${W - r.left - r.width}px ${H - r.top - r.height}px ${r.left}px round ${rad}px)`;
    const to = `inset(0px 0px 0px 0px round 0px)`;
    const scroll = $('.view-scroll', view);
    const chrome = $$(':scope > :not(.view-scroll)', view);
    const s = r.width / W;
    scroll.style.transformOrigin = '0 0';
    const o = { duration: DUR_EXPAND, easing: EASE_IOS };
    const a1 = view.animate([{ clipPath: from }, { clipPath: to }], o);
    scroll.animate([
      { transform: `translate(${r.left}px, ${r.top}px) scale(${s})`, opacity: 0 },
      { opacity: 1, offset: 0.4 },
      { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
    ], o);
    chrome.forEach((c) => {
      c.style.transformOrigin = '0 0';
      c.animate([
        { transform: `translate(${r.left}px, ${r.top}px) scale(${s})`, opacity: 0 },
        { opacity: 1, offset: 0.4 },
        { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
      ], o);
    });
    // the underlying view recedes a touch, like iOS zoom transitions
    const under = state.stacks[tab][state.stacks[tab].length - 2];
    under && under.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.96)' }], { duration: DUR_EXPAND, easing: EASE_IOS, fill: 'forwards' });
    await finished(a1);
    state.busy = false;
  }

  async function collapse(top, under) {
    state.busy = true;
    const stack = state.stacks[state.tab];
    const view = top.el;
    const W = screenEl.offsetWidth, H = screenEl.offsetHeight;
    const src = top.source && document.contains(top.source) ? top.source : null;
    const scroll = $('.view-scroll', view);
    const chrome = $$(':scope > :not(.view-scroll)', view);
    // undo the receding transform first so we can measure the source in place
    under.el.getAnimations().forEach((a) => a.cancel());
    let r = src ? localRect(src) : null;
    const rad = top.radius || 24;
    if (r && (r.top > H || r.top + r.height < 0)) r = null;
    under.el.animate([{ transform: 'scale(0.96)' }, { transform: 'scale(1)' }], { duration: DUR_COLLAPSE, easing: EASE_IOS });
    if (!r) {
      const a = view.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.96)' }], { duration: 320, easing: EASE_OUT, fill: 'forwards' });
      await finished(a);
    } else {
      const to = `inset(${r.top}px ${W - r.left - r.width}px ${H - r.top - r.height}px ${r.left}px round ${rad}px)`;
      const s = r.width / W;
      const o = { duration: DUR_COLLAPSE, easing: EASE_IOS, fill: 'forwards' };
      const st = scroll.scrollTop;
      scroll.style.transformOrigin = `0 ${st}px`;
      const a = view.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: to }], o);
      scroll.animate([
        { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
        { opacity: 0, offset: 0.45 },
        { transform: `translate(${r.left}px, ${r.top}px) scale(${s})`, opacity: 0 },
      ], o);
      chrome.forEach((c) => c.animate([
        { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
        { opacity: 0, offset: 0.35 },
        { transform: `translate(${r.left}px, ${r.top}px) scale(${s})`, opacity: 0 },
      ], o));
      await finished(a);
    }
    stack.pop();
    view.remove();
    state.busy = false;
    syncChrome();
    writeHash();
  }

  /* ---------------- overlays (sheets + modals) ---------------- */
  function openOverlay(id, params, opts) {
    opts = opts || {};
    const def = overlays[id];
    if (!def) { console.warn('[App] unknown overlay:', id); return; }
    params = params || {};
    // a toast still on screen would sit on top of the new sheet: let it go
    $$('.toast', toastsEl).forEach((t) => { t.classList.remove('is-in'); setTimeout(() => t.remove(), 450); });
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.dataset.overlayId = id;
    wrap.innerHTML = '<div class="overlay-backdrop"></div>';
    const panel = document.createElement('div');
    panel.className = (def.presentation === 'modal' ? 'modal' : 'sheet') + (def.className ? ' ' + def.className : '');
    panel.innerHTML = def.render ? def.render(params) : '';
    wrap.appendChild(panel);
    overlaysEl.appendChild(wrap);
    const entry = { id, wrap, panel, def, params };
    state.overlays.push(entry);
    const ctrl = {
      panel, overlay: wrap, params,
      close: () => closeOverlay(entry),
      animateHeight: (mutate, ms) => animateHeight(panel, mutate, ms),
      toast,
    };
    entry.ctrl = ctrl;
    if (typeof def.init === 'function') {
      try { def.init(panel, params, ctrl); } catch (e) { console.error('[App] overlay init failed', id, e); }
    }
    if (opts.instant) { wrap.classList.add('is-open'); return ctrl; }
    void wrap.offsetWidth;
    requestAnimationFrame(() => wrap.classList.add('is-open'));
    $('.overlay-backdrop', wrap).addEventListener('click', () => { if (def.dismissible !== false) closeOverlay(entry); });
    if (def.presentation !== 'modal') setupSheetDrag(entry);
    return ctrl;
  }

  function closeOverlay(entry) {
    entry = entry || state.overlays[state.overlays.length - 1];
    if (!entry) return Promise.resolve();
    const i = state.overlays.indexOf(entry);
    if (i < 0) return Promise.resolve();
    state.overlays.splice(i, 1);
    const { wrap, panel, def } = entry;
    panel.classList.remove('is-dragging');
    panel.style.transform = '';
    wrap.classList.remove('is-open');
    wrap.style.pointerEvents = 'none';
    if (def.onClose) { try { def.onClose(panel, entry.params); } catch (e) {} }
    return new Promise((res) => setTimeout(() => { wrap.remove(); res(); }, 520));
  }

  function animateHeight(panel, mutate, ms) {
    const h0 = panel.getBoundingClientRect().height / screenScale();
    mutate && mutate();
    const h1 = panel.getBoundingClientRect().height / screenScale();
    if (Math.abs(h1 - h0) < 1) return Promise.resolve();
    const a = panel.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: ms || 460, easing: EASE_IOS });
    return finished(a);
  }

  /* Drag a sheet down to dismiss. Handle area: [data-sheet-grab] or the first child. */
  function setupSheetDrag(entry) {
    const { panel } = entry;
    let d = null;
    panel.addEventListener('pointerdown', (e) => {
      const grab = e.target.closest('[data-sheet-grab]');
      if (!grab || e.target.closest('button, a, input, textarea, [data-no-drag]')) return;
      d = { id: e.pointerId, y0: e.clientY, dy: 0, k: screenScale(), t: performance.now(), lastY: e.clientY, v: 0 };
      panel.classList.add('is-dragging');
      panel.setPointerCapture(e.pointerId);
    });
    panel.addEventListener('pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return;
      const raw = (e.clientY - d.y0) / d.k;
      const dy = raw > 0 ? raw : raw / 6; // rubber band upwards
      const now = performance.now();
      d.v = ((e.clientY - d.lastY) / d.k) / Math.max(1, now - d.t);
      d.lastY = e.clientY; d.t = now; d.dy = dy;
      panel.style.transform = `translateY(${dy}px)`;
      const bd = $('.overlay-backdrop', entry.wrap);
      bd.style.opacity = String(Math.max(0, 1 - Math.max(0, dy) / panel.offsetHeight));
    });
    const end = (e) => {
      if (!d || e.pointerId !== d.id) return;
      const done = d.dy > panel.offsetHeight * 0.3 || d.v > 0.6;
      d = null;
      panel.classList.remove('is-dragging');
      const bd = $('.overlay-backdrop', entry.wrap);
      bd.style.opacity = '';
      if (done) closeOverlay(entry);
      else panel.style.transform = '';
    };
    panel.addEventListener('pointerup', end);
    panel.addEventListener('pointercancel', end);
  }

  /* ---------------- toast ---------------- */
  function toast(text, icon) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = (icon || '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5l3 3 6-7" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>') + `<span>${text}</span>`;
    toastsEl.appendChild(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('is-in')));
    setTimeout(() => { t.classList.remove('is-in'); setTimeout(() => t.remove(), 450); }, 1900);
  }

  /* ---------------- event delegation ---------------- */
  function onClick(e) {
    const t = e.target;
    const tabBtn = t.closest('.tab-btn');
    if (tabBtn) { showTab(tabBtn.dataset.tab, { fromTabbar: true }); return; }

    const n = t.closest('[data-go-tab],[data-push],[data-expand],[data-back],[data-overlay],[data-close-overlay],[data-toast]');
    if (!n || !screenEl.contains(n)) return;
    if (n.hasAttribute('data-close-overlay')) { e.preventDefault(); closeOverlay(); return; }
    if (n.hasAttribute('data-back')) { e.preventDefault(); back(); return; }
    if (n.hasAttribute('data-overlay')) { e.preventDefault(); openOverlay(n.getAttribute('data-overlay'), parseParams(n)); return; }
    if (n.hasAttribute('data-push')) { e.preventDefault(); push(n.getAttribute('data-push'), parseParams(n)); return; }
    if (n.hasAttribute('data-expand')) { e.preventDefault(); expand(n.getAttribute('data-expand'), parseParams(n), n); return; }
    if (n.hasAttribute('data-go-tab')) { e.preventDefault(); goTab(n.getAttribute('data-go-tab')); return; }
    if (n.hasAttribute('data-toast')) { toast(n.getAttribute('data-toast')); return; }
  }

  /* Jump to another tab from inside content (closes overlays first) */
  async function goTab(tab) {
    if (state.overlays.length) await closeOverlay();
    showTab(tab);
  }

  /* ---------------- deep links + dev menu ---------------- */
  let applyingHash = false;
  function writeHash() {
    if (applyingHash || !state.tab) return;
    const top = topOf(state.tab);
    const id = top ? top.id : state.tab;
    try { history.replaceState(null, '', '#screen=' + encodeURIComponent(id)); } catch (e) {}
  }
  function readHash() {
    const h = new URLSearchParams(location.hash.replace(/^#/, ''));
    return { screen: h.get('screen'), overlay: h.get('overlay'), params: h.get('params'), scroll: h.get('scroll'), menu: h.has('menu') };
  }
  function openScreenDirect(id, params) {
    const def = screens[id];
    if (!def) return;
    applyingHash = true;
    if (TABS.includes(id)) { showTab(id, { instant: true }); applyingHash = false; return; }
    const tab = def.tab || 'today';
    showTab(tab, { instant: true });
    if (def.parent && def.parent !== tab) openScreenDirect(def.parent);
    if (def.via === 'push') push(id, params, { instant: true });
    else expand(id, params, null, { instant: true });
    applyingHash = false;
    writeHash();
  }

  function buildDevMenu() {
    const m = document.createElement('div');
    m.className = 'devmenu';
    const groups = {};
    Object.values(screens).forEach((s) => { (groups[s.tab || 'other'] = groups[s.tab || 'other'] || []).push(s); });
    let html = '';
    Object.keys(groups).forEach((g) => {
      html += `<h4>${g}</h4>` + groups[g].map((s) => `<button data-dev-screen="${s.id}">${s.title || s.id}</button>`).join('');
    });
    html += '<h4>overlays</h4>' + Object.values(overlays).map((o) => `<button data-dev-overlay="${o.id}">${o.title || o.id}</button>`).join('');
    m.innerHTML = html;
    document.body.appendChild(m);
    m.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.devScreen) { location.hash = 'screen=' + b.dataset.devScreen; location.reload(); }
      if (b.dataset.devOverlay) openOverlay(b.dataset.devOverlay, {});
    });
    document.addEventListener('keydown', (e) => {
      if (e.target.closest && e.target.closest('input, textarea')) return;
      if (e.key === 'm' || e.key === '?') m.classList.toggle('is-open');
    });
    if (readHash().menu) m.classList.add('is-open');
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.innerHTML = '<b>EnergyLM</b> prototype. Press <b>M</b> for the screen list.';
    document.body.appendChild(hint);
  }

  /* ---------------- start ---------------- */
  function start() {
    screenEl = $('#screen');
    tabsEl = $('#tabs');
    tabbarEl = $('#tabbar');
    overlaysEl = $('#overlays');
    toastsEl = $('#toasts');
    pillEl = $('.tab-pill', tabbarEl);

    fitDevice();
    window.addEventListener('resize', fitDevice);
    screenEl.addEventListener('click', onClick);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') back();
    });
    setupEdgeSwipe();

    const h = readHash();
    let params = {};
    if (h.params) { try { params = JSON.parse(h.params); } catch (e) {} }
    if (h.screen && screens[h.screen]) openScreenDirect(h.screen, params);
    else showTab('today', { instant: true });
    if (h.scroll) { const t = topOf(state.tab); const sc = t && $('.view-scroll', t.el); if (sc) sc.scrollTop = +h.scroll; }
    if (h.overlay && overlays[h.overlay]) openOverlay(h.overlay, params, { instant: false });

    // wait for fonts so the pill measures the final label widths
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => updateTabbar(false));
    buildDevMenu();
  }

  const App = {
    register(id, def) { screens[id] = Object.assign({ id }, def); },
    registerOverlay(id, def) { overlays[id] = Object.assign({ id }, def); },
    start, showTab, push, back, expand, openOverlay, closeOverlay, toast, goTab,
    animateHeight,
    get state() { return state; },
    get screens() { return screens; },
    get overlays() { return overlays; },
    wait,
  };
  window.App = App;
})();
