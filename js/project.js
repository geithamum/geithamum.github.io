// Interactive figures for the project page. Plain JavaScript, no libraries.
// All numbers come from Team 1's Reports 3 to 5 and the November 2026 model rerun.

const COLORS = {
  ink: "#ffffff", soft: "#aaaaaa", red: "#ba0319", gray: "#aaaaaa",
  dim: "#3a3a3a", line: "#2a2a2a", font: "Verdana, sans-serif",
};

/* ---------------- System diagram ---------------- */
const PARTS = {
  dugout: {
    title: "On-farm dugout",
    plain: "A pond on the farm that fills with snowmelt and spring runoff. It is the farm's stored backup water.",
    spec: "6,000 m³, deepened to 2.4 m after the 2026 rerun. 60% of the volume is a reserve that is never pumped.",
  },
  pump: {
    title: "Screened intake and pump",
    plain: "Draws water from the pond through a screen that keeps fish and debris out.",
    spec: "4.6 m³/h pump. Runs only when the controller allows it.",
  },
  meter: {
    title: "Flow meter",
    plain: "Records every litre taken, so the farm, regulators and neighbours can see exactly how much was used.",
    spec: "Withdrawal records shared with the water purveyor. Caps total use under the licence, which stops the saved water being spent on more land.",
  },
  tank: {
    title: "Covered tank",
    plain: "A small covered buffer between the pond and the field, so the pump does not have to run every time the trees need water.",
    spec: "50 m³. Refills when below 30% and stops at 40%, which cut overflow waste from about 500 m³ to under 5 m³ (Prototype 3).",
  },
  drip: {
    title: "Drip lines and soil sensors",
    plain: "Tubes that drip water right at each tree's roots, so little is lost to wind or evaporation. Sensors in the soil tell the system when the trees are actually thirsty.",
    spec: "90% application efficiency vs 67.5% for sprinklers. Three soil-moisture sensors per zone.",
  },
  controller: {
    title: "Controller",
    plain: "The brain. It only lets the pump run when the soil is dry, the pond is above its reserve, the water is clean enough, and the withdrawal is allowed.",
    spec: "Median of three sensors per zone. Hard stop at the reserve line, restart only at +0.10 m. Manual off always works; manual on below the line never does. 12/12 tests passed.",
  },
};

const info = document.getElementById("part-info");
document.querySelectorAll(".system .part").forEach((g) => {
  const show = () => {
    document.querySelectorAll(".system .part").forEach((p) => p.classList.remove("active"));
    g.classList.add("active");
    const p = PARTS[g.dataset.part];
    info.innerHTML = `<h3>${p.title}</h3><p style="margin:0 0 .5rem">${p.plain}</p>` +
      `<p style="margin:0;font-size:.9rem;color:${COLORS.soft}"><b style="color:${COLORS.ink}">Spec:</b> ${p.spec}</p>`;
  };
  g.addEventListener("click", show);
  g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); } });
});

/* ---------------- Weighted decision matrix ---------------- */
const CRITERIA = ["Water benefit", "Reliability", "Feasibility", "Sustainability", "Cost"];
const PRESETS = {
  base: [30, 25, 20, 15, 10],
  s1: [40, 25, 15, 15, 5],
  s2: [25, 20, 15, 15, 25],
};
// r1: "yes" supplies water in a shortage, "partly" only a little, "no" reduces demand only.
const CONCEPTS = [
  { name: "C. Smart drip irrigation", s: [4, 4, 5, 4, 4], r1: "no" },
  { name: "H. Mulching", s: [3, 4, 5, 5, 5], r1: "no" },
  { name: "K. Crop and irrigation planning", s: [4, 4, 4, 5, 4], r1: "no" },
  { name: "J. Leak detection", s: [4, 4, 4, 5, 3], r1: "no" },
  { name: "E. Monitoring dashboard", s: [3, 3, 5, 4, 5], r1: "no" },
  { name: "A+. Integrated system", s: [5, 3, 3, 3, 2], r1: "yes" },
  { name: "B. Rainwater capture", s: [3, 2, 4, 4, 3], r1: "partly" },
  { name: "D. Hydroponic module", s: [3, 3, 3, 3, 2], r1: "no" },
  { name: "A. Pond transfer alone", s: [4, 2, 3, 2, 2], r1: "yes" },
];

