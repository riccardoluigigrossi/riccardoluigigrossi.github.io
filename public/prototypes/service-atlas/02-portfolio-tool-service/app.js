/* Portfolio Tool - Service Product Manager.
   One stateful dashboard built from the Figma section "FS - Service":
     162803  dashboard (start)                     map zoom z=0, view "map"
     165973  map zoomed into Finland               z=1, view "map"
     165571  Line Graph view                       view "graph"
     163167  dashboard scrolled to Customer Values  (view mode)
     163532  Customer Values edit mode
     163895  "Cost effectiveness" value selected   (smart animate 300ms ease-out)
     164266  bar raised to 100%
     164629  value deselected
     164993  saved
   All geometry is in Figma frame px (the canvas shares the frame coordinates). */
(function () {
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- small DOM helpers ---------- */
  function el(tag, cls, css, html, parent) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (css) n.style.cssText = css;
    if (html != null) n.innerHTML = html;
    if (parent) parent.appendChild(n);
    return n;
  }
  function txt(parent, x, y, html, cls, css) {
    return el("div", "t " + (cls || ""), "left:" + x + "px;top:" + y + "px;" + (css || ""), html, parent);
  }
  /* SVG whose user space equals Figma frame coordinates. */
  function svg(parent, x, y, w, h, inner, cls) {
    const wrap = document.createElement("div");
    wrap.innerHTML =
      '<svg class="abs ' + (cls || "") + '" style="left:' + x + "px;top:" + y + 'px" width="' + w + '" height="' + h +
      '" viewBox="' + x + " " + y + " " + w + " " + h + '" aria-hidden="true">' + inner + "</svg>";
    const s = wrap.firstChild;
    parent.appendChild(s);
    return s;
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ss = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  /* cubic-bezier easing for rAF tweens */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const fx = (t) => ((ax * t + bx) * t + cx) * t;
    const fy = (t) => ((ay * t + by) * t + cy) * t;
    const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = fx(t) - x;
        if (Math.abs(e) < 1e-5) break;
        const d = dx(t);
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      return fy(clamp(t, 0, 1));
    };
  }
  const EASE_INOUT = bezier(0.65, 0, 0.35, 1);
  const EASE_OUT = bezier(0, 0, 0.58, 1); /* Figma "Ease out" */
  const EASE_STD = bezier(0.2, 0, 0.38, 0.9);

  const STAR = "M17.5 0L21.429 12.092H34.144L23.857 19.566L27.786 31.658L17.5 24.184L7.214 31.658L11.143 19.566L0.857 12.092H13.571Z";
  const tri = (pts, fill) => '<polygon points="' + pts + '" fill="' + fill + '"/>';

  /* ======================================================================
     Service Analytics
     ====================================================================== */
  const sa = $("#sa");
  function kpi(parent, x, y, w, label, value, sub, opts) {
    opts = opts || {};
    el("div", "kpi", "left:" + x + "px;top:" + y + "px;width:" + w + "px;height:100px", null, parent);
    txt(parent, x + (opts.lx || 7), y + 7, label, "f12");
    if (value != null) {
      txt(parent, x + 7, y + 23, value, "f48");
      txt(parent, x + 68, y + 50, "%", "f20");
    }
    txt(parent, x + (opts.lx || 7), y + 80, sub, "f12 muted");
  }
  kpi(sa, 294, 435, 148, "On-time Delivery", "64", 'Increase by <span class="g">10%  </span>');
  kpi(sa, 450, 435, 148, "Service Performace", "95", 'Increase <span class="r">5%</span>  ');
  kpi(sa, 606, 435, 148, "Growth Forcecast ", "24", 'Increase <span class="g">10%</span>  ');
  txt(sa, 294, 544, "Types:", "f12 muted");
  txt(sa, 314, 563, "Growth forcecast", "f12");
  txt(sa, 314, 583, "Service", "f12");
  (function () {
    const gx = [327, 362, 398, 435, 471, 508, 544, 580, 617, 653, 690, 724];
    let s = "";
    gx.forEach((x, i) => (s += '<line x1="' + x + '" y1="636" x2="' + x + '" y2="848" stroke="#000" stroke-opacity="' + (i % 2 ? 0.1 : 0.3) + '"/>'));
    s += '<path transform="translate(327 689)" d="M0 158L35.5 81.5L71 97.018L108 90.5L144 26.611L181 55.993L216.5 55.993L253 36.035L290 36.035L326 0L363 6.098L380 3.049L397 0L397 158L0 158Z" fill="#0043ce" fill-opacity=".4" stroke="#0043ce"/>';
    s += '<path transform="translate(327 743.5)" d="M0 103.5L34.956 62.395L70.911 62.395L108.364 48.529L143.819 63.881L181.272 19.805L216.727 27.233L253.181 22.281L289.635 22.281L326.5 0L363.043 49.519L397 38.129L397 103.5L0 103.5Z" fill="#ff9999" stroke="#ff0000"/>';
    const dot = (x, y, c) => '<circle cx="' + (x + 2.5) + '" cy="' + (y + 2.5) + '" r="2.5" fill="' + c + '"/>';
    s += dot(360, 803, "#ff0000");
    [[360, 768], [396, 783], [433, 777], [469, 714], [506, 742], [542, 742], [578, 722], [615, 722], [651, 686], [688, 693], [722, 686]].forEach((p) => (s += dot(p[0], p[1], "#0043ce")));
    [[325, 845], [396, 803], [433, 790], [469, 805], [506, 761], [542, 768], [578, 763], [615, 763], [688, 790], [722, 779]].forEach((p) => (s += dot(p[0], p[1], "#ff0000")));
    s += '<rect x="634" y="712" width="39" height="18" fill="#ff0000"/>' + tri("655.7,729.6 653.1,734.1 650.5,729.6", "#ff0000");
    s += '<rect x="634" y="657" width="39" height="18" fill="#2b00ff"/>' + tri("655.7,674.6 653.1,679.1 650.5,674.6", "#2b00ff");
    s += '<rect x="310" y="735" width="37" height="18" fill="#ff0000"/><rect x="310" y="680" width="37" height="18" fill="#1a00ff"/>';
    s += '<line x1="310" y1="743" x2="740" y2="743" stroke="#ff0000" stroke-dasharray="2 2"/>';
    s += '<line x1="310" y1="689" x2="740" y2="689" stroke="#0026ff" stroke-dasharray="2 2"/>';
    s += '<line x1="310" y1="847" x2="740" y2="847" stroke="#000" stroke-dasharray="2 2"/>';
    s += dot(651, 741, "#ff0000");
    s += '<circle cx="300" cy="571" r="6" fill="#0043ce"/><circle cx="300" cy="591" r="6" fill="#ff0000"/>';
    svg(sa, 290, 560, 460, 300, s);
    [["JAN", 317], ["FED", 352], ["MAR", 388], ["APR", 425], ["MAY", 461], ["JUN", 495], ["JUL", 532], ["AUG", 566], ["SEP", 605], ["OCT", 641], ["NOV", 677], ["DEC", 710]].forEach((m) => txt(sa, m[1], 869, m[0], "f12"));
  })();

  /* ======================================================================
     Geographic region sold
     ====================================================================== */
  const geo = $("#geo");
  const mapLayer = $("#mapLayer");
  const graphLayer = $("#graphLayer");
  const mapWorld = $("#mapWorld");
  const mapFin = $("#mapFin");
  const CLIP = { x: 784, y: 476 };

  /* legend */
  (function () {
    const lg = $("#legend");
    txt(lg, 0, 0, "Drive:", "f12 muted");
    txt(lg, 20, 19, "BSC", "f12");
    txt(lg, 20, 39, "XYZ", "f12");
    svg(lg, 0, 21, 70, 34, '<circle cx="6" cy="27" r="6" fill="#0043ce"/><circle cx="61" cy="27" r="6" fill="#c6c6c6"/><circle cx="6" cy="47" r="6" fill="#ff0000"/>').setAttribute("viewBox", "0 21 70 34");
    txt(lg, 57, 19, "+", "f12");
  })();

  /* world map markers (162803) and Finland markers (165973) */
  function mkDot(parent, d, soft, hot) {
    const n = el(hot ? "button" : "div", "dot" + (soft ? " dot--soft" : ""), "width:" + d + "px;height:" + d + "px", null, parent);
    if (hot) { n.type = "button"; n.setAttribute("aria-label", "Drives sold: Europe"); }
    return n;
  }
  const worldDots = [[1190, 834], [1029, 771], [875, 723], [1145, 733]].map((p) => ({ c: { x: p[0] + 5, y: p[1] + 5 }, n: mkDot(mapLayer, 10, true) }));
  const finDots = [[1071, 674], [833, 714]].map((p) => ({ c: { x: p[0] + 11.5, y: p[1] + 11.5 }, n: mkDot(mapLayer, 23, true) }));
  const selDot = mkDot(mapLayer, 23, false, true);
  const EU = { x: 1034, y: 709 }, CF = { x: 965.5, y: 761.5 };

  /* Line graph layer (165571) */
  (function () {
    const gx = [824, 859, 895, 932, 968, 1005, 1041, 1077, 1114, 1150, 1187, 1221];
    let s = "";
    gx.forEach((x, i) => (s += '<line x1="' + x + '" y1="636" x2="' + x + '" y2="848" stroke="#000" stroke-opacity="' + (i % 2 ? 0.1 : 0.3) + '"/>'));
    s += '<line x1="807" y1="847" x2="1237" y2="847" stroke="#000" stroke-dasharray="2 2"/>';
    s += '<line x1="807" y1="703" x2="1237" y2="703" stroke="#0043ce" stroke-dasharray="2 2"/>';
    s += '<rect x="807" y="694" width="37" height="18" fill="#1a00ff"/>';
    const g = svg(graphLayer, CLIP.x, CLIP.y, 474, 437, s);
    g.style.left = "0px"; g.style.top = "0px";
    const pts = [[818, 813, 0], [853, 796, 0], [853, 749, 1], [818, 733, 1], [889, 796, 0], [889, 749, 1], [926, 733, 0], [926, 727, 1], [962, 774, 0], [962, 727, 1], [999, 774, 0], [999, 727, 1], [1035, 703, 0], [1035, 697, 1], [1071, 741, 0], [1071, 719, 1], [1108, 795, 0], [1108, 723, 1], [1144, 731, 0], [1144, 709, 1], [1181, 711, 0], [1181, 696, 1]];
    pts.forEach((p) => el("div", "dot gdot", "left:" + (p[0] - CLIP.x) + "px;top:" + (p[1] - CLIP.y) + "px;width:12px;height:12px;background:" + (p[2] ? "#0043ce" : "#ff0000"), null, graphLayer));
    [["HEL", 812], ["AMS", 847], ["HEL", 883], ["AMS", 920], ["HEL", 956], ["AMS", 990], ["HEL", 1027], ["AMS", 1061], ["HEL", 1100], ["AMS", 1136], ["HEL", 1172], ["+", 1216]].forEach((l) => txt(graphLayer, l[1] - CLIP.x, 869 - CLIP.y, l[0], "f12"));
  })();

  /* Tooltip "Drives Sold" (Rectangle 85 / 129) with three faces */
  const BLUE = [101, 85, 81, 74, 74, 65], RED = [45, 59, 35, 51, 65, 27];
  function face(title, labels) {
    let s = "";
    [28, 55, 84, 113, 141].forEach((x) => (s += '<line x1="' + x + '" y1="29" x2="' + x + '" y2="82" stroke="#000" stroke-opacity=".1" stroke-width=".5"/>'));
    s += '<line x1="7" y1="82" x2="148" y2="82" stroke="#000" stroke-opacity=".1" stroke-width=".5"/>';
    labels.forEach((l, i) => {
      s += '<rect x="28" y="' + (33 + 8 * i) + '" width="' + BLUE[i] + '" height="3" fill="#0043ce"/>';
      s += '<rect x="28" y="' + (33 + 8 * i) + '" width="' + RED[i] + '" height="3" fill="#ff0000"/>';
      s += '<text x="11" y="' + (37.15 + 8 * i) + '" font-size="6" letter-spacing=".16">' + l + "</text>";
    });
    [["0", 26], ["20,000", 44], ["40,000", 73], ["60,000", 102], ["80,000", 130]].forEach((a) => (s += '<text x="' + a[1] + '" y="93.15" font-size="6" letter-spacing=".16">' + a[0] + "</text>"));
    s += '<text x="7" y="19.3" font-size="12" letter-spacing=".16">' + title + "</text>";
    return '<svg width="156" height="100" viewBox="0 0 156 100">' + s + "</svg>";
  }
  const tip = el("div", "tip", null, null, geo);
  tip.setAttribute("data-hotspot", "");
  tip.setAttribute("aria-label", "Drives sold tooltip");
  tip.innerHTML = '<svg width="156" height="100" viewBox="0 0 156 100"><rect x=".25" y=".25" width="155.5" height="99.5" rx="6" fill="#f4f4f4" stroke="#000" stroke-width=".5"/></svg>';
  const VIE = ["VIE", "VIE", "VIE", "VIE", "VIE", "VIE"];
  const faceEU = el("div", "tip__face", null, face("Drives Sold: Europe", VIE), tip);
  const faceCF = el("div", "tip__face", null, face('Drives Sold: <tspan font-size="10">Central Fin</tspan>', VIE), tip);
  const faceFS = el("div", "tip__face", null, face("Frame size: Europe", ["R1", "R2", "R3", "R4", "R5"]), tip);
  const tipLineSvg = svg(geo, 0, 0, 1, 1, '<line stroke="#161616" stroke-width=".5"/>', "tip-line");
  tipLineSvg.removeAttribute("viewBox");
  const tipLine = tipLineSvg.firstChild;

  /* ---- zoom / view renderer ---- */
  const K = 50;                                 /* world-map to Finland-map scale */
  const F0 = { x: 1036, y: 681.5 };             /* central Finland on the world map (162803) */
  const F1 = CF;                                /* same place on the Finland map (165973) */
  const WORLD = { x: 775, y: 609 };
  const FIN = { x: 690.1, y: -330.3 };          /* Finland bitmap top-left (crop transform from Figma) */
  mapWorld.style.transformOrigin = F0.x - WORLD.x + "px " + (F0.y - WORLD.y) + "px";
  mapFin.style.transformOrigin = F1.x - FIN.x + "px " + (F1.y - FIN.y) + "px";
  const TIP = { eu: { x: 956, y: 509 }, cf: { x: 888, y: 612 }, fs: { x: 963, y: 509 } };

  const st = { z: 0, g: 0, zoomed: false, view: "map" };
  function place(n, cx, cy, size, scale) {
    n.style.transform = "translate(" + (cx - CLIP.x - size / 2) + "px," + (cy - CLIP.y - size / 2) + "px) scale(" + scale + ")";
  }
  function render() {
    const z = st.z, g = st.g;
    const k = Math.pow(K, z), kf = k / K;
    const P = { x: lerp(F0.x, F1.x, z), y: lerp(F0.y, F1.y, z) };
    mapWorld.style.transform = "translate(" + (P.x - F0.x) + "px," + (P.y - F0.y) + "px) scale(" + k + ")";
    mapWorld.style.opacity = (0.3 * (1 - ss(0.2, 0.9, z))).toFixed(3);
    mapFin.style.transform = "translate(" + (P.x - F1.x) + "px," + (P.y - F1.y) + "px) scale(" + kf + ")";
    mapFin.style.opacity = (0.15 * ss(0.3, 1, z)).toFixed(3);
    worldDots.forEach((d) => {
      place(d.n, P.x + k * (d.c.x - F0.x), P.y + k * (d.c.y - F0.y), 10, 1 + z);
      d.n.style.opacity = (0.5 * (1 - ss(0, 0.35, z))).toFixed(3);
    });
    finDots.forEach((d) => {
      place(d.n, P.x + kf * (d.c.x - F1.x), P.y + kf * (d.c.y - F1.y), 23, 0.4 + 0.6 * z);
      d.n.style.opacity = (0.5 * ss(0.55, 1, z)).toFixed(3);
    });
    place(selDot, lerp(EU.x, CF.x, z), lerp(EU.y, CF.y, z), 23, lerp(10, 23, z) / 23);
    mapLayer.style.opacity = (1 - g).toFixed(3);
    graphLayer.style.opacity = g.toFixed(3);
    /* tooltip travels with the zoom, then to the line graph position */
    const tx = lerp(lerp(TIP.eu.x, TIP.cf.x, z), TIP.fs.x, g);
    const ty = lerp(lerp(TIP.eu.y, TIP.cf.y, z), TIP.fs.y, g);
    tip.style.transform = "translate(" + tx + "px," + ty + "px)";
    /* sequential cross-fades so the two titles never read on top of each other */
    const gOut = 1 - ss(0, 0.5, g), gIn = ss(0.45, 1, g);
    faceEU.style.opacity = (gOut * (1 - ss(0.25, 0.5, z))).toFixed(3);
    faceCF.style.opacity = (gOut * ss(0.5, 0.75, z)).toFixed(3);
    faceFS.style.opacity = gIn.toFixed(3);
    const lx = lerp(lerp(1034, 966, z), 1041, g);
    tipLine.setAttribute("x1", lx); tipLine.setAttribute("x2", lx);
    tipLine.setAttribute("y1", lerp(lerp(617, 717, z), 617, g));
    tipLine.setAttribute("y2", lerp(lerp(700, 744, z), 700, g));
    tipLine.setAttribute("stroke-width", lerp(0.5, 1, g));
  }

  let raf = 0;
  function tween(to, dur, ease, done) {
    cancelAnimationFrame(raf);
    const from = { z: st.z, g: st.g };
    const t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / dur, 0, 1), e = ease(t);
      if (to.z != null) st.z = lerp(from.z, to.z, e);
      if (to.g != null) st.g = lerp(from.g, to.g, e);
      render();
      if (t < 1) raf = requestAnimationFrame(step);
      else if (done) done();
    };
    raf = requestAnimationFrame(step);
  }
  function syncChrome() {
    const tabs = $("#tabs");
    tabs.classList.toggle("is-graph", st.view === "graph");
    tabs.classList.toggle("is-zoomed", st.zoomed && st.view === "map");
    geo.classList.toggle("is-graph", st.view === "graph");
    $$(".tab", tabs).forEach((t) => t.setAttribute("aria-selected", String(t.dataset.view === st.view)));
    selDot.setAttribute("aria-label", st.zoomed ? "Drives sold: Central Finland, zoom out" : "Drives sold: Europe, zoom in");
  }
  function zoomTo(on, dur, ease) {
    st.zoomed = on;
    syncChrome();
    tween({ z: on ? 1 : 0 }, dur || 760, ease || EASE_INOUT);
  }
  function setView(view, alsoZoom) {
    st.view = view;
    if (alsoZoom != null) st.zoomed = alsoZoom;
    syncChrome();
    const to = { g: view === "graph" ? 1 : 0 };
    if (alsoZoom != null) to.z = alsoZoom ? 1 : 0;
    tween(to, alsoZoom != null && Math.abs(st.z - to.z) > 0.01 ? 640 : 300, alsoZoom != null ? EASE_INOUT : EASE_STD);
    if (view === "graph") {
      $$(".gdot", graphLayer).forEach((d, i) =>
        d.animate([{ transform: "translateY(10px) scale(.4)", opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: 360, delay: 60 + (i >> 1) * 22, easing: Proto.ease.out, fill: "backwards" }));
    }
  }

  selDot.addEventListener("click", () => { if (st.view === "map") zoomTo(!st.zoomed); });
  $$(".tab").forEach((t) => t.addEventListener("click", () => { if (t.dataset.view !== st.view) setView(t.dataset.view); }));

  /* Tooltip: click (162803: scroll to the card, 165571: back to the zoomed map),
     drag along its path (Figma ON_DRAG, smart animate 300ms ease-out) to zoom in or out. */
  (function () {
    const V = { x: TIP.cf.x - TIP.eu.x, y: TIP.cf.y - TIP.eu.y };
    const V2 = V.x * V.x + V.y * V.y;
    let down = null;
    tip.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      down = { x: e.clientX, y: e.clientY, z: st.z, drag: false, id: e.pointerId };
      tip.setPointerCapture(e.pointerId);
    });
    tip.addEventListener("pointermove", (e) => {
      if (!down || st.view !== "map") return;
      const k = Proto.scale || 1;
      const dx = (e.clientX - down.x) / k, dy = (e.clientY - down.y) / k;
      if (!down.drag && Math.hypot(dx, dy) < 4) return;
      if (!down.drag) { down.drag = true; tip.classList.add("is-dragging"); cancelAnimationFrame(raf); }
      st.z = clamp(down.z + (dx * V.x + dy * V.y) / V2, 0, 1);
      render();
    });
    const up = () => {
      if (!down) return;
      const d = down; down = null;
      tip.classList.remove("is-dragging");
      if (d.drag) {
        const target = d.z < 0.5 ? st.z > 0.2 : st.z > 0.8;
        zoomTo(target, 300, EASE_OUT);
        return;
      }
      if (st.view === "graph") setView("map", true);
      else if (!st.zoomed) scroller.scrollTo({ top: 280, behavior: "smooth" });
    };
    tip.addEventListener("pointerup", up);
    tip.addEventListener("pointercancel", up);
  })();

  /* ======================================================================
     Customer Segment / Customer Scenario
     ====================================================================== */
  const seg = $("#seg");
  kpi(seg, 294, 1013, 148, "Optimizer", "90", "Increase by 2020≈ 10%  ");
  kpi(seg, 450, 1013, 148, "Planer", "75", "Decrease by 2020≈ 5%  ");
  kpi(seg, 606, 1013, 148, "Self-support", "60", "Decrease by 2020≈ 2%  ");
  [427, 583, 739].forEach((x) => txt(seg, x, 1016, "...", "f12", "letter-spacing:0"));
  txt(seg, 447, 1138, "Partnership preferrer", "f12 t-c", "width:138px;letter-spacing:0");
  txt(seg, 367, 1448, "Optimizer", "f12 t-c", "width:80px;letter-spacing:0");
  txt(seg, 572, 1448, "Self-supporter", "f12 t-c", "width:102px;letter-spacing:0");
  txt(seg, 674, 1254, "Pragmatist", "f12", "letter-spacing:0");
  txt(seg, 321, 1258, "Planner", "f12", "letter-spacing:0");
  svg(seg, 495, 1240, 50, 30, '<rect x="501" y="1243" width="39" height="18" fill="#ff0000"/>' + tri("522.7,1260.6 520.1,1265.1 517.5,1260.6", "#ff0000"));

  const scn = $("#scn");
  el("div", "kpi", "left:793px;top:1013px;width:214px;height:100px", null, scn);
  el("div", "kpi", "left:1018px;top:1013px;width:235.1px;height:100px", null, scn);
  txt(scn, 803, 1020, "Drive Break", "f12");
  txt(scn, 803, 1039, "Customer Feedback", "f10 muted");
  txt(scn, 803, 1093, 'Increase by 2020≈ <span class="g">10%</span>  ', "f12 muted");
  txt(scn, 1029, 1020, "Drive Performance decreased ", "f12");
  txt(scn, 1029, 1039, "Customer Feedback", "f10 muted");
  txt(scn, 1029, 1093, 'Decrease by 2020≈ <span class="r">10%</span>  ', "f12 muted");
  [987, 1235].forEach((x) => txt(scn, x, 1019, "...", "f12", "letter-spacing:0"));
  (function () {
    let s = "";
    [803, 840, 877, 914, 951, 1029, 1066, 1103, 1140, 1177].forEach((x, i) => (s += '<path transform="translate(' + x + ' 1058)" d="' + STAR + '" fill="' + (i === 9 ? "#c6c6c6" : "#f1c21b") + '"/>'));
    svg(scn, 800, 1056, 420, 40, s);
    let r = '<path transform="translate(972.5 1193)" d="M37 115.5L37 107.5L0 0L93 0.5L56 107.5L56 115.5L50.5 121L42.5 121L37 115.5Z" fill="#ff0000" fill-opacity=".4" stroke="#ff0000" stroke-width=".5"/>';
    [[1062, 1191], [1026, 1306], [1026, 1298], [1021, 1311], [1012, 1311], [1007, 1306], [1007, 1298], [971, 1191]].forEach((p) => (r += '<circle cx="' + (p[0] + 2.5) + '" cy="' + (p[1] + 2.5) + '" r="2.5" fill="#ff0000"/>'));
    svg(scn, 960, 1180, 120, 145, r);
  })();
  [[1046, 1448, "Customer want to keep performance up", 102, 1], [1155, 1370, "Drive performance should be optimized", 84, 0], [1160, 1212, "Customer want to minimize unplanned downtime", 80, 0],
    [796, 1370, "Obsolescence", 102, 1], [810, 1233, "Other", 102, 1], [893, 1449, "New regulation", 102, 1], [1070, 1139, "Drive performance is decreasing", 102, 0], [898, 1150, "Drive Break", 102, 1]]
    .forEach((l) => txt(scn, l[0], l[1], l[2], "f8 wrap" + (l[4] ? " t-c" : ""), "width:" + l[3] + "px"));

  /* ======================================================================
     Customer Values (163167 -> 164993)
     ====================================================================== */
  const cvEl = $("#cv");
  const cvEdit = $("#cvEdit");
  const cvSave = $("#cvSave");
  (function () {
    const tiles = [[301, "Increased Reliability "], [536, "Fast and Easy"], [771, "Cost effectiveness"]];
    tiles.forEach((t, i) => {
      const n = el(i === 2 ? "button" : "div", "vt", "left:" + t[0] + "px", null, cvEl);
      if (i === 2) { n.type = "button"; n.id = "cvTile"; n.setAttribute("aria-pressed", "false"); n.disabled = true; }
      txt(n, 9, 7, "Value Coverage", "f12");
      txt(n, 9, 24, t[1], "f16");
      txt(n, 9, 56, "Stable and consistent performance with fewer unexpected failures.", "f10 wrap", "width:205px;line-height:16px");
    });
    const plus = el("div", "vt vt--plus", "left:1006px", null, cvEl);
    txt(plus, 105, 37, "+", "");

    let s = '<g class="cv-bands"><rect x="363" y="1756" width="883" height="124" fill="#ff0000" fill-opacity=".24"/><rect x="363" y="1880" width="883" height="124" fill="#ff0000" fill-opacity=".12"/></g>';
    [363, 439, 516, 598, 675, 754, 832, 910, 990, 1067, 1148, 1220].forEach((x, i) => (s += '<line x1="' + x + '" y1="1756" x2="' + x + '" y2="2004" stroke="#000" stroke-opacity="' + (i % 2 ? 0.1 : 0.3) + '"/>'));
    s += '<line x1="347" y1="2004" x2="1246" y2="2004" stroke="#000" stroke-dasharray="2 2"/>';
    s += '<line class="cv-mid" x1="347" y1="1880" x2="1246" y2="1880" stroke="#000" stroke-dasharray="2 2"/>';
    svg(cvEl, 340, 1750, 910, 260, s);
    [[468, "Increase\nReliability"], [390, "Improving\nPerformance"], [629, "Fast & Easy"], [706, "Availability"], [784, "Flexible\nFinancial"], [862, "Extend\nLifecycle"],
      [942, "Sustainability"], [1020, "Update \nTechnology"], [1100, "Cost effective"], [1173, "Quality"], [551, "Proactiveness"], [314, "Peace of\nMind"]]
      .forEach((l) => txt(cvEl, l[0], 2028, l[1], "f8 t-c pre", "width:98.4px"));
    txt(cvEl, 299, 1756, "High 100%", "f8 t-c", "width:40px");
    txt(cvEl, 294, 1875, "Medium 50%", "f8 t-c", "width:49px");
    txt(cvEl, 304, 1999, "Low 0%", "f8 t-c", "width:30px");
    el("div", "bar", "left:506px;height:248px", null, cvEl);
    el("div", "bar", "left:666px;height:248px", null, cvEl);
    el("div", "bar bar--edit", "left:1139px;height:124px", null, cvEl).id = "cvBar";
    svg(cvEl, 1135, 1752, 26, 256,
      '<rect x="1139.5" y="1756.5" width="17" height="247" fill="none" stroke="#000" stroke-dasharray="2 2"/>' +
      '<rect class="ghost__top" x="1139.5" y="1756.5" width="17" height="123" fill="none" stroke="#000" stroke-dasharray="2 2"/>', "ghost");
    const hit = el("button", "ghost__hit", null, null, cvEl);
    hit.type = "button"; hit.id = "cvGhost"; hit.setAttribute("aria-label", "Set Cost effective to High 100%");
    cvEl.appendChild(cvSave); cvEl.appendChild(cvEdit);
  })();
  const cvTile = $("#cvTile"), cvBar = $("#cvBar"), cvGhost = $("#cvGhost");
  const cv = { edit: false, sel: false, val: 0.5, saved: 0.5 };
  function cvRender() {
    cvEl.classList.toggle("is-edit", cv.edit);
    cvEl.classList.toggle("has-selection", cv.edit && cv.sel);
    cvEl.classList.toggle("is-half", cv.val < 1);
    cvBar.style.height = cv.val * 248 + "px";
    cvTile.disabled = !cv.edit;
    cvSave.disabled = !cv.edit;
    cvTile.classList.toggle("is-selected", cv.edit && cv.sel);
    cvTile.setAttribute("aria-pressed", String(cv.edit && cv.sel));
    cvEdit.setAttribute("aria-pressed", String(cv.edit));
  }
  const scroller = $("#scroller");
  const CV_SCROLL = 1054; /* Customer Values fully in view (matches the Figma edit frames) */
  cvEdit.addEventListener("click", () => {
    if (!cv.edit) {
      cv.edit = true; cv.sel = false;
      if (scroller.scrollTop < CV_SCROLL - 2) scroller.scrollTo({ top: CV_SCROLL, behavior: "smooth" });
    } else { /* second press cancels the edit */
      cv.edit = false; cv.sel = false; cv.val = cv.saved;
    }
    cvRender();
  });
  cvTile.addEventListener("click", () => { if (cv.edit) { cv.sel = !cv.sel; cvRender(); } });
  cvGhost.addEventListener("click", () => { if (cv.edit && cv.sel) { cv.val = 1; cvRender(); } });
  cvSave.addEventListener("click", () => {
    if (!cv.edit) return;
    cv.saved = cv.val; cv.edit = false; cv.sel = false;
    cvEl.classList.add("is-saved");
    cvRender();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cv.edit) { cv.edit = false; cv.sel = false; cv.val = cv.saved; cvRender(); }
  });

  /* ======================================================================
     Left rail: notifications, My Service accordion
     ====================================================================== */
  const rail = $("#rail");
  const updList = $("#updList");
  const updInitial = updList.innerHTML;
  updList.addEventListener("click", (e) => {
    const btn = e.target.closest(".notif__close");
    if (!btn) return;
    const n = btn.closest(".notif");
    if (!n || n.dataset.leaving) return;
    n.dataset.leaving = "1";
    const group = n.dataset.group;
    const left = $$('.notif[data-group="' + group + '"]:not([data-leaving])', updList);
    const out = [n];
    if (!left.length) { const lbl = $('.updates__group[data-group="' + group + '"]', updList); if (lbl) out.push(lbl); }
    const anims = out.map((x) => x.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-12px)" }],
      { duration: 160, easing: Proto.ease.exit, fill: "forwards" }));
    Promise.all(anims.map((a) => a.finished)).then(() => {
      const rest = Array.from(updList.children).filter((c) => !out.includes(c));
      Proto.flip(rest, () => out.forEach((x) => x.remove()), { duration: 260, easing: Proto.ease.standard });
      if (!updList.querySelector(".notif")) {
        rail.classList.add("is-empty");
        const u = $(".updates__group", updList);
        if (u) u.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished.then(() => u.remove());
      }
    });
  });

  const myService = $("#myService"), services = $("#services"), updates = $("#updates");
  myService.addEventListener("click", () => {
    const open = myService.getAttribute("aria-expanded") !== "true";
    myService.setAttribute("aria-expanded", String(open));
    services.style.opacity = open ? "1" : "0";
    services.style.pointerEvents = open ? "" : "none";
    updates.style.transform = open ? "" : "translateY(-98px)";
  });

  $("#toTop").addEventListener("click", () => scroller.scrollTo({ top: 0, behavior: "smooth" }));
  /* wheel over the fixed header still scrolls the dashboard */
  $(".topbar").addEventListener("wheel", (e) => { scroller.scrollTop += e.deltaY; }, { passive: true });

  /* ======================================================================
     Init + reset
     ====================================================================== */
  function resetAll() {
    cancelAnimationFrame(raf);
    st.z = 0; st.g = 0; st.zoomed = false; st.view = "map";
    syncChrome(); render();
    cv.edit = false; cv.sel = false; cv.val = 0.5; cv.saved = 0.5;
    cvEl.classList.remove("is-saved");
    cvRender();
    updList.innerHTML = updInitial;
    rail.classList.remove("is-empty");
    myService.setAttribute("aria-expanded", "true");
    services.style.opacity = ""; services.style.pointerEvents = ""; updates.style.transform = "";
    $("#search").value = "";
    scroller.scrollTo({ top: 0 });
    rail.scrollTo({ top: 0 });
  }
  syncChrome();
  render();
  cvRender();
  Proto.onReset(resetAll);

  /* Test hooks for the verification driver (no UI). */
  window.__p02 = { st, cv, render, zoomTo, setView, scroller, cvRender };
})();
