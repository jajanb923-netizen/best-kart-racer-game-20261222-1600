// Screenshot staging: ?shot=cover|grid|item|finish poses the real game —
// real karts, track, crates and HUD, no compositing — at the four moments
// that show a complete kart racer: mid-race pack, start grid, item/drift
// action, and the finish. Used by the maker to take screenshots/ renders.
import { CENTRELINE, SAMPLE_COUNT, START_LINE } from './track-layout.js';
import { updateRaceProgress } from './race-state-laps.js';
import { showResults } from './hud-menus.js';

function placeKart(kart, frac, lateral, speed) {
  const index = Math.floor(frac * SAMPLE_COUNT) % SAMPLE_COUNT;
  const p = CENTRELINE[index];
  kart.x = p.x + p.nx * lateral;
  kart.y = p.y + p.ny * lateral;
  kart.angle = p.angle;
  kart.vx = Math.cos(p.angle) * speed;
  kart.vy = Math.sin(p.angle) * speed;
  kart.speed = speed;
  kart.sampleHint = index;
  kart.steerVisual = 0;
}

function settle(race) {
  race.phase = 'racing';
  updateRaceProgress(race, 0);
  updateRaceProgress(race, 0);
}

// Cover: lap 2, the pack bunched through the eastern sweep, player tucked
// in a slipstream with the ketapel meter nearly wound, mango in hand,
// item crates ahead, volcano and palms behind the kerbs.
export function stageCoverShot(race) {
  // Variant 2 (maker's alternate cover candidate): the pack on the southern
  // straight with the grandstand behind. Default: the eastern sweep.
  const variant2 = new URLSearchParams(location.search).get('v') === '2';
  const spots = variant2 ? [
    [0.082, 4, 412], [0.099, -36, 418], [0.097, 40, 405], [0.116, -6, 422],
    [0.068, -44, 400], [0.065, 46, 394], [0.134, 22, 426], [0.052, -2, 388],
  ] : [
    [0.335, 6, 408], [0.352, -34, 415], [0.350, 38, 402], [0.368, -8, 420],
    [0.322, -42, 398], [0.318, 44, 392], [0.386, 20, 424], [0.304, 0, 386],
  ];
  race.karts.forEach((kart, i) => {
    placeKart(kart, spots[i][0], spots[i][1], spots[i][2]);
    kart.lap = 2; kart.gatesPassed = 8 + 2; kart.nextGate = 3;
  });
  const player = race.player;
  player.slingMeter = 0.78; player.inSlipstream = true;
  player.item = 'mango'; player.boosting = false;
  race.karts[3].boosting = true; race.karts[3].boostTimer = 1;
  race.karts[1].shieldTimer = 6;
  race.time = 31.42;
  race.banner = 'LAP 2 — KETAPEL WINDING!';
  race.bannerTimer = 2;
  settle(race);
  player.position = 3;
  race.ranked = [race.karts[6], race.karts[3], player, race.karts[1], race.karts[2], race.karts[4], race.karts[5], race.karts[7]];
  race.ranked.forEach((kart, i) => { kart.position = i + 1; });
  return variant2
    ? { x: player.x + 165, y: player.y - 24, zoom: 1.0 }
    : { x: player.x + 90, y: player.y - 30, zoom: 1.02 };
}

// Grid: all eight karts on the start grid under the gantry, countdown up.
export function stageGridShot(race) {
  race.karts.forEach((kart) => { kart.lap = 1; kart.speed = 0; kart.vx = 0; kart.vy = 0; });
  race.phase = 'countdown';
  race.countdown = 3.4;
  race.time = 0;
  updateRaceProgress(race, 0);
  const gridCentre = race.karts[3];
  return { x: gridCentre.x + 60, y: gridCentre.y - 46, zoom: 0.92 };
}

// Item action: player drifting the hairpin with gold sparks, mango already
// homing to the rival ahead, a durian waiting on the line, shield up rival.
export function stageItemShot(race) {
  const spots = [
    [0.545, -18, 372], [0.566, 24, 388], [0.530, 40, 360], [0.585, -30, 396],
    [0.512, -44, 348], [0.600, 8, 402], [0.496, 26, 340], [0.618, -14, 410],
  ];
  race.karts.forEach((kart, i) => {
    placeKart(kart, spots[i][0], spots[i][1], spots[i][2]);
    kart.lap = 3; kart.gatesPassed = 16 + 4; kart.nextGate = 5;
  });
  const player = race.player;
  player.drifting = true; player.driftCharge = 1.25; player.steerVisual = -0.9;
  player.angle -= 0.34;
  player.slingMeter = 0.42;
  player.item = 'sambal';
  race.karts[1].shieldTimer = 7;
  race.projectiles.push({
    type: 'mango', owner: player, target: race.karts[1], life: 6,
    x: player.x + 196, y: player.y - 96, vx: 430, vy: -120,
  });
  race.projectiles.push({ type: 'durian', owner: race.karts[3], life: 20, x: player.x + 118, y: player.y + 74 });
  race.time = 47.86;
  race.banner = 'FINAL LAP — DRIFT BOOST READY!';
  race.bannerTimer = 2;
  settle(race);
  race.ranked = [race.karts[7], race.karts[5], race.karts[3], race.karts[1], player, race.karts[2], race.karts[4], race.karts[6]];
  race.ranked.forEach((kart, i) => { kart.position = i + 1; });
  return { x: player.x + 70, y: player.y - 20, zoom: 1.04 };
}

// Finish: player crosses the checker first, results board up, pack behind.
export function stageFinishShot(race) {
  const spots = [
    [0.046, -8, 430], [0.014, 34, 404], [0.000, -40, 398], [0.986, 12, 392],
    [0.970, -28, 386], [0.954, 42, 380], [0.938, -6, 374], [0.922, 24, 368],
  ];
  race.karts.forEach((kart, i) => {
    placeKart(kart, spots[i][0], spots[i][1], spots[i][2]);
    kart.lap = 3; kart.gatesPassed = 24; kart.nextGate = 0;
  });
  const player = race.player;
  player.boosting = true; player.boostTimer = 1; player.slingTimer = 1;
  player.item = null;
  race.time = 58.64;
  race.banner = '';
  race.bannerTimer = 0;
  settle(race);
  player.finished = true; player.finishTime = 58.64; player.lap = 4;
  race.finishOrder = [player, race.karts[1], race.karts[2], race.karts[3], race.karts[4], race.karts[5], race.karts[6], race.karts[7]];
  race.finishOrder.forEach((kart, i) => {
    kart.position = i + 1;
    if (i > 0) { kart.finished = true; kart.finishTime = 58.64 + i * 1.43; }
  });
  race.ranked = [...race.finishOrder];
  race.phase = 'finished';
  showResults(race);
  return { x: START_LINE.x + 215, y: START_LINE.y - 66, zoom: 0.92 };
}

export const SHOT_STAGERS = {
  cover: stageCoverShot,
  grid: stageGridShot,
  item: stageItemShot,
  finish: stageFinishShot,
};
