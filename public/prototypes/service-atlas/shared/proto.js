/* ABB Service Atlas prototypes - shared runtime.
   Exposes window.Proto with:
     Proto.scale                 current stage scale factor
     Proto.scaleMode             "zoom" (sharp re-layout) or "transform" (fallback)
     Proto.stage                 the .proto-stage element
     Proto.toStage(x, y)         client coords -> stage (design px) coords
     Proto.rect(el)              element rect in stage (design px) coords
     Proto.ease                  easing strings usable with element.animate()
     Proto.spring(opts)          { easing: 'linear(...)', duration } for a spring
     Proto.flip(els, mutate, o)  FLIP animation for reorders / layout changes
     Proto.after(ms, fn)         timeout that is cleared by Proto.reset()
     Proto.onReset(fn)           register a reset handler (Restart button / R key)
     Proto.reset()               run reset handlers (falls back to reload)
     Proto.hint()                flash all visible hotspots (Figma style)
   Markup contract:
     <div class="proto-viewport"><div class="proto-frame">
       <div class="proto-stage" data-w="1280" data-h="1024" data-title="...">...</div>
     </div></div>
   Any clickable element must be a <button>/<a>/<input>/<label>, have a role of
   button/tab/option/menuitem/slider, or carry [data-hotspot]. Clicking anything
   else flashes the hotspots, like a Figma prototype. */
