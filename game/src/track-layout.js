// Track layout: the Nusa Loop circuit as a closed Catmull-Rom spline, its
// sampled centreline, the bamboo shortcut chord, item crate rows, checkpoint
// gates and the start grid. Pure data + geometry helpers, no rendering here.

export const WORLD = { width: 2480, height: 1760 };
export const TRACK_HALF_WIDTH = 86;
export const TOTAL_LAPS = 3;

// Control points run clockwise from the start straight (bottom, heading east).
const CONTROL_POINTS = [
  [420, 1380], [920, 1430], [1420, 1360], [1860, 1460], [2130, 1210],
  [1960, 950], [2160, 650], [1920, 370], [1460, 500], [1160, 290],
  [810, 450], [510, 240], [300, 540], [560, 860], [350, 1120],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample the spline into evenly indexed centreline points with tangent/normal.
export function buildCentreline(samplesPerSpan = 64) {
  const pts = [];
  const n = CONTROL_POINTS.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n], p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n], p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < samplesPerSpan; s++) pts.push(catmullRom(p0, p1, p2, p3, s / samplesPerSpan));
  }
  return pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    let tx = nx - px, ty = ny - py;
    const len = Math.hypot(tx, ty) || 1; tx /= len; ty /= len;
    return { x, y, tx, ty, nx: -ty, ny: tx, angle: Math.atan2(ty, tx) };
  });
}

export const CENTRELINE = buildCentreline();
export const SAMPLE_COUNT = CENTRELINE.length;

// The bamboo shortcut: a dirt chord cutting the northern hairpin. Narrower
// and a touch slower than asphalt, but much shorter — found by trying.
export const SHORTCUT = { from: [1520, 512], via: [1280, 430], to: [1040, 428], halfWidth: 52 };

function distanceToSegment(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}

export function distanceToShortcut(x, y) {
  return Math.min(
    distanceToSegment(x, y, ...SHORTCUT.from, ...SHORTCUT.via),
    distanceToSegment(x, y, ...SHORTCUT.via, ...SHORTCUT.to),
  );
}

// Nearest centreline sample, searched in a window around a hint index so it
// stays cheap per kart per frame. Returns { index, distance, lateral }.
export function nearestOnTrack(x, y, hint = 0, window = 90) {
  let best = hint, bestD2 = Infinity;
  for (let k = -window; k <= window; k++) {
    const i = ((hint + k) % SAMPLE_COUNT + SAMPLE_COUNT) % SAMPLE_COUNT;
    const p = CENTRELINE[i];
    const d2 = (x - p.x) ** 2 + (y - p.y) ** 2;
    if (d2 < bestD2) { bestD2 = d2; best = i; }
  }
  const p = CENTRELINE[best];
  return { index: best, distance: Math.sqrt(bestD2), lateral: (x - p.x) * p.nx + (y - p.y) * p.ny };
}

// Surface under a point: 'asphalt' | 'shortcut' | 'offroad'. Offroad (sand,
// grass, shallows) drags hard, which is what makes the racing line matter.
export function surfaceAt(x, y, hint) {
  const near = nearestOnTrack(x, y, hint);
  if (near.distance <= TRACK_HALF_WIDTH) return { kind: 'asphalt', near };
  if (distanceToShortcut(x, y) <= SHORTCUT.halfWidth) return { kind: 'shortcut', near };
  return { kind: 'offroad', near };
}

// Eight checkpoint gates around the lap; a lap only counts after all gates,
// so cutting the infield never pays. Gate i sits at sample i * count / 8.
export const GATE_COUNT = 8;
// The start/finish line sits on the southern straight (heading east), a few
// percent into the spline, so the grid and gantry read cleanly.
export const START_OFFSET = Math.floor(0.038 * SAMPLE_COUNT);
export function gateSample(gate) {
  return (START_OFFSET + Math.floor((gate % GATE_COUNT) * SAMPLE_COUNT / GATE_COUNT)) % SAMPLE_COUNT;
}

// Item crate rows: three crates abreast at chosen points on the lap.
export const ITEM_ROWS = [0.16, 0.32, 0.52, 0.74, 0.90].map((frac) => {
  const p = CENTRELINE[Math.floor(frac * SAMPLE_COUNT)];
  return [-46, 0, 46].map((off) => ({ x: p.x + p.nx * off, y: p.y + p.ny * off }));
}).flat();

// Start grid: two columns behind the start line (sample 0), pole on the left.
export function gridSlot(slot) {
  const row = Math.floor(slot / 2), col = slot % 2;
  const idx = ((START_OFFSET - 13 - row * 15) % SAMPLE_COUNT + SAMPLE_COUNT) % SAMPLE_COUNT;
  const p = CENTRELINE[idx];
  const off = col === 0 ? -40 : 40;
  return { x: p.x + p.nx * off, y: p.y + p.ny * off, angle: p.angle, sample: idx };
}

export const START_LINE = CENTRELINE[START_OFFSET];
