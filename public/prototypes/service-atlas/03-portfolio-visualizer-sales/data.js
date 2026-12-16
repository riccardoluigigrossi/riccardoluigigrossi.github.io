/* Portfolio Visualizer - Sales: data.
   Node positions come from the Figma frames (section "RDCL - Sales"):
   cluster = 177692, net1 = 177983, net2 = 178193, cart = 179010, cart2 = 179375.
   Every entry: [cx, cy, d, o, lo, ax, ay]. Some Figma ellipses are rotated 20 px circles (bbox 23/27), so d is 20.
     cx, cy = circle centre (stage px), d = diameter, o = node opacity,
     lo = label opacity, ax/ay = label anchor (defaults to cx/cy; label top = ay + off). */
(function () {
  "use strict";

  const COLORS = { r: "#da1e28", m: "#0f62fe", y: "#f1c21b", v: "#42be65" };

  /* id, category, name (null = unlabeled on the map), label offset below anchor */
  const SERVICES = [
    ["sp", "r", "Spare Parts", 16], ["ew", "r", "Extended warranty", 17], ["sc", "r", "Suitcases", 18],
    ["pr", "r", "Premium repairs", 17], ["rc", "r", "Reconditioning", 17], ["eu", "r", "Exchange unit", 17],
    ["r3", "r", null], ["r19", "r", null], ["r5", "r", null], ["r7", "r", null],
    ["rf", "m", "Retrofit", 14.5], ["ug", "m", "Upgrade", 16], ["rp", "m", "Replacement", 14],
    ["m25", "m", null], ["m12", "m", null], ["m26", "m", null], ["m13", "m", null], ["m27", "m", null],
    ["m21", "m", null], ["m14", "m", null], ["m15", "m", null],
    ["pm", "y", "Preventive maintenance", 19], ["av", "y", "Availability service", 13], ["dw", "y", "Drives workshop", 16],
    ["pd", "y", "Predictive maintenance", 20], ["ab", "y", "ABB Ability™", 16],
    ["y6", "y", null], ["y8", "y", null], ["y33", "y", null], ["y30", "y", null], ["y34", "y", null], ["y32", "y", null],
    ["vIR", "v", "Increased Reliability", 16], ["vCE", "v", "Cost-effectiveness", 19],
  ];

  const D = 0.3; // dimmed opacity used across the Figma frames
  const LAYOUTS = {
    cluster: {
      sp: [460, 177, 20, 1, 1], ew: [536, 226, 20, 1, 1], sc: [410, 271, 20, 1, 1], pr: [539, 292, 20, 1, 1],
      rc: [469, 356, 20, 1, 1], eu: [624, 336, 20, 1, 1], r3: [539, 363, 20, 1], r19: [476, 278, 20, 1],
      r5: [630, 426, 20, 1], r7: [578, 458, 20, 1],
      rf: [1126.5, 413.5, 20, 1, 1], ug: [996, 428, 20, 1, 1], rp: [983, 266, 20, 1, 1],
      m25: [1075.5, 326.5, 20, 1], m12: [976, 388, 20, 1], m26: [1101.5, 362.5, 20, 1], m13: [1011, 342, 20, 1],
      m27: [1063.5, 397.5, 20, 1], m21: [1098.5, 286.5, 20, 1], m14: [960, 334, 20, 1], m15: [1048, 269, 20, 1],
      pm: [894, 776, 20, 1, 1], av: [952, 646, 20, 1, 1], dw: [795, 599, 20, 1, 1], pd: [683, 756, 20, 1, 1],
      ab: [640, 669, 20, 1, 1], y6: [733, 666, 20, 1], y8: [845, 666, 20, 1], y33: [884, 723, 20, 1],
      y30: [795, 699, 20, 1], y34: [819, 750, 20, 1], y32: [768, 746, 20, 1],
      vIR: [798, 430, 0, 0, 0], vCE: [773, 159, 0, 0, 0],
    },
    net1: {
      sp: [538, 340, 20, 1, 1], ew: [441, 616, 20, D, 0], sc: [403, 536, 20, D, 0], pr: [598, 522, 20, 1, 1],
      rc: [726, 560, 20, 1, 1], eu: [571, 616, 20, D, 0], r3: [501, 693, 20, D], r19: [469, 543, 20, D],
      r5: [623, 691, 20, D], r7: [571, 723, 20, D],
      rf: [898.5, 326.5, 20, 1, 1], ug: [876, 561, 20, 1, 1], rp: [976, 531, 20, 1, 1],
      m25: [1068.5, 591.5, 20, D], m12: [1024, 654, 20, D], m26: [1094.5, 627.5, 20, D], m13: [966, 623, 20, D],
      m27: [1083.5, 672.5, 20, D], m21: [1091.5, 551.5, 20, D], m14: [1153, 585, 20, D], m15: [1041, 534, 20, D],
      pm: [788, 708, 20, 1, 1], av: [585, 437, 20, 1, 1], dw: [1053, 198, 20, D, 0], pd: [1038, 407, 20, 1, 1],
      ab: [680, 347, 20, 1, 1], y6: [991, 265, 20, D], y8: [1053, 302, 20, D], y33: [833, 281, 20, D],
      y30: [1110, 310, 20, D], y34: [740, 289, 20, D], y32: [676, 281, 20, D],
      vIR: [798, 430, 20, 1, 1], vCE: [773, 159, 0, 0, 0],
    },
    net2: {
      sp: [571, 410, 20, 1, 1], ew: [1018, 166, 20, D, 0], sc: [426, 751, 20, D, 0], pr: [621, 737, 20, D, 0],
      rc: [928.5, 289.5, 39, 1, 1, 929, 294], eu: [1148, 166, 20, D, 0], r3: [1078, 243, 20, D], r19: [492, 758, 20, D],
      r5: [1200, 241, 20, D], r7: [1148, 273, 20, D],
      rf: [921.5, 541.5, 20, D, 0], ug: [899, 776, 20, D, 0], rp: [999, 746, 20, D, 0],
      m25: [458.5, 481.5, 20, D], m12: [414, 544, 20, D], m26: [484.5, 517.5, 20, D], m13: [356, 513, 20, D],
      m27: [473.5, 562.5, 20, D], m21: [1114.5, 766.5, 20, D], m14: [1176, 800, 20, D], m15: [1064, 749, 20, D],
      pm: [960.5, 383.5, 39, 1, 1, 961, 388], av: [608, 652, 20, D, 0], dw: [1076, 413, 20, D, 0], pd: [544, 290, 20, 1, 1],
      ab: [703, 562, 20, D, 0], y6: [1014, 480, 20, D], y8: [1076, 517, 20, D], y33: [821, 397, 20, D],
      y30: [1133, 525, 20, D], y34: [763, 429, 20, D], y32: [588, 546, 20, D],
      vIR: [821, 645, 20, 1, 1], vCE: [773, 159, 20, 1, 1],
    },
    cart: {
      sp: [1010, 465, 20, 1, 1], ew: [920, 380, 20, D, 0], sc: [426, 751, 0, 0, 0], pr: [1010, 568, 20, D, 0],
      rc: [833.5, 274.5, 39, 1, 1, 824, 283], eu: [917, 446, 20, D, 0], r3: [628, 336, 20, D], r19: [545, 444, 20, D],
      r5: [572, 214, 20, D], r7: [497, 305, 20, D],
      rf: [710.5, 274.5, 20, D, 0], ug: [848, 188, 20, D, 0], rp: [545, 735, 20, D, 0],
      m25: [495.5, 601.5, 20, D], m12: [940, 251, 20, D], m26: [945.5, 176.5, 20, D], m13: [1149, 434, 20, D],
      m27: [670.5, 421.5, 20, D], m21: [488.5, 183.5, 20, D], m14: [689, 596, 20, D], m15: [834, 686, 20, D],
      pm: [1009.5, 282.5, 39, 1, 1, 1010, 290], av: [854, 565, 20, D, 0], dw: [1031, 369, 20, D, 0], pd: [1103, 191, 20, 1, 1],
      ab: [1129, 255, 20, D, 0], y6: [517, 366, 20, D], y8: [940, 686, 20, D], y33: [664, 346, 20, D],
      y30: [1065, 666, 20, D], y34: [592, 602, 20, D], y32: [664, 191, 20, D],
      vIR: [821, 645, 0, 0, 0], vCE: [773, 159, 0, 0, 0],
    },
  };

  /* Variants derived from the base layouts (only a few nodes change). */
  function variant(base, patch) {
    const out = {};
    Object.keys(LAYOUTS[base]).forEach((k) => (out[k] = LAYOUTS[base][k].slice()));
    Object.keys(patch).forEach((k) => (out[k] = patch[k]));
    return out;
  }
  /* 178784: Reconditioning / Preventive back to normal size */
  LAYOUTS.net2s = variant("net2", { rc: [929, 294, 20, 1, 1], pm: [961, 388, 20, 1, 1] });
  /* 179568: big highlights + dimmed labels visible */
  const dimLabels = { ew: 1, pr: 1, eu: 1, dw: 1, ab: 1, rp: 1, ug: 1, rf: 1, av: 1 };
  LAYOUTS.cart2 = variant("cart", {});
  Object.keys(dimLabels).forEach((k) => (LAYOUTS.cart2[k][4] = D));
  /* 179375: small highlights + dimmed labels visible */
  LAYOUTS.cart2s = variant("cart2", { rc: [824, 283, 20, 1, 1], pm: [1010, 290, 20, 1, 1] });

  /* Links (value node -> service), with opacity. */
  const LINKS = {
    net1: ["ab", "sp", "av", "pr", "rc", "pm", "ug", "rp", "rf", "pd"].map((t) => ["vIR", t, 1]),
    net2: [
      ["vCE", "pd", 1], ["vCE", "ew", D], ["vCE", "r3", D], ["vCE", "m25", D], ["vCE", "sp", 1], ["vCE", "rc", 1], ["vCE", "pm", 1],
      ["vIR", "pd", 1], ["vIR", "rc", 1], ["vIR", "pm", 1], ["vIR", "sp", 1], ["vIR", "ab", D], ["vIR", "av", D],
      ["vIR", "pr", D], ["vIR", "ug", D], ["vIR", "rp", D], ["vIR", "rf", D],
    ],
  };
  LINKS.net2s = LINKS.net2;

  /* Radar chart (frame 180432). Centre, axis tips (Sustainability, Cost-effectiveness, Quality, Safety, Proactiveness). */
  const RADAR = {
    c: [777, 543],
    tips: [[777, 223], [1082, 444], [966, 802], [589, 802], [473, 444]],
    rings: [0.2, 0.4, 0.6, 0.8, 1],
    series: [
      { name: "Predictive Maintenance", color: "#198038", v: [1, 0.8, 0.8, 1, 1], join: "round" },
      { name: "Preventive Maintenance", color: "#f1c21b", v: [0.8, 0.8, 0.6, 0.8, 0.8], join: "round" },
      { name: "Reconditioning", color: "#0f62fe", v: [0.8, 0.8, 0.8, 0.8, 0.6], join: "round" },
      { name: "Spare Parts", color: "#da1e28", v: [0.4, 0.8, 0.8, 0.8, 0.2], join: "miter" },
    ],
    legend: [["Spare Parts", "#da1e28"], ["Reconditioning", "#0f62fe"], ["Preventive Maintenance", "#f1c21b"], ["Predictive Maintenance", "#198038"]],
    /* label anchors: [x, y, align] */
    labels: [[777.5, 188, "center"], [1082, 416, "left"], [960, 816, "left"], [593, 816, "right"], [473, 415, "right"]],
  };

  /* Tooltip content. on = matching customer values, off = shown at 50% opacity. dev = drive family under development. */
  const T = (title, sub, desc, on, off, drives) => ({ title, sub, desc, on, off, drives: drives || ["XYZ123", "XYZ456"] });
  const TIPS = {
    pm: T("Preventive Maintenance", "Planned", "Optimized equipment lifetime, minimized unplanned downtime",
      ["Reliability", "Fast & Easy", "Proactiveness"], ["Peace of Mind", "Cost-effective", "Sustainable"], ["XYZ123", "!XYZ456"]),
    rc: T("Reconditioning", "Recovery: Workshops", "Improved performance with replacement of key components of functionable drive",
      ["Reliability", "Safety", "Proactiveness", "Quality"], ["Peace of Mind", "Cost-effective"]),
    sp: T("Spare Parts", "Recovery: Spare Parts", "Genuine spare parts, trouble-free process operation (globally delivered)",
      ["Reliability", "Fast & Easy", "Availability"], ["Peace of Mind", "Cost-effective"]),
    sc: T("Suitcases", "Recovery: Spare Parts", "Optimal level of inventory of original spare parts, effective on-site visit",
      ["Reliability", "Fast & Easy", "Availability"], ["Peace of Mind"]),
    ew: T("Extended Warranty", "Recovery: Warranty", "Prolonged coverage beyond the standard warranty, with predictable costs",
      ["Peace of Mind", "Cost-effective"], ["Reliability", "Safety"]),
    pr: T("Premium Repairs", "Recovery: Workshops", "Priority repair with express turnaround and genuine replacement parts",
      ["Fast & Easy", "Quality"], ["Reliability", "Peace of Mind"]),
    eu: T("Exchange Unit", "Recovery: Spare Parts", "Fast swap of a faulty drive with a refurbished unit to minimize downtime",
      ["Fast & Easy", "Availability"], ["Cost-effective", "Sustainable"]),
    r3: T("On-site Repair", "Recovery: Field Service", "Certified engineers restore drive operation directly at the customer site",
      ["Fast & Easy", "Safety"], ["Reliability", "Peace of Mind"]),
    r19: T("Workshop Repair", "Recovery: Workshops", "Fault diagnosis and repair of drive modules in an ABB service workshop",
      ["Quality", "Cost-effective"], ["Sustainable", "Reliability"]),
    r5: T("Remote Assistance", "Recovery: Remote", "Expert troubleshooting support delivered remotely, around the clock",
      ["Fast & Easy", "Peace of Mind"], ["Cost-effective"]),
    r7: T("Emergency Response", "Recovery: Field Service", "Guaranteed response time for critical failures that stop production",
      ["Safety", "Peace of Mind"], ["Fast & Easy", "Reliability"]),
    rf: T("Retrofit", "Modernization: Retrofit", "Replaces the drive while reusing existing mechanics, cabling and cabinets",
      ["Sustainable", "Cost-effective"], ["Quality", "Reliability"]),
    ug: T("Upgrade", "Modernization: Upgrade", "Brings installed drives to the latest hardware and software revision",
      ["Quality", "Reliability"], ["Sustainable", "Safety"]),
    rp: T("Replacement", "Modernization: Replacement", "Planned replacement of obsolete drives with current-generation models",
      ["Reliability", "Quality"], ["Sustainable", "Peace of Mind"]),
    m25: T("Firmware Update", "Modernization: Upgrade", "Latest firmware for improved functionality, stability and compatibility",
      ["Quality", "Cost-effective"], ["Safety"]),
    m12: T("Control Board Upgrade", "Modernization: Upgrade", "New control electronics that extend the usable life of the drive",
      ["Reliability", "Sustainable"], ["Quality", "Cost-effective"]),
    m26: T("Energy Appraisal", "Modernization: Assessment", "Identifies energy saving potential across the installed drive base",
      ["Sustainable", "Cost-effective"], ["Proactiveness"]),
    m13: T("Life Cycle Assessment", "Modernization: Assessment", "Evaluates installed drives and recommends the right life cycle actions",
      ["Proactiveness", "Peace of Mind"], ["Sustainable", "Reliability"]),
    m27: T("Cybersecurity Update", "Modernization: Upgrade", "Security patches and hardening for connected drives and tools",
      ["Safety", "Peace of Mind"], ["Reliability"]),
    m21: T("Modernization Kit", "Modernization: Retrofit", "Pre-engineered kit to modernize legacy drives with minimal rework",
      ["Fast & Easy", "Sustainable"], ["Cost-effective", "Quality"]),
    m14: T("Installation and Commissioning", "Modernization: Replacement", "Professional installation, parameterization and start-up of new drives",
      ["Quality", "Safety"], ["Fast & Easy"]),
    m15: T("Engineering Services", "Modernization: Engineering", "Application engineering to adapt drives to new process requirements",
      ["Quality", "Proactiveness"], ["Reliability", "Cost-effective"]),
    av: T("Availability Service", "Planned", "Agreed availability targets backed by spare parts, support and response times",
      ["Reliability", "Peace of Mind"], ["Fast & Easy", "Cost-effective"]),
    dw: T("Drives Workshop", "Planned", "Scheduled overhaul of drive modules in a certified ABB workshop",
      ["Quality", "Reliability"], ["Sustainable", "Cost-effective"]),
    pd: T("Predictive Maintenance", "Predictive", "Condition data anticipates failures and schedules service before they occur",
      ["Reliability", "Proactiveness", "Cost-effective"], ["Peace of Mind", "Sustainable"], ["XYZ123", "!XYZ456"]),
    ab: T("ABB Ability™", "Predictive: Remote", "Remote condition monitoring of drives through ABB Ability™ digital services",
      ["Proactiveness", "Reliability"], ["Fast & Easy", "Peace of Mind"]),
    y6: T("Remote Condition Monitoring", "Predictive: Remote", "Continuous monitoring of key drive parameters with automatic alerts",
      ["Proactiveness", "Safety"], ["Reliability"]),
    y8: T("Drive Care Agreement", "Planned", "Annual service agreement combining maintenance, support and spare parts",
      ["Peace of Mind", "Reliability"], ["Cost-effective", "Fast & Easy"]),
    y33: T("Technical Support", "Planned", "Access to drive experts for configuration, troubleshooting and advice",
      ["Fast & Easy", "Peace of Mind"], ["Quality"]),
    y30: T("Training", "Planned", "Hands-on courses that help customer staff operate and maintain drives",
      ["Safety", "Quality"], ["Proactiveness"]),
    y34: T("Spare Part Kits", "Planned", "Pre-defined kits of wear parts matched to the maintenance schedule",
      ["Fast & Easy", "Cost-effective"], ["Reliability"]),
    y32: T("Annual Inspection", "Planned", "Yearly on-site check of drive condition, environment and settings",
      ["Safety", "Reliability"], ["Peace of Mind", "Proactiveness"]),
  };

  /* Tooltip placement tweaks so the designed frames match 1:1 (179207 places the card 10 px left of centre). */
  const TIP_TWEAK = { cart: { rc: [-10, 1] }, cart2: { rc: [-10, 1] } };

  window.PV_DATA = { COLORS, SERVICES, LAYOUTS, LINKS, RADAR, TIPS, TIP_TWEAK };
})();
