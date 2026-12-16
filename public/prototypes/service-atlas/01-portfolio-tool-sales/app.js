/* Portfolio Tool - Sales Engineer
   Figma flow (section "FS - Sales", Flow 4):
   154162 start -> (6 s) 154386 notification slides in -> click -> 156182 service card overlay
   -> close -> 154613 clean list -> Customer Values dropdown 154842 / 155300 / 155071 / 155532
   -> (20 ms) 155764 results re-sorted (FLIP) -> More Details 156307 / Compare 156031 -> Select 156406
   -> Menu button 155946 graph view (Y / X axis dropdowns). */
(function () {
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const E = Proto.ease;
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  /* ======================================================================
     Data
     ====================================================================== */
  // Tag spec: "Text" | { t, f (faded), alt (shown instead when alt value is filtered), y (yellow drive) }
  const SERVICES = [
    {
      id: "spare", title: "Spare Parts", sub: "Recovery: Spare Parts", cat: "recovery", tx: 14,
      desc: "Genuine spare parts, trouble-free process operation (globally delivered)",
      drives: ["XYZ123", "XYZ456"], scen: ["Repair"],
      cv: [["Reliability", "Fast & Easy", "Availability"], [{ t: "Peace of Mind", f: 1, alt: "Cost-effective" }]],
      w: { "costeffective": 0.6 }, chart: "Spare Parts", ly: 15,
    },
    {
      id: "suit", title: "Suitcases", sub: "Recovery: Spare Parts", cat: "recovery", tx: 16,
      desc: "Optimal level of inventory of original spare parts, effective on-site visit",
      drives: ["XYZ123", "XYZ456"], scen: ["Repair"],
      cv: [["Reliability", "Fast & Easy", "Availability"], [{ t: "Peace of Mind", f: 1 }]],
      chart: "Suitcases",
    },
    {
      id: "recon", title: "Reconditioning", sub: "Recovery: Workshops", cat: "recovery", tx: 14, lo: -2, details: true,
      desc: "Improved performance with replacement of key components of functionable drive",
      drives: ["XYZ123", "XYZ456"], scen: ["Repair"],
      cv: [["Reliability", "Safety", "Proactiveness"], ["Quality", { t: "Peace of Mind", f: 1 }, { t: "Cost-effective", f: 1 }]],
      w: { "costeffective": 0.9 }, chart: "Reconditioning", ly: 16.4,
    },
    {
      id: "prev", title: "Preventive Maintenance", sub: "Planned", cat: "planned", tx: 16, lo: -2, details: true,
      desc: "Optimized equipment lifetime, minimized unplanned downtime",
      drives: ["XYZ123", { t: "XYZ456", y: 1 }], scen: ["Maintenance"],
      cv: [["Reliability", "Fast & Easy", "Proactiveness"], [{ t: "Peace of Mind", f: 1 }, { t: "Cost-effective", f: 1 }, { t: "Sustainable", f: 1 }]],
      w: { "costeffective": 0.8 }, chart: "Preventive maintenance", ly: 18.4,
    },
    {
      id: "repl", title: "Replacement", sub: "Modernization", cat: "modern", tx: 14,
      desc: "Replacement without bureaucracy and wasted time in case of a failure",
      drives: ["XYZ123", { t: "XYZ456", y: 1 }], scen: ["Modernization"],
      cv: [["Peace of Mind", "Reliability", "Fast & Easy"]],
      chart: "Replacement",
    },
    {
      id: "exch", title: "Exchange Unit", sub: "Recovery: Workshops", cat: "recovery", tx: 16,
      desc: "Fast, cost effective alternative for repair",
      drives: ["XYZ123"], scen: ["Modernization"],
      cv: [["Peace of Mind", "Cost Effective", "Fast & Easy"]],
      chart: "Exchange Unit",
    },
    {
      id: "pred", title: "Predictive Maintenance", sub: "Planned", cat: "planned", tx: 16,
      desc: "Optimal level of inventory of original spare parts, effective on-site visit",
      drives: ["XYZ123", { t: "XYZ456", y: 1 }], scen: ["Maintenance"],
      cv: [["Reliability", "Fast & Easy", "Availability"], [{ t: "Peace of Mind", f: 1 }, { t: "Cost-effective", f: 1 }]],
      w: { "costeffective": 0.7 }, chart: "Predictive maintenance", ly: 19.6,
    },
  ];
  const byId = Object.fromEntries(SERVICES.map((s, i) => [s.id, Object.assign(s, { idx: i })]));

  // Chart metrics, as fractions of the 312 px half axis (Reliability / Cost-effective come from Figma 155946).
  const METRICS = ["Reliability", "Cost-effective", "Performance", "Availability", "Support level", "Energy efficiency", "Safety", "Fast & Easy", "Updated technology"];
  const M = {
    spare: [42.46 / 312, 233.5 / 312, 0.1, 0.86, 0.35, 0.18, 0.44, 0.72, -0.35],
    suit:  [0.32, 0.3, 0.18, 0.66, 0.55, 0.1, 0.25, 0.55, -0.42],
    recon: [175.46 / 312, 48.5 / 312, 0.86, 0.16, 0.34, 0.52, 0.76, -0.2, 0.48],
    prev:  [185.46 / 312, 175.5 / 312, 0.42, 0.52, 0.7, 0.04, 0.38, 0.48, 0.12],
    repl:  [0.3, -0.48, 0.95, 0.2, 0.3, 0.8, 0.5, -0.55, 0.85],
    exch:  [-0.25, 0.52, 0.28, 0.66, 0.24, 0.3, 0.2, 0.62, 0.28],
    pred:  [255.46 / 312, 128.5 / 312, 0.68, 0.8, 0.84, 0.46, 0.7, 0.3, 0.74],
  };

  const DD_OPTIONS = {
    values: ["Reliability", "Peace of Mind", "Fast & Easy", "Safety", "Cost-effective", "Quality"],
    scenarios: ["Repair", "Maintenance", "Modernization"],
    drives: ["XYZ123", "XYZ456"],
  };

  // Service card detail pages (overlays 156182 / 156307 and the comparison 156406).
  const SEG_PARTNER = { t: "Partnership Preferrer", d: "Prefers to outsource maintenance. Looks for reliability and aims at ensuring smooth operations and offer peace of mind.", icon: "seg-partnership.svg", w: 36, h: 24, top: 15 };
  const V_REL = { t: "Increased Reliability", d: "Stable and consistent performance with fewer unexpected failures.", icon: "cv-reliability.svg", w: 26, h: 28, top: 11 };
  const SC_DOWNTIME = { t: "Minimize Unplanned Downtime", d: "The customer wants to avoid sudden failures and production stops by acting before issues arise." };
  const DETAILS = {
    prev: {
      label: "Planned", title: "Preventive Maintenance",
      desc: "Scheduled service interventions aimed at maintaining drive performance and extending equipment life. This proactive approach is designed to detect and address potential issues before they lead to failures.",
      drives: [
        { name: "XYZ123", img: "drive-xyz123.png", frames: [["R1", "R2", "R3", "R4"], ["R5", "R6", "R7", "R8"]], age: [["0-5", "6-10", "11-15"]] },
        { name: "XYZ456", img: "drive-xyz456.png", dev: true, frames: [["R1", "R2", "R3", "R4"], ["R5", "R6", "R7", "R8"]], age: [["11-15", "15+"]] },
      ],
      values: {
        notif: [V_REL,
          { t: "Fast & Easy", d: "Quick to implement and simple to manage, minimizing disruption.", icon: "cv-fast-easy.svg", w: 19.3, h: 28.3, top: 10 },
          { t: "Cost-effective", d: "Delivers at a low cost, helping customers minimize expenses.", icon: "cv-cost-effective.svg", w: 34, h: 34, top: 10, isNew: true }],
        compare: [V_REL,
          { t: "Fast & Easy", d: "Quick to implement and simple to manage, minimizing disruption.", icon: "cv-fast-easy.svg", w: 19.3, h: 28.3, top: 10 },
          { t: "Proactiveness", d: "Anticipates problems early to prevent downtime and optimize planning.", icon: "cv-proactiveness.svg", w: 21, h: 29, top: 10 }],
      },
      scen: [SC_DOWNTIME, { t: "Maintain Performance Over Time", d: "The customer aims to keep equipment running at optimal levels throughout its lifecycle, avoiding gradual decline." }],
      seg: [{ t: "Planner", d: "Focuses on long-term asset optimization. Values proactive support and structured maintenance to extend equipment life and reduce surprises.", icon: "seg-planner.svg", w: 32, h: 24.32, top: 14 }, SEG_PARTNER],
      related: {
        id: "recon", tag: "Maintenance", title: "Reconditioning",
        desc: "Improved performance with replacement of key components of functionable drive",
        drives: ["XYZ123", "XYZ456"],
        cv: [["Reliability", "Safety", "Proactiveness"], ["Quality", { t: "Peace of Mind", f: 1 }]],
        btn: { notif: "compare", compare: "more" },
      },
    },
    recon: {
      label: "Recovery: Workshops", title: "Reconditioning",
      desc: "Enhances drive performance by replacing worn key components in still-functioning units. Extends lifespan, boosts efficiency, and delays the need for full replacement. Ideal for maintaining reliability.",
      drives: [
        { name: "XYZ123", img: "drive-xyz123.png", frames: [["R5", "R6", "R7", "R8"]], age: [["6-10", "11-15", "15+"]] },
        { name: "XYZ456", img: "drive-xyz456.png", frames: [["R6", "R7", "R8"]], age: [["6-10"]] },
      ],
      values: {
        notif: [Object.assign({}, V_REL, { top: 11.5 }),
          { t: "Safety", d: "Ensures system stability and predictable operations, reducing uncertainty.", icon: "cv-safety.svg", w: 22, h: 29, top: 10 },
          { t: "Quality", d: "Keeps performance high and consistent by ensuring systems operate under optimal conditions.", icon: "cv-quality.svg", w: 26, h: 25, top: 14 }],
      },
      scen: [
        { t: "Performance Is Decreasing", d: "The customer notices a drop in system efficiency and wants to understand and fix the cause before it impacts operations." },
        SC_DOWNTIME,
        { t: "Performance Should Be Optimised", d: "The customer is looking to improve the current performance of their system, aiming for higher output." },
      ],
      seg: [{ t: "Optimizer", d: "Focused on boosting asset performance through reliable and efficient solutions. Enhance operations without full replacements.", icon: "seg-optimizer.svg", w: 29, h: 29, top: 12 }, Object.assign({}, SEG_PARTNER, { top: 14 })],
      related: {
        id: "prev", tag: "Maintenance", title: "Preventive Maintenance",
        desc: "Optimized equipment lifetime, minimized unplanned downtime",
        drives: ["XYZ123", { t: "XYZ456", y: 1 }],
        cv: [["Reliability", "Fast & Easy", "Proactiveness"], [{ t: "Peace of Mind", f: 1 }, { t: "Cost-effective", f: 1 }, { t: "Sustainable", f: 1 }]],
        btn: { notif: "more", compare: "more" },
      },
    },
  };

  /* ======================================================================
     State + DOM refs
     ====================================================================== */
  const stage = $("#stage");
  const scroller = $("#scroller");
  const content = $("#content");
  const cardsEl = $("#cards");
  const notif = $("#notif");
  const railEmpty = $("#railEmpty");
  const ov = $("#ov"), ovBg = $("#ovBg"), ovWrap = $("#ovWrap");

  const state = {
    values: [], scenarios: [], drives: [], query: "",
    notif: "pending", // pending | shown | read | gone
    compare: null, view: "list", overlay: null,
    axes: { y: "Reliability", x: "Cost-effective" }, axisOpen: null,
  };
  let visible = SERVICES.map((s) => s.id);
  let openDD = null;

  /* ======================================================================
     Small builders
     ====================================================================== */
  function tagHTML(spec, kind) {
    const o = typeof spec === "string" ? { t: spec } : spec;
    let cls = "tag tag--" + (o.y ? "yellow" : kind);
    if (o.f) cls += " is-faded";
    const alt = o.alt ? `<span class="tag__alt">${esc(o.alt)}</span>` : "";
    return `<span class="${cls}"${o.alt ? ` data-alt="${esc(o.alt)}"` : ""}><span class="tag__main">${esc(o.t)}</span>${alt}</span>`;
  }
  const rowsHTML = (rows, kind, cls) =>
    `<div class="${cls || "tagrows"}">${rows.map((r) => `<div class="tagrow">${r.map((t) => tagHTML(t, kind)).join("")}</div>`).join("")}</div>`;

  function btnHTML(kind, live, attrs) {
    const tag = live ? "button" : "div";
    const t = live ? ' type="button"' : "";
    const a = (attrs || "") + (live ? "" : ' aria-disabled="true"');
    const cls = `btn btn--${kind}${live ? " is-live" : ""}`;
    if (kind === "compare") return `<${tag}${t} class="${cls}"${a}>Compare<img src="assets/renew.svg" width="14" height="14" alt=""></${tag}>`;
    if (kind === "more") return `<${tag}${t} class="${cls}"${a}>More Details<img src="assets/add.svg" width="16" height="16" alt=""></${tag}>`;
    if (kind === "select") return `<${tag}${t} class="${cls}"${a}>Select</${tag}>`;
    return `<${tag}${t} class="${cls}"${a}>Selected</${tag}>`;
  }

  /* ======================================================================
     Service cards
     ====================================================================== */
  const cardEls = {};
  function buildCards() {
    SERVICES.forEach((s) => {
      const short = s.cv.length < 2;
      const lo = s.lo || 0; // Figma: label rows sit 2 px higher on some cards
      const L = short ? { dt: 171, sc: 230, cvl: 289, btn: 360 } : { dt: 173 + lo, sc: 236 + lo, cvl: 293 + lo, btn: 386 };
      const el = document.createElement("article");
      el.className = "card" + (short ? " card--short" : "");
      el.dataset.id = s.id;
      el.dataset.tx = s.tx;
      el.innerHTML =
        `<div class="card__tile"><h3 class="card__title">${esc(s.title)}</h3><p class="card__sub">${esc(s.sub)}</p></div>` +
        `<p class="card__desc">${esc(s.desc)}</p>` +
        `<p class="card__lbl" style="top:${L.dt}px">Drive Types</p>` +
        rowsHTML([s.drives], "gray").replace('class="tagrows"', `class="tagrows" style="left:${s.tx}px;top:200px"`) +
        `<p class="card__lbl" style="top:${L.sc}px">Scenarios</p>` +
        rowsHTML([s.scen], "cyan").replace('class="tagrows"', `class="tagrows" style="left:${s.tx}px;top:259px"`) +
        `<p class="card__lbl" style="top:${L.cvl}px">Customer Values</p>` +
        rowsHTML(s.cv, "blue").replace('class="tagrows"', `class="tagrows" style="left:${s.tx}px;top:318px"`) +
        `<div class="card__btns card__btns--std" style="top:${L.btn}px">` +
        btnHTML("compare", !!s.details, ` data-act="compare" style="left:${s.tx}px;top:0"`) +
        btnHTML("more", !!s.details, ` data-act="more" style="left:165px;top:0"`) +
        `</div><div class="card__btns card__btns--cmp" style="top:${L.btn}px"></div>`;
      s.keys = new Set();
      s.cv.flat().forEach((t) => {
        const o = typeof t === "string" ? { t } : t;
        s.keys.add(norm(o.t));
        if (o.alt) s.keys.add(norm(o.alt));
      });
      s.primary = new Set(s.cv.flat().filter((t) => typeof t === "string" || !t.f).map((t) => norm(typeof t === "string" ? t : t.t)));
      cardEls[s.id] = el;
      cardsEl.appendChild(el);
    });
  }

  function matches(s) {
    for (const v of state.values) if (!s.keys.has(norm(v))) return false;
    if (state.scenarios.length && !state.scenarios.some((x) => s.scen.includes(x))) return false;
    if (state.drives.length && !state.drives.some((d) => s.drives.some((x) => (typeof x === "string" ? x : x.t) === d))) return false;
    const q = state.query.trim().toLowerCase();
    if (q && !(s.title + " " + s.sub + " " + s.desc).toLowerCase().includes(q)) return false;
    return true;
  }
  function score(s) {
    let sc = 0;
    for (const v of state.values) {
      const k = norm(v);
      sc += s.w && s.w[k] != null ? s.w[k] : s.primary.has(k) ? 1 : 0.5;
    }
    return sc;
  }
  function computeOrder() {
    return SERVICES.filter(matches).sort((a, b) => score(b) - score(a) || a.idx - b.idx).map((s) => s.id);
  }

  // Absolute slots: 2 columns (x 0 / 385), rows separated by 12 px.
  function slots(order) {
    const pos = {};
    let y = 0;
    for (let i = 0; i < order.length; i += 2) {
      const pair = order.slice(i, i + 2);
      const h = Math.max(...pair.map((id) => (byId[id].cv.length < 2 ? 420 : 446)));
      pair.forEach((id, j) => (pos[id] = { x: j ? 385 : 0, y }));
      y += h + 12;
    }
    return { pos, height: order.length ? y - 12 : 0 };
  }

  function setContentHeight(h) { content.style.height = Math.max(1024, h) + "px"; }
  function listHeight(order) { return 124 + slots(order).height; }

  function placeAll(order) {
    const { pos } = slots(order);
    SERVICES.forEach((s) => {
      const el = cardEls[s.id];
      el.getAnimations().forEach((a) => a.cancel());
      if (pos[s.id]) {
        el.classList.remove("is-gone");
        el.style.left = pos[s.id].x + "px";
        el.style.top = pos[s.id].y + "px";
      } else el.classList.add("is-gone");
    });
  }

  function updateTagSwaps() {
    const sel = new Set(state.values.map(norm));
    $$(".tag[data-alt]", cardsEl).forEach((t) => t.classList.toggle("is-swapped", sel.has(norm(t.dataset.alt))));
  }

  function applyFilters(animate) {
    const next = computeOrder();
    const prev = visible;
    visible = next;
    $("#cardsEmpty").classList.toggle("is-on", next.length === 0);
    renderDots(animate);
    if (!animate || state.view === "graph") {
      placeAll(next);
      updateTagSwaps();
      setContentHeight(state.view === "graph" ? 1024 : listHeight(next));
      return;
    }
    const { pos } = slots(next);
    const stay = next.filter((id) => prev.includes(id));
    const enter = next.filter((id) => !prev.includes(id));
    const leave = prev.filter((id) => !next.includes(id));
    const newH = listHeight(next);
    if (newH > parseFloat(content.style.height || 0)) setContentHeight(newH);

    // Leaving cards fade and shrink in place, then disappear.
    leave.forEach((id) => {
      const el = cardEls[id];
      el.getAnimations().forEach((a) => a.cancel());
      el.style.zIndex = "0";
      el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.96)" }], { duration: 280, easing: E.exit, fill: "forwards" })
        .finished.then(() => { if (!visible.includes(id)) { el.classList.add("is-gone"); el.getAnimations().forEach((a) => a.cancel()); } el.style.zIndex = ""; }).catch(() => {});
    });
    // Moving cards travel to their new slot (FLIP, Figma Smart animate 600 ms ease-out).
    const movers = stay.map((id) => cardEls[id]);
    movers.forEach((el) => { el.style.zIndex = "2"; });
    Proto.flip(movers, () => {
      stay.forEach((id) => { cardEls[id].style.left = pos[id].x + "px"; cardEls[id].style.top = pos[id].y + "px"; });
    }, { duration: 600, easing: E.out }).then(() => movers.forEach((el) => (el.style.zIndex = "")));
    // Entering cards rise into their slot.
    enter.forEach((id, i) => {
      const el = cardEls[id];
      el.getAnimations().forEach((a) => a.cancel());
      el.classList.remove("is-gone");
      el.style.left = pos[id].x + "px";
      el.style.top = pos[id].y + "px";
      el.animate([{ opacity: 0, transform: "translateY(24px) scale(0.98)" }, { opacity: 1, transform: "none" }],
        { duration: 480, delay: 180 + i * 60, easing: E.out, fill: "backwards" });
    });
    updateTagSwaps();
    Proto.after(620, () => setContentHeight(listHeight(visible)));
  }

  /* ======================================================================
     Filter dropdowns (Carbon filterable multi-select)
     ====================================================================== */
  function buildDropdowns() {
    $$(".dd").forEach((el) => {
      const key = el.dataset.dd;
      const opts = key ? DD_OPTIONS[key] : [];
      el.innerHTML =
        `<span class="dd__label">${esc(el.dataset.label)}</span>` +
        `<div class="dd__field">` +
        `<input class="dd__input" type="text" placeholder="Select or type" autocomplete="off" spellcheck="false" aria-label="${esc(el.dataset.label)}"${key ? "" : " disabled"}>` +
        `<img class="dd__chev" src="assets/dropdown-chevron.svg" width="16" height="16" alt="">` +
        `<div class="dd__sel"><img class="dd__sel-chev" src="assets/sel-chevron.svg" width="10" height="5.7" alt="">` +
        `<img class="dd__sel-div" src="assets/sel-divider.svg" width="1" height="23" alt="">` +
        `<button type="button" class="dd__clear" aria-label="Clear selection"><img src="assets/sel-x.svg" width="8" height="8" alt=""></button></div>` +
        `</div><span class="dd__helper">${esc(el.dataset.helper)}</span>` +
        (key ? `<div class="dd__menu" role="listbox" aria-multiselectable="true">${opts.map((o) => `<button type="button" class="dd__opt" role="option" data-v="${esc(o)}"><span class="dd__box"><img class="off" src="assets/checkbox.svg" width="16" height="16" alt=""><img class="on" src="assets/checkbox-checked.svg" width="16" height="16" alt=""></span><span>${esc(o)}</span></button>`).join("")}</div>` : "");
      if (!key) return;
      const input = $(".dd__input", el);
      input.addEventListener("mousedown", (e) => { if (!el.classList.contains("is-open")) { e.preventDefault(); openDropdown(el); } });
      input.addEventListener("focus", () => { if (!el.classList.contains("is-open")) openDropdown(el); });
      input.addEventListener("input", () => {
        const q = input.value.trim().toLowerCase();
        $$(".dd__opt", el).forEach((o) => o.classList.toggle("is-filtered", !!q && !o.dataset.v.toLowerCase().includes(q)));
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { const first = $(".dd__opt:not(.is-filtered)", el); if (first) first.click(); }
      });
      $$(".dd__opt", el).forEach((o) => o.addEventListener("click", () => toggleOption(el, o.dataset.v)));
      $(".dd__clear", el).addEventListener("click", (e) => { e.stopPropagation(); state[key] = []; syncDropdown(el); scheduleFilter(); });
    });
  }

  function openDropdown(el) {
    if (openDD && openDD !== el) closeDropdown(openDD);
    closeAxis();
    openDD = el;
    el.classList.add("is-open");
    const input = $(".dd__input", el);
    input.value = "";
    $$(".dd__opt", el).forEach((o) => o.classList.remove("is-filtered"));
    if (document.activeElement !== input) input.focus({ preventScroll: true });
  }
  function closeDropdown(el) {
    if (!el) return;
    el.classList.remove("is-open");
    if (openDD === el) openDD = null;
    const input = $(".dd__input", el);
    if (document.activeElement === input) input.blur();
    syncDropdown(el);
  }
  function syncDropdown(el) {
    const key = el.dataset.dd;
    if (!key) return;
    const sel = state[key];
    const ordered = DD_OPTIONS[key].filter((o) => sel.includes(o));
    el.classList.toggle("has-value", ordered.length > 0);
    $$(".dd__opt", el).forEach((o) => { const on = sel.includes(o.dataset.v); o.classList.toggle("is-sel", on); o.setAttribute("aria-selected", on); });
    if (!el.classList.contains("is-open")) $(".dd__input", el).value = ordered.join(", ");
  }
  function toggleOption(el, v) {
    const key = el.dataset.dd;
    const sel = state[key];
    const i = sel.indexOf(v);
    if (i >= 0) sel.splice(i, 1); else sel.push(v);
    syncDropdown(el);
    // Figma: choosing an option closes the menu (154842 -> 155300, 155071 -> 155532).
    Proto.after(90, () => closeDropdown(el));
    scheduleFilter();
  }
  let filterTimer = null;
  function scheduleFilter() {
    clearTimeout(filterTimer);
    // Figma 155532 -> 155764: AFTER_TIMEOUT 20 ms, then Smart animate 600 ms ease-out. Start once the menu closed.
    filterTimer = Proto.after(260, () => applyFilters(true));
  }

  /* ======================================================================
     Search
     ====================================================================== */
  function bindSearch() {
    const box = $("#search"), input = $("#searchInput");
    let t;
    input.addEventListener("input", () => {
      box.classList.toggle("has-text", !!input.value);
      clearTimeout(t);
      t = setTimeout(() => { state.query = input.value; applyFilters(true); }, 160);
    });
    input.addEventListener("keydown", (e) => { if (e.key === "Escape" && input.value) { e.stopPropagation(); clearSearch(); } });
    $("#searchClear").addEventListener("click", (e) => { e.preventDefault(); clearSearch(); input.focus(); });
  }
  function clearSearch() {
    const input = $("#searchInput");
    input.value = "";
    $("#search").classList.remove("has-text");
    if (state.query) { state.query = ""; applyFilters(true); }
  }

  /* ======================================================================
     Notification (154162 -> 154386 -> 154613)
     ====================================================================== */
  const NOTIF_DX = -299; // Figma: notification sits at x = -283 in 154162 and slides to x = 16.
  function showNotification() {
    if (state.notif !== "pending") return;
    state.notif = "shown";
    notif.classList.remove("is-hidden");
    notif.animate([{ transform: `translateX(${NOTIF_DX}px)` }, { transform: "none" }], { duration: 300, easing: E.out, fill: "backwards" });
    railEmpty.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: E.standard, fill: "forwards" });
  }
  function dismissNotification() {
    if (state.notif === "gone" || state.notif === "pending") return;
    state.notif = "gone";
    notif.animate([{ transform: "none", opacity: 1 }, { transform: `translateX(${NOTIF_DX}px)`, opacity: 0.4 }], { duration: 260, easing: E.exit, fill: "forwards" })
      .finished.then(() => { if (state.notif === "gone") { notif.classList.add("is-hidden"); notif.getAnimations().forEach((a) => a.cancel()); } }).catch(() => {});
    railEmpty.getAnimations().forEach((a) => a.cancel());
    railEmpty.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 140, easing: E.standard, fill: "backwards" });
  }
  function bindNotification() {
    const open = () => {
      if (state.notif !== "shown") return;
      state.notif = "read";
      openOverlay({ type: "detail", id: "prev", variant: "notif" });
    };
    notif.addEventListener("click", (e) => { if (e.target.closest("#notifClose")) return; open(); });
    notif.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    $("#notifClose").addEventListener("click", (e) => { e.stopPropagation(); dismissNotification(); });
  }

  /* ======================================================================
     Service card overlays (156182, 156307) and comparison (156406)
     ====================================================================== */
  function slotHTML(v, x, kind) {
    const isNew = !!v.isNew;
    const cls = "slot" + (kind === "seg" ? " slot--seg" : "") + (isNew ? " slot--new" : "");
    const top = isNew ? v.top : v.top - 1;
    const left = isNew ? 16 : 15;
    const y = kind === "seg" ? 1019 : 607;
    return `<div class="${cls}" style="left:${x}px;top:${y}px">` +
      `<img src="assets/${v.icon}" width="${v.w}" height="${v.h}" alt="" style="left:${left}px;top:${top}px;width:${v.w}px;height:${v.h}px">` +
      (isNew ? `<span class="slot__new"><img src="assets/info-filled.svg" width="16" height="16" alt=""><span>New</span></span>` : "") +
      `<p class="slot__t">${esc(v.t)}</p><p class="slot__d">${esc(v.d)}</p></div>`;
  }
  function driveHTML(d, x) {
    return `<div class="drv${d.dev ? " drv--dev" : ""}" style="left:${x}px">` +
      `<div class="drv__img"><img src="assets/${d.img}" alt="${esc(d.name)} drive family"></div>` +
      `<div class="drv__bar"></div><p class="drv__name">${esc(d.name)}</p>` +
      `<div class="drv__stack"><p class="drv__lbl">Frames</p>${rowsHTML(d.frames, d.dev ? "dev" : "green", "drv__rows")}` +
      `<p class="drv__lbl">Age (y)</p>${rowsHTML(d.age, d.dev ? "dev" : "green", "drv__rows drv__rows--age")}</div>` +
      (d.dev ? `<div class="drv__badge"><img src="assets/warning-filled.svg" width="16" height="16" alt=""><span>Under Development</span></div>` : "") +
      `</div>`;
  }
  function detailHTML(id, variant) {
    const d = DETAILS[id];
    const values = d.values[variant] || d.values.notif;
    const r = d.related;
    const relBtn = r.btn[variant] || "more";
    const xs = [16, 212, 408];
    return `<section class="dp" data-id="${id}" aria-label="${esc(d.title)}">` +
      `<div class="dp__scroll"><div class="dp__content">` +
      `<div class="dp__bg"></div>` +
      `<p class="dp__sec" style="top:103px">Description</p><p class="dp__desc">${esc(d.desc)}</p>` +
      `<p class="dp__sec" style="top:196px">Drives Compatibility</p>` + d.drives.map((dr, i) => driveHTML(dr, xs[i])).join("") +
      `<p class="dp__sec" style="top:575px">Customer Values</p>` + values.map((v, i) => slotHTML(v, xs[i])).join("") +
      `<p class="dp__sec" style="top:781px">Common Scenarios</p>` +
      d.scen.map((s, i) => `<div class="scn" style="left:${xs[i]}px"><div class="scn__h"></div><p class="scn__t">${esc(s.t)}</p><p class="scn__d" style="left:${i ? 8 : 9}px">${esc(s.d)}</p></div>`).join("") +
      `<p class="dp__sec" style="top:987px">Customer Segments</p>` + d.seg.map((s, i) => slotHTML(s, xs[i], "seg")).join("") +
      `<p class="dp__sec" style="top:1225px">Related Services</p>` +
      `<div style="left:17px;top:1251px;display:flex">${tagHTML(r.tag, "cyan")}</div>` +
      `<div class="rel"><div class="rel__h"></div><p class="rel__t">${esc(r.title)}</p><p class="rel__d">${esc(r.desc)}</p>` +
      `<p class="rel__l" style="top:92px">Drive Types</p>` + rowsHTML([r.drives], "gray").replace('class="tagrows"', 'class="tagrows" style="top:121px"') +
      `<p class="rel__l" style="top:150px">Customer Values</p>` + rowsHTML(r.cv, "blue").replace('class="tagrows"', 'class="tagrows" style="top:177px"') +
      btnHTML(relBtn, true, ` data-act="${relBtn === "compare" ? "rel-compare" : "rel-more"}" data-target="${r.id}"`) +
      `</div></div></div>` +
      `<div class="dp__head"><p class="dp__label">${esc(d.label)}</p><p class="dp__title">${esc(d.title)}</p>` +
      `<button type="button" class="dp__close" data-act="close" aria-label="Close"><img src="assets/close-20.svg" width="20" height="20" alt=""></button></div>` +
      `</section>`;
  }

  let ovAnim = null;
  function fillOverlay(o) {
    ovWrap.className = "ov__wrap " + (o.type === "compare" ? "ov__wrap--compare" : "ov__wrap--single");
    ovWrap.innerHTML = o.type === "compare"
      ? detailHTML(o.ids[0], "compare") + detailHTML(o.ids[1], "compare")
      : detailHTML(o.id, o.variant || "notif");
  }
  function openOverlay(o) {
    if (openDD) closeDropdown(openDD);
    closeAxis();
    const swapping = !!state.overlay;
    state.overlay = o;
    if (swapping) {
      // Swap content inside an open overlay: quick cross-fade of the panel only.
      ovWrap.getAnimations().forEach((a) => a.cancel());
      ovWrap.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(6px)" }], { duration: 140, easing: E.exit, fill: "forwards" })
        .finished.then(() => {
          fillOverlay(o);
          ovBg.toggleAttribute("data-hotspot", o.type !== "compare");
          ovWrap.getAnimations().forEach((a) => a.cancel());
          ovWrap.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: E.out, fill: "both" });
        }).catch(() => {});
      return;
    }
    fillOverlay(o);
    // Figma: service cards close on click outside (so the backdrop is a hotspot), the comparison does not.
    ovBg.toggleAttribute("data-hotspot", o.type !== "compare");
    ov.classList.add("is-on");
    ovBg.getAnimations().forEach((a) => a.cancel());
    ovWrap.getAnimations().forEach((a) => a.cancel());
    ovBg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: E.out, fill: "both" });
    ovAnim = ovWrap.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: E.out, fill: "both" });
    const btn = $(".dp__close", ovWrap);
    if (btn) btn.focus({ preventScroll: true });
  }
  function closeOverlay() {
    if (!state.overlay) return;
    const o = state.overlay;
    state.overlay = null;
    ovBg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: E.exit, fill: "both" });
    ovWrap.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(8px)" }], { duration: 200, easing: E.exit, fill: "both" })
      .finished.then(() => { if (!state.overlay) { ov.classList.remove("is-on"); ovWrap.innerHTML = ""; } }).catch(() => {});
    if (o.type === "compare") exitCompare();
    if (state.notif === "read") Proto.after(120, dismissNotification);
  }
  function bindOverlay() {
    ovBg.addEventListener("click", () => {
      // Figma: service cards close on click outside, the comparison does not.
      if (state.overlay && state.overlay.type !== "compare") closeOverlay();
    });
    ovWrap.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const act = b.dataset.act;
      if (act === "close") closeOverlay();
      else if (act === "rel-more") {
        if (state.overlay && state.overlay.type === "compare") exitCompare();
        openOverlay({ type: "detail", id: b.dataset.target, variant: "notif" });
      }
      else if (act === "rel-compare") {
        const cur = state.overlay && state.overlay.id;
        enterCompare(b.dataset.target, true);
        openOverlay({ type: "compare", ids: [cur, b.dataset.target] });
      }
    });
  }

  /* ======================================================================
     Compare selection mode (156031)
     ====================================================================== */
  function enterCompare(id, silent) {
    state.compare = id;
    content.classList.add("is-compare");
    SERVICES.forEach((s) => {
      const el = cardEls[s.id];
      el.classList.toggle("is-picked", s.id === id);
      const live = s.id !== id && !!s.details && !!byId[id].details;
      $(".card__btns--cmp", el).innerHTML =
        btnHTML("select", live, ` data-act="select" style="left:${s.tx}px;top:0"`) +
        btnHTML("selected", false, ` style="left:${s.tx}px;top:0"`);
    });
    if (!silent) $("#cmpExit").focus({ preventScroll: true });
  }
  function exitCompare() {
    if (!state.compare) return;
    state.compare = null;
    content.classList.remove("is-compare");
    Proto.after(300, () => { if (!state.compare) SERVICES.forEach((s) => cardEls[s.id].classList.remove("is-picked")); });
  }

  function bindCards() {
    cardsEl.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-act]");
      if (!b) return;
      const id = b.closest(".card").dataset.id;
      const act = b.dataset.act;
      if (act === "more") openOverlay({ type: "detail", id, variant: "notif" });
      else if (act === "compare") enterCompare(id);
      else if (act === "select") openOverlay({ type: "compare", ids: [id, state.compare] });
    });
    $("#cmpExit").addEventListener("click", exitCompare);
  }

  /* ======================================================================
     Graph view (155946)
     ====================================================================== */
  const dotEls = {};
  const OX = 362.5, OY = 410.46, R = 312;
  function buildDots() {
    const wrap = $("#dots");
    SERVICES.forEach((s) => {
      const d = document.createElement("div");
      d.className = `dot dot--${s.cat} is-off`;
      const dotImg = s.cat === "recovery" ? "dot-red.svg" : s.cat === "planned" ? "dot-yellow.svg" : "";
      d.innerHTML = `<span class="dot__c">${dotImg ? `<img src="assets/${dotImg}" width="20" height="20" alt="">` : ""}</span><span class="dot__l" style="top:${(s.ly || 16).toFixed(2)}px">${esc(s.chart)}</span>`;
      wrap.appendChild(d);
      dotEls[s.id] = d;
    });
    renderDots(false);
  }
  function dotXY(id) {
    const m = M[id];
    return { x: OX + m[METRICS.indexOf(state.axes.x)] * R, y: OY - m[METRICS.indexOf(state.axes.y)] * R };
  }
  function renderDots(animate) {
    let k = 0;
    SERVICES.forEach((s) => {
      const d = dotEls[s.id];
      if (!d) return;
      const p = dotXY(s.id);
      const on = visible.includes(s.id) && state.view === "graph";
      if (!animate) d.style.transition = "none";
      d.style.transform = `translate(${p.x}px, ${p.y}px)`;
      if (on && d.classList.contains("is-off") && animate) {
        d.style.transitionDelay = 60 + k++ * 50 + "ms";
        d.querySelector(".dot__c").style.transitionDelay = d.style.transitionDelay;
      } else {
        d.style.transitionDelay = "0ms";
        d.querySelector(".dot__c").style.transitionDelay = "0ms";
      }
      d.classList.toggle("is-off", !on);
      if (!animate) { void d.offsetWidth; d.style.transition = ""; }
    });
  }
  function setView(v) {
    if (state.view === v) return;
    state.view = v;
    closeAxis();
    content.classList.toggle("is-graph", v === "graph");
    const btn = $("#menuBtn");
    $(".mb-a", btn).classList.toggle("is-out", v === "graph");
    $(".mb-b", btn).classList.toggle("is-out", v !== "graph");
    if (v === "graph") {
      scroller.scrollTo({ top: 0, behavior: "smooth" });
      Proto.after(260, () => setContentHeight(1024));
    } else setContentHeight(listHeight(visible));
    renderDots(true);
  }

  function buildAxes() {
    $$(".axis").forEach((el) => {
      el.innerHTML = `<button type="button" class="axis__btn" aria-haspopup="listbox"><span class="axis__txt"></span><img class="axis__chev" src="assets/axis-chevron-down.svg" width="16" height="16" alt=""></button><div class="axis__menu" role="listbox"></div>`;
      $(".axis__btn", el).addEventListener("click", (e) => {
        e.stopPropagation();
        if (state.axisOpen === el.dataset.axis) closeAxis(); else openAxis(el.dataset.axis);
      });
      $(".axis__menu", el).addEventListener("click", (e) => {
        const o = e.target.closest(".axis__opt");
        if (!o) return;
        state.axes[el.dataset.axis] = o.dataset.v;
        closeAxis();
        syncAxes();
        renderDots(true);
      });
    });
    syncAxes();
  }
  function syncAxes() {
    $$(".axis").forEach((el) => {
      const a = el.dataset.axis;
      $(".axis__txt", el).textContent = state.axes[a];
      $(".axis__menu", el).innerHTML = METRICS.filter((m) => m !== state.axes.x && m !== state.axes.y)
        .map((m) => `<button type="button" class="axis__opt" role="option" data-v="${esc(m)}">${esc(m)}</button>`).join("");
    });
  }
  function openAxis(a) {
    if (openDD) closeDropdown(openDD);
    state.axisOpen = a;
    $$(".axis").forEach((el) => el.classList.toggle("is-open", el.dataset.axis === a));
  }
  function closeAxis() {
    state.axisOpen = null;
    $$(".axis").forEach((el) => el.classList.remove("is-open"));
  }

  /* ======================================================================
     Global wiring
     ====================================================================== */
  function bindGlobal() {
    $("#menuBtn").addEventListener("click", () => setView(state.view === "graph" ? "list" : "graph"));
    $("#resetFilters").addEventListener("click", () => {
      const b = $("#resetFilters");
      b.classList.remove("is-spin"); void b.offsetWidth; b.classList.add("is-spin");
      state.values = []; state.scenarios = []; state.drives = [];
      $$(".dd[data-dd]").forEach(syncDropdown);
      if (openDD) closeDropdown(openDD);
      clearSearchSilently();
      applyFilters(true);
    });
    document.addEventListener("pointerdown", (e) => {
      if (openDD && !openDD.contains(e.target)) closeDropdown(openDD);
      if (state.axisOpen && !e.target.closest(".axis")) closeAxis();
    }, true);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (state.overlay) { closeOverlay(); return; }
      if (openDD) { closeDropdown(openDD); return; }
      if (state.axisOpen) { closeAxis(); return; }
      if (state.compare) exitCompare();
    });
    // The fixed rail and header sit above the scrolling page; let the wheel scroll it (Figma scrolls the whole frame).
    [$("#rail"), $(".hdr")].forEach((el) => el.addEventListener("wheel", (e) => {
      if (state.overlay) return;
      scroller.scrollTop += e.deltaY;
      e.preventDefault();
    }, { passive: false }));
  }
  function clearSearchSilently() {
    $("#searchInput").value = "";
    $("#search").classList.remove("has-text");
    state.query = "";
  }

  function resetAll() {
    if (state.overlay) { state.overlay = null; ov.classList.remove("is-on"); ovWrap.innerHTML = ""; }
    [ovBg, ovWrap, notif, railEmpty].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    state.values = []; state.scenarios = []; state.drives = [];
    clearSearchSilently();
    if (openDD) closeDropdown(openDD);
    $$(".dd[data-dd]").forEach(syncDropdown);
    state.compare = null;
    content.classList.remove("is-compare");
    SERVICES.forEach((s) => cardEls[s.id].classList.remove("is-picked"));
    state.view = "list";
    content.classList.remove("is-graph");
    $(".mb-a").classList.remove("is-out"); $(".mb-b").classList.add("is-out");
    state.axes = { y: "Reliability", x: "Cost-effective" };
    closeAxis(); syncAxes();
    state.notif = "pending";
    notif.classList.add("is-hidden");
    visible = computeOrder();
    applyFilters(false);
    scroller.scrollTop = 0;
    startTimeline();
  }

  function startTimeline() {
    // Figma 154162: AFTER_TIMEOUT 6 s -> 154386 (Smart animate 300 ms ease-out).
    // Shortened to 2 s to match the pacing of the portfolio video.
    Proto.after(2000, showNotification);
  }

  function init() {
    buildCards();
    buildDropdowns();
    buildDots();
    buildAxes();
    bindSearch();
    bindNotification();
    bindOverlay();
    bindCards();
    bindGlobal();
    applyFilters(false);
    Proto.onReset(resetAll);
    // Deep link for review: index.html#notif shows the notification immediately.
    if (location.hash === "#notif") showNotification();
    startTimeline();
    window.App = { state, applyFilters, openOverlay, closeOverlay, enterCompare, exitCompare, setView, showNotification, openAxis };
  }

  if (Proto.stage) init(); else document.addEventListener("proto:ready", init);
})();
