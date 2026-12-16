/* Portfolio Visualizer - Services (prototype 4 of 4).
   Two Figma flows on one stateful UI:
     index.html          Radical Solution Flow 2 (S.E. explore: Filters / Views / Updates)
     index.html#flow-5   Flow 5 (S.P.M. "My service": clusters, value network, edit sliders)
   The canvas is a single layer of persistent atoms (dots, labels, links, blobs) driven by a small
   tween / spring engine, so every Figma SMART_ANIMATE becomes a real morph. */
(function () {
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ================================================================ easing */
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = sx(t) - x;
        if (Math.abs(e) < 1e-5) return sy(t);
        const d = dx(t);
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      let lo = 0, hi = 1;
      t = x;
      for (let i = 0; i < 40; i++) {
        const v = sx(t);
        if (Math.abs(v - x) < 1e-5) break;
        if (v < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return sy(t);
    };
  }
  const EASE = {
    linear: (t) => t,
    std: cubicBezier(0.2, 0, 0.38, 0.9),
    out: cubicBezier(0.22, 1, 0.36, 1),
    expr: cubicBezier(0.4, 0.14, 0.3, 1),
    inOut: cubicBezier(0.65, 0, 0.35, 1),
    figIn: cubicBezier(0.42, 0, 1, 1),
    figOut: cubicBezier(0, 0, 0.58, 1),
    figInOut: cubicBezier(0.42, 0, 0.58, 1),
  };

  /* ================================================================ springs
     Figma spring parameters (read from transition.easing.easingFunctionSpring and the presets). */
  const SPRINGS = {
    custom: { mass: 1, stiffness: 89.3, damping: 13.5 },   // CUSTOM_SPRING 1.13 s
    drag: { mass: 1, stiffness: 171, damping: 14.5 },      // CUSTOM_SPRING 1.02 s (slider)
    gentle: { mass: 1, stiffness: 100, damping: 15 },      // GENTLE 1.02 s
    slow: { mass: 1, stiffness: 80, damping: 20 },         // SLOW 1.25 s
    bouncy: { mass: 1, stiffness: 600, damping: 15 },      // BOUNCY 0.96 s
  };
  const settleCache = new Map();
  /* Analytic damped spring, same model as Proto.spring() but with a per-track initial velocity
     so chained transitions keep their momentum. */
  function springCurve(p, v0) {
    const m = p.mass || 1, k = p.stiffness, c = p.damping, v = v0 || 0;
    const w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m));
    let pos;
    if (z < 1) {
      const wd = w0 * Math.sqrt(1 - z * z), B = (z * w0 - v) / wd;
      pos = (t) => 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + B * Math.sin(wd * t));
    } else {
      const B = w0 - v;
      pos = (t) => 1 - (1 + B * t) * Math.exp(-w0 * t);
    }
    const ck = k + "|" + c + "|" + m + "|" + v.toFixed(1);
    let T = settleCache.get(ck);
    if (T == null) {
      let calm = 0;
      T = 0;
      for (let t = 0; t < 6; t += 1 / 120) {
        T = t;
        if (Math.abs(pos(t) - 1) < 0.0015) { if (++calm > 24) break; } else calm = 0;
      }
      settleCache.set(ck, T);
    }
    return { fn: pos, dur: T };
  }
  const cssSpring = (name) => Proto.spring(SPRINGS[name]);

  /* ================================================================ colors */
  const COL = { r: "#da1e28", b: "#0f62fe", y: "#f1c21b", g: "#42be65", p: "#8a3ffc", o: "#fe960f", k: "#525252", l: "#a7f0ba" };
  const rgb = (h) => {
    h = (COL[h] || h).replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]; };
  const colProps = (c) => { const v = Array.isArray(c) ? c : rgb(c); return { cr: v[0], cg: v[1], cb: v[2] }; };

  /* ================================================================ engine */
  const Eng = { atoms: new Map(), links: [], hs: [], running: false, last: 0, onFrame: null };

  function atom(key, kind, el, init, render) {
    const a = { key, kind, el, v: Object.assign({}, init), vel: {}, velAt: {}, tr: {}, dirty: true, render };
    Eng.atoms.set(key, a);
    if (kind === "link") Eng.links.push(a);
    return a;
  }
  const A = (key) => Eng.atoms.get(key);

  /* Animate atom props. o: { instant, dur, ease, delay(ms or fn), spring, carry } */
  function to(a, props, o) {
    if (!a) return;
    o = o || {};
    const now = performance.now();
    for (const p in props) {
      const target = props[p];
      if (o.instant) { a.v[p] = target; delete a.tr[p]; a.vel[p] = 0; a.dirty = true; continue; }
      const from = a.v[p];
      if (from == null) { a.v[p] = target; a.dirty = true; continue; }
      const cur = a.tr[p];
      if (!cur && Math.abs(target - from) < 1e-4) continue;
      if (cur && cur.to === target && !o.force) continue;
      const delay = typeof o.delay === "function" ? o.delay(a, p) : o.delay || 0;
      const t = { from, to: target, t0: now + delay };
      if (o.spring) {
        const span = target - from;
        const fresh = now - (a.velAt[p] || 0) < 70;
        const vel = fresh ? a.vel[p] || 0 : 0;
        const v0 = o.carry !== false && Math.abs(span) > 0.5 ? clamp(vel / span, -25, 25) : 0;
        const s = springCurve(o.spring, v0);
        t.spring = s.fn;
        t.dur = s.dur * 1000;
      } else {
        t.ease = o.ease || EASE.std;
        t.dur = o.dur != null ? o.dur : 300;
      }
      a.tr[p] = t;
    }
    kick();
  }
  function stop(a) { if (a) { a.tr = {}; } }

  function kick() {
    if (Eng.running) return;
    Eng.running = true;
    Eng.last = performance.now();
    requestAnimationFrame(tick);
  }

  function tick(now) {
    const dt = Math.max(4, now - Eng.last) / 1000;
    Eng.last = now;
    let active = false;
    Eng.atoms.forEach((a) => {
      for (const p in a.tr) {
        const t = a.tr[p];
        if (now < t.t0) { active = true; continue; }
        const el = now - t.t0;
        let k;
        if (el >= t.dur) { k = 1; delete a.tr[p]; }
        else { k = t.spring ? t.spring(el / 1000) : t.ease(el / t.dur); active = true; }
        const nv = t.from + (t.to - t.from) * k;
        a.vel[p] = (nv - a.v[p]) / dt;
        a.velAt[p] = now;
        a.v[p] = nv;
        a.dirty = true;
      }
    });
    if (Eng.onFrame) Eng.onFrame();
    Eng.atoms.forEach((a) => {
      if (!a.dirty) return;
      a.dirty = false;
      if (a.kind === "link") return;
      (a.render || RENDER[a.kind])(a);
    });
    Eng.links.forEach(rLink);
    Eng.hs.forEach(rHot);
    if (active) requestAnimationFrame(tick);
    else Eng.running = false;
  }
  function flush() { Eng.atoms.forEach((a) => { a.dirty = false; if (a.kind !== "link") (a.render || RENDER[a.kind])(a); }); Eng.links.forEach(rLink); Eng.hs.forEach(rHot); }

  function rNode(a) {
    const v = a.v, d = Math.max(0, v.d), s = a.el.style;
    s.transform = `translate3d(${(v.x - d / 2).toFixed(2)}px,${(v.y - d / 2).toFixed(2)}px,0)`;
    s.width = s.height = d.toFixed(2) + "px";
    s.opacity = clamp(v.o, 0, 1).toFixed(3);
    s.backgroundColor = `rgb(${v.cr | 0},${v.cg | 0},${v.cb | 0})`;
    s.visibility = v.o < 0.004 ? "hidden" : "visible";
  }
  function rBlob(a) {
    const v = a.v, s = a.el.style;
    s.transform = `translate3d(${(v.x - v.w / 2).toFixed(2)}px,${(v.y - v.h / 2).toFixed(2)}px,0)`;
    s.width = v.w.toFixed(2) + "px";
    s.height = v.h.toFixed(2) + "px";
    s.opacity = clamp(v.o, 0, 1).toFixed(3);
    s.backgroundColor = `rgb(${v.cr | 0},${v.cg | 0},${v.cb | 0})`;
    s.visibility = v.o < 0.004 ? "hidden" : "visible";
  }
  function rLabel(a) {
    const v = a.v, s = a.el.style;
    s.transform = `translate3d(${v.x.toFixed(2)}px,${v.y.toFixed(2)}px,0) translateX(-50%)`;
    s.opacity = clamp(v.o, 0, 1).toFixed(3);
    s.visibility = v.o < 0.004 ? "hidden" : "visible";
  }
  function rLink(a) {
    const o = a.v.o;
    if (o < 0.003) { if (a.shown) { a.el.style.visibility = "hidden"; a.shown = false; } return; }
    const P = a.na.v, Q = a.nb.v, p = clamp(a.v.p, 0, 1);
    let x2 = Q.x, y2 = Q.y;
    if (Q.o < 0.99) {
      const dx = Q.x - P.x, dy = Q.y - P.y, L = Math.hypot(dx, dy) || 1, r = Q.d / 2;
      x2 = Q.x - (dx / L) * r; y2 = Q.y - (dy / L) * r;
    }
    const el = a.el;
    el.setAttribute("x1", P.x.toFixed(2));
    el.setAttribute("y1", P.y.toFixed(2));
    el.setAttribute("x2", (P.x + (x2 - P.x) * p).toFixed(2));
    el.setAttribute("y2", (P.y + (y2 - P.y) * p).toFixed(2));
    el.style.opacity = o.toFixed(3);
    if (!a.shown) { el.style.visibility = "visible"; a.shown = true; }
  }
  const RENDER = { node: rNode, blob: rBlob, label: rLabel, custom: () => {} };

  /* ---------- DOM factories for atoms ---------- */
  const svgNS = "http://www.w3.org/2000/svg";
  function mkNode(key, color, d, x, y, o) {
    const el = document.createElement("div");
    el.className = "n";
    el.dataset.key = key;
    $("#nodes").appendChild(el);
    return atom(key, "node", el, Object.assign({ x, y, d, o }, colProps(color)));
  }
  function mkLabel(key, text, x, y, o, cls) {
    const el = document.createElement("div");
    el.className = "lbl" + (cls ? " " + cls : "");
    el.textContent = text;
    el.dataset.key = key;
    $("#nodes").appendChild(el);
    return atom("L:" + key, "label", el, { x, y, o });
  }
  function mkBlob(key, color, x, y, w, h, o) {
    const el = document.createElement("div");
    el.className = "blob";
    el.dataset.key = key;
    $("#blobs").appendChild(el);
    return atom(key, "blob", el, Object.assign({ x, y, w, h, o }, colProps(color)));
  }
  function mkLink(id, ka, kb, dash) {
    const el = document.createElementNS(svgNS, "line");
    el.setAttribute("stroke", "#c6c6c6");
    el.setAttribute("stroke-width", "1");
    if (dash) el.setAttribute("stroke-dasharray", "2 2");
    el.style.visibility = "hidden";
    $("#linkSvg").appendChild(el);
    const a = atom(id, "link", el, { o: 0, p: 0 });
    a.na = A(ka); a.nb = A(kb);
    return a;
  }
  function mkLayer(key, el, init, render) { return atom(key, "custom", el, init, render); }
  /* Invisible hotspot that follows a node and covers node + label (the Figma group bbox), so the
     hover target does not change when the label fades under a tooltip. */
  function mkHotspot(id, nodeKey, box, h) {
    const el = document.createElement("div");
    el.className = "hs";
    el.dataset.hotspot = id;
    el.style.width = box.w + "px";
    el.style.height = box.h + "px";
    $("#nodes").appendChild(el);
    if (h.enter) el.addEventListener("pointerenter", h.enter);
    if (h.leave) el.addEventListener("pointerleave", h.leave);
    if (h.click) el.addEventListener("click", h.click);
    const hs = { id, el, node: nodeKey, box };
    Eng.hs.push(hs);
    return hs;
  }
  function rHot(h) {
    const v = A(h.node).v;
    h.el.style.transform = `translate3d(${(v.x + h.box.dx).toFixed(1)}px,${(v.y + h.box.dy).toFixed(1)}px,0)`;
  }
  const setHot = (id, on) => Eng.hs.forEach((h) => { if (h.id === id) h.el.classList.toggle("is-hot", !!on); });

  function clearEngine() {
    Eng.atoms.clear();
    Eng.links = [];
    Eng.hs = [];
    Eng.onFrame = null;
    $("#nodes").textContent = "";
    $("#blobs").textContent = "";
    $$("line", $("#linkSvg")).forEach((l) => l.remove());
  }

  const keyHash = (k) => { let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return h; };

  /* ================================================================ shared UI helpers */
  const ICON_X = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M12 4.7L11.3 4L8 7.3L4.7 4L4 4.7L7.3 8L4 11.3L4.7 12L8 8.7L11.3 12L12 11.3L8.7 8L12 4.7Z" fill="#161616"/></svg>';
  const ICON_X20 = '<svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true"><path d="M12 4.7L11.3 4L8 7.3L4.7 4L4 4.7L7.3 8L4 11.3L4.7 12L8 8.7L11.3 12L12 11.3L8.7 8L12 4.7Z" fill="#161616"/></svg>';

  function fadeIn(el, ms, from) {
    el.animate([{ opacity: 0, transform: from || "none" }, { opacity: 1, transform: "none" }], { duration: ms, easing: Proto.ease.out, fill: "backwards" });
  }

  /* Tabs */
  function buildTabs(defs, onPick) {
    const wrap = $("#tabs");
    wrap.textContent = "";
    defs.forEach((d) => {
      const b = document.createElement(d.dead ? "div" : "button");
      if (!d.dead) b.type = "button";
      b.className = "tab" + (d.cls ? " " + d.cls : "");
      b.dataset.tab = d.id;
      if (d.icon) b.innerHTML = `<img src="assets/overflow-menu-vertical.svg" width="16" height="16" alt="">`;
      else b.textContent = d.label;
      if (!d.dead) {
        b.setAttribute("role", "tab");
        b.addEventListener("click", () => onPick(d.id));
      } else b.classList.add("is-dead");
      wrap.appendChild(b);
    });
  }
  function selectTab(id, dividerRule) {
    $$(".tab", $("#tabs")).forEach((t) => {
      const on = t.dataset.tab === id;
      t.classList.toggle("is-selected", on);
      if (t.getAttribute("role") === "tab") t.setAttribute("aria-selected", on ? "true" : "false");
      if (dividerRule) t.classList.toggle("has-divider", dividerRule(t.dataset.tab, on));
    });
  }

  /* Panel views */
  function showView(id, animate) {
    $$(".pview").forEach((v) => {
      const on = v.dataset.view === id;
      if (on === v.classList.contains("is-on")) return;
      v.classList.toggle("is-on", on);
      if (animate) {
        if (on) v.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: Proto.ease.standard });
        else v.animate([{ opacity: 1, visibility: "visible" }, { opacity: 0, visibility: "visible" }], { duration: 150, easing: Proto.ease.standard });
      }
    });
  }

  /* Carbon filterable dropdown */
  const openDD = { cur: null };
  function makeDD(o) {
    const el = document.createElement("div");
    el.className = "dd" + (o.fluid ? " dd--fluid" : "") + (o.multi ? " is-multi" : "");
    if (o.id) el.dataset.dd = o.id;
    el.style.top = o.top + "px";
    const fieldTag = "div";
    el.innerHTML =
      (o.fluid ? "" : `<div class="dd__label">${o.label}</div>`) +
      `<${fieldTag} class="dd__field"${o.wired ? ' role="button" tabindex="0" aria-haspopup="listbox" aria-expanded="false"' : ""}>` +
      (o.fluid ? `<span class="dd__flabel">${o.label}</span>` : "") +
      `<span class="dd__text is-ph">Select or type</span>` +
      `<img class="dd__chev" src="assets/chevron-down.svg" width="16" height="16" alt="">` +
      `<span class="dd__sep"></span>` +
      `<span class="dd__clear" role="button" tabindex="-1" aria-label="Clear selection">${ICON_X}</span>` +
      `</${fieldTag}>` +
      (o.helper ? `<div class="dd__helper">${o.helper}</div>` : "") +
      (o.items ? `<div class="dd__menu" role="listbox"><div class="dd__scroll"></div><span class="dd__thumb"></span></div>` : "");
    const api = { el, o, value: o.multi ? [] : null, isOpen: false };
    const field = $(".dd__field", el), text = $(".dd__text", el);
    if (o.items) {
      const menu = $(".dd__menu", el), scroll = $(".dd__scroll", el), thumb = $(".dd__thumb", el);
      const rows = o.rows || 4;
      menu.style.top = (o.fluid ? 64 : 64) + "px";
      menu.style.height = rows * 40 + "px";
      o.items.forEach((t) => {
        const it = document.createElement("div");
        it.className = "dd__item";
        it.dataset.v = t;
        it.innerHTML = `<i class="cbx"></i><span>${t.replace(/&/g, "&amp;")}</span>`;
        it.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!it.classList.contains("is-wired")) return;
          o.onPick && o.onPick(t, api);
        });
        scroll.appendChild(it);
      });
      const syncThumb = () => {
        const max = scroll.scrollHeight - scroll.clientHeight;
        const track = rows * 40 - 24 - 54;
        thumb.style.transform = `translateY(${max > 0 ? (scroll.scrollTop / max) * track : 0}px)`;
        thumb.style.display = max > 0 ? "" : "none";
      };
      scroll.addEventListener("scroll", syncThumb, { passive: true });
      api.syncThumb = syncThumb;
      api.menu = menu;
      api.scroll = scroll;
    }
    api.render = () => {
      const has = o.multi ? api.value.length > 0 : !!api.value;
      el.classList.toggle("has-value", has);
      text.classList.toggle("is-ph", !has);
      text.textContent = has ? (o.multi ? api.value.join(", ") : api.value) : "Select or type";
      if (o.items) {
        $$(".dd__item", el).forEach((it) => {
          const v = it.dataset.v;
          const checked = o.multi ? api.value.includes(v) : api.value === v;
          it.classList.toggle("is-checked", checked);
          const dis = o.isDisabled ? o.isDisabled(v) : false;
          it.classList.toggle("is-disabled", dis);
          const wired = !dis && o.isWired ? o.isWired(v, checked) : false;
          it.classList.toggle("is-wired", wired);
          it.setAttribute("role", wired ? "option" : "presentation");
        });
      }
    };
    api.open = () => {
      if (!o.items || api.isOpen) return;
      if (openDD.cur && openDD.cur !== api) openDD.cur.close(true);
      api.render();
      api.isOpen = true;
      openDD.cur = api;
      el.classList.remove("is-closing");
      el.classList.add("is-open");
      field.setAttribute("aria-expanded", "true");
      api.scroll.scrollTop = 0;
      api.syncThumb();
      api.menu.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 150, easing: Proto.ease.standard, fill: "both" });
    };
    api.close = (quick) => {
      if (!api.isOpen) return;
      api.isOpen = false;
      if (openDD.cur === api) openDD.cur = null;
      field.setAttribute("aria-expanded", "false");
      el.classList.remove("is-open");
      el.classList.add("is-closing");
      const an = api.menu.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-4px)" }], { duration: quick ? 70 : 110, easing: Proto.ease.exit, fill: "both" });
      an.onfinish = () => el.classList.remove("is-closing");
    };
    if (o.wired) {
      field.addEventListener("click", (e) => {
        if (e.target.closest(".dd__clear")) return;
        api.isOpen ? api.close() : api.open();
      });
      field.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); field.click(); } });
      $(".dd__clear", el).addEventListener("click", (e) => { e.stopPropagation(); o.onClear && o.onClear(api); });
    }
    api.render();
    return api;
  }
  document.addEventListener("pointerdown", (e) => {
    if (openDD.cur && !openDD.cur.el.contains(e.target)) openDD.cur.close();
  }, true);

  function radioGroup(top, items) {
    const g = document.createElement("div");
    g.className = "rg";
    g.style.top = top + "px";
    g.setAttribute("role", "radiogroup");
    items.forEach((it) => {
      const r = document.createElement("div");
      r.className = "rb";
      r.dataset.v = it;
      r.innerHTML = `<i class="rdo"></i><span>${it}</span>`;
      g.appendChild(r);
    });
    return g;
  }
  function setRadio(group, value, wiredFn, onPick) {
    $$(".rb", group).forEach((r) => {
      const on = r.dataset.v === value;
      r.classList.toggle("is-checked", on);
      const w = !on && wiredFn && wiredFn(r.dataset.v);
      r.classList.toggle("is-wired", !!w);
      if (w) { r.setAttribute("role", "radio"); r.setAttribute("tabindex", "0"); }
      else { r.removeAttribute("role"); r.removeAttribute("tabindex"); }
      r.setAttribute("aria-checked", on ? "true" : "false");
      r.onclick = w ? () => onPick(r.dataset.v) : null;
    });
  }

  /* ================================================================ service cards (overlay) */
  const CARDS = {
    pm: {
      eyebrow: "Planned", title: "Preventive Maintenance",
      desc: "Scheduled service interventions aimed at maintaining drive performance and extending equipment life. This proactive approach is designed to detect and address potential issues before they lead to failures.",
      drives: [
        { name: "XYZ123", img: "drive-xyz123.png", frames: ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"], ages: [["0-5", 36], ["6-10", 44], ["11-15", 51]] },
        { name: "XYZ456", img: "drive-xyz456.png", warn: true, frames: ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"], ages: [["11-15", 51], ["15+", 39]] },
      ],
      values: [
        ["icon-reliability.svg", 26, 28, 16, 11, "Increased Reliability", "Stable and consistent performance with fewer unexpected failures."],
        ["icon-fast-easy.svg", 19.3, 28.3, 16, 11, "Fast &amp; Easy", "Quick to implement and simple to manage, minimizing disruption."],
        ["icon-proactiveness.svg", 21, 29, 16, 11, "Proactiveness", "Anticipates problems early to prevent downtime and optimize planning."],
      ],
      scenarios: [
        ["Minimize Unplanned Downtime", "The customer wants to avoid sudden failures and production stops by acting before issues arise."],
        ["Maintain Performance Over Time", "The customer aims to keep equipment running at optimal levels throughout its lifecycle, avoiding gradual decline."],
      ],
      segments: [
        ["icon-planner.svg", 32, 24.32, 16, 15, "Planner", "Focuses on long-term asset optimization. Values proactive support and structured maintenance to extend equipment life and reduce surprises."],
        ["icon-partnership.svg", 36, 24, 16, 15, "Partnership Preferrer", "Prefers to outsource maintenance. Looks for reliability and aims at ensuring smooth operations and offer peace of mind."],
      ],
      related: {
        title: "Reconditioning", strip: 377, lx: 29,
        desc: "Improved performance with replacement of key components of functionable drive",
        drives: [["XYZ123", "gray"], ["XYZ456", "gray"]],
        values: [["Reliability", 73], ["Safety", 52], ["Proactiveness", 96], ["Quality", 57], ["Peace of Mind", 96, 1]],
      },
    },
    recon: {
      eyebrow: "Recovery: Workshops", title: "Reconditioning",
      desc: "Enhances drive performance by replacing worn key components in still-functioning units. Extends lifespan, boosts efficiency, and delays the need for full replacement. Ideal for maintaining reliability.",
      drives: [
        { name: "XYZ123", img: "drive-xyz123.png", frames: ["R5", "R6", "R7", "R8"], ages: [["6-10", 44], ["11-15", 51], ["15+", 39]] },
        { name: "XYZ456", img: "drive-xyz456.png", frames: ["R6", "R7", "R8"], ages: [["6-10", 44]] },
      ],
      values: [
        ["icon-reliability.svg", 26, 28, 16, 12, "Increased Reliability", "Stable and consistent performance with fewer unexpected failures."],
        ["icon-safety.svg", 22, 29, 16, 11, "Safety", "Ensures system stability and predictable operations, reducing uncertainty."],
        ["icon-quality.svg", 26, 25, 16, 15, "Quality", "Keeps performance high and consistent by ensuring systems operate under optimal conditions."],
      ],
      scenarios: [
        ["Performance Is Decreasing", "The customer notices a drop in system efficiency and wants to understand and fix the cause before it impacts operations."],
        ["Minimize Unplanned Downtime", "The customer wants to avoid sudden failures and production stops by acting before issues arise."],
        ["Performance Should Be Optimised", "The customer is looking to improve the current performance of their system, aiming for higher output."],
      ],
      segments: [
        ["icon-optimizer.svg", 29, 29, 16, 13, "Optimizer", "Focused on boosting asset performance through reliable and efficient solutions. Enhance operations without full replacements."],
        ["icon-partnership.svg", 36, 24, 16, 15, "Partnership Preferrer", "Prefers to outsource maintenance. Looks for reliability and aims at ensuring smooth operations and offer peace of mind."],
      ],
      related: {
        title: "Preventive Maintenance", strip: 378, lx: 27,
        desc: "Optimized equipment lifetime, minimized unplanned downtime",
        drives: [["XYZ123", "gray"], ["XYZ456", "yellow"]],
        values: [["Reliability", 73], ["Fast &amp; Easy", 81], ["Proactiveness", 96], ["Peace of Mind", 96, 1], ["Cost-effective", 96, 1], ["Sustainable", 83, 1]],
      },
    },
  };

  function cardHTML(id) {
    const c = CARDS[id];
    const tag = (t, cls, w, dim) => `<span class="tag ${cls}${dim ? " is-dim" : ""}"${w ? ` style="width:${w}px"` : ""}>${t}</span>`;
    let h = "";
    h += `<div class="c-abs c-sec" style="left:16px;top:103px">Description</div>`;
    h += `<div class="c-abs c-body" style="left:16px;top:127px;width:527px">${c.desc}</div>`;
    h += `<div class="c-abs c-sec" style="left:16px;top:196px">Drives Compatibility</div>`;
    c.drives.forEach((d, i) => {
      const x0 = 16 + i * 196;
      const warn = !!d.warn;
      const rows = d.frames.length > 4 ? 2 : 1;
      const ageY = rows === 2 ? 494 : 470;
      h += `<div class="c-box" style="left:${x0}px;top:220px;width:182px;height:334px;background:#fff;border:1px solid ${warn ? "#f1c21b" : "#f4f4f4"}"></div>`;
      h += `<img class="c-abs" src="assets/${d.img}" alt="" style="left:${x0 + 16}px;top:234px;width:150.59px;height:133px">`;
      h += `<div class="c-abs" style="left:${x0 + 1}px;top:371px;width:180px;height:34px;background:${warn ? "#fcf4d6" : "#f4f4f4"}"></div>`;
      h += `<div class="c-abs c-14" style="left:${x0 + 10}px;top:379px;${warn ? "color:#f1c21b" : ""}">${d.name}</div>`;
      h += `<div class="c-abs c-12g" style="left:${x0 + 10}px;top:414px">Frames</div>`;
      h += `<div class="c-abs tagrow" style="left:${x0 + 10}px;top:441px;width:150px;gap:6px 5px">${d.frames.map((f) => tag(f, warn ? "tag--warn" : "tag--green", 32)).join("")}</div>`;
      h += `<div class="c-abs c-12g" style="left:${x0 + 10}px;top:${ageY}px">Age (y)</div>`;
      h += `<div class="c-abs tagrow" style="left:${x0 + 10}px;top:${ageY + 26}px;width:165px;gap:5px">${d.ages.map((a) => tag(a[0], warn ? "tag--warn" : "tag--green", a[1])).join("")}</div>`;
      if (warn) {
        h += `<div class="c-abs tag tag--warn" style="left:${x0 + 37}px;top:230px;width:137px;justify-content:flex-start;padding-left:19px">Under Development</div>`;
        h += `<span class="c-abs" style="left:${x0 + 42}px;top:235px;width:8px;height:9px;background:#000"></span>`;
        h += `<img class="c-abs" src="assets/icon-warning.svg" alt="" width="14" height="14" style="left:${x0 + 39}px;top:232px">`;
      }
    });
    h += `<div class="c-abs c-sec" style="left:16px;top:575px">Customer Values</div>`;
    c.values.forEach((v, i) => {
      const x0 = 16 + i * 196;
      h += `<div class="c-slot" style="left:${x0}px;top:607px;width:182px;height:153px;background:rgba(208,226,255,0.5);border:1px solid #0043ce;color:#0043ce">` +
        `<img src="assets/${v[0]}" alt="" width="${v[1]}" height="${v[2]}" style="left:${v[3] - 1}px;top:${v[4] - 1}px">` +
        `<div class="c-slot__t" style="left:15px;top:40px">${v[5]}</div><div class="c-slot__d" style="left:15px;top:72px">${v[6]}</div></div>`;
    });
    h += `<div class="c-abs c-sec" style="left:16px;top:781px">Common Scenarios</div>`;
    c.scenarios.forEach((s, i) => {
      const x0 = 16 + i * 196;
      h += `<div class="c-box" style="left:${x0}px;top:813px;width:182px;height:153px;background:#fff;border:2px solid #f4f4f4"></div>`;
      h += `<div class="c-abs" style="left:${x0}px;top:813px;width:182px;height:51px;background:#f4f4f4"></div>`;
      h += `<div class="c-abs c-14" style="left:${x0 + 10}px;top:821px;width:172px">${s[0]}</div>`;
      h += `<div class="c-abs c-body2" style="left:${x0 + 11}px;top:872px;width:149px">${s[1]}</div>`;
    });
    h += `<div class="c-abs c-sec" style="left:16px;top:987px">Customer Segments</div>`;
    c.segments.forEach((v, i) => {
      const x0 = 16 + i * 196;
      h += `<div class="c-slot" style="left:${x0}px;top:1019px;width:182px;height:185px;background:#e8daff;border:1px solid #6929c4;color:#6929c4">` +
        `<img src="assets/${v[0]}" alt="" width="${v[1]}" height="${v[2]}" style="left:${v[3] - 1}px;top:${v[4] - 1}px">` +
        `<div class="c-slot__t" style="left:15px;top:40px">${v[5]}</div><div class="c-slot__d" style="left:15px;top:72px">${v[6]}</div></div>`;
    });
    const r = c.related;
    h += `<div class="c-abs c-sec" style="left:16px;top:1225px">Related Services</div>`;
    h += `<div class="c-abs tag tag--cyan" style="left:17px;top:1251px;width:89px">Maintenance</div>`;
    h += `<div class="c-box" style="left:16px;top:1283px;width:378px;height:292px;background:#fff;border:2px solid #f4f4f4"></div>`;
    h += `<div class="c-abs" style="left:16px;top:1283px;width:${r.strip}px;height:40px;background:#f4f4f4"></div>`;
    h += `<div class="c-abs c-14" style="left:25px;top:1293px;font-weight:500">${r.title}</div>`;
    h += `<div class="c-abs c-body2" style="left:27px;top:1331px;width:350px">${r.desc}</div>`;
    h += `<div class="c-abs c-14" style="left:${r.lx}px;top:1377px;color:#000">Drive Types</div>`;
    h += `<div class="c-abs tagrow" style="left:27px;top:1406px">${r.drives.map((d) => tag(d[0], d[1] === "yellow" ? "tag--yellow" : "tag--gray", 61)).join("")}</div>`;
    h += `<div class="c-abs c-14" style="left:${r.lx}px;top:1435px;color:#000">Customer Values</div>`;
    h += `<div class="c-abs tagrow" style="left:27px;top:1462px;width:300px">${r.values.map((v) => tag(v[0], "tag--blue", v[1], v[2])).join("")}</div>`;
    h += `<button class="c-btn" type="button" data-compare>Compare<img src="assets/icon-compare.svg" alt="" width="14" height="14"></button>`;
    return (
      `<div class="scard__scroll"><div class="scard__content"><div class="scard__border"></div>${h}</div></div>` +
      `<div class="scard__hd"><div class="scard__eyebrow">${c.eyebrow}</div><div class="scard__title">${c.title}</div>` +
      `<button class="scard__close" type="button" aria-label="Close" data-close>${ICON_X20}</button></div>`
    );
  }

  /* Overlay controller (shared by Flow 2) */
  const OV = { mode: null, els: {} };
  function makeCard(id) {
    const el = document.createElement("div");
    el.className = "scard";
    el.dataset.card = id;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", CARDS[id].title);
    el.innerHTML = cardHTML(id);
    $("[data-close]", el).addEventListener("click", () => OV.onClose(id));
    $("[data-compare]", el).addEventListener("click", () => OV.compare());
    return el;
  }
  OV.open = function (id) {
    const ov = $("#overlay"), layer = $("#cardLayer");
    layer.textContent = "";
    OV.mode = id;
    const card = makeCard(id);
    card.style.left = "337px";
    layer.appendChild(card);
    ov.classList.add("is-on");
    $("#backdrop").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "linear", fill: "forwards" });
    card.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: Proto.ease.out, fill: "backwards" });
  };
  OV.closeAll = function () {
    if (!OV.mode) return;
    const ov = $("#overlay");
    OV.mode = null;
    $$(".scard", ov).forEach((c) => c.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(8px)" }], { duration: 200, easing: Proto.ease.exit, fill: "forwards" }));
    const an = $("#backdrop").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: "linear", fill: "forwards" });
    an.onfinish = () => { if (!OV.mode) { ov.classList.remove("is-on"); $("#cardLayer").textContent = ""; } };
  };
  OV.compare = function () {
    if (OV.mode === "compare") return;
    const layer = $("#cardLayer");
    const old = $(".scard", layer);
    OV.mode = "compare";
    if (old) {
      const fade = old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "linear", fill: "forwards" });
      fade.onfinish = () => old.remove();
    }
    /* 190055 (dimmed map) -> AFTER_TIMEOUT -> overlay 193062 */
    Proto.after(230, () => {
      if (OV.mode !== "compare") return;
      const pm = makeCard("pm"), rc = makeCard("recon");
      pm.style.left = "27.5px";
      rc.style.left = "646.5px";
      layer.appendChild(pm);
      layer.appendChild(rc);
      [pm, rc].forEach((c, i) => c.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 300, delay: i * 40, easing: Proto.ease.out, fill: "backwards" }));
    });
  };
  /* Close inside the comparison swaps to the remaining card (Figma: SWAP -> 192957) */
  OV.onClose = function (id) {
    if (OV.mode !== "compare") { OV.closeAll(); return; }
    const layer = $("#cardLayer");
    const gone = $(`.scard[data-card="${id}"]`, layer);
    const keep = $(`.scard:not([data-card="${id}"])`, layer);
    OV.mode = keep.dataset.card;
    const g = gone.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "linear", fill: "forwards" });
    g.onfinish = () => gone.remove();
    const fromX = parseFloat(keep.style.left);
    keep.style.left = "337px";
    keep.animate([{ transform: `translateX(${fromX - 337}px)` }, { transform: "none" }], { duration: 420, easing: Proto.ease.out });
  };

  /* ================================================================ FLOW 2 (S.E. explore) */
  const F2N = {
    G24: ["r", 20, "Spare Parts", 0, 16], G25: ["r", 20, "Extended warranty", -3.5, 17], G27: ["r", 20, "Suitcases", -0.5, 18],
    G26: ["r", 20, "Premium repairs", 0, 17], G28: ["r", 20, "Reconditioning", -0.5, 17], G29: ["r", 20, "Exchange unit", 0, 17],
    G32: ["b", 20, "Retrofit", -1, 15], G31: ["b", 20, "Upgrade", 0, 16], G35: ["y", 20, "Preventive maintenance", -0.5, 19],
    G34: ["y", 20, "Availability service", -0.5, 13], G33: ["y", 20, "Drives workshop", 0, 16], G36: ["y", 20, "Predictive maintenance", 0, 20],
    G37: ["y", 20, "ABB Ability™", 0, 16], G30: ["b", 20, "Replacement", -0.5, 14],
    H35: ["g", 20, "Increased Reliability", -0.5, 16], H36: ["g", 20, "Cost-effectiveness", 0, 19],
    E3: ["r", 20], E19: ["r", 20], E5: ["r", 20], E6: ["y", 20], E7: ["r", 20], E8: ["y", 20], E33: ["y", 20], E30: ["y", 20], E34: ["y", 20], E32: ["y", 20],
    E25: ["b", 20], E12: ["b", 20], E26: ["b", 20], E13: ["b", 20], E27: ["b", 20], E21: ["b", 20], E14: ["b", 20], E15: ["b", 20],
  };
  /* Node positions per Figma frame: labeled nodes "key x y o labelOpacity", dots "key x y o". */
  const SC2_RAW = {
    A: "G24 460 177 1 1,G25 536 226 1 1,G27 410 271 1 1,G26 539 292 1 1,G28 469 356 1 1,G29 624 336 1 1,G32 1126.5 413 1 1,G31 996 428 1 1,G35 894 776 1 1,G34 952 646 1 1,G33 795 599 1 1,G36 683 756 1 1,G37 640 669 1 1,G30 983 266 1 1,E3 539 363 1,E19 476 278 1,E5 630 426 1,E6 733 666 1,E7 578 458 1,E8 845 666 1,E33 884 723 1,E30 795 699 1,E34 819 750 1,E32 768 746 1,E25 1075.5 326.5 1,E12 976 388 1,E26 1101.5 362.5 1,E13 1011 342 1,E27 1063.5 397.5 1,E21 1098.5 286.5 1,E14 960 334 1,E15 1048 269 1",
    B: "G24 538 340 1 1,G25 441 616 .3 0,G27 403 536 .3 0,G26 598 522 1 1,G28 726 560 1 1,G29 571 616 .3 0,G32 898.5 326.5 1 1,G31 876 561 1 1,G35 788 708 1 1,G34 585 437 1 1,G33 1053 198 .3 0,G36 1038 407 1 1,G37 680 347 1 1,G30 976 531 1 1,H35 798 430 1 1,E3 501 693 .3,E19 469 543 .3,E5 623 691 .3,E6 991 265 .3,E7 571 723 .3,E8 1053 302 .3,E33 833 281 .3,E30 1110 310 .3,E34 740 289 .3,E32 676 281 .3,E25 1068.5 591.5 .3,E12 1024 654 .3,E26 1094.5 627.5 .3,E13 966 623 .3,E27 1083.5 672.5 .3,E21 1091.5 551.5 .3,E14 1153 585 .3,E15 1041 534 .3",
    C: "G24 571 410 1 1,G25 1018 166 .3 0,G27 426 751 .3 0,G26 621 737 .3 0,G28 929 294 1 1,G29 1148 166 .3 0,G32 921.5 541.5 .3 0,G31 899 776 .3 0,G35 961 388 1 1,G34 608 652 .3 0,G33 1076 413 .3 0,G36 544 290 1 1,G37 703 562 .3 0,G30 999 746 .3 0,H35 821 645 1 1,H36 773 159 1 1,E3 1078 243 .3,E19 492 758 .3,E5 1200 241 .3,E6 1014 480 .3,E7 1148 273 .3,E8 1076 517 .3,E33 821 397 .3,E30 1133 525 .3,E34 763 429 .3,E32 588 546 .3,E25 458.5 481.5 .3,E12 414 544 .3,E26 484.5 517.5 .3,E13 356 513 .3,E27 473.5 562.5 .3,E21 1114.5 766.5 .3,E14 1176 800 .3,E15 1064 749 .3",
    D: "G24 1010 465 1 1,G28 824 283 1 1,G35 1010 290 1 1,G36 1103 191 1 1,G25 920 380 .3 0,G26 1010 568 .3 0,G29 917 446 .3 0,G33 1031 369 .3 0,G37 1129 255 .3 0,G30 545 735 .3 0,G31 848 188 .3 0,G32 710.5 274.5 .3 0,G34 854 565 .3 0,E19 545 444 .3,E3 628 336 .3,E7 497 305 .3,E5 572 214 .3,E14 689 596 .3,E12 940 251 .3,E13 1149 434 .3,E15 834 686 .3,E27 670.5 421.5 .3,E25 495.5 601.5 .3,E21 488.5 183.5 .3,E6 517 366 .3,E34 592 602 .3,E8 940 686 .3,E30 1065 666 .3,E26 945.5 176.5 .3,E32 664 191 .3,E33 664 346 .3",
  };
  const LK2_RAW = {
    A: "",
    B: "H35-G37 1,H35-G24 1,H35-G34 1,H35-G26 1,H35-G28 1,H35-G35 1,H35-G31 1,H35-G30 1,H35-G32 1,H35-G36 1",
    C: "H36-G36 1,H36-G25 .3,H36-E3 .3,H36-E25 .3,H35-G36 1,H35-G28 1,H35-G35 1,H35-G24 1,H36-G35 1,H36-G28 1,H36-G24 1,H35-G37 .3,H35-G34 .3,H35-G26 .3,H35-G31 .3,H35-G30 .3,H35-G32 .3",
  };
  function parseScene(raw) {
    const m = {};
    raw.split(",").forEach((s) => {
      const p = s.trim().split(/\s+/);
      const k = p[0];
      m[k] = { x: +p[1], y: +p[2], o: +p[3], lo: p[4] != null ? +p[4] : 0 };
    });
    return m;
  }
  function parseLinks(raw) {
    const m = {};
    if (!raw) return m;
    raw.split(",").forEach((s) => { const [k, o] = s.trim().split(/\s+/); m[k] = +o; });
    return m;
  }
  const SC2 = {}, LK2 = {};
  Object.keys(SC2_RAW).forEach((k) => (SC2[k] = parseScene(SC2_RAW[k])));
  Object.keys(LK2_RAW).forEach((k) => (LK2[k] = parseLinks(LK2_RAW[k])));
  /* 191455 / 191262: cartesian with faded labels on the faded services */
  SC2.D2 = JSON.parse(JSON.stringify(SC2.D));
  ["G25", "G26", "G29", "G33", "G37", "G30", "G31", "G32", "G34"].forEach((k) => (SC2.D2[k].lo = 0.3));
  const ALL_LINKS2 = Array.from(new Set(Object.values(LK2_RAW).join(",").split(",").filter(Boolean).map((s) => s.trim().split(/\s+/)[0])));

  const TT_POS = { "map:G28": [756, 323], "map:G35": [788, 417], "cart:G28": [651, 309], "cart:G35": [837, 315] };
  const CARD_OF = { G28: "recon", G35: "pm" };

  const F2 = { s: null, dd: {} };

  function f2Init() {
    const s = (F2.s = {
      tab: "filters", values: [], graph: "cartesian", x: null, y: null,
      rv: { C: null, D: null, E: null }, cartLabels: false, last: "map", focus: null,
    });
    $("#panel").dataset.flow = "2";
    buildTabs(
      [{ id: "filters", label: "Filters" }, { id: "views", label: "Views" }, { id: "updates", label: "Updates" }, { id: "more", icon: true, dead: true, cls: "tab--icon" }],
      f2Tab
    );
    f2BuildPanel();
    f2SyncTabs();
    showView("filters", false);

    /* atoms */
    Object.keys(F2N).forEach((k) => {
      const d = F2N[k];
      const p = SC2.A[k] || { x: 0, y: 0, o: 0, lo: 0 };
      mkNode(k, d[0], d[1], p.x, p.y, p.o);
      if (d[2]) mkLabel(k, d[2], p.x + d[3], p.y + d[4], p.lo);
    });
    ALL_LINKS2.forEach((id) => { const [a, b] = id.split("-"); mkLink(id, a, b, false); });
    mkLayer("map", $("#map"), { o: 1 }, (a) => { a.el.style.opacity = a.v.o.toFixed(3); });
    mkLayer("axes", null, { o: 0 }, (a) => { const o = a.v.o.toFixed(3); $("#axesSvg").style.opacity = o; $("#axisLabelX").style.opacity = o; $("#axisLabelY").style.opacity = o; });
    mkLayer("legend", $("#legend1"), { o: 1 }, (a) => { a.el.style.opacity = a.v.o.toFixed(3); });
    mkLayer("radar", $("#radar"), { o: 0, g: 0 }, (a) => {
      a.el.style.opacity = a.v.o.toFixed(3);
      const sc = (0.82 + 0.18 * a.v.g).toFixed(4);
      $$(".radar__series polygon", a.el).forEach((p) => (p.style.transform = `scale(${sc})`));
    });
    mkLayer("hint", $("#graphHint"), { o: 0 }, (a) => { a.el.style.opacity = a.v.o.toFixed(3); });
    mkLayer("zoom", null, { o: 1 }, (a) => { const o = a.v.o.toFixed(3); $(".zoom").style.opacity = o; $(".search-icon").style.opacity = o; });

    /* hover + click hotspots on the two services that have cards */
    mkHotspot("G28", "G28", { dx: -43, dy: -10, w: 85, h: 43 }, { enter: () => f2Hover("G28", true), leave: () => f2Hover("G28", false), click: () => f2OpenCard("G28") });
    mkHotspot("G35", "G35", { dx: -69, dy: -10, w: 137, h: 45 }, { enter: () => f2Hover("G35", true), leave: () => f2Hover("G35", false), click: () => f2OpenCard("G35") });
    [["#ttipRecon", "G28"], ["#ttipPM", "G35"]].forEach(([sel, k]) => {
      const el = $(sel);
      el.onpointerenter = () => f2Hover(k, true);
      el.onpointerleave = () => f2Hover(k, false);
      el.onclick = () => f2OpenCard(k);
    });
    f2Canvas("instant");
  }

  function f2BuildPanel() {
    const pv = $("#pviews");
    pv.textContent = "";
    /* ---------- Filters ---------- */
    const fil = document.createElement("section");
    fil.className = "pview";
    fil.dataset.view = "filters";
    fil.innerHTML = `<h2 class="ph" style="top:153px">Drive</h2><h2 class="ph" style="top:419px">Scenario</h2><h2 class="ph" style="top:665px">Values</h2>`;
    fil.appendChild(makeDD({ top: 201, label: "Drive Family", helper: "e.g. ABC123, Frame 6" }).el);
    fil.appendChild(makeDD({ top: 305, label: "Drive Age", helper: "e.g. 11-15 y" }).el);
    fil.appendChild(makeDD({ top: 467, label: "Customer Scenario", fluid: true }).el);
    fil.appendChild(makeDD({ top: 551, label: "Service Scenario", helper: "e.g. Repair" }).el);
    const segs = makeDD({ top: 817, label: "Customer Segments", helper: "e.g. Optimizer" });
    const cv = (F2.dd.cv = makeDD({
      id: "cv", top: 713, label: "Customer Values", helper: "e.g. Increased Reliability", multi: true, wired: true, rows: 4,
      items: ["Increased Reliability", "Cost-effectiveness", "Fast & Easy", "Safety", "Availability", "Sustainability", "Quality", "Proactiveness", "Peace of mind", "Flexible Financing", "Improving Performance", "Extended Lifecycle"],
      isWired: (v, checked) => {
        const s = F2.s, hasIR = s.values.includes("Increased Reliability"), hasCE = s.values.includes("Cost-effectiveness");
        if (v === "Increased Reliability") return checked ? !hasCE : true;
        if (v === "Cost-effectiveness") return checked ? true : hasIR;
        return false;
      },
      onPick: (v, api) => {
        const s = F2.s;
        const i = s.values.indexOf(v);
        if (i >= 0) s.values.splice(i, 1); else s.values.push(v);
        s.values.sort((a, b) => (a === "Increased Reliability" ? -1 : b === "Increased Reliability" ? 1 : 0));
        api.value = s.values.slice();
        api.render();
        api.close();
        /* 189830 / 190174 -> AFTER_TIMEOUT 10 ms -> SMART_ANIMATE: the map re-arranges */
        Proto.after(120, () => f2Canvas("rearrange"));
      },
      onClear: (api) => {
        F2.s.values = [];
        api.value = [];
        api.render();
        api.close(true);
        Proto.after(60, () => f2Canvas("rearrange"));
      },
    }));
    fil.appendChild(segs.el);
    fil.appendChild(cv.el);
    pv.appendChild(fil);

    /* ---------- Views ---------- */
    const vw = document.createElement("section");
    vw.className = "pview";
    vw.dataset.view = "views";
    vw.innerHTML = `<h2 class="ph" style="top:153px">Graph</h2><h2 class="ph" style="top:304px">Parameters</h2>`;
    const rg = (F2.rg = radioGroup(198, ["Cartesian Graph", "Radar Chart", "Matrix Diagram"]));
    vw.appendChild(rg);
    const cartBox = (F2.cartBox = document.createElement("div"));
    const radarBox = (F2.radarBox = document.createElement("div"));
    const XY = ["Increased Reliability", "Cost-effectiveness", "Availability", "Fast & Easy", "Sustainability", "Quality", "Safety", "Proactiveness", "Peace of mind", "Extended Lifecycle"];
    const RV = ["Increased Reliability", "Cost-effectiveness", "Quality", "Safety", "Sustainability", "Proactiveness", "Availability", "Fast & Easy", "Peace of mind", "Extended Lifecycle"];
    const used = (except) => {
      const s = F2.s, u = [];
      if (s.graph === "cartesian") { if (except !== "x" && s.x) u.push(s.x); if (except !== "y" && s.y) u.push(s.y); }
      else { if (s.x) u.push(s.x); if (s.y) u.push(s.y); ["C", "D", "E"].forEach((k) => { if (k !== except && s.rv[k]) u.push(s.rv[k]); }); }
      return u;
    };
    const mkParam = (key, top, label, items, wiredValue) => makeDD({
      id: key, top, label, wired: true, rows: 6, items,
      isDisabled: (v) => used(key).includes(v),
      isWired: (v, checked) => !checked && v === wiredValue,
      onPick: (v, api) => {
        const s = F2.s;
        if (key === "x") s.x = v; else if (key === "y") s.y = v; else s.rv[key] = v;
        api.value = v;
        api.render();
        api.close();
        f2AfterParam();
      },
      onClear: (api) => {
        const s = F2.s;
        if (key === "x") s.x = null; else if (key === "y") s.y = null; else s.rv[key] = null;
        api.value = null;
        api.render();
        api.close(true);
        f2AfterParam();
      },
    });
    F2.dd.x = mkParam("x", 352, "X-axis", XY, "Cost-effectiveness");
    F2.dd.y = mkParam("y", 436, "Y-axis", XY, "Sustainability");
    cartBox.appendChild(F2.dd.x.el);
    cartBox.appendChild(F2.dd.y.el);
    const aDD = (F2.dd.a = makeDD({ top: 352, label: "A-value" }));
    const bDD = (F2.dd.b = makeDD({ top: 436, label: "B-value" }));
    F2.dd.C = mkParam("C", 520, "C-value", RV, "Quality");
    F2.dd.D = mkParam("D", 604, "D-value", RV, "Safety");
    F2.dd.E = mkParam("E", 688, "E-value", RV, "Proactiveness");
    [aDD, bDD, F2.dd.C, F2.dd.D, F2.dd.E].forEach((d) => radarBox.appendChild(d.el));
    vw.appendChild(cartBox);
    vw.appendChild(radarBox);
    pv.appendChild(vw);

    /* ---------- Updates ---------- */
    const up = document.createElement("section");
    up.className = "pview";
    up.dataset.view = "updates";
    up.innerHTML =
      `<div class="notif" role="status"><div class="notif__icon"><img src="assets/status-success.svg" alt=""></div>` +
      `<div class="notif__body"><div class="notif__title">New Service Added: DriveSense+</div><div class="notif__msg">A new service has been added to the portfolio. <a>Read the service card.</a></div></div>` +
      `<button class="notif__close" type="button" aria-label="Close notification">${ICON_X}</button></div>` +
      `<div class="acc"><span>Archive</span><img src="assets/chevron-down-accordion.svg" width="16" height="16" alt=""></div>`;
    $(".notif__close", up).addEventListener("click", (e) => {
      const n = e.currentTarget.closest(".notif");
      const an = n.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-6px)" }], { duration: 200, easing: Proto.ease.exit, fill: "forwards" });
      an.onfinish = () => (n.style.visibility = "hidden");
    });
    pv.appendChild(up);
    f2SyncViews();
  }

  function f2SyncViews() {
    const s = F2.s;
    setRadio(F2.rg, s.graph === "cartesian" ? "Cartesian Graph" : "Radar Chart",
      (v) => (v === "Radar Chart" ? s.graph === "cartesian" && !!s.x && !!s.y : v === "Cartesian Graph" ? s.graph === "radar" : false),
      (v) => f2Graph(v === "Radar Chart" ? "radar" : "cartesian"));
    F2.cartBox.style.display = s.graph === "cartesian" ? "" : "none";
    F2.radarBox.style.display = s.graph === "radar" ? "" : "none";
    F2.dd.x.value = s.x; F2.dd.y.value = s.y;
    F2.dd.a.value = s.x; F2.dd.b.value = s.y;
    ["C", "D", "E"].forEach((k) => (F2.dd[k].value = s.rv[k]));
    [F2.dd.x, F2.dd.y, F2.dd.a, F2.dd.b, F2.dd.C, F2.dd.D, F2.dd.E].forEach((d) => d.render());
    $$(".dd__clear", F2.radarBox).forEach((c, i) => { if (i < 2) c.style.pointerEvents = "none"; });
  }

  function f2SyncTabs() {
    selectTab(F2.s.tab, (id, on) => !on);
  }

  function f2Tab(id) {
    const s = F2.s;
    if (id === s.tab || OV.mode) return;
    if (openDD.cur) openDD.cur.close(true);
    s.tab = id;
    s.focus = null;
    f2SyncTabs();
    showView(id, true);
    f2HideTips();
    if (id === "views") Proto.after(60, () => { const d = f2Display(); f2Canvas(!d.faded && d.content !== F2.s.last && d.content !== "radar" ? "rearrange" : "dissolve"); });   /* 190672 -> 190559 (DISSOLVE) */
    else if (id === "filters") f2Canvas(s.last === "map" ? "dissolve" : "rearrange");
    else f2Canvas("dissolve");
  }

  function f2Graph(g) {
    const s = F2.s;
    s.graph = g;
    s.cartLabels = true;              /* 191455: radar picked, faded labels appear on the cartesian */
    f2SyncViews();
    if (g === "radar") {
      f2Canvas("instant-labels");
      Proto.after(140, () => f2Canvas("dissolve"));        /* -> 191557 */
    } else {
      Proto.after(60, () => f2Canvas("dissolve-out"));     /* 191203 -> 191262 (DISSOLVE ease-out) */
    }
  }

  function f2AfterParam() {
    const s = F2.s;
    f2SyncViews();
    const d = f2Display();
    if (d.content === "cart" && s.last !== "cart") Proto.after(80, () => f2Canvas("rearrange"));  /* 192383 -> 190898 SMART_ANIMATE */
    else Proto.after(60, () => f2Canvas(d.content === "radar" ? "radar" : "dissolve"));          /* 192210 -> 192318 */
  }

  function f2Display() {
    const s = F2.s;
    if (s.tab === "filters") return { content: "map", faded: false };
    if (s.tab === "views") {
      if (s.graph === "cartesian" && s.x && s.y) return { content: "cart", faded: false };
      if (s.graph === "radar" && s.x && s.y && s.rv.C && s.rv.D && s.rv.E) return { content: "radar", faded: false };
      return { content: s.last, faded: true };
    }
    return { content: s.last, faded: false };
  }

  function f2Canvas(kind) {
    const s = F2.s;
    const d = f2Display();
    if (kind === "instant-labels") d.faded = false;
    if (!d.faded) s.last = d.content;
    const isMap = d.content === "map";
    const sceneKey = isMap ? (s.values.length === 0 ? "A" : s.values.length === 1 ? "B" : "C") : s.cartLabels ? "D2" : "D";
    const scene = SC2[sceneKey];
    const links = isMap ? LK2[sceneKey] : {};
    const instant = kind === "instant";
    const re = kind === "rearrange";
    const nodeOpts = instant || kind === "instant-labels" ? { instant: true }
      : re ? { dur: 720, ease: EASE.expr, delay: (a) => (keyHash(a.key.replace("L:", "")) % 6) * 14 }
      : { dur: 300, ease: EASE.std };
    const focus = !d.faded && s.focus ? s.focus : null;
    const mode = isMap ? "map" : "cart";

    Object.keys(F2N).forEach((k) => {
      const def = F2N[k], a = A(k), la = A("L:" + k);
      const t = scene[k];
      let o = t ? t.o : 0, lo = t ? t.lo : 0;
      if (focus && t && t.o === 1 && k !== focus && def[2] && k[0] === "G") { o = 0.3; lo = lo > 0 ? 0.3 : 0; }
      if (focus && k === focus) lo = 0;
      if (t) {
        if (a.v.o < 0.02 && o > 0) {           /* appearing: place it, then grow in */
          to(a, { x: t.x, y: t.y, d: def[1] * 0.4 }, { instant: true });
          if (la) to(la, { x: t.x + def[3], y: t.y + def[4] }, { instant: true });
          to(a, { o, d: def[1] }, instant ? { instant: true } : { dur: re ? 520 : 300, ease: EASE.out, delay: re ? 260 : 0 });
        } else {
          to(a, { x: t.x, y: t.y, o, d: def[1] }, nodeOpts);
        }
        if (la) {
          if (la.v.o < 0.02 && lo > 0) to(la, { x: t.x + def[3], y: t.y + def[4] }, { instant: true });
          to(la, { x: t.x + def[3], y: t.y + def[4] }, nodeOpts);
          to(la, { o: lo }, instant || kind === "instant-labels" ? { instant: true } : { dur: re ? 420 : 300, ease: EASE.std, delay: re && lo > la.v.o ? 300 : 0 });
        }
      } else {
        to(a, { o: 0 }, instant ? { instant: true } : { dur: 260, ease: EASE.std });
        if (la) to(la, { o: 0 }, instant ? { instant: true } : { dur: 200, ease: EASE.std });
      }
    });
    Eng.links.forEach((l) => {
      let o = links[l.key] || 0;
      if (focus && o === 1 && l.key.split("-")[1] !== focus) o = 0.3;
      if (o > 0 && l.v.o < 0.02) {
        to(l, { p: 0 }, { instant: true });
        to(l, { p: 1 }, instant ? { instant: true } : { dur: 520, ease: EASE.out, delay: re ? 360 : 80 });
        to(l, { o }, instant ? { instant: true } : { dur: 260, ease: EASE.linear, delay: re ? 360 : 80 });
      } else to(l, { o }, instant ? { instant: true } : { dur: re ? 420 : 300, ease: EASE.std });
    });

    const lay = instant ? { instant: true } : kind === "dissolve-out" ? { dur: 300, ease: EASE.figOut } : { dur: re ? 520 : 300, ease: re ? EASE.std : EASE.linear };
    to(A("map"), { o: d.content === "radar" ? 0 : d.faded ? 0.3 : 1 }, lay);
    to(A("axes"), { o: mode === "cart" ? 1 : 0 }, re ? { dur: 460, ease: EASE.std, delay: mode === "cart" ? 200 : 0 } : lay);
    to(A("hint"), { o: d.faded ? 1 : 0 }, lay);
    to(A("zoom"), { o: s.tab === "filters" ? 1 : 0 }, lay);
    const radarOn = d.content === "radar";
    to(A("radar"), { o: radarOn ? 1 : 0 }, lay);
    if (radarOn && A("radar").v.g < 0.5) { to(A("radar"), { g: 0 }, { instant: true }); to(A("radar"), { g: 1 }, { dur: 620, ease: EASE.out }); }
    if (!radarOn) to(A("radar"), { g: 0 }, { dur: 300, ease: EASE.std });

    /* tooltip */
    f2PlaceTip(focus, mode);
    $("#canvas").dataset.hover = f2HoverEnabled() ? "1" : "0";
    ["G28", "G35"].forEach((k) => setHot(k, f2HoverEnabled() && scene[k] && scene[k].o === 1));
  }

  function f2HoverEnabled() {
    const s = F2.s, d = f2Display();
    if (OV.mode || d.faded) return false;
    if (d.content === "map") return s.values.length === 2;
    return d.content === "cart";
  }

  let tipTimer = null;
  function f2Hover(k, on) {
    const s = F2.s;
    clearTimeout(tipTimer);
    if (on) {
      if (!f2HoverEnabled()) return;
      if (s.focus === k) return;
      s.focus = k;
      f2Canvas("hover");
    } else {
      tipTimer = setTimeout(() => {
        if (s.focus !== k) return;
        s.focus = null;
        f2Canvas("hover");
      }, 90);
    }
  }
  function f2HideTips() {
    ["#ttipRecon", "#ttipPM"].forEach((sel) => {
      const el = $(sel);
      if (el.classList.contains("is-on")) {
        el.classList.remove("is-on");
        el.animate([{ opacity: 1, visibility: "visible" }, { opacity: 0, visibility: "visible" }], { duration: 160, easing: Proto.ease.standard });
      }
      el.style.opacity = 0;
    });
  }
  function f2PlaceTip(focus, mode) {
    const want = focus ? (focus === "G28" ? "#ttipRecon" : "#ttipPM") : null;
    ["#ttipRecon", "#ttipPM"].forEach((sel) => {
      const el = $(sel);
      if (sel === want) {
        const p = TT_POS[mode + ":" + focus];
        el.style.transform = `translate(${p[0]}px,${p[1]}px)`;
        if (!el.classList.contains("is-on")) {
          el.classList.add("is-on");
          el.style.opacity = 1;
          el.animate([{ opacity: 0, transform: `translate(${p[0]}px,${p[1] + 6}px)` }, { opacity: 1, transform: `translate(${p[0]}px,${p[1]}px)` }], { duration: 260, easing: Proto.ease.out });
        }
      } else if (el.classList.contains("is-on")) {
        el.classList.remove("is-on");
        el.style.opacity = 0;
        el.animate([{ opacity: 1, visibility: "visible" }, { opacity: 0, visibility: "visible" }], { duration: 180, easing: Proto.ease.standard });
      }
    });
  }

  function f2OpenCard(k) {
    if (!F2.s || !f2HoverEnabled() && !F2.s.focus) return;
    clearTimeout(tipTimer);
    F2.s.focus = null;
    OV.open(CARD_OF[k]);
    f2Canvas("hover");
  }

  /* ================================================================ FLOW 5 (S.P.M. My service) */
  const HUB = { x: 774, y: 474 };
  const F5 = { s: null };
  /* value nodes: key, label, slider row, designed level, positions [x, y, labelCx, labelTop] for
     188990 (C), 189072/189301 (D, settled) and 189467 (E, Cost-effectiveness raised) */
  const VN = [
    ["E47", "Increased Reliability", 1, [657.5, 338.5, 657.5, 362], [679.5, 324.5, 685.5, 354], [695.5, 306.5, 698.5, 332]],
    ["E46", "Fast & Easy", 1, [959.5, 421.5, 957.5, 442], [932.5, 373.5, 932.5, 397], [935.5, 372.5, 932.5, 397]],
    ["E55", "Proactiveness", 1, [666.5, 578.5, 664, 605], [666.5, 578.5, 664, 605], [576.5, 492.5, 576, 517]],
    ["E73", "Sustainability", 0.5, [804.5, 693.5, 802.5, 707], [830.5, 695.5, 828.5, 709], [882.5, 708.5, 880.5, 722]],
    ["E45", "Peace of mind", 0.5, [965.5, 658.5, 965, 672], [1007.5, 642.5, 1007, 656], [1025.5, 593.5, 1025, 607]],
    ["FF", "Flexible Financing", 0, [522, 252, 522, 265], [476, 253, 476, 266], [451, 251, 451, 264]],
    ["IP", "Improving Performance", 0, [456, 502, 456, 515], [442, 524, 442, 537], [430, 610, 430, 623]],
    ["CE", "Cost-effectiveness", 0, [476, 678, 476, 691], [476, 728, 476, 741], [642.5, 680.5, 643, 700]],
    ["AV", "Availability", 0, [545, 817, 545, 830], [600, 817, 600, 830], [556, 822, 556, 835]],
    ["EL", "Extended Lifecycle", 0, [799, 887, 799, 900], [831, 887, 831, 900], [831, 887, 831, 900]],
    ["QU", "Quality", 0, [1019, 836, 1019, 849], [1065, 836, 1065, 849], [1038, 836, 1038, 849]],
    ["SA", "Safety", 0, [1087, 585, 1087, 598], [1171, 504, 1171, 517], [1186, 460, 1186, 473]],
    ["OT", "Other", 0, [1171, 690, 1171, 703], [1171, 690, 1171, 703], [1162, 707, 1162, 720]],
    ["UT", "Update technology", 0, [1073, 213, 1073, 226], [1099, 217, 1099, 230], [1071, 219, 1071, 232]],
  ];
  /* 188333 cluster dots (Figma name -> colour, size, position) */
  const DOTS5 = {
    E73: ["g", 20, 1066, 262], E45: ["g", 20, 1113, 291], E46: ["g", 20, 1164, 252], E47: ["g", 20, 1165, 177], E55: ["g", 20, 1101, 203], E48: ["g", 20, 1028, 217],
    E49: ["p", 20, 434, 197], E54: ["p", 20, 468, 271], E50: ["p", 20, 384, 305], E51: ["p", 20, 488, 187], E52: ["p", 20, 444, 129], E53: ["p", 20, 354, 227],
    E56: ["o", 20, 804.5, 806], E57: ["o", 20, 785, 885.5], E58: ["o", 20, 673, 857], E59: ["o", 20, 910, 834], E62: ["o", 20, 894, 913], E60: ["o", 20, 854.5, 759], E61: ["o", 20, 723, 780],
  };
  /* category + service nodes: colour, size, x, y, label, label dx, label dy, legend [x, y, labelCx, labelTop] */
  const CAT5 = {
    VAL: ["g", 20, 1000, 300, "Value", 0, 15, [304.5, 143.5, 330, 135]],
    DRV: ["p", 20, 551, 251, "Drive type", 0, 14, [304.5, 111.5, 343, 103]],
    SCN: ["o", 20, 792, 735, "Scenario", 0, 14, [304.5, 127.5, 339, 119]],
    REC: ["r", 20, 774, 385, "Reconditioning", -0.5, 17],
    PM: ["y", 20, 703, 522, "Preventive maintenance", -0.5, 14],
  };
  const PM_SELECTED = [753, 445];
  const ROW_KEYS = VN.map((v) => v[0]);

  const Rc = (v) => (v <= 0.5 ? lerp(340, 245, v / 0.5) : lerp(245, 180, (v - 0.5) / 0.5));
  const sizeAt = (v) => (v <= 0.5 ? lerp(12, 25, v / 0.5) : lerp(25, 39, (v - 0.5) / 0.5));
  const colAt = (v) => (v <= 0.5 ? mix("k", "l", v / 0.5) : mix("l", "g", (v - 0.5) / 0.5));

  function f5Init() {
    const s = (F5.s = { service: null, value: false, hoverPM: false, hoverCluster: false, phase: "clusters", edit: false, edited: false, live: false, layout: "C" });
    s.levels = {};
    VN.forEach((v) => (s.levels[v[0]] = v[2]));
    $("#panel").dataset.flow = "5";
    buildTabs([{ id: "my", label: "My service", cls: "tab--fixed" }, { id: "db", label: "Database", cls: "tab--fixed", dead: true }, { id: "up", label: "Updates", cls: "tab--fixed", dead: true }], () => {});
    selectTab("my", (id) => id === "db");
    f5BuildPanel();
    showView("service", false);

    mkBlob("C111", "#c6ebd1", 1253, 206.5, 840, 729, 0.2);
    mkBlob("C112", "#d6bdfd", 332, 177, 660, 588, 0.2);
    mkBlob("C113", "#fedaad", 803.5, 999, 1141, 642, 0.2);
    Object.keys(DOTS5).forEach((k) => { const d = DOTS5[k]; mkNode(k, d[0], d[1], d[2], d[3], 0.3); });
    VN.forEach((v) => {
      if (!DOTS5[v[0]]) mkNode(v[0], "k", 12, v[3][0], v[3][1], 0);
      mkLabel(v[0], v[1], v[3][2], v[3][3], 0, v[2] === 0 ? "is-wrap" : "");
    });
    Object.keys(CAT5).forEach((k) => {
      const c = CAT5[k];
      mkNode(k, c[0], c[1], c[2], c[3], 1);
      mkLabel(k, c[4], c[2] + c[5], c[3] + c[6], 1, k === "SCN" ? "lbl--dark" : "");
    });
    VN.forEach((v) => { mkLink("S:" + v[0], "PM", v[0], false); mkLink("D:" + v[0], "PM", v[0], true); });

    /* level atoms drive the sliders and the value network */
    VN.forEach((v) => mkLayer("lv:" + v[0], null, { val: v[2] }, (a) => f5RenderSlider(v[0], a.v.val)));
    /* tooltip follows the PM node */
    mkLayer("tt5", $("#ttipChart"), { o: 0, x: CAT5.PM[2], y: CAT5.PM[3] }, (a) => {
      const el = a.el;
      el.style.transform = `translate3d(${(a.v.x - 173).toFixed(2)}px,${(a.v.y + 24).toFixed(2)}px,0)`;
      el.style.opacity = a.v.o.toFixed(3);
      const on = a.v.o > 0.02;
      el.classList.toggle("is-on", on);
    });
    /* edit control: pill (188990) morphing into a toggle (189072), on/off (189301) */
    mkLayer("edit", $("#edit"), { o: 0, w: 87, m: 0, on: 0, lx: 773.5, kx: 744, ko: 0 }, rEdit);

    Eng.onFrame = () => {
      if (!F5.s || !F5.s.live) return;
      if (VN.some((v) => A("lv:" + v[0]).dirty)) f5ApplyNet("live");
    };

    /* interactions */
    mkHotspot("PM", "PM", { dx: -69, dy: -10, w: 137, h: 40 }, { enter: () => f5HoverPM(true), leave: () => f5HoverPM(false), click: () => f5SelectPM() });
    const tt = $("#ttipChart");
    tt.onpointerenter = () => f5HoverPM(true);
    tt.onpointerleave = () => f5HoverPM(false);
    tt.onclick = () => f5SelectPM();
    const blob = A("C111").el;
    blob.addEventListener("pointerenter", () => f5HoverCluster(true));
    blob.addEventListener("pointerleave", () => f5HoverCluster(false));
    blob.addEventListener("click", () => f5ToNetwork("cluster"));
    mkHotspot("VAL", "VAL", { dx: -16, dy: -10, w: 67, h: 43 }, { click: () => f5ToNetwork("value") });
    $("#editTrack").onclick = () => f5ToggleEdit();

    f5Clusters({ instant: true });
    f5SyncPanel();
  }

  function rEdit(a) {
    const v = a.v, el = a.el, tr = $("#editTrack"), kn = $("#editKnob"), lb = $("#editLabel");
    el.style.opacity = v.o.toFixed(3);
    el.classList.toggle("is-on", v.o > 0.5 && v.m > 0.5);
    tr.style.width = v.w.toFixed(2) + "px";
    const fill = mix("#c6c6c6", "#0f62fe", clamp(v.on, 0, 1));
    tr.style.background = `rgba(${fill[0] | 0},${fill[1] | 0},${fill[2] | 0},${clamp(v.m, 0, 1).toFixed(3)})`;
    tr.style.boxShadow = `inset 0 0 0 1px rgba(141,141,141,${clamp(1 - v.m, 0, 1).toFixed(3)})`;
    lb.style.left = v.lx.toFixed(2) + "px";
    kn.style.left = (v.kx - 10 - 730).toFixed(2) + "px";
    kn.style.opacity = clamp(v.ko, 0, 1).toFixed(3);
    tr.setAttribute("aria-checked", v.on > 0.5 ? "true" : "false");
  }

  function f5BuildPanel() {
    const pv = $("#pviews");
    pv.textContent = "";
    const sv = document.createElement("section");
    sv.className = "pview";
    sv.dataset.view = "service";
    sv.innerHTML = `<h2 class="ph" style="top:153px">Service</h2><h2 class="ph" style="top:277px">Section</h2>`;
    F5.rgService = radioGroup(199, ["Reconditioning", "Preventive maintenance"]);
    F5.rgSection = radioGroup(323, ["Value", "Drive Type", "Scenario"]);
    sv.appendChild(F5.rgService);
    sv.appendChild(F5.rgSection);
    pv.appendChild(sv);

    const ev = document.createElement("section");
    ev.className = "pview";
    ev.dataset.view = "edit";
    ev.innerHTML = `<h2 class="ph" style="top:153px">Value</h2>`;
    VN.forEach((v, i) => {
      const row = document.createElement("div");
      row.className = "vrow";
      row.style.top = 202 + 45 * i + "px";
      row.innerHTML =
        `<span class="vrow__label">${v[1].replace(/&/g, "&amp;")}</span>` +
        `<div class="vs" role="slider" tabindex="0" aria-label="${v[1].replace(/&/g, "&amp;")}" aria-valuemin="0" aria-valuemax="2" data-k="${v[0]}">` +
        `<span class="vs__track"></span><span class="vs__fill"></span>` +
        `<span class="vs__tick" style="left:7px"></span><span class="vs__tick" style="left:50px"></span><span class="vs__tick" style="left:92.5px"></span>` +
        `<span class="vs__thumb"></span></div>`;
      ev.appendChild(row);
      f5WireSlider($(".vs", row), v[0]);
    });
    pv.appendChild(ev);
  }

  function f5SyncPanel() {
    const s = F5.s;
    setRadio(F5.rgService, s.service === "pm" ? "Preventive maintenance" : null,
      (v) => s.phase === "clusters" && v === "Preventive maintenance", () => f5SelectPM());
    setRadio(F5.rgSection, s.value ? "Value" : null,
      (v) => s.phase === "clusters" && v === "Value", () => f5ToNetwork("radio"));
  }

  /* ---------- cluster scenes (188333, 188519, 188635, 188396) ---------- */
  function f5Clusters(opt) {
    const s = F5.s;
    const o = opt || {};
    const pmPos = s.service === "pm" ? PM_SELECTED : [CAT5.PM[2], CAT5.PM[3]];
    const tipOn = s.service === "pm" || s.hoverPM;
    const mv = o.instant ? { instant: true } : o.move || { spring: SPRINGS.custom };
    to(A("PM"), { x: pmPos[0], y: pmPos[1] }, mv);
    to(A("L:PM"), { x: pmPos[0] + CAT5.PM[5], y: pmPos[1] + CAT5.PM[6] }, mv);
    to(A("L:PM"), { o: tipOn ? 0 : 1 }, o.instant ? { instant: true } : { dur: 200, ease: EASE.std });
    to(A("tt5"), { x: pmPos[0], y: pmPos[1] }, mv);
    to(A("tt5"), { o: tipOn ? 1 : 0 }, o.instant ? { instant: true } : tipOn ? { dur: 300, ease: EASE.out } : { dur: 200, ease: EASE.std });
    const recOn = s.service !== "pm";
    to(A("REC"), { o: recOn ? 1 : 0 }, o.instant ? { instant: true } : { dur: 300, ease: EASE.std });
    to(A("L:REC"), { o: recOn ? 1 : 0 }, o.instant ? { instant: true } : { dur: 300, ease: EASE.std });
    const hov = s.hoverCluster;
    to(A("C111"), Object.assign({ w: hov ? 908 : 840, h: hov ? 789 : 729 }, colProps(hov ? "#90f2ad" : "#c6ebd1")), o.instant ? { instant: true } : { spring: SPRINGS.custom });
    A("C111").el.classList.add("is-hot");
    setHot("PM", s.service !== "pm");
    setHot("VAL", true);
  }

  function f5HoverPM(on) {
    const s = F5.s;
    if (s.phase !== "clusters" || s.service === "pm") return;
    clearTimeout(F5.pmT);
    if (on) { if (!s.hoverPM) { s.hoverPM = true; f5Clusters({ move: { dur: 300, ease: EASE.figIn } }); } }
    else F5.pmT = setTimeout(() => { s.hoverPM = false; f5Clusters({ move: { dur: 300, ease: EASE.figIn } }); }, 90);
  }
  function f5SelectPM() {
    const s = F5.s;
    if (s.phase !== "clusters" || s.service === "pm") return;
    clearTimeout(F5.pmT);
    s.service = "pm";
    s.hoverPM = false;
    f5SyncPanel();
    f5Clusters({ move: { spring: SPRINGS.custom } });   /* 188519 -> 188635 CUSTOM_SPRING */
  }
  function f5HoverCluster(on) {
    const s = F5.s;
    if (s.phase !== "clusters") return;
    if (s.hoverCluster === on) return;
    s.hoverCluster = on;
    to(A("C111"), Object.assign({ w: on ? 908 : 840, h: on ? 789 : 729 }, colProps(on ? "#90f2ad" : "#c6ebd1")), { spring: SPRINGS.custom });
  }

  /* ---------- value network (188990 -> 189072) ---------- */
  function f5NetTargets(layout) {
    const s = F5.s, res = {};
    const L = {};
    VN.forEach((v) => (L[v[0]] = layout === "live" ? A("lv:" + v[0]).v.val : s.levels[v[0]]));
    const t = layout === "C" ? 0 : clamp(L.CE / 0.5, 0, 1);
    VN.forEach((v) => {
      const k = v[0];
      const P0 = layout === "C" ? v[3] : v[4], P1 = layout === "C" ? v[3] : v[5];
      let x = lerp(P0[0], P1[0], t), y = lerp(P0[1], P1[1], t);
      let lx = lerp(P0[2], P1[2], t), ly = lerp(P0[3], P1[3], t);
      const dl = k === "CE" ? 0.5 * t : v[2];
      const lv = layout === "C" ? v[2] : L[k];
      const d0 = sizeAt(dl);
      if (Math.abs(lv - dl) > 0.001) {
        const dx = x - HUB.x, dy = y - HUB.y, r = Math.hypot(dx, dy) || 1;
        const nr = Math.max(70, r + Rc(lv) - Rc(dl));
        const nx = HUB.x + (dx / r) * nr, ny = HUB.y + (dy / r) * nr;
        lx += nx - x; ly += ny - y; x = nx; y = ny;
      }
      const d = sizeAt(lv);
      ly += (d - d0) / 2;
      let c = colAt(lv);
      if (k === "IP" && lv < 0.01) c = mix("k", "#d1d1d1", t);
      const dashO = lv <= 0.5 ? clamp(lv / 0.5, 0, 1) : clamp(1 - (lv - 0.5) / 0.5, 0, 1);
      const solidO = lv > 0.5 ? clamp((lv - 0.5) / 0.5, 0, 1) : 0;
      res[k] = { x, y, d, c, lx, ly, wrap: lv < 0.25, dashO: lv < 0.01 ? 0 : dashO, solidO };
    });
    return res;
  }

  function f5ApplyNet(layout, opts) {
    const T = f5NetTargets(layout);
    const o = opts || { instant: true };
    VN.forEach((v) => {
      const k = v[0], t = T[k], a = A(k), la = A("L:" + k);
      const props = Object.assign({ x: t.x, y: t.y, d: t.d, o: 1 }, colProps(t.c));
      if (o.instant) { stop(a); stop(la); }
      to(a, props, o);
      to(la, { x: t.lx, y: t.ly, o: 1 }, o);
      la.el.classList.toggle("is-wrap", t.wrap);
      const ls = A("S:" + k), ld = A("D:" + k);
      to(ls, { o: t.solidO, p: 1 }, o.instant ? { instant: true } : o);
      to(ld, { o: t.dashO, p: 1 }, o.instant ? { instant: true } : o);
    });
  }

  function f5ToNetwork(src) {
    const s = F5.s;
    if (s.phase !== "clusters") return;
    clearTimeout(F5.pmT);
    s.phase = "network";
    s.service = "pm";
    s.value = true;
    s.hoverPM = false;
    s.hoverCluster = false;
    f5SyncPanel();
    /* phase 1: 188396 -> 188990 (SMART_ANIMATE 0.3 EASE_IN; Frame 32 uses SLOW spring 1.25 s) */
    /* Figma: EASE_IN 0.3 s; an ease-in-out of the same length avoids a hard stop before the settle spring */
    const P1 = src === "value" ? { spring: SPRINGS.slow } : { dur: 340, ease: EASE.figInOut };
    const fade = { dur: 300, ease: EASE.std };
    ["C111", "C112", "C113"].forEach((k) => { to(A(k), { o: 0 }, { dur: 360, ease: EASE.std }); A(k).el.classList.remove("is-hot"); });
    to(A("C111"), { w: 980, h: 851 }, { dur: 360, ease: EASE.out });
    Object.keys(DOTS5).forEach((k) => { if (!ROW_KEYS.includes(k)) to(A(k), { o: 0 }, fade); });
    to(A("REC"), { o: 0 }, fade);
    to(A("L:REC"), { o: 0 }, fade);
    to(A("tt5"), { o: 0 }, { dur: 180, ease: EASE.std });
    to(A("PM"), { x: HUB.x, y: HUB.y }, P1);
    to(A("tt5"), { x: HUB.x, y: HUB.y }, P1);
    to(A("L:PM"), { x: HUB.x + CAT5.PM[5], y: HUB.y + CAT5.PM[6] }, P1);
    to(A("L:PM"), { o: 1 }, { dur: 260, ease: EASE.std, delay: 120 });
    setHot("PM", false);
    setHot("VAL", false);
    ["VAL", "DRV", "SCN"].forEach((k) => {
      const lg = CAT5[k][7];
      to(A(k), { x: lg[0], y: lg[1], d: 9 }, P1);
      to(A("L:" + k), { x: lg[2], y: lg[3] }, P1);
      A("L:" + k).el.classList.add("is-legend");
    });
    const T = f5NetTargets("C");
    VN.forEach((v) => {
      const k = v[0], t = T[k], a = A(k), la = A("L:" + k);
      if (!DOTS5[k]) to(a, { x: t.x, y: t.y, d: 3 }, { instant: true });
      /* the label rides along with its dot so both keep the same momentum */
      to(la, { x: a.v.x + (t.lx - t.x), y: a.v.y + (t.ly - t.y) }, { instant: true });
      to(a, Object.assign({ x: t.x, y: t.y, d: t.d, o: 1 }, colProps(t.c)), P1);
      to(la, { x: t.lx, y: t.ly }, P1);
      to(la, { o: 1 }, { dur: 260, ease: EASE.std, delay: DOTS5[k] ? 180 : 120 });
      to(A("S:" + k), { p: 0 }, { instant: true });
      to(A("D:" + k), { p: 0 }, { instant: true });
      to(A("S:" + k), { o: t.solidO, p: 1 }, { dur: 420, ease: EASE.out, delay: 160 });
      to(A("D:" + k), { o: t.dashO, p: 1 }, { dur: 420, ease: EASE.out, delay: 160 });
    });
    to(A("edit"), { o: 1 }, { dur: 260, ease: EASE.std, delay: 60 });
    /* phase 2: 188990 -> AFTER_TIMEOUT 1 ms -> 189072 (GENTLE spring 1.02 s) */
    const p1dur = src === "value" ? 900 : 340;
    Proto.after(p1dur, () => {
      s.layout = "D";
      f5ApplyNet("D", { spring: SPRINGS.gentle });
      to(A("edit"), { w: 50, m: 1, lx: 710.5, ko: 1 }, { spring: SPRINGS.gentle });
      Proto.after(Math.round(springCurve(SPRINGS.gentle, 0).dur * 1000), () => { s.live = true; });
    });
  }

  /* ---------- edit toggle (189072 <-> 189301, 189632 -> 189467) ---------- */
  function f5ToggleEdit() {
    const s = F5.s;
    if (s.phase !== "network") return;
    s.live = true;
    s.edit = !s.edit;
    if (s.edit) {
      const sp = s.edited ? SPRINGS.bouncy : SPRINGS.custom;
      to(A("edit"), { on: 1, kx: 766 }, { spring: sp });
      showView("edit", true);
      $$(".vrow", $('.pview[data-view="edit"]')).forEach((r, i) => fadeIn(r, 320 + i * 12, "translateX(-8px)"));
    } else {
      to(A("edit"), { on: 0, kx: 744 }, { dur: 400, ease: EASE.out });
      showView("service", true);
      if (VN.some((v) => Math.abs(s.levels[v[0]] - v[2]) > 0.01)) s.edited = true;
    }
  }

  /* ---------- value sliders ---------- */
  function f5RenderSlider(k, v) {
    const el = $(`.vs[data-k="${k}"]`);
    if (!el) return;
    const fillC = v <= 0.5 ? mix("#d9d9d9", "#a7f0ba", v / 0.5) : mix("#a7f0ba", "#42be65", (v - 0.5) / 0.5);
    const thC = v <= 0.5 ? mix("#a8a8a8", "#a7f0ba", v / 0.5) : mix("#a7f0ba", "#42be65", (v - 0.5) / 0.5);
    const tx = 7 + 75 * v;
    const css = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
    const fill = el.children[1];
    fill.style.width = (6 + 75 * v).toFixed(2) + "px";
    fill.style.background = css(fillC);
    const ticks = el.querySelectorAll(".vs__tick");
    [7, 50, 92.5].forEach((x, i) => (ticks[i].style.background = x <= tx + 6.5 ? css(fillC) : "#d9d9d9"));
    const th = el.querySelector(".vs__thumb");
    th.style.transform = `translateX(${tx.toFixed(2)}px)`;
    th.style.background = css(thC);
    el.setAttribute("aria-valuenow", String(Math.round(v * 2)));
  }

  function f5WireSlider(el, k) {
    let drag = null;
    const valAt = (cx) => clamp((Proto.toStage(cx, 0).x - 173) / 75, 0, 1);
    const lv = () => A("lv:" + k);
    const commit = (v, from) => {
      const s = F5.s;
      s.levels[k] = v;
      const back = Math.abs(v - from) < 0.01;
      /* 189301 -> 189467: CUSTOM_SPRING 1.02 s; 189467 -> 189301: 0.4 s ease-out */
      to(lv(), { val: v }, back ? { dur: 400, ease: EASE.out } : { spring: SPRINGS.drag });
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !F5.s || !F5.s.edit) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-drag");
      F5.s.live = true;
      drag = { from: F5.s.levels[k], moved: false, x0: e.clientX };
      const v = valAt(e.clientX);
      F5.s.levels[k] = v;
      to(lv(), { val: v }, { spring: SPRINGS.drag });
    });
    el.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (Math.abs(e.clientX - drag.x0) > 2) drag.moved = true;
      const v = valAt(e.clientX);
      F5.s.levels[k] = v;
      to(lv(), { val: v }, { spring: SPRINGS.drag });
    });
    const end = (e) => {
      if (!drag) return;
      const v = valAt(e.clientX);
      const snap = Math.round(v * 2) / 2;
      el.classList.remove("is-drag");
      commit(snap, drag.from);
      drag = null;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("keydown", (e) => {
      if (!F5.s || !F5.s.edit) return;
      const cur = F5.s.levels[k];
      let n = null;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") n = clamp(Math.round(cur * 2) / 2 + 0.5, 0, 1);
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") n = clamp(Math.round(cur * 2) / 2 - 0.5, 0, 1);
      if (n == null) return;
      e.preventDefault();
      F5.s.live = true;
      commit(n, cur);
    });
  }

  /* ================================================================ boot */
  let flow = null;
  function boot() {
    const want = /flow-?5/i.test(location.hash) ? 5 : 2;
    flow = want;
    if (openDD.cur) openDD.cur.close(true);
    OV.mode = null;
    $("#overlay").classList.remove("is-on");
    $("#cardLayer").textContent = "";
    $("#backdrop").getAnimations().forEach((a) => a.cancel());
    ["#ttipRecon", "#ttipPM", "#ttipChart"].forEach((s) => { const el = $(s); el.classList.remove("is-on"); el.style.opacity = 0; });
    $("#edit").style.opacity = 0;
    $("#edit").classList.remove("is-on");
    clearEngine();
    F2.s = null;
    F5.s = null;
    document.body.dataset.flow = String(want);
    $("#radar").style.opacity = 0;
    $("#graphHint").style.opacity = 0;
    $("#axesSvg").style.opacity = 0;
    $("#axisLabelX").style.opacity = 0;
    $("#axisLabelY").style.opacity = 0;
    $("#map").style.opacity = 1;
    $("#legend1").style.opacity = 1;
    $(".zoom").style.opacity = 1;
    $(".search-icon").style.opacity = 1;
    if (want === 5) f5Init(); else f2Init();
    flush();
    kick();
  }

  window.addEventListener("hashchange", () => { Proto.reset(); });
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (openDD.cur) { openDD.cur.close(); return; }
    if (OV.mode) OV.closeAll();
  });
  const origClose = OV.closeAll;
  OV.closeAll = function () { origClose(); if (F2.s) Proto.after(260, () => F2.s && f2Canvas("hover")); };

  Proto.onReset(boot);
  window.PV = { A, Eng, F2, F5, OV, boot, f2Canvas, f5ToNetwork, f5ToggleEdit, f5SelectPM };
  if (Proto.stage) boot(); else document.addEventListener("proto:ready", boot);
})();
