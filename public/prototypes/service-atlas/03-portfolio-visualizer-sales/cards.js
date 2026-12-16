/* Service card overlays (Figma 180935, 177239, 177360 and the comparison 177465).
   The cards are 606 x 901 with a fixed 80 px header; the body (1603 px tall) scrolls.
   Inside the body, blocks sit at their Figma coordinates. */
(function () {
  "use strict";

  const A = "assets/";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const at = (x, y, extra) => `style="left:${x}px;top:${y}px;${extra || ""}"`;

  function tag(text, cls, x, y) {
    return `<span class="sc-tag ${cls}" ${at(x, y)}>${esc(text)}</span>`;
  }
  /* Lay tags out in a row with a fixed gap, like the Figma auto-placed tags. */
  function tagRow(list, cls, x, y, gap) {
    return `<div class="sc-tagrow" ${at(x, y, "gap:" + gap + "px")}>` +
      list.map((t) => {
        const off = t[0] === "~";
        const txt = off ? t.slice(1) : t;
        return `<span class="sc-tag ${cls}${off ? " is-off" : ""}">${esc(txt)}</span>`;
      }).join("") + "</div>";
  }
  const label = (text, x, y) => `<p class="sc-label" ${at(x, y)}>${esc(text)}</p>`;

  function tile(t) {
    const x = t.x;
    const dev = t.dev;
    return `<div class="sc-tile${dev ? " is-dev" : ""}" ${at(x, 220)}></div>` +
      `<div class="sc-tile-img" ${at(x + 16, 234)}><img src="${A}${t.img}" alt="" width="151" height="133"></div>` +
      `<div class="sc-tile-bar${dev ? " is-dev" : ""}" ${at(dev ? x + 1 : x, 371, dev ? "width:180px" : "")}></div>` +
      `<p class="sc-tile-name${dev ? " is-dev" : ""}" ${at(x + 10, 379)}>${t.name}</p>` +
      `<p class="sc-mini-label" ${at(x + 10, 414)}>Frames</p>` +
      t.frames.map((row, i) => tagRow(row, dev ? "t-yellow" : "t-green", x + 10, 441 + i * 24, 5)).join("") +
      `<p class="sc-mini-label" ${at(x + 10, t.ageY)}>Age (y)</p>` +
      tagRow(t.ages, dev ? "t-yellow" : "t-green", x + 10, t.ageY + 26, 5) +
      (dev
        ? `<span class="sc-dev" ${at(x + 37, 230)}><img src="${A}warning-filled.svg" alt="" width="16" height="16">Under Development</span>`
        : "");
  }

  function slot(s, x) {
    const neu = s.isNew;
    return `<div class="sc-slot${neu ? " is-new" : ""}" ${at(x, 607)}>` +
      `<img class="sc-slot-icon" src="${A}${s.icon}" alt="" ${at(15, s.iy || 10)}>` +
      `<p class="sc-slot-title">${esc(s.title)}</p><p class="sc-slot-desc">${esc(s.desc)}</p>` +
      (neu ? `<svg class="sc-dash" width="182" height="153" aria-hidden="true"><rect x="0" y="0" width="182" height="153" fill="none" stroke="#0043ce" stroke-width="1" stroke-dasharray="6 6"/></svg>` : "") +
      (neu ? `<span class="sc-new"><img src="${A}info-filled.svg" alt="" width="16" height="16">New</span>` : "") +
      "</div>";
  }

  function scenario(s, x) {
    return `<div class="sc-scn" ${at(x, 813)}><div class="sc-scn-head"><p>${esc(s[0])}</p></div><p class="sc-scn-desc">${esc(s[1])}</p></div>`;
  }

  function segment(s, x) {
    return `<div class="sc-seg" ${at(x, 1019)}>` +
      `<img class="sc-slot-icon" src="${A}${s.icon}" alt="" ${at(15, s.iy || 14)}>` +
      `<p class="sc-slot-title">${esc(s.title)}</p><p class="sc-slot-desc">${esc(s.desc)}</p></div>`;
  }

  const VALUE = {
    rel: { title: "Increased Reliability", desc: "Stable and consistent performance with fewer unexpected failures.", icon: "icon-reliability.svg" },
    fast: { title: "Fast & Easy", desc: "Quick to implement and simple to manage, minimizing disruption.", icon: "icon-fast-easy.svg" },
    pro: { title: "Proactiveness", desc: "Anticipates problems early to prevent downtime and optimize planning.", icon: "icon-proactiveness.svg" },
    cost: { title: "Cost-effective", desc: "Delivers at a low cost, helping customers minimize expenses.", icon: "icon-cost-effective.svg", iy: 9, isNew: true },
    safe: { title: "Safety", desc: "Ensures system stability and predictable operations, reducing uncertainty.", icon: "icon-safety.svg" },
    qual: { title: "Quality", desc: "Keeps performance high and consistent by ensuring systems operate under optimal conditions.", icon: "icon-quality.svg", iy: 14 },
  };
  const SEG = {
    planner: { title: "Planner", desc: "Focuses on long-term asset optimization. Values proactive support and structured maintenance to extend equipment life and reduce surprises.", icon: "icon-planner.svg" },
    partner: { title: "Partnership Preferrer", desc: "Prefers to outsource maintenance. Looks for reliability and aims at ensuring smooth operations and offer peace of mind.", icon: "icon-partnership.svg" },
    optimizer: { title: "Optimizer", desc: "Focused on boosting asset performance through reliable and efficient solutions. Enhance operations without full replacements.", icon: "icon-optimizer.svg", iy: 12 },
  };

  const CARDS = {
    pm: {
      sub: "Planned", title: "Preventive Maintenance",
      desc: "Scheduled service interventions aimed at maintaining drive performance and extending equipment life. This proactive approach is designed to detect and address potential issues before they lead to failures.",
      tiles: [
        { x: 16, name: "XYZ123", img: "drive-xyz123.png", frames: [["R1", "R2", "R3", "R4"], ["R5", "R6", "R7", "R8"]], ageY: 494, ages: ["0-5", "6-10", "11-15"] },
        { x: 212, name: "XYZ456", img: "drive-xyz456.png", dev: true, frames: [["R1", "R2", "R3", "R4"], ["R5", "R6", "R7", "R8"]], ageY: 494, ages: ["11-15", "15+"] },
      ],
      values: ["rel", "fast", "pro"],
      scenarios: [
        ["Minimize Unplanned Downtime", "The customer wants to avoid sudden failures and production stops by acting before issues arise."],
        ["Maintain Performance Over Time", "The customer aims to keep equipment running at optimal levels throughout its lifecycle, avoiding gradual decline."],
      ],
      segments: ["planner", "partner"],
      related: {
        title: "Reconditioning", labelX: 29,
        desc: "Improved performance with replacement of key components of functionable drive",
        drives: [["XYZ123", "t-grey"], ["XYZ456", "t-grey"]],
        values: [["Reliability", "Safety", "Proactiveness"], ["Quality", "~Peace of Mind"]],
        compare: true,
      },
    },
    rc: {
      sub: "Recovery: Workshops", title: "Reconditioning",
      desc: "Enhances drive performance by replacing worn key components in still-functioning units. Extends lifespan, boosts efficiency, and delays the need for full replacement. Ideal for maintaining reliability.",
      tiles: [
        { x: 16, name: "XYZ123", img: "drive-xyz123.png", frames: [["R5", "R6", "R7", "R8"]], ageY: 470, ages: ["6-10", "11-15", "15+"] },
        { x: 212, name: "XYZ456", img: "drive-xyz456.png", frames: [["R6", "R7", "R8"]], ageY: 470, ages: ["6-10"] },
      ],
      values: ["rel", "safe", "qual"],
      scenarios: [
        ["Performance Is Decreasing", "The customer notices a drop in system efficiency and wants to understand and fix the cause before it impacts operations."],
        ["Minimize Unplanned Downtime", "The customer wants to avoid sudden failures and production stops by acting before issues arise."],
        ["Performance Should Be Optimised", "The customer is looking to improve the current performance of their system, aiming for higher output."],
      ],
      segments: ["optimizer", "partner"],
      related: {
        title: "Preventive Maintenance", labelX: 27,
        desc: "Optimized equipment lifetime, minimized unplanned downtime",
        drives: [["XYZ123", "t-grey"], ["XYZ456", "t-devtag"]],
        values: [["Reliability", "Fast & Easy", "Proactiveness"], ["~Peace of Mind", "~Cost-effective", "~Sustainable"]],
        compare: false,
      },
    },
  };

  function related(r) {
    return label("Related Services", 16, 1225) +
      tag("Maintenance", "t-cyan", 17, 1251) +
      `<div class="sc-rel" ${at(16, 1283)}></div><div class="sc-rel-head" ${at(16, 1283)}></div>` +
      `<p class="sc-rel-title" ${at(25, 1295)}>${esc(r.title)}</p>` +
      `<p class="sc-rel-desc" ${at(27, 1331)}>${esc(r.desc)}</p>` +
      `<p class="sc-rel-label" ${at(r.labelX, 1377)}>Drive Types</p>` +
      `<div class="sc-tagrow" ${at(27, 1406, "gap:8px")}>${r.drives.map((d) => `<span class="sc-tag ${d[1]}">${d[0]}</span>`).join("")}</div>` +
      `<p class="sc-rel-label" ${at(r.labelX, 1435)}>Customer Values</p>` +
      r.values.map((row, i) => tagRow(row, "t-blue", 27, 1462 + i * 26, 8)).join("") +
      (r.compare
        ? `<button type="button" class="sc-compare" data-action="compare" ${at(240, 1520)}>Compare<img src="${A}icon-compare.svg" alt="" width="14" height="14"></button>`
        : `<span class="sc-compare is-static" ${at(240, 1520)}>Compare<img src="${A}icon-compare.svg" alt="" width="14" height="14"></span>`);
  }

  /* kind: "pm" | "pmNew" | "rc" */
  function build(kind) {
    const c = kind === "rc" ? CARDS.rc : CARDS.pm;
    const values = kind === "pmNew" ? ["rel", "fast", "cost"] : c.values;
    const body =
      label("Description", 16, 103) +
      `<p class="sc-desc" ${at(16, 127)}>${esc(c.desc)}</p>` +
      label("Drives Compatibility", 16, 196) +
      c.tiles.map(tile).join("") +
      label("Customer Values", 16, 575) +
      values.map((v, i) => slot(VALUE[v], 16 + i * 196)).join("") +
      label("Common Scenarios", 16, 781) +
      c.scenarios.map((s, i) => scenario(s, 16 + i * 196)).join("") +
      label("Customer Segments", 16, 987) +
      c.segments.map((s, i) => segment(SEG[s], 16 + i * 196)).join("") +
      related(c.related);
    return `<section class="sc-card" data-card="${kind}" role="dialog" aria-label="${esc(c.title)}">` +
      `<div class="sc-scroll"><div class="sc-body">${body}</div></div>` +
      `<header class="sc-head"><p class="sc-head-sub">${esc(c.sub)}</p><h2 class="sc-head-title">${esc(c.title)}</h2>` +
      `<button type="button" class="sc-close" data-action="close" aria-label="Close"><img src="${A}close-20.svg" alt="" width="20" height="20"></button></header>` +
      "</section>";
  }

  window.PV_CARDS = { build };
})();