let weights = [...PRESETS.base];
let gate = false;

const wBox = document.getElementById("weights");
CRITERIA.forEach((c, i) => {
  const d = document.createElement("div");
  d.innerHTML = `<label for="w${i}">${c}: <output id="o${i}">${weights[i]}</output>%</label>` +
    `<input type="range" id="w${i}" min="0" max="50" step="5" value="${weights[i]}">`;
  wBox.appendChild(d);
  d.querySelector("input").addEventListener("input", (e) => {
    weights[i] = +e.target.value;
    document.querySelectorAll("[data-preset]").forEach((b) => b.classList.remove("on"));
    renderMatrix();
  });
});

function score(c) {
  const wsum = weights.reduce((a, b) => a + b, 0) || 1;
  return c.s.reduce((t, s, i) => t + s * weights[i], 0) / (5 * wsum) * 100;
}

const bars = document.getElementById("bars");
function renderMatrix() {
  weights.forEach((w, i) => {
    document.getElementById("w" + i).value = w;
    document.getElementById("o" + i).textContent = w;
  });
  const rows = CONCEPTS.map((c) => ({ ...c, total: score(c) })).sort((a, b) => b.total - a.total);
  let pick = null;
  if (gate) pick = rows.find((r) => r.r1 !== "no");
  bars.innerHTML = rows.map((r) => {
    const cls = gate ? (r.r1 === "no" ? "failed" : r === pick ? "selected" : "") : "";
    const note = gate && r.r1 === "partly" ? " (partly)" : "";
    return `<div class="bar-row ${cls}"><span class="bar-name">${r.name}${note}</span>` +
      `<div class="bar-track"><div class="bar-fill" style="width:${r.total}%"></div></div>` +
      `<span class="bar-val">${r.total.toFixed(0)}</span></div>`;
  }).join("");
}

document.querySelectorAll("[data-preset]").forEach((b) => {
  b.addEventListener("click", () => {
    weights = [...PRESETS[b.dataset.preset]];
    document.querySelectorAll("[data-preset]").forEach((x) => x.classList.toggle("on", x === b));
    renderMatrix();
  });
});
const r1 = document.getElementById("r1-toggle");
r1.addEventListener("click", () => {
  gate = !gate;
  r1.classList.toggle("on", gate);
  r1.setAttribute("aria-pressed", gate);
  r1.textContent = gate ? "R1 gate applied" : "Apply R1 gate";
  renderMatrix();
});
renderMatrix();

/* ---------------- Controller test grid ---------------- */
const grid = document.getElementById("test-grid");
const cap = document.getElementById("test-caption");
function renderTests(ver) {
  const passes = ver === 1 ? 6 : 12;
  grid.innerHTML = Array.from({ length: 12 }, (_, i) =>
    `<div class="${i < passes ? "pass" : "fail"}" aria-label="${i < passes ? "pass" : "fail"}">${i < passes ? "✓" : "✗"}</div>`).join("");
  cap.textContent = ver === 1
    ? "Version 1 passed 6 of 12 tests and pumped below the reserve about 36 hours a week."
    : "Version 2 passed all 12 tests, with 0 hours below the reserve.";
}
document.querySelectorAll("[data-ver]").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll("[data-ver]").forEach((x) => x.classList.toggle("on", x === b));
  renderTests(+b.dataset.ver);
}));
renderTests(1);

/* ---------------- Canvas helpers ---------------- */
function setup(id) {
  const c = document.getElementById(id);
  const w = c.width, h = c.height, r = window.devicePixelRatio || 1;
  c.style.width = "100%"; c.style.height = "auto";
  c.width = w * r; c.height = h * r;
  const ctx = c.getContext("2d");
  ctx.scale(r, r);
  ctx.font = "13px " + COLORS.font;
  return { ctx, w, h };
}