(function () {
  "use strict";

  const HOT =
    'a[href], button:not([disabled]), input:not([disabled]), select, textarea, label[for], summary, ' +
    '[role="button"], [role="tab"], [role="option"], [role="menuitem"], [role="slider"], [role="radio"], [role="checkbox"], [data-hotspot]';

  const ease = {
    standard: "cubic-bezier(0.2, 0, 0.38, 0.9)",
    entrance: "cubic-bezier(0, 0, 0.38, 0.9)",
    exit: "cubic-bezier(0.2, 0, 1, 0.9)",
    expressive: "cubic-bezier(0.4, 0.14, 0.3, 1)",
    out: "cubic-bezier(0.22, 1, 0.36, 1)",
    inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
    figmaEaseOut: "cubic-bezier(0, 0, 0.58, 1)",
    figmaEaseIn: "cubic-bezier(0.42, 0, 1, 1)",
    figmaEaseInOut: "cubic-bezier(0.42, 0, 0.58, 1)",
  };

  /* Spring -> CSS linear() easing (damped harmonic oscillator). */
  function spring(opts) {
    const o = Object.assign({ mass: 1, stiffness: 100, damping: 15, velocity: 0 }, opts || {});
    const w0 = Math.sqrt(o.stiffness / o.mass);
    const zeta = o.damping / (2 * Math.sqrt(o.stiffness * o.mass));
    const wd = zeta < 1 ? w0 * Math.sqrt(1 - zeta * zeta) : 0;
    const B = zeta < 1 ? (zeta * w0 - o.velocity) / wd : w0 - o.velocity;
    const pos = (t) =>
      zeta < 1
        ? 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + B * Math.sin(wd * t))
        : 1 - (1 + B * t) * Math.exp(-w0 * t);
    let T = 0, calm = 0;
    for (let t = 0; t < 6; t += 1 / 120) {
      T = t;
      if (Math.abs(pos(t) - 1) < 0.0015) { if (++calm > 24) break; } else calm = 0;
    }
    const n = 64, pts = [];
    for (let i = 0; i <= n; i++) pts.push(+pos((T * i) / n).toFixed(4));
    pts[n] = 1;
    return { easing: "linear(" + pts.join(", ") + ")", duration: Math.round(T * 1000) };
  }

  /* Figma spring presets. */
  const springs = {
    gentle: spring({ mass: 1, stiffness: 100, damping: 15 }),
    quick: spring({ mass: 1, stiffness: 300, damping: 20 }),
    bouncy: spring({ mass: 1, stiffness: 600, damping: 15 }),
    slow: spring({ mass: 1, stiffness: 80, damping: 20 }),
  };

  const rootStyle = document.documentElement.style;
  Object.keys(springs).forEach((k) => {
    rootStyle.setProperty("--spring-" + k, springs[k].easing);
    rootStyle.setProperty("--spring-" + k + "-dur", springs[k].duration + "ms");
  });

  const Proto = {
    scale: 1,
    stage: null,
    ease,
    spring,
    springs,
    _timers: new Set(),
    _resetFns: [],
  };

  Proto.toStage = function (x, y) {
    const r = Proto.stage.getBoundingClientRect();
    return { x: (x - r.left) / Proto.scale, y: (y - r.top) / Proto.scale };
  };

  Proto.rect = function (el) {
    const s = Proto.stage.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const k = Proto.scale;
    return {
      x: (r.left - s.left) / k, y: (r.top - s.top) / k,
      width: r.width / k, height: r.height / k,
      left: (r.left - s.left) / k, top: (r.top - s.top) / k,
      right: (r.right - s.left) / k, bottom: (r.bottom - s.top) / k,
    };
  };

  /* FLIP: record positions, run mutate(), animate from old to new. */
  Proto.flip = function (els, mutate, o) {
    o = Object.assign({ duration: 600, easing: ease.out, scale: false }, o || {});
    const list = Array.from(els);
    const first = new Map(list.map((el) => [el, el.getBoundingClientRect()]));
    mutate();
    const k = Proto.scale;
    const anims = [];
    list.forEach((el) => {
      const f = first.get(el);
      const l = el.getBoundingClientRect();
      if (!l.width && !l.height) return;
      const dx = (f.left - l.left) / k;
      const dy = (f.top - l.top) / k;
      const sx = o.scale && l.width ? f.width / l.width : 1;
      const sy = o.scale && l.height ? f.height / l.height : 1;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && sx === 1 && sy === 1) return;
      anims.push(
        el.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, transformOrigin: "0 0" },
            { transform: "none", transformOrigin: "0 0" },
          ],
          { duration: o.duration, easing: o.easing, delay: o.delay || 0, fill: "backwards" }
        )
      );
    });
    return Promise.all(anims.map((a) => a.finished.catch(() => {})));
  };

  Proto.after = function (ms, fn) {
    const id = setTimeout(() => { Proto._timers.delete(id); fn(); }, ms);
    Proto._timers.add(id);
    return id;
  };

  Proto.onReset = function (fn) { Proto._resetFns.push(fn); };

  Proto.reset = function () {
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    Proto._timers.forEach(clearTimeout);
    Proto._timers.clear();
    if (!Proto._resetFns.length) { location.reload(); return; }
    Proto._resetFns.forEach((fn) => fn());
  };

  /* ---------- Hotspot hints ---------- */
  function isHot(el) {
    for (let n = el; n && n !== Proto.stage; n = n.parentElement) {
      if (n.matches && n.matches('button:disabled, [aria-disabled="true"]')) return false;
      if (n.matches && n.matches(HOT)) return true;
      if (n.nodeType === 1 && getComputedStyle(n).cursor === "pointer") return true;
    }
    return false;
  }

  Proto.hint = function () {
    const stage = Proto.stage;
    let layer = stage.querySelector(":scope > .proto-hints");
    if (!layer) {
      layer = document.createElement("div");
      layer.className = "proto-hints";
      stage.appendChild(layer);
    }
    layer.textContent = "";
    const sr = stage.getBoundingClientRect();
    const k = Proto.scale;
    const seen = [];
    stage.querySelectorAll(HOT).forEach((el) => {
      if (el.closest("[inert], [aria-hidden='true'], .is-hidden")) return;
      if (seen.some((p) => p !== el && p.contains(el))) return;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;
      if (r.right < sr.left || r.left > sr.right || r.bottom < sr.top || r.top > sr.bottom) return;
      const cx = Math.min(Math.max(r.left + r.width / 2, sr.left + 1), sr.right - 1);
      const cy = Math.min(Math.max(r.top + r.height / 2, sr.top + 1), sr.bottom - 1);
      const top = document.elementFromPoint(cx, cy);
      if (!top || (top !== el && !el.contains(top) && !top.contains(el))) return;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || +cs.opacity === 0) return;
      seen.push(el);
      const h = document.createElement("div");
      h.className = "proto-hint";
      h.style.left = (Math.max(r.left, sr.left) - sr.left) / k + "px";
      h.style.top = (Math.max(r.top, sr.top) - sr.top) / k + "px";
      h.style.width = (Math.min(r.right, sr.right) - Math.max(r.left, sr.left)) / k + "px";
      h.style.height = (Math.min(r.bottom, sr.bottom) - Math.max(r.top, sr.top)) / k + "px";
      layer.appendChild(h);
    });
    layer.querySelectorAll(".proto-hint").forEach((h) =>
      h.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: ease.standard })
    );
    clearTimeout(Proto._hintTimer);
    clearTimeout(Proto._hintTimer2);
    Proto._hintTimer = setTimeout(() => layer.querySelectorAll(".proto-hint").forEach((h) => h.classList.add("is-out")), 650);
    Proto._hintTimer2 = setTimeout(() => (layer.textContent = ""), 1000);
  };

  /* ---------- Stage scaling ----------
     Preferred: CSS zoom. The browser lays the stage out again at the target size, so text,
     1px borders, SVG and composited layers render sharp at any window size.
     Fallback: transform scale (used when zoom is missing, or when this browser reports
     geometry for zoomed content differently from a transform, so prototype maths stays right).
     Force a mode with ?scale=zoom or ?scale=transform. */
  function zoomBehavesLikeTransform() {
    try {
      if (!(window.CSS && CSS.supports && CSS.supports("zoom", "2"))) return false;
      const host = document.createElement("div");
      host.style.cssText = "position:fixed;left:0;top:0;width:200px;height:40px;zoom:2;overflow:auto;opacity:0;pointer-events:none;z-index:-1";
      const a = document.createElement("div");
      a.style.cssText = "position:absolute;left:30px;top:5px;width:50px;height:10px";
      const tall = document.createElement("div");
      tall.style.cssText = "height:200px";
      host.appendChild(a); host.appendChild(tall);
      document.body.appendChild(host);
      const hr = host.getBoundingClientRect();
      const ar = a.getBoundingClientRect();
      const okRect = Math.abs(hr.width - 400) < 1 && Math.abs(ar.width - 100) < 1 && Math.abs(ar.left - hr.left - 60) < 1;
      const okOffset = a.offsetWidth === 50 && a.offsetLeft === 30;
      host.scrollTop = 10;
      const ar2 = a.getBoundingClientRect();
      const okScroll = Math.abs(ar.top - ar2.top - 20) < 1.5;
      host.remove();
      return okRect && okOffset && okScroll;
    } catch (e) { return false; }
  }

  function fit() {
    const stage = Proto.stage;
    const w = +stage.dataset.w || 1280;
    const h = +stage.dataset.h || 1024;
    const pad = +stage.dataset.pad || 0;
    const k = Math.min((window.innerWidth - pad * 2) / w, (window.innerHeight - pad * 2) / h);
    Proto.scale = k;
    stage.style.width = w + "px";
    stage.style.height = h + "px";
    if (Proto.scaleMode === "zoom") {
      stage.style.transform = "none";
      stage.style.zoom = String(k);
    } else {
      stage.style.zoom = "";
      stage.style.transform = `scale(${k})`;
    }
    const frame = stage.parentElement;
    frame.style.width = w * k + "px";
    frame.style.height = h * k + "px";
  }

  /* ---------- Toolbar ---------- */
  function buildToolbar() {
    if (navigator.webdriver || /[?&]clean\b/.test(location.search)) return;
    const bar = document.createElement("div");
    bar.className = "proto-toolbar";
    const title = Proto.stage.dataset.title || document.title;
    bar.innerHTML =
      '<a href="../index.html" title="All prototypes">' +
      '<svg width="16" height="16" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M14 26l1.41-1.41L7.83 17H28v-2H7.83l7.58-7.59L14 6 4 16l10 10z"/></svg>' +
      "Prototypes</a>" +
      '<span class="proto-toolbar__sep"></span>' +
      '<span class="proto-toolbar__title"></span>' +
      '<span class="proto-toolbar__sep"></span>' +
      '<button type="button" data-restart title="Restart (R)">' +
      '<svg width="16" height="16" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M18 28A12 12 0 1 0 6 16v6.2l-3.6-3.6L1 20l6 6 6-6-1.4-1.4L8 22.2V16a10 10 0 1 1 10 10z"/></svg>' +
      "Restart</button>";
    bar.querySelector(".proto-toolbar__title").textContent = title;
    bar.querySelector("[data-restart]").addEventListener("click", () => Proto.reset());
    document.body.appendChild(bar);
    let t;
    const show = () => {
      bar.classList.add("is-visible");
      clearTimeout(t);
      t = setTimeout(() => { if (!bar.matches(":hover")) bar.classList.remove("is-visible"); }, 2200);
    };
    window.addEventListener("mousemove", (e) => { if (e.clientY > window.innerHeight - 120) show(); }, { passive: true });
    bar.addEventListener("mouseleave", () => { t = setTimeout(() => bar.classList.remove("is-visible"), 1200); });
  }

  function init() {
    Proto.stage = document.querySelector(".proto-stage");
    if (!Proto.stage) return;
    const forced = (location.search.match(/[?&]scale=(zoom|transform)\b/) || [])[1];
    Proto.scaleMode = forced || (zoomBehavesLikeTransform() ? "zoom" : "transform");
    document.documentElement.dataset.scaleMode = Proto.scaleMode;
    fit();
    window.addEventListener("resize", fit);
    Proto.stage.addEventListener(
      "pointerdown",
      (e) => { if (e.button === 0 && !isHot(e.target)) Proto.hint(); },
      true
    );
    window.addEventListener("keydown", (e) => {
      if (e.target.closest && e.target.closest("input, textarea, [contenteditable]")) return;
      if ((e.key === "r" || e.key === "R") && !e.metaKey && !e.ctrlKey && !e.altKey) Proto.reset();
    });
    buildToolbar();
    document.dispatchEvent(new CustomEvent("proto:ready"));
  }

  window.Proto = Proto;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
