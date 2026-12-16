/* Portfolio Visualizer - Sales: interaction + motion.
   One persistent canvas: 34 nodes (32 services + 2 customer-value nodes), value links,
   cartesian axes and a radar chart. Every Figma state is a "scene" of that canvas;
   switching scenes tweens each node from where it is to where it should be. */
(function () {
  "use strict";

  const { COLORS, SERVICES, LAYOUTS, LINKS, RADAR, TIPS, TIP_TWEAK } = window.PV_DATA;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const A = "assets/";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

  /* ------------------------------------------------------------------ easing */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0, hi = 1, t = x;
      for (let i = 0; i < 24; i++) {
        const v = sx(t);
        if (Math.abs(v - x) < 1e-5) break;
        if (v < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return sy(t);
    };
  }
  const E = {
    inOut: bezier(0.65, 0, 0.35, 1),
    out: bezier(0.22, 1, 0.36, 1),
    std: bezier(0.2, 0, 0.38, 0.9),
    figOut: bezier(0, 0, 0.58, 1),
    glide: bezier(0.45, 0.05, 0.15, 1),
    lin: (t) => t,
  };

  /* ------------------------------------------------------------- tween engine */
  const active = new Set();
  let raf = 0;
  const now = () => performance.now();
  const mk = (init) => ({ cur: Object.assign({}, init), trs: [] });
  function to(a, target, o) {
    o = o || {};
    const keys = Object.keys(target).filter((k) => target[k] !== undefined && target[k] !== null);
    if (!keys.length) return;
    a.trs = a.trs.filter((tr) => {
      keys.forEach((k) => { delete tr.to[k]; delete tr.from[k]; });
      return Object.keys(tr.to).length > 0;
    });
    if (!o.dur) {
      keys.forEach((k) => (a.cur[k] = target[k]));
    } else {
      const tr = { from: {}, to: {}, t0: now() + (o.delay || 0), dur: o.dur, ease: o.ease || E.inOut };
      keys.forEach((k) => { tr.from[k] = a.cur[k]; tr.to[k] = target[k]; });
      a.trs.push(tr);
      active.add(a);
    }
    kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0;
    active.forEach((a) => {
      a.trs = a.trs.filter((tr) => {
        let p = (t - tr.t0) / tr.dur;
        if (p < 0) return true;
        if (p > 1) p = 1;
        const e = tr.ease(p);
        for (const k in tr.to) a.cur[k] = tr.from[k] + (tr.to[k] - tr.from[k]) * e;
        return p < 1;
      });
      if (!a.trs.length) active.delete(a);
    });
    draw();
    if (active.size) raf = requestAnimationFrame(frame);
  }
  const busy = () => {
    for (const a of active) if (a.kind === "node") return true;
    return false;
  };

  /* ------------------------------------------------------------------- DOM refs */
  const stage = $(".proto-stage");
  const cvGroup = $("#cvGroup");
  const nodesEl = $("#nodes");
  const linksEl = $("#links");
  const tipEl = $("#tip");
  const placeholderEl = $("#placeholder");
  const zoomEl = $("#zoom");
  const searchEl = $("#search");
  const axesEl = $("#axes");
  const axisX = $("#axisLabelX");
  const axisY = $("#axisLabelY");
  const legendCat = $("#legendCat");
  const legendRadar = $("#legendRadar");
  const radarGrid = $("#radarGrid");
  const radarSeries = $("#radarSeries");
  const radarLabels = $("#radarLabels");
  const SVGNS = "http://www.w3.org/2000/svg";

  /* ---------------------------------------------------------------------- nodes */
  const nodes = {};
  const order = [];
  SERVICES.forEach(([id, cat, name, off], i) => {
    const el = document.createElement("div");
    el.className = "node";
    el.dataset.id = id;
    el.innerHTML = `<div class="dot" style="background:${COLORS[cat]}"></div><div class="hit"></div>`;
    nodesEl.appendChild(el);
    let label = null, span = null;
    if (name) {
      label = document.createElement("div");
      label.className = "nlabel";
      label.innerHTML = `<span>${esc(name)}</span>`;
      span = label.firstChild;
      nodesEl.appendChild(label);
    }
    const v = LAYOUTS.cluster[id];
    const a = mk({ cx: v[0], cy: v[1], d: v[2], o: v[3], lo: v[4] || 0, lx: v[0], ly: v[1] + (off || 0) });
    a.kind = "node";
    nodes[id] = { id, cat, name, off: off || 0, el, dot: el.firstChild, hit: el.lastChild, label, span, a, i };
    order.push(id);
    if (id === "pm" || id === "rc") { el.classList.add("is-click"); el.lastChild.setAttribute("data-hotspot", ""); }
  });
  /* values sit on top of their links; services above labels */
  ["vIR", "vCE"].forEach((id) => nodesEl.appendChild(nodes[id].el));

  /* ---------------------------------------------------------------------- links */
  const links = new Map();
  Object.keys(LINKS).forEach((k) => LINKS[k].forEach(([f, t]) => {
    const key = f + ">" + t;
    if (links.has(key)) return;
    const g = document.createElementNS(SVGNS, "g");
    const line = document.createElementNS(SVGNS, "line");
    g.appendChild(line);
    linksEl.appendChild(g);
    links.set(key, { f, t, g, line, a: mk({ o: 0, p: 0 }) });
  }));

  /* ---------------------------------------------------------------------- radar */
  const radar = { grid: mk({ p: 0 }), series: [], rings: [], spokes: [] };
  const [rcx, rcy] = RADAR.c;
  const rpt = (i, f) => [rcx + (RADAR.tips[i][0] - rcx) * f, rcy + (RADAR.tips[i][1] - rcy) * f];
  RADAR.rings.forEach(() => { const p = document.createElementNS(SVGNS, "polygon"); radarGrid.appendChild(p); radar.rings.push(p); });
  RADAR.tips.forEach(() => { const l = document.createElementNS(SVGNS, "line"); radarGrid.appendChild(l); radar.spokes.push(l); });
  RADAR.series.forEach((s) => {
    const p = document.createElementNS(SVGNS, "polygon");
    p.setAttribute("fill", s.color);
    p.setAttribute("fill-opacity", "0.1");
    p.setAttribute("stroke", s.color);
    p.setAttribute("stroke-width", "3");
    p.setAttribute("stroke-linejoin", s.join);
    radarSeries.appendChild(p);
    radar.series.push({ el: p, s, a: mk({ p: 0 }) });
  });
  legendRadar.innerHTML = RADAR.legend.map(([n, c]) => `<p><i style="background:${c}"></i>${esc(n)}</p>`).join("");

  /* ----------------------------------------------------------------------- draw */
  function draw() {
    order.forEach((id) => {
      const n = nodes[id], c = n.a.cur;
      const hidden = c.o < 0.004 || c.d < 0.3;
      n.el.style.transform = `translate(${c.cx}px, ${c.cy}px)`;
      n.dot.style.transform = `scale(${c.d / 40})`;
      n.el.style.opacity = c.o;
      n.el.style.visibility = hidden ? "hidden" : "";
      if (n.label) {
        n.label.style.transform = `translate(${c.lx}px, ${c.ly}px)`;
        n.label.style.opacity = c.lo;
        n.label.style.visibility = c.lo < 0.004 ? "hidden" : "";
      }
    });
    links.forEach((ln) => {
      const c = ln.a.cur;
      if (c.o < 0.004 || c.p < 0.004) { ln.g.style.display = "none"; return; }
      ln.g.style.display = "";
      const s = nodes[ln.f].a.cur, e = nodes[ln.t].a.cur;
      const dx = e.cx - s.cx, dy = e.cy - s.cy, len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      const x1 = s.cx + ux * (s.d / 2), y1 = s.cy + uy * (s.d / 2);
      const x2f = e.cx - ux * (e.d / 2), y2f = e.cy - uy * (e.d / 2);
      const x2 = x1 + (x2f - x1) * c.p, y2 = y1 + (y2f - y1) * c.p;
      ln.line.setAttribute("x1", x1.toFixed(2));
      ln.line.setAttribute("y1", y1.toFixed(2));
      ln.line.setAttribute("x2", x2.toFixed(2));
      ln.line.setAttribute("y2", y2.toFixed(2));
      ln.g.setAttribute("opacity", c.o.toFixed(3));
    });
    const gp = radar.grid.cur.p;
    radarGrid.style.display = gp < 0.004 ? "none" : "";
    if (gp >= 0.004) {
      radarGrid.setAttribute("opacity", Math.min(1, gp * 1.4).toFixed(3));
      RADAR.rings.forEach((f, i) => {
        radar.rings[i].setAttribute("points", RADAR.tips.map((_, k) => rpt(k, f * (0.6 + 0.4 * gp)).join(",")).join(" "));
      });
      RADAR.tips.forEach((_, k) => {
        const [x, y] = rpt(k, gp);
        const l = radar.spokes[k];
        l.setAttribute("x1", rcx); l.setAttribute("y1", rcy); l.setAttribute("x2", x); l.setAttribute("y2", y);
      });
    }
    radar.series.forEach((r) => {
      const p = r.a.cur.p;
      r.el.style.display = p < 0.004 ? "none" : "";
      if (p < 0.004) return;
      r.el.setAttribute("points", r.s.v.map((v, k) => rpt(k, v * p).join(",")).join(" "));
      r.el.setAttribute("opacity", Math.min(1, p * 2.5).toFixed(3));
    });
  }

  /* --------------------------------------------------------------------- scenes */
  let scene = { layout: "cluster", links: null, slider: true, hover: true, legend: "cat" };
  const seq = (i) => ((i * 37) % 17) / 16; // deterministic 0..1 spread for stagger

  function applyScene(sc, o) {
    o = o || {};
    const inst = !!o.instant;
    const dur = inst ? 0 : o.dur != null ? o.dur : 600;
    const stagger = inst ? 0 : o.stagger || 0;
    const ease = o.ease || E.glide;
    const prev = scene;
    scene = sc;
    hideTip(true);
    const L = LAYOUTS[sc.layout];

    order.forEach((id) => {
      const n = nodes[id];
      const v = L[id];
      let op = v[3], lo = v[4] || 0;
      if (sc.radar) { op = 0; lo = 0; }
      const delay = stagger * seq(n.i);
      const c = n.a.cur;
      const appear = c.o < 0.01 && op > 0;
      if (appear) {
        /* pop in where it lives in the new scene */
        to(n.a, { cx: v[0], cy: v[1], d: 0 }, { dur: 0 });
        to(n.a, { d: v[2] }, { dur: inst ? 0 : Math.max(dur * 0.8, 300), delay: inst ? 0 : delay + dur * 0.25, ease: E.out });
        to(n.a, { o: op }, { dur: inst ? 0 : 260, delay: inst ? 0 : delay + dur * 0.25, ease: E.std });
      } else if (sc.radar) {
        to(n.a, { o: 0 }, { dur: inst ? 0 : 300, ease: E.std });
      } else if (op === 0) {
        to(n.a, { d: 0, o: 0 }, { dur: inst ? 0 : Math.min(dur, 360), delay, ease: E.std });
      } else {
        to(n.a, { cx: v[0], cy: v[1], d: v[2], o: op }, { dur, delay, ease });
      }
      if (n.label) {
        const lx = v[5] != null ? v[5] : v[0];
        const ly = (v[6] != null ? v[6] : v[1]) + n.off + 1; /* +1: Chrome sets 12 px Plex 1 px higher than Figma */
        if (c.lo < 0.01) {
          to(n.a, { lx, ly }, { dur: 0 });
          to(n.a, { lo }, { dur: inst ? 0 : 300, delay: inst ? 0 : delay + dur * 0.6, ease: E.std });
        } else if (lo < 0.01) {
          to(n.a, { lo: 0 }, { dur: inst ? 0 : 180, ease: E.std });
          to(n.a, { lx, ly }, { dur, delay, ease });
        } else {
          to(n.a, { lx, ly }, { dur, delay, ease });
          to(n.a, { lo }, { dur: inst ? 0 : 300, delay: inst ? 0 : delay, ease: E.std });
        }
      }
      n.hit.style.width = n.hit.style.height = Math.max(28, v[2] + 6) + "px";
      n.hit.style.left = n.hit.style.top = -Math.max(28, v[2] + 6) / 2 + "px";
    });

    /* links */
    const want = new Map((sc.links && !sc.radar ? LINKS[sc.links] : []).map(([f, t, op]) => [f + ">" + t, op]));
    links.forEach((ln, key) => {
      const c = ln.a.cur;
      if (want.has(key)) {
        const op = want.get(key);
        if (c.o < 0.01 || c.p < 0.01) {
          to(ln.a, { p: 0, o: op }, { dur: 0 });
          to(ln.a, { p: 1 }, { dur: inst ? 0 : o.linkDur || 420, delay: inst ? 0 : o.linkDelay != null ? o.linkDelay : dur * 0.7, ease: E.out });
        } else {
          to(ln.a, { o: op, p: 1 }, { dur: inst ? 0 : 300, ease: E.std });
        }
      } else if (c.o > 0) {
        to(ln.a, { o: 0 }, { dur: inst ? 0 : 160, ease: E.std });
      }
    });

    /* canvas chrome */
    cvGroup.classList.toggle("is-faded", !!sc.faded);
    placeholderEl.classList.toggle("is-out", !sc.placeholder);
    zoomEl.classList.toggle("is-out", !sc.slider);
    searchEl.classList.toggle("is-out", !sc.slider);
    legendCat.classList.toggle("is-out", sc.legend === "radar");
    legendRadar.classList.toggle("is-out", sc.legend !== "radar");
    setAxes(sc.axes, inst);
    if (sc.radar && !prev.radar) radarIn(inst);
    else if (!sc.radar && prev.radar) radarOut(inst);
    nodesEl.classList.toggle("is-live", !!sc.hover && !sc.faded && !sc.radar);
  }

  function setAxes(ax, inst) {
    if (!ax) { axesEl.classList.add("is-out"); return; }
    const wasOut = axesEl.classList.contains("is-out");
    const swap = (el, text) => {
      if (el.textContent === text) return;
      if (wasOut || inst) { el.textContent = text; return; }
      el.classList.add("is-swap");
      setTimeout(() => { el.textContent = text; el.classList.remove("is-swap"); }, 200);
    };
    swap(axisX, ax.x);
    swap(axisY, ax.y);
    axisY.style.left = ax.y === "Increased Reliability" ? "792px" : "804px";
    axesEl.classList.remove("is-out");
  }

  function radarIn(inst) {
    radarLabels.innerHTML = RADAR.labels.map(([x, y, al], i) => {
      const k = ["b", "a", "c", "d", "e"][i]; /* Figma: B on top, A on the right, then C, D, E clockwise */
      const tx = al === "center" ? "translateX(-50%)" : al === "right" ? "translateX(-100%)" : "none";
      return `<p style="left:${x}px;top:${y}px;transform:${tx}">${esc(st.p[k] || "")}</p>`;
    }).join("");
    radarLabels.classList.remove("is-out");
    to(radar.grid, { p: 1 }, { dur: inst ? 0 : 520, delay: inst ? 0 : 120, ease: E.out });
    radar.series.forEach((r, i) => to(r.a, { p: 1 }, { dur: inst ? 0 : 700, delay: inst ? 0 : 260 + i * 110, ease: E.out }));
  }
  function radarOut(inst) {
    radarLabels.classList.add("is-out");
    radar.series.forEach((r, i) => to(r.a, { p: 0 }, { dur: inst ? 0 : 320, delay: inst ? 0 : (3 - i) * 40, ease: E.std }));
    to(radar.grid, { p: 0 }, { dur: inst ? 0 : 320, delay: inst ? 0 : 80, ease: E.std });
  }

  /* --------------------------------------------------------------------- tooltip */
  let tipFor = null;
  function tagHtml(t, off) {
    const dev = t[0] === "!";
    const txt = dev ? t.slice(1) : t;
    return `<span class="sc-tag ${off ? "t-blue is-off" : dev ? "t-devtag" : t.cls || ""}">${esc(txt)}</span>`;
  }
  function showTip(n) {
    if (!scene.hover || scene.faded || scene.radar || busy() || st.overlay) return;
    const c = n.a.cur;
    if (c.o < 0.05) return;
    const t = TIPS[n.id];
    if (!t) return;
    tipFor = n.id;
    tipEl.innerHTML =
      `<img class="tip-caret" src="${A}tooltip-caret.svg" alt="" width="28" height="7">` +
      `<div class="tip-head"><p class="tip-title">${esc(t.title)}</p><p class="tip-sub">${esc(t.sub)}</p></div>` +
      `<div class="tip-body"><p class="tip-desc">${esc(t.desc)}</p>` +
      `<p class="tip-h">Drive Families</p><div class="tip-tags">${t.drives.map((d) => (d[0] === "!" ? tagHtml(d) : `<span class="sc-tag t-grey">${d}</span>`)).join("")}</div>` +
      `<p class="tip-h is-values">Customer Values</p><div class="tip-tags">${t.on.map((v) => `<span class="sc-tag t-blue">${esc(v)}</span>`).join("")}${t.off.map((v) => tagHtml(v, true)).join("")}</div>` +
      "</div>";
    const tw = (TIP_TWEAK[scene.layout] || {})[n.id] || [0, 0];
    const r = c.d / 2;
    const h = tipEl.offsetHeight || 311;
    let left = c.cx - 172.5 + tw[0];
    let top = c.cy + r + 14 + tw[1];
    let above = false;
    if (top + h > 1012) { top = c.cy - r - 14 - h; above = true; }
    left = Math.max(284, Math.min(1270 - 345, left));
    const caret = Math.max(8, Math.min(345 - 2 - 28 - 8, c.cx + tw[0] - left - 1 - 14));
    tipEl.querySelector(".tip-caret").style.left = caret + "px";
    tipEl.classList.toggle("is-above", above);
    tipEl.style.left = left + "px";
    tipEl.style.top = top + "px";
    tipEl.classList.add("is-on");
    if (n.span) n.span.classList.add("is-hot"); /* the card covers the hovered label in Figma */
    /* dim the other highlighted services and the links that do not touch the hovered one */
    const L = LAYOUTS[scene.layout];
    if (scene.layout !== "cluster") {
      order.forEach((id) => {
        if (id === n.id || nodes[id].cat === "v") return;
        if (L[id][3] === 1) {
          nodes[id].dot.classList.add("is-dim");
          if (nodes[id].span) nodes[id].span.classList.add("is-dim");
        }
      });
      if (scene.links) LINKS[scene.links].forEach(([f, t2, op]) => {
        if (op === 1 && t2 !== n.id) links.get(f + ">" + t2).g.classList.add("is-dim");
      });
    }
  }
  function hideTip() {
    tipFor = null;
    tipEl.classList.remove("is-on");
    $$(".is-dim", nodesEl).forEach((e) => e.classList.remove("is-dim"));
    $$(".is-hot", nodesEl).forEach((e) => e.classList.remove("is-hot"));
    $$("g.is-dim", linksEl).forEach((e) => e.classList.remove("is-dim"));
  }
  nodesEl.addEventListener("pointerover", (e) => {
    const hit = e.target.closest(".hit");
    if (!hit) return;
    const n = nodes[hit.parentNode.dataset.id];
    if (n && tipFor !== n.id) { hideTip(); showTip(n); }
  });
  nodesEl.addEventListener("pointerout", (e) => {
    const hit = e.target.closest(".hit");
    if (!hit) return;
    if (e.relatedTarget && hit.contains(e.relatedTarget)) return;
    hideTip();
  });
  nodesEl.addEventListener("click", (e) => {
    const hit = e.target.closest(".hit");
    if (!hit) return;
    const id = hit.parentNode.dataset.id;
    if (id === "pm") openOverlay("pm");
    else if (id === "rc") openOverlay("rc");
  });

  /* ------------------------------------------------------------------ app state */
  const VALUES = { IR: "Increased Reliability", CE: "Cost-effectiveness" };
  const CV_OPTIONS = ["Increased Reliability", "Cost-effectiveness", "Fast & Easy", "Safety"];
  const XY_OPTIONS = ["Increased Reliability", "Cost-effectiveness", "Availability", "Fast & Easy", "Sustainability", "Quality"];
  const RADAR_OPTIONS = ["Increased Reliability", "Cost-effectiveness", "Quality", "Safety", "Sustainability", "Proactiveness"];
  const PARAMS = {
    cartesian: [["x", "X-axis"], ["y", "Y-axis"]],
    radar: [["a", "A-value"], ["b", "B-value"], ["c", "C-value"], ["d", "D-value"], ["e", "E-value"]],
  };
  let st;
  function initialState() {
    return {
      tab: "updates", mapTab: "filters", values: [], graph: "cartesian",
      p: { x: null, y: null, a: null, b: null, c: null, d: null, e: null },
      open: null, info: "pending", success: false, overlay: null, graphShown: false,
    };
  }

  function mapScene(small) {
    const n = st.values.length;
    return {
      layout: n === 0 ? "cluster" : n === 1 ? "net1" : small ? "net2s" : "net2",
      links: n === 0 ? null : n === 1 ? "net1" : "net2",
      slider: true, hover: true, legend: "cat",
    };
  }
  function graphReady() {
    return st.graph === "cartesian" ? !!(st.p.x && st.p.y) : ["a", "b", "c", "d", "e"].every((k) => st.p[k]);
  }
  function viewsScene() {
    if (st.graph === "cartesian" && graphReady()) {
      return { layout: st.p.y === "Increased Reliability" ? "cart" : "cart2s", axes: { x: st.p.x, y: st.p.y }, hover: true, legend: "cat" };
    }
    if (st.graph === "radar" && graphReady()) return { layout: "cart2s", radar: true, legend: "radar" };
    const base = st.graphShown
      ? { layout: "cart2s", axes: { x: (st.graph === "radar" ? st.p.a : st.p.x) || "Cost-effectiveness", y: (st.graph === "radar" ? st.p.b : st.p.y) || "Sustainability" } }
      : mapScene(true);
    return Object.assign({}, base, { faded: true, placeholder: true, slider: false, hover: false, legend: "cat" });
  }

  /* ----------------------------------------------------------------------- tabs */
  const tabsEl = $("#tabs");
  const indicator = $("#tabIndicator");
  function renderTabs(inst) {
    $$(".tab[data-tab]", tabsEl).forEach((t) => {
      const on = t.dataset.tab === st.tab;
      t.classList.toggle("is-selected", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    const sel = $(`.tab[data-tab="${st.tab}"]`, tabsEl);
    if (inst) indicator.style.transition = "none";
    indicator.style.width = sel.offsetWidth + "px";
    indicator.style.transform = `translateX(${sel.offsetLeft}px)`;
    if (inst) { indicator.offsetWidth; indicator.style.transition = ""; }
    $$(".pane").forEach((p) => p.classList.toggle("is-active", p.dataset.pane === st.tab));
  }
  tabsEl.addEventListener("click", (e) => {
    const t = e.target.closest(".tab[data-tab]");
    if (t) setTab(t.dataset.tab);
  });
  function setTab(tab) {
    if (tab === st.tab) return;
    closeMenu();
    hideTip();
    st.tab = tab;
    renderTabs();
    if (tab === "updates") { setBadge(false); renderUpdates(); return; }
    const was = st.mapTab;
    st.mapTab = tab;
    if (tab === "filters") {
      if (was !== "filters") applyScene(mapScene(false), { dur: 650, stagger: 60 });
      return;
    }
    /* views */
    if (was === "views") return;
    if (graphReady()) { applyScene(viewsScene(), { dur: 700, stagger: 80 }); return; }
    /* 178784: shrink the highlights (Smart animate 600 ms ease-out), then 178671: dissolve to the faded placeholder */
    applyScene(mapScene(true), { dur: 600, ease: E.figOut });
    Proto.after(900, () => {
      if (st.tab === "views" && !graphReady()) applyScene(viewsScene(), { dur: 300, ease: E.lin });
    });
  }

  /* ------------------------------------------------------------------ dropdowns */
  let menuEl = null, menuKey = null;
  const ddCV = $('[data-dd="cv"]');
  const paramsEl = $("#params");

  function chevron() { return `<img class="dd-chev" src="${A}chevron-down.svg" alt="" width="16" height="16">`; }
  function clearBtn(key) {
    return `<button type="button" class="dd-x" data-clear="${key}" aria-label="Clear selection"><img src="${A}sel-vec-b.svg" alt="" width="8" height="8"></button>`;
  }

  function renderCV() {
    const f = $(".dd-field", ddCV);
    const vals = st.values.map((v) => VALUES[v]);
    const open = st.open === "cv";
    ddCV.classList.toggle("is-open", open);
    if (!vals.length) {
      f.innerHTML = `<span class="dd-text is-ph">Select or type</span>${chevron()}`;
    } else if (vals.length === 1) {
      f.innerHTML = `<span class="dd-text" style="max-width:160px">${esc(vals[0])}</span>` +
        (open ? "" : `<img class="dd-chev-sm" src="${A}sel-vec-a.svg" alt="" width="10" height="5.7">`) +
        `<span class="dd-sep"></span>${clearBtn("cv")}`;
    } else {
      f.innerHTML = `<span class="dd-text" style="max-width:160px;flex:none">${esc(vals.join(", "))}</span>` +
        (open ? `<span class="dd-sep"></span>${clearBtn("cv")}` : "");
    }
    if (menuKey === "cv" && menuEl) fillMenu("cv");
  }

  function renderParams() {
    const list = PARAMS[st.graph];
    paramsEl.innerHTML = list.map(([k, lab], i) => {
      const v = st.p[k];
      const field = v
        ? `<span class="dd-text">${esc(v)}</span>${clearBtn(k)}`
        : `<span class="dd-text is-ph">Select or type</span>${chevron()}`;
      return `<div class="dd${st.open === k ? " is-open" : ""}" data-dd="${k}" style="top:${216 + i * 84}px">` +
        `<p class="dd-label">${lab}</p><div class="dd-field" data-hotspot>${field}</div></div>`;
    }).join("");
    $$(".radio[data-graph]").forEach((r) => {
      const on = r.dataset.graph === st.graph;
      r.classList.toggle("is-checked", on);
      if (r.getAttribute("role")) r.setAttribute("aria-checked", on ? "true" : "false");
    });
    if (menuKey && menuKey !== "cv") {
      const host = $(`[data-dd="${menuKey}"]`, paramsEl);
      if (host) { host.appendChild(menuEl); fillMenu(menuKey); }
    }
  }

  function optionsFor(key) {
    if (key === "cv") {
      return CV_OPTIONS.map((o) => {
        const checked = st.values.some((v) => VALUES[v] === o);
        const wired = (o === VALUES.IR && !st.values.length) || (o === VALUES.CE && st.values.length === 1);
        return { o, checked, wired };
      });
    }
    const keys = PARAMS[st.graph].map((p) => p[0]);
    const opts = st.graph === "cartesian" ? XY_OPTIONS : RADAR_OPTIONS;
    return opts.map((o) => {
      const disabled = keys.some((k) => k !== key && st.p[k] === o);
      return { o, checked: st.p[key] === o, disabled, wired: !disabled };
    });
  }
  function fillMenu(key) {
    const opts = optionsFor(key);
    menuEl.innerHTML = opts.map((x) => {
      const cls = "dd-item" + (x.checked ? " is-checked" : "") + (x.disabled ? " is-disabled" : "");
      const role = x.wired ? ' role="option"' : "";
      return `<div class="${cls}"${role} data-opt="${esc(x.o)}"><img src="${A}${x.checked ? "checkbox-checked.svg" : "checkbox.svg"}" alt="" width="16" height="16">${esc(x.o)}</div>`;
    }).join("") + (key === "cv" ? "" : '<span class="dd-thumb"></span>');
  }
  function openMenu(key) {
    if (menuKey === key) { closeMenu(); return; }
    closeMenu(true);
    hideTip();
    st.open = key;
    menuKey = key;
    menuEl = document.createElement("div");
    menuEl.className = "dd-menu";
    menuEl.setAttribute("role", "listbox");
    fillMenu(key);
    if (key === "cv") { ddCV.appendChild(menuEl); renderCV(); }
    else { renderParams(); }
  }
  function closeMenu(instant) {
    if (!menuKey) return;
    const el = menuEl, key = menuKey;
    menuEl = null; menuKey = null; st.open = null;
    if (instant) el.remove();
    else { el.classList.add("is-closing"); setTimeout(() => el.remove(), 120); }
    if (key === "cv") renderCV(); else { const host = $(`[data-dd="${key}"]`, paramsEl); if (host) host.classList.remove("is-open"); }
  }

  ddCV.addEventListener("click", (e) => {
    const x = e.target.closest("[data-clear]");
    if (x) { e.stopPropagation(); clearValues(); return; }
    const item = e.target.closest(".dd-item[role='option']");
    if (item) { pickValue(item.dataset.opt); return; }
    if (e.target.closest(".dd-field")) openMenu("cv");
  });
  paramsEl.addEventListener("click", (e) => {
    const dd = e.target.closest(".dd[data-dd]");
    if (!dd) return;
    const key = dd.dataset.dd;
    const x = e.target.closest("[data-clear]");
    if (x) { e.stopPropagation(); clearParam(key); return; }
    const item = e.target.closest(".dd-item[role='option']");
    if (item) { pickParam(key, item.dataset.opt); return; }
    if (e.target.closest(".dd-field")) openMenu(key);
  });
  document.addEventListener("pointerdown", (e) => {
    if (menuKey && !e.target.closest(".dd")) closeMenu();
  }, true);

  /* Customer values -> relations map re-arranges (178092 -> 177983, 178306 -> 178193) */
  function pickValue(label) {
    const key = label === VALUES.IR ? "IR" : "CE";
    if (st.values.includes(key)) return;
    st.values.push(key);
    closeMenu();
    renderCV();
    Proto.after(220, () => { if (st.mapTab === "filters") applyScene(mapScene(false), { dur: 650, stagger: 90 }); });
  }
  function clearValues() {
    st.values = [];
    closeMenu(true);
    renderCV();
    Proto.after(120, () => { if (st.mapTab === "filters") applyScene(mapScene(false), { dur: 650, stagger: 90 }); });
  }

  /* Graph parameters */
  function pickParam(key, val) {
    st.p[key] = val;
    closeMenu();
    renderParams();
    if (!graphReady()) return;
    if (st.graph === "cartesian") {
      /* 180497 -> 179010: the faded map un-fades and every node travels to its cartesian position */
      Proto.after(160, () => { st.graphShown = true; applyScene(viewsScene(), { dur: 760, stagger: 110 }); });
    } else {
      /* 180324 -> 180432: dissolve into the radar chart */
      Proto.after(260, () => { st.graphShown = true; applyScene(viewsScene(), { dur: 300 }); });
    }
  }
  function clearParam(key) {
    const was = graphReady();
    st.p[key] = null;
    closeMenu(true);
    renderParams();
    if (was) applyScene(viewsScene(), { dur: 300, ease: E.lin });
  }

  /* Graph type radios */
  $(".radios").addEventListener("click", (e) => {
    const r = e.target.closest(".radio[role='radio']");
    if (!r || r.dataset.graph === st.graph) return;
    closeMenu(true);
    const showing = scene.axes || scene.radar;
    if (r.dataset.graph === "radar") {
      st.graph = "radar";
      st.p.a = st.p.x || null;
      st.p.b = "Sustainability";
      st.p.c = st.p.d = st.p.e = null;
      renderParams();
      if (showing && !scene.radar) {
        /* 179568 (cartesian kept, B-value on the Y axis, dimmed labels in) -> 179671 (dissolve to placeholder) */
        applyScene({ layout: "cart2", axes: { x: st.p.a || "Cost-effectiveness", y: st.p.b }, hover: false, legend: "cat" }, { dur: 300 });
        Proto.after(600, () => { if (st.graph === "radar" && !graphReady()) applyScene(viewsScene(), { dur: 300, ease: E.lin }); });
      } else {
        applyScene(viewsScene(), { dur: 300, ease: E.lin });
      }
    } else {
      st.graph = "cartesian";
      st.p.x = st.p.a || st.p.x;
      st.p.y = st.p.b || st.p.y;
      renderParams();
      /* 179316 (radar kept) -> 179375 (dissolve to the cartesian graph) */
      Proto.after(scene.radar ? 600 : 0, () => {
        if (st.graph !== "cartesian") return;
        applyScene(viewsScene(), { dur: 420, ease: E.figOut });
        if (graphReady() && scene.layout === "cart2s") {
          st.success = true;
          renderUpdates();
          /* Added (not in Figma): a badge on Updates tells the viewer a new update arrived. */
          if (st.tab !== "updates") Proto.after(500, () => { if (st.success && st.tab !== "updates") setBadge(true); });
        }
      });
    }
  });

  /* -------------------------------------------------------------------- updates */
  const tabBadge = $("#tabBadge");
  function setBadge(on) { tabBadge.classList.toggle("is-on", !!on); }
  const notifInfo = $("#notifInfo");
  const notifSuccess = $("#notifSuccess");
  const archive = $("#archive");
  function renderUpdates() {
    const showInfo = !st.success && st.info === "shown";
    notifInfo.classList.toggle("is-gone", st.success || st.info === "dismissed");
    notifInfo.classList.toggle("is-hidden", !showInfo);
    notifSuccess.classList.toggle("is-gone", !st.success);
    notifSuccess.classList.toggle("is-hidden", !st.success);
    archive.classList.toggle("is-hidden", !st.success);
    archive.style.display = st.success ? "" : "none";
  }
  $("#notifInfoMsg").addEventListener("click", () => openOverlay("pmNew"));
  $$("[data-dismiss]").forEach((b) => b.addEventListener("click", () => {
    const which = b.dataset.dismiss;
    const el = which === "info" ? notifInfo : notifSuccess;
    el.classList.add("is-hidden");
    setTimeout(() => {
      if (which === "info") st.info = "dismissed"; else { st.success = false; st.info = "dismissed"; }
      renderUpdates();
    }, 300);
  }));

  /* ------------------------------------------------------------------- overlays */
  const ov = $("#ov");
  const ovCards = $("#ovCards");
  let ovTimer = 0;
  function openOverlay(kind) {
    closeMenu(true);
    hideTip();
    clearTimeout(ovTimer);
    st.overlay = kind;
    ovCards.innerHTML = window.PV_CARDS.build(kind);
    ov.hidden = false;
    ov.classList.remove("is-on", "is-closing", "is-compare");
    ov.dataset.kind = kind;
    ov.offsetWidth;
    requestAnimationFrame(() => ov.classList.add("is-on"));
  }
  function closeOverlay() {
    if (!st.overlay) return;
    st.overlay = null;
    ov.classList.add("is-closing");
    ov.classList.remove("is-on");
    clearTimeout(ovTimer);
    ovTimer = setTimeout(() => { ov.hidden = true; ovCards.innerHTML = ""; ov.classList.remove("is-closing", "is-compare"); }, 220);
  }
  function toCompare() {
    /* SWAP 177239 -> 177465: the card glides left and Reconditioning slides in next to it */
    const pmCard = $(".sc-card", ovCards);
    ovCards.insertAdjacentHTML("beforeend", window.PV_CARDS.build("rc"));
    const rcCard = ovCards.lastElementChild;
    rcCard.style.left = "646.5px";
    rcCard.style.setProperty("--tx", "48px");
    rcCard.style.opacity = "0";
    rcCard.style.transition = "none";
    ov.classList.add("is-compare");
    st.overlay = "compare";
    ov.dataset.kind = "compare";
    rcCard.offsetWidth;
    const pmScroll = $(".sc-scroll", pmCard);
    if (pmScroll && pmScroll.scrollTop) pmScroll.scrollTo({ top: 0, behavior: "smooth" });
    requestAnimationFrame(() => {
      pmCard.style.setProperty("--tx", "-309.5px");
      rcCard.style.transition = "";
      rcCard.style.opacity = "";
      rcCard.style.setProperty("--tx", "0px");
      rcCard.style.transitionDelay = "90ms";
    });
  }
  ovCards.addEventListener("click", (e) => {
    const b = e.target.closest("[data-action]");
    if (!b) return;
    if (b.dataset.action === "close") closeOverlay();
    else if (b.dataset.action === "compare") toCompare();
  });
  $("#ovBackdrop").addEventListener("click", () => {
    if (st.overlay && st.overlay !== "rc") closeOverlay();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (menuKey) closeMenu();
    else if (st.overlay) closeOverlay();
  });

  /* ---------------------------------------------------------------- start/reset */
  function start(inst) {
    clearTimeout(ovTimer);
    ov.hidden = true;
    ovCards.innerHTML = "";
    ov.classList.remove("is-on", "is-closing", "is-compare");
    if (menuEl) menuEl.remove();
    menuEl = null; menuKey = null;
    st = initialState();
    stage.classList.add("no-anim");
    renderTabs(true);
    renderCV();
    renderParams();
    renderUpdates();
    setBadge(false);
    applyScene({ layout: "cluster", links: null, slider: true, hover: true, legend: "cat" }, { instant: true });
    radarLabels.classList.add("is-out");
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove("no-anim")));
    /* 177886 -> 177788: after 600 ms the notification arrives (Smart animate 600 ms ease-out) */
    Proto.after(600, () => { if (st.info === "pending") { st.info = "shown"; renderUpdates(); } });
  }
  Proto.onReset(() => start(true));
  start(true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => renderTabs(true));

  /* debug / verification hook */
  window.PV = { get state() { return st; }, get scene() { return scene; }, nodes };
})();