function hbars(id, rows, max, unit, left = 120) {
  const { ctx, w, h } = setup(id);
  const right = 20, top = 20, rowH = (h - top - 30) / rows.length;
  ctx.strokeStyle = COLORS.line; ctx.fillStyle = COLORS.soft; ctx.textAlign = "center";
  for (let v = 0; v <= max; v += max / 4) {
    const x = left + (w - left - right) * v / max;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, h - 28); ctx.stroke();
    ctx.fillText(v, x, h - 10);
  }
  rows.forEach((r, i) => {
    const y = top + i * rowH + rowH * 0.2, bh = rowH * 0.6;
    const scale = (v) => (w - left - right) * v / max;
    ctx.fillStyle = r.color;
    ctx.fillRect(left, y, Math.max(scale(r.hi), 3), bh);
    if (r.lo !== undefined && r.lo !== r.hi) { // show range as lighter tail
      ctx.fillStyle = "rgba(0,0,0,.45)";
      ctx.fillRect(left + scale(r.lo), y, scale(r.hi - r.lo), bh);
    }
    ctx.fillStyle = COLORS.ink; ctx.textAlign = "right";
    ctx.fillText(r.label, left - 10, y + bh / 2 + 4);
    ctx.textAlign = "left"; ctx.font = "bold 13px " + COLORS.font;
    const txt = r.lo !== undefined && r.lo !== r.hi ? `${r.lo}–${r.hi} ${unit}` : `${r.hi} ${unit}`;
    const tx = left + scale(r.hi) + 8;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(txt, Math.min(tx, w - ctx.measureText(txt).width - 4), y + bh / 2 + 4);
    ctx.font = "13px " + COLORS.font;
  });
}

hbars("demand-chart", [
  { label: "Sprinklers", hi: 90.4, color: COLORS.gray },
  { label: "Drip", hi: 67.8, color: COLORS.red },
], 120, "m³/day");

hbars("tank-chart", [
  { label: "30 m³, fill to 90%", lo: 498, hi: 584, color: COLORS.gray },
  { label: "50 m³, 30–40% band", lo: 0, hi: 5, color: COLORS.red },
], 800, "m³ wasted", 150);

