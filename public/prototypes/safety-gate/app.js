/* Safety Gate - prototype interactions
   - Splash, then homepage
   - Tap the Charmast card: push to the alert detail page (iOS style, with parallax)
   - Back to alerts / Safari back / swipe from the left edge / browser back: pop back
   - Safari bottom bar collapses on scroll down and expands on scroll up
   - Mouse drag scrolls with momentum and rubber-band edges, like a finger on a phone
   - Technical details accordion */

(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const root = document.documentElement;
  const isNative = root.classList.contains('is-native');
  // Portfolio: true inside the product page's frame.
  const embedded = window.self !== window.top;

  const screenEl = $('#screen');
  const pageHome = $('#pageHome');
  const pageDetail = $('#pageDetail');
  const scrollHome = $('#scrollHome');
  const scrollDetail = $('#scrollDetail');
  const dimHome = $('#dimHome');
  const safari = $('#safari');
  const progressBar = $('#safariProgress');
  const btnForward = $('#safariForward');
  const splash = $('#splash');
  const tech = $('#tech');
  const techPanel = $('#techPanel');
  const techToggle = tech.querySelector('.tech-toggle');
  const searchInput = $('#searchInput');

  const EASE_IOS = 'cubic-bezier(0.32, 0.72, 0, 1)';
  const PUSH_MS = 540;
  const PARALLAX = 0.3;   // the page underneath moves at 30% speed
  const DIM = 0.1;        // and darkens slightly, like UINavigationController
  const ALERT_HASH = '#alert/charmast-portable-charger';
  const BASE_URL = location.pathname + location.search;

  const state = {
    page: 'home',
    animating: false,
    forwardAvailable: false,
    splashDone: false,
  };

  let scale = 1;

  /* ---------------- Fit the device to the window ---------------- */

  function fit() {
    if (isNative) return;
    const barSpace = 72;
    const s = Math.min(1, (innerHeight - 36 - barSpace) / 892, (innerWidth - 32) / 441);
    scale = Math.max(0.35, s);
    root.style.setProperty('--scale', scale);
  }
  fit();
  addEventListener('resize', fit);

  function toLocal(e) {
    const r = screenEl.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const screenW = () => screenEl.clientWidth;
  const activeScroller = () => (state.page === 'detail' ? scrollDetail : scrollHome);
  const statusInset = () => parseFloat(getComputedStyle(scrollHome).paddingTop) || 0;
  const maxScroll = (el) => el.scrollHeight - el.clientHeight;

  /* ---------------- Safari chrome ---------------- */

  function setCollapsed(c) {
    if (isNative) return;
    safari.classList.toggle('is-collapsed', c);
  }

  function showLoadProgress() {
    if (isNative) return;
    progressBar.getAnimations().forEach((a) => a.cancel());
    progressBar.animate(
      [
        { transform: 'scaleX(0)', opacity: 1 },
        { transform: 'scaleX(0.55)', opacity: 1, offset: 0.3 },
        { transform: 'scaleX(0.85)', opacity: 1, offset: 0.62 },
        { transform: 'scaleX(1)', opacity: 1, offset: 0.82 },
        { transform: 'scaleX(1)', opacity: 0 },
      ],
      { duration: 950, easing: 'ease-out' }
    );
  }

  function updateSafariButtons() {
    btnForward.classList.toggle('is-disabled', !(state.page === 'home' && state.forwardAvailable));
  }

  // Collapse after ~24px of downward travel, expand after ~24px upward (like Safari).
  function onScroll(e) {
    const el = e.currentTarget;
    const y = el.scrollTop;
    const dy = y - (el._lastY || 0);
    el._lastY = y;
    if (el !== activeScroller() || state.animating) return;
    if (y <= 12) {
      el._acc = 0;
      setCollapsed(false);
      return;
    }
    if (!dy) return;
    el._acc = Math.sign(dy) === Math.sign(el._acc || 0) ? el._acc + dy : dy;
    if (el._acc > 24) setCollapsed(true);
    else if (el._acc < -24) setCollapsed(false);
  }
  scrollHome.addEventListener('scroll', onScroll, { passive: true });
  scrollDetail.addEventListener('scroll', onScroll, { passive: true });

  /* ---------------- Page transitions ---------------- */

  function applyProgress(p) {
    const w = screenW();
    pageDetail.style.transform = `translate3d(${(1 - p) * w}px,0,0)`;
    pageHome.style.transform = `translate3d(${-PARALLAX * w * p}px,0,0)`;
    dimHome.style.opacity = String(DIM * p);
  }

  function clearTransforms() {
    pageDetail.style.transform = '';
    pageHome.style.transform = '';
    dimHome.style.opacity = '0';
  }

  function cancelPageAnimations() {
    [pageHome, pageDetail, dimHome].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  }

  // Resolves true when the animation ran to the end, false when it was cancelled (restart).
  function animateProgress(from, to, duration, easing = EASE_IOS) {
    const w = screenW();
    applyProgress(from);
    const opts = { duration, easing, fill: 'forwards' };
    const anims = [
      pageDetail.animate(
        [{ transform: `translate3d(${(1 - from) * w}px,0,0)` }, { transform: `translate3d(${(1 - to) * w}px,0,0)` }],
        opts
      ),
      pageHome.animate(
        [{ transform: `translate3d(${-PARALLAX * w * from}px,0,0)` }, { transform: `translate3d(${-PARALLAX * w * to}px,0,0)` }],
        opts
      ),
      dimHome.animate([{ opacity: DIM * from }, { opacity: DIM * to }], opts),
    ];
    return Promise.all(anims.map((a) => a.finished)).then(
      () => {
        applyProgress(to);
        anims.forEach((a) => a.cancel());
        return true;
      },
      () => false
    );
  }

  async function openDetail({ from = 0, instant = false, fresh = true } = {}) {
    if (from === 0 && (state.page === 'detail' || state.animating)) return false;
    stopInertia();
    state.animating = true;
    if (from === 0 && fresh) {
      scrollDetail.scrollTop = 0;
      scrollDetail._lastY = 0;
      resetTech();
    }
    pageDetail.hidden = false;
    pageDetail.inert = false;
    setCollapsed(false);
    showLoadProgress();
    if (instant) applyProgress(1);
    else if (!(await animateProgress(from, 1, PUSH_MS * (1 - from * 0.5)))) return false;
    pageHome.inert = true;
    state.page = 'detail';
    state.animating = false;
    updateSafariButtons();
    return true;
  }

  async function closeDetail({ from = 1, duration, instant = false } = {}) {
    if (state.page !== 'detail') return false;
    if (from === 1 && state.animating) return false;
    stopInertia();
    state.animating = true;
    pageHome.inert = false;
    setCollapsed(false);
    if (!instant) {
      const ms = duration || Math.max(260, PUSH_MS * from);
      if (!(await animateProgress(from, 0, ms))) return false;
    }
    pageDetail.hidden = true;
    pageDetail.inert = true;
    clearTransforms();
    state.page = 'home';
    state.forwardAvailable = true;
    state.animating = false;
    updateSafariButtons();
    return true;
  }

  /* ---------------- Browser history ----------------
     Opening the alert adds a history entry, so the phone's own Back button and
     edge swipe return to the homepage instead of leaving the prototype. */

  const hist = { pushed: false, canForward: false, ignorePops: 0 };

  function safeHistory(fn) {
    if (embedded) return false; // Portfolio: keep the visitor's own history untouched.
    try { fn(); return true; } catch (_) { return false; } // some browsers block this on file://
  }

  function historyOpened() {
    if (safeHistory(() => history.pushState({ sg: 'detail' }, '', ALERT_HASH))) {
      hist.pushed = true;
      hist.canForward = false;
    }
  }

  function historyClosed() {
    if (hist.pushed) {
      hist.pushed = false;
      hist.ignorePops += 1;
      hist.canForward = true;
      history.back();
    } else {
      safeHistory(() => history.replaceState(null, '', BASE_URL));
    }
  }

  function historyForward() {
    if (hist.canForward) {
      hist.canForward = false;
      hist.pushed = true;
      hist.ignorePops += 1;
      history.forward();
    } else {
      historyOpened();
    }
  }

  addEventListener('popstate', function onPop() {
    if (hist.ignorePops > 0) {
      hist.ignorePops -= 1;
      return;
    }
    if (state.animating) {
      setTimeout(onPop, 120);
      return;
    }
    const wantDetail = location.hash.startsWith('#alert');
    if (wantDetail && state.page === 'home') {
      hist.pushed = true;
      hist.canForward = false;
      openDetail({ instant: isNative, fresh: false });
    } else if (!wantDetail && state.page === 'detail') {
      hist.pushed = false;
      hist.canForward = true;
      closeDetail({ instant: isNative }); // Safari on a real phone already animated its own swipe
    }
  });

  // UI entry points
  function goDetail() {
    state.forwardAvailable = false;
    openDetail().then((ok) => { if (ok) historyOpened(); });
  }

  function goBack(prepareHome) {
    if (state.page !== 'detail' || state.animating) return;
    if (prepareHome) prepareHome();
    closeDetail().then((ok) => { if (ok) historyClosed(); });
  }

  function goForward() {
    if (state.page !== 'home' || !state.forwardAvailable || state.animating) return;
    openDetail({ fresh: false }).then((ok) => { if (ok) historyForward(); });
  }

  /* ---------------- Technical details accordion ---------------- */

  let techDone = null;

  function toggleTech() {
    const open = !tech.classList.contains('is-open');
    if (techDone) {
      techPanel.removeEventListener('transitionend', techDone);
      techDone = null;
    }
    if (open) {
      const target = techPanel.scrollHeight;
      techPanel.style.height = techPanel.getBoundingClientRect().height / scale + 'px';
      void techPanel.offsetHeight;
      techPanel.style.height = target + 'px';
      tech.classList.add('is-open');
      techDone = (ev) => {
        if (ev.target !== techPanel || ev.propertyName !== 'height') return;
        techPanel.removeEventListener('transitionend', techDone);
        techDone = null;
        if (tech.classList.contains('is-open')) techPanel.style.height = 'auto';
      };
      techPanel.addEventListener('transitionend', techDone);
      revealIfHidden(target);
    } else {
      techPanel.style.height = techPanel.getBoundingClientRect().height / scale + 'px';
      void techPanel.offsetHeight;
      techPanel.style.height = '0px';
      tech.classList.remove('is-open');
    }
    techToggle.setAttribute('aria-expanded', String(open));
  }

  function resetTech() {
    if (techDone) {
      techPanel.removeEventListener('transitionend', techDone);
      techDone = null;
    }
    tech.classList.remove('is-open');
    techPanel.style.height = '0px';
    techToggle.setAttribute('aria-expanded', 'false');
  }

  // After opening, nudge the page so the new content is not hidden behind the Safari bar.
  function revealIfHidden(extra) {
    const sRect = screenEl.getBoundingClientRect();
    const tRect = tech.getBoundingClientRect();
    const bottomLocal = (tRect.bottom - sRect.top) / scale + extra;
    const chrome = isNative ? 0 : 132;
    const visibleBottom = screenEl.clientHeight - chrome - 16;
    const diff = bottomLocal - visibleBottom;
    if (diff > 0) {
      setTimeout(() => scrollDetail.scrollBy({ top: diff, behavior: 'smooth' }), 120);
    }
  }

  /* ---------------- Splash ---------------- */

  let splashTimers = [];
  const later = (fn, ms) => splashTimers.push(setTimeout(fn, ms));
  const clearSplashTimers = () => { splashTimers.forEach(clearTimeout); splashTimers = []; };

  function runSplash() {
    clearSplashTimers();
    state.splashDone = false;
    safari.classList.add('is-hidden');
    scrollHome.classList.remove('is-entering');
    splash.style.transition = 'none';
    splash.style.display = '';
    splash.classList.remove('is-out', 'is-in');
    void splash.offsetWidth;
    splash.style.transition = '';
    requestAnimationFrame(() => requestAnimationFrame(() => splash.classList.add('is-in')));
    later(endSplash, 1900);
  }

  function endSplash() {
    if (state.splashDone) return;
    clearSplashTimers();
    state.splashDone = true;
    splash.classList.add('is-out');
    scrollHome.classList.add('is-entering');
    later(() => safari.classList.remove('is-hidden'), 160);
    later(() => scrollHome.classList.remove('is-entering'), 1100);
    later(() => { splash.style.display = 'none'; }, 700);
  }

  function hideSplashNow() {
    clearSplashTimers();
    state.splashDone = true;
    splash.classList.add('is-out');
    splash.style.display = 'none';
    safari.classList.remove('is-hidden');
  }

  /* ---------------- Restart ---------------- */

  function restart({ splash: withSplash = true } = {}) {
    stopInertia();
    cancelBounce(scrollHome);
    cancelBounce(scrollDetail);
    cancelPageAnimations();
    drag = null;
    suppressClick = false;
    pressEnd(0);
    state.page = 'home';
    state.animating = false;
    state.forwardAvailable = false;
    pageDetail.hidden = true;
    pageDetail.inert = true;
    pageHome.inert = false;
    clearTransforms();
    scrollHome.scrollTop = 0;
    scrollDetail.scrollTop = 0;
    scrollHome._lastY = scrollDetail._lastY = 0;
    scrollHome._acc = scrollDetail._acc = 0;
    const chips = $('.chips');
    if (chips) chips.scrollLeft = 0;
    resetTech();
    searchInput.value = '';
    searchInput.blur();
    setCollapsed(false);
    updateSafariButtons();
    hist.pushed = false;
    hist.canForward = false;
    safeHistory(() => history.replaceState(null, '', BASE_URL));
    if (withSplash) runSplash();
    else hideSplashNow();
  }

  /* ---------------- Press feedback ---------------- */

  let pressed = null;
  let pressTimer = null;

  function pressStart(target) {
    const el = target.closest('.pressable, .safari-controls button');
    if (!el || el.classList.contains('is-disabled')) return;
    pressed = el;
    clearTimeout(pressTimer);
    el.classList.add('is-pressed');
  }

  function pressEnd(delay = 110) {
    if (!pressed) return;
    const el = pressed;
    pressed = null;
    if (!delay) el.classList.remove('is-pressed');
    else pressTimer = setTimeout(() => el.classList.remove('is-pressed'), delay);
  }

  /* ---------------- Rubber band (overscroll) ---------------- */

  // iOS rubber-band curve: resistance grows with distance.
  const rubber = (x, dim) => (1 - 1 / ((Math.abs(x) * 0.55) / dim + 1)) * dim * Math.sign(x);

  function setBounce(el, px) {
    el._bounce = px;
    el.style.transform = px ? `translate3d(0,${px}px,0)` : '';
  }

  function cancelBounce(el) {
    if (el._bounceAnim) el._bounceAnim.cancel();
    el._bounceAnim = null;
    setBounce(el, 0);
  }

  function releaseBounce(el, ms = 520) {
    const from = el._bounce || 0;
    if (!from) return;
    if (el._bounceAnim) el._bounceAnim.cancel();
    const anim = el.animate(
      [{ transform: `translate3d(0,${from}px,0)` }, { transform: 'translate3d(0,0,0)' }],
      { duration: ms, easing: EASE_IOS }
    );
    el._bounceAnim = anim;
    setBounce(el, 0);
    anim.finished.then(() => { if (el._bounceAnim === anim) el._bounceAnim = null; }, () => {});
  }

  // Momentum that hits an edge overshoots a little and springs back.
  function kickBounce(el, v) {
    const amp = clamp(v * 26, -64, 64);
    if (Math.abs(amp) < 4) return;
    if (el._bounceAnim) el._bounceAnim.cancel();
    const anim = el.animate(
      [
        { transform: 'translate3d(0,0,0)' },
        { transform: `translate3d(0,${amp}px,0)`, offset: 0.28, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' },
        { transform: 'translate3d(0,0,0)' },
      ],
      { duration: 620, easing: EASE_IOS }
    );
    el._bounceAnim = anim;
    anim.finished.then(() => { if (el._bounceAnim === anim) el._bounceAnim = null; }, () => {});
  }

  /* ---------------- Mouse drag: scroll with momentum, edge swipe back ---------------- */

  let drag = null;
  let suppressClick = false;
  let inertia = null;

  function stopInertia() {
    if (inertia) cancelAnimationFrame(inertia.raf);
    inertia = null;
  }

  function velocityFrom(samples, axis) {
    const now = performance.now();
    const recent = samples.filter((s) => now - s.t < 90);
    if (recent.length < 2) return 0;
    const a = recent[0];
    const b = recent[recent.length - 1];
    const dt = b.t - a.t;
    if (dt <= 0) return 0;
    return (b[axis] - a[axis]) / dt; // px per ms, finger direction
  }

  function startInertia(el, axis, fingerV) {
    stopInertia();
    let v = -fingerV; // content moves opposite to the finger
    if (Math.abs(v) < 0.08) return;
    v = clamp(v, -6, 6);
    let last = performance.now();
    const prop = axis === 'y' ? 'scrollTop' : 'scrollLeft';
    const max = axis === 'y' ? maxScroll(el) : el.scrollWidth - el.clientWidth;
    const step = (now) => {
      const dt = Math.min(34, now - last);
      last = now;
      v *= Math.pow(0.998, dt); // UIScrollView normal deceleration rate
      const next = el[prop] + v * dt;
      el[prop] = clamp(next, 0, max);
      if (next <= 0 || next >= max) {
        inertia = null;
        if (axis === 'y') kickBounce(el, -v);
        return;
      }
      if (Math.abs(v) < 0.015) {
        inertia = null;
        return;
      }
      inertia.raf = requestAnimationFrame(step);
    };
    inertia = { raf: requestAnimationFrame(step) };
  }

  screenEl.addEventListener('dragstart', (e) => e.preventDefault());

  screenEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    pressStart(e.target);
    if (isNative || e.pointerType !== 'mouse') return;
    stopInertia();
    const pt = toLocal(e);
    const scroller = e.target.closest('.scroller');
    const h = e.target.closest('[data-hscroll]');
    if (scroller && scroller._bounceAnim) cancelBounce(scroller);
    drag = {
      id: e.pointerId,
      x0: pt.x,
      y0: pt.y,
      dx: 0,
      dy: 0,
      scroller,
      h,
      input: e.target.closest('input'),
      st0: scroller ? scroller.scrollTop : 0,
      sl0: h ? h.scrollLeft : 0,
      mode: null,
      edge: state.page === 'detail' && !state.animating && pt.x < 32,
      samples: [{ t: performance.now(), x: pt.x, y: pt.y }],
    };
  });

  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const pt = toLocal(e);
    const dx = pt.x - drag.x0;
    const dy = pt.y - drag.y0;
    drag.dx = dx;
    drag.dy = dy;
    drag.samples.push({ t: performance.now(), x: pt.x, y: pt.y });
    if (drag.samples.length > 12) drag.samples.shift();

    if (!drag.mode) {
      if (Math.hypot(dx, dy) < 5) return;
      const horizontal = Math.abs(dx) > Math.abs(dy);
      if (drag.input && horizontal) { drag = null; return; } // let the text field handle it
      if (drag.edge && horizontal && dx > 0) drag.mode = 'swipe';
      else if (drag.h && horizontal) drag.mode = 'h';
      else if (drag.scroller && !state.animating) drag.mode = 'v';
      else drag.mode = 'none';
      suppressClick = true;
      pressEnd(0);
      if (drag.input) drag.input.blur();
      try { screenEl.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      if (drag.mode === 'swipe') {
        state.animating = true;
        pageHome.inert = false;
      }
    }

    if (drag.mode === 'v') {
      const el = drag.scroller;
      const want = drag.st0 - dy;
      const max = maxScroll(el);
      if (want < 0) {
        el.scrollTop = 0;
        setBounce(el, rubber(-want, el.clientHeight));
      } else if (want > max) {
        el.scrollTop = max;
        setBounce(el, -rubber(want - max, el.clientHeight));
      } else {
        if (el._bounce) setBounce(el, 0);
        el.scrollTop = want;
      }
    } else if (drag.mode === 'h') {
      drag.h.scrollLeft = drag.sl0 - dx;
    } else if (drag.mode === 'swipe') {
      applyProgress(clamp(1 - dx / screenW(), 0, 1));
    }
  });

  function endDrag(e) {
    pressEnd();
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag;
    drag = null;
    if (d.mode === 'v') {
      if (d.scroller._bounce) releaseBounce(d.scroller);
      else startInertia(d.scroller, 'y', velocityFrom(d.samples, 'y'));
    } else if (d.mode === 'h') {
      startInertia(d.h, 'x', velocityFrom(d.samples, 'x'));
    } else if (d.mode === 'swipe') {
      const p = clamp(1 - d.dx / screenW(), 0, 1);
      const vx = velocityFrom(d.samples, 'x');
      state.animating = false;
      const complete = vx > 0.3 || (vx > -0.3 && p < 0.5);
      if (complete) {
        closeDetail({ from: p, duration: Math.max(220, 460 * p) }).then((ok) => { if (ok) historyClosed(); });
      } else {
        state.animating = true;
        animateProgress(p, 1, 340).then((ok) => {
          if (!ok) return;
          state.animating = false;
          pageHome.inert = true;
        });
      }
    }
    if (d.mode) setTimeout(() => { suppressClick = false; }, 0);
  }
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);

  screenEl.addEventListener('wheel', stopInertia, { passive: true });

  /* ---------------- Actions ---------------- */

  screenEl.addEventListener('click', (e) => {
    if (suppressClick) {
      e.preventDefault();
      e.stopPropagation();
      suppressClick = false;
      return;
    }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (el.tagName === 'A') e.preventDefault();
    switch (el.dataset.action) {
      case 'open-detail':
        goDetail();
        break;
      case 'back':
      case 'safari-back':
        goBack();
        break;
      case 'safari-forward':
        goForward();
        break;
      case 'toggle-tech':
        toggleTech();
        break;
      case 'view-all':
        goBack(() => { scrollHome.scrollTop = $('#recentAlerts').offsetTop - statusInset(); });
        break;
      case 'report':
        goBack(() => { scrollHome.scrollTop = $('#takeAction').offsetTop - statusInset(); });
        break;
      case 'focus-search':
        scrollHome.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => searchInput.focus({ preventScroll: true }), 250);
        break;
      case 'expand-bar':
        setCollapsed(false);
        break;
      case 'reload':
        el.classList.remove('is-spinning');
        void el.offsetWidth;
        el.classList.add('is-spinning');
        showLoadProgress();
        break;
      case 'skip-splash':
        endSplash();
        break;
      default:
        break;
    }
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === 'Escape') searchInput.blur();
  });

  addEventListener('keydown', (e) => {
    if (document.activeElement === searchInput || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'Backspace') goBack();
    else if (e.key === 'ArrowRight') goForward();
    else if (e.key === 'r' || e.key === 'R') restart();
  });

  $('#restartBtn').addEventListener('click', () => restart());

  /* ---------------- Boot ---------------- */

  pageDetail.inert = true;
  updateSafariButtons();
  if (location.hash.startsWith('#alert')) {
    hideSplashNow();
    openDetail({ instant: true });
  } else if (embedded) {
    hideSplashNow(); // Portfolio: no splash, it opens on the home page.
  } else {
    runSplash();
  }

  // Portfolio: what the product page's demos use to start over and open the alert.
  if (embedded) window.SafetyGate = { state, restart: () => restart({ splash: false }), openDetail };
})();