/* ---------------- Rerun dot chart ---------------- */
(function rerun() {
  const orig = [30, 29, 29, 30, 29, 33, 32, 32, 34, 33];
  const deep = [36, 35, 36, 37, 36, 40, 39, 40, 42, 40];
  const { ctx, w, h } = setup("rerun-chart");
  const left = 50, right = 20, top = 20, bottom = 45;
  const ymin = 25, ymax = 45;
  const X = (i) => left + (w - left - right) * (i + 0.5) / 10;
  const Y = (v) => top + (h - top - bottom) * (1 - (v - ymin) / (ymax - ymin));
  ctx.strokeStyle = COLORS.line; ctx.fillStyle = COLORS.soft; ctx.textAlign = "right";
  for (let v = ymin; v <= ymax; v += 5) {
    ctx.beginPath(); ctx.moveTo(left, Y(v)); ctx.lineTo(w - right, Y(v)); ctx.stroke();
    ctx.fillText(v, left - 8, Y(v) + 4);
  }
  ctx.textAlign = "center";
  for (let i = 0; i < 10; i++) ctx.fillText(`Run ${i + 1}`, X(i), h - bottom + 20);
  ctx.save(); ctx.translate(14, (h - bottom + top) / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText("Days to first crop stress", 0, 0); ctx.restore();
  // target line
  ctx.strokeStyle = COLORS.ink; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(left, Y(30)); ctx.lineTo(w - right, Y(30)); ctx.stroke();
  ctx.setLineDash([]); ctx.fillStyle = COLORS.ink; ctx.textAlign = "left";
  ctx.font = "bold 12px " + COLORS.font;
  ctx.fillText("30-day target", left + 6, Y(30) - 6);
  const dot = (x, y, c, fail) => {
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = fail ? "#000" : c; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = c; ctx.stroke();
  };
  orig.forEach((v, i) => dot(X(i) - 9, Y(v), COLORS.gray, v < 30));
  deep.forEach((v, i) => dot(X(i) + 9, Y(v), COLORS.red, false));
  ctx.lineWidth = 1;
  // legend
  ctx.font = "12px " + COLORS.font;
  const lx = w - right - 330, ly = top + 4;
  dot(lx, ly, COLORS.gray); ctx.fillStyle = COLORS.ink; ctx.fillText("5,000 m³ (hollow = misses target)", lx + 12, ly + 4);
  dot(lx + 215, ly, COLORS.red); ctx.fillStyle = COLORS.ink; ctx.fillText("6,000 m³", lx + 227, ly + 4);
})();

/* ---------------- Gantt ---------------- */
(function gantt() {
  // [id, task, ES, duration, float]
  const T = [
    ["1.1.1", "Site survey and water balance", 0, 2, 0],
    ["1.1.2", "Detailed design and drawings", 2, 3, 6],
    ["1.2.1", "Engagement, agreed reserve level", 2, 6, 0],
    ["1.2.2", "Water licence and authorization", 8, 16, 0],
    ["1.2.3", "Funding application and approval", 5, 10, 6],
    ["1.3.1", "Procurement", 15, 4, 6],
    ["1.3.2", "Controller build and bench test", 5, 4, 18],
    ["1.3.3", "Dugout deepening and intake", 24, 1, 0],
    ["1.3.4", "Tank, pump, pipework, meter", 25, 2, 0],
    ["1.3.5", "Drip lines and soil sensors", 19, 1, 7],
    ["1.4.1", "Controller installation", 27, 1, 0],
    ["1.4.2", "Commissioning and field tests", 28, 2, 0],
    ["1.4.3", "Operator training and handover", 30, 1, 0],
  ];
  const pct = (v) => (v / 31 * 100) + "%";
  document.getElementById("gantt").innerHTML = T.map(([id, name, es, d, f]) =>
    `<div class="g-row"><span><b>${id}</b> ${name}</span><div class="g-track">` +
    `<div class="g-bar ${f === 0 ? "crit" : ""}" style="left:${pct(es)};width:${pct(d)}" title="${name}: weeks ${es}–${es + d}, float ${f}"></div>` +
    (f ? `<div class="g-float" style="left:${pct(es + d)};width:${pct(f)}"></div>` : "") +
    `</div></div>`).join("");
})();

/* ---------- C-Sketch round stepper ---------- */
(function () {
  const img = document.getElementById("sketch-img");
  if (!img) return;
  const ROUNDS = [
    ["Round 1: reliable water supply", "Pond, intake, pump, shut-off valve, storage tank and field."],
    ["Round 2: early drought warning", "Adds a controller, a source water-level sensor and a weather feed."],
    ["Round 3: conservation and allocation", "Adds drip lines along the crop rows."],
    ["Round 4: food during shortages", "Adds an optional hydroponics module."],
    ["Round 5: ecological and operational safeguards", "Adds a minimum source threshold, automatic pump stop, flow meter, leak detection and manual override."]
  ];
  const tag = document.getElementById("sketch-tag"), cap = document.getElementById("sketch-cap");
  const btns = document.querySelectorAll("[data-round]");
  ROUNDS.forEach((_, i) => { const p = new Image(); p.src = `images/csketch-${i + 1}.png`; });
  function show(n) {
    img.src = `images/csketch-${n}.png`;
    img.alt = `C-Sketch ${ROUNDS[n - 1][0]}. ${ROUNDS[n - 1][1]}`;
    tag.textContent = `ROUND ${n} / 5`;
    cap.innerHTML = `<b>${ROUNDS[n - 1][0]}.</b> ${ROUNDS[n - 1][1]} New features in blue.`;
    btns.forEach(b => b.classList.toggle("on", +b.dataset.round === n));
  }
  btns.forEach(b => b.addEventListener("click", () => show(+b.dataset.round)));
})();
