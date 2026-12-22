// Main game loop: wires input, physics, AI, items, race state, rendering
// and procedural audio into Ketapel Karts. Menu → countdown → 3 laps against
// 7 AI rivals → results. Supports ?shot=cover|grid|item|finish staging for
// screenshots and ?auto=1 (AI drives the player kart) for playtesting.
import { makeRace, startCountdown, updateRaceProgress } from './race-state-laps.js';
import { applyHit, resolveKartBumps, stepKart, updateKetapelSling } from './kart-physics-drift.js';
import { aiControl, makeAiBrain } from './ai-rivals.js';
import { ITEMS, rollItem, updateCrates, updateProjectiles, useItem } from './items-comeback.js';
import { makeWorldCanvas, drawWorld } from './render-track-scenery.js';
import { drawKartsAndEffects, spawnParticles, updateParticles } from './render-karts-effects.js';
import { drawHud, hideOverlays, showResults } from './hud-menus.js';
import { makeInput } from './input-keyboard-mouse.js';
import { makeAudio } from './procedural-audio.js';
import { SHOT_STAGERS } from './screenshot-staging.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const autoDrive = params.get('auto') === '1';
const worldCanvas = makeWorldCanvas();
const audio = makeAudio();

let race = makeRace();
let brains = race.karts.slice(1).map((kart) => makeAiBrain(kart, Math.random));
let playerBrain = makeAiBrain(race.player, Math.random);
let camera = { x: race.player.x, y: race.player.y, zoom: 0.95 };
let paused = false;
let lastCountdownBeep = 99;
let resultsShown = false;

function resizeCanvas() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function resetRace() {
  race = makeRace();
  brains = race.karts.slice(1).map((kart) => makeAiBrain(kart, Math.random));
  playerBrain = makeAiBrain(race.player, Math.random);
  camera = { x: race.player.x, y: race.player.y, zoom: 0.95 };
  paused = false;
  resultsShown = false;
  lastCountdownBeep = 99;
}

function beginRace() {
  audio.unlock();
  resetRace();
  hideOverlays();
  startCountdown(race);
}

const input = makeInput(canvas, {
  onPause() {
    if (race.phase !== 'racing' && race.phase !== 'countdown') return;
    paused = !paused;
    document.getElementById('pause-overlay').hidden = !paused;
  },
  onRestart() { if (race.phase !== 'menu') beginRace(); },
  onConfirm() { if (race.phase === 'menu' || race.phase === 'finished') beginRace(); },
  onFirstGesture() { audio.unlock(); },
});
document.getElementById('start-button').addEventListener('click', beginRace);
document.getElementById('resume-button').addEventListener('click', () => {
  paused = false;
  document.getElementById('pause-overlay').hidden = true;
});
document.getElementById('restart-button').addEventListener('click', beginRace);
document.getElementById('again-button').addEventListener('click', beginRace);

function banner(text, seconds = 2.2) {
  race.banner = text;
  race.bannerTimer = seconds;
}

function fireItem(kart) {
  const spawned = useItem(kart, race.karts);
  if (!spawned) return;
  if (spawned.type === 'durian' || spawned.type === 'mango') race.projectiles.push(spawned);
  if (kart === race.player) {
    if (spawned.type === 'boost') { audio.boost(); banner('🌶 SAMBAL SURGE!', 1.4); }
    if (spawned.type === 'shield') banner('🫧 BAMBOO BUBBLE UP!', 1.4);
    if (spawned.type === 'mango') banner('🥭 MAGNET MANGO AWAY!', 1.4);
    if (spawned.type === 'durian') banner('🦔 DURIAN DROPPED!', 1.4);
  }
}

function handleEvents(events) {
  for (const event of events) {
    if (event.type === 'crate' && event.kart === race.player) audio.crate();
    if (event.type === 'hit') {
      const outcome = applyHit(event.kart);
      spawnParticles(race, event.kart.x, event.kart.y, 26, outcome === 'shielded' ? '#8ef1e2' : '#ffd166', 260, 0.7, 6);
      if (event.kart === race.player) {
        if (outcome === 'shielded') { audio.shieldPop(); banner('🫧 BUBBLE ATE THE HIT!', 1.8); }
        else { audio.hit(); banner('💫 SPUN OUT!', 1.8); }
      } else if (event.by === race.player && outcome === 'spun') {
        banner('🎯 DIRECT HIT!', 1.6);
        audio.hit();
      }
    }
    if (event.type === 'final-lap' && event.kart === race.player) { banner('🏁 FINAL LAP!', 2.6); audio.lap(true); }
    if (event.type === 'lap' && event.kart === race.player) { banner(`LAP ${event.lap} / 3`, 2); audio.lap(false); }
    if (event.type === 'finish' && event.kart === race.player) {
      banner('🏁 FINISH!', 3);
      audio.fanfare();
      spawnParticles(race, event.kart.x, event.kart.y, 90, '#ffd166', 380, 1.4, 7);
      spawnParticles(race, event.kart.x, event.kart.y, 60, '#e63946', 320, 1.2, 6);
    }
  }
}

function stepRace(dt) {
  const events = [];
  if (race.phase === 'countdown') {
    race.countdown -= dt;
    const beep = Math.ceil(race.countdown - 0.6);
    if (beep !== lastCountdownBeep && beep >= 0) { lastCountdownBeep = beep; audio.beep(beep === 0); }
    if (race.countdown <= 0) { race.phase = 'racing'; banner('GO! 🪃', 1.2); }
    updateRaceProgress(race, dt);
    return;
  }
  if (race.phase !== 'racing' && race.phase !== 'finished') return;
  if (race.phase === 'racing') race.time += dt;

  // Controls: player from keyboard/mouse (or AI under ?auto=1), rivals by brain.
  const controls = new Map();
  if (autoDrive) {
    const control = aiControl(playerBrain, race, dt);
    controls.set(race.player, control);
    if (control.useItem) fireItem(race.player);
  } else {
    const control = input.playerControl(race.player.angle);
    controls.set(race.player, control);
    if (control.useItem && race.phase === 'racing') fireItem(race.player);
  }
  for (const brain of brains) {
    const control = aiControl(brain, race, dt);
    controls.set(brain.kart, control);
    if (control.useItem && race.phase === 'racing') fireItem(brain.kart);
  }

  for (const kart of race.karts) {
    stepKart(kart, controls.get(kart), dt, kart.surfaceKind || 'asphalt');
    const sling = updateKetapelSling(kart, race.karts, dt);
    if (sling === 'sling-fired') {
      spawnParticles(race, kart.x, kart.y, 34, '#8ef1e2', 340, 0.8, 6);
      if (kart === race.player) { audio.sling(); banner('🪃 KETAPEL SLING!', 1.8); }
    }
    // Item roulette resolves into a position-weighted comeback item.
    if (kart.itemRoulette > 0) {
      kart.itemRoulette -= dt;
      if (kart.itemRoulette <= 0) {
        kart.item = rollItem(kart.position, race.karts.length, Math.random);
        if (kart === race.player) { audio.itemReady(); banner(`${ITEMS[kart.item].icon} ${ITEMS[kart.item].label}!`, 1.6); }
      }
    }
    // Drift smoke + charge sparks, boost trail, offroad dust.
    if (kart.drifting) {
      const backX = kart.x - Math.cos(kart.angle) * 24, backY = kart.y - Math.sin(kart.angle) * 24;
      spawnParticles(race, backX, backY, 2, 'rgba(240,240,240,0.9)', 70, 0.55, 8);
      if (kart.driftCharge > 0.55) spawnParticles(race, backX, backY, 2, '#ffd166', 160, 0.4, 5);
      else spawnParticles(race, backX, backY, 1, '#8ef1e2', 130, 0.35, 4);
    }
    if (kart.boosting) {
      spawnParticles(race, kart.x - Math.cos(kart.angle) * 34, kart.y - Math.sin(kart.angle) * 34, 2, '#ffb703', 90, 0.4, 7);
    }
    if (kart.surfaceKind === 'offroad' && (kart.speed || 0) > 90) {
      spawnParticles(race, kart.x, kart.y, 1, '#e9d8a6', 80, 0.5, 7);
    }
  }
  resolveKartBumps(race.karts);
  updateCrates(race.crates, race.karts, dt, events);
  race.projectiles = updateProjectiles(race.projectiles, race.karts, dt, events);
  events.push(...updateRaceProgress(race, dt));
  handleEvents(events);
  updateParticles(race, dt);
  if (race.bannerTimer > 0) race.bannerTimer -= dt;
  if (race.phase === 'finished' && !resultsShown) {
    // Results once the whole field is home (or after a grace period).
    race.resultsTimer = (race.resultsTimer || 0) + dt;
    if (race.karts.every((kart) => kart.finished) || race.resultsTimer > 18) {
      resultsShown = true;
      for (const kart of race.ranked) if (!race.finishOrder.includes(kart)) race.finishOrder.push(kart);
      showResults(race);
    }
  }
  audio.engine(Math.min(1, (race.player.speed || 0) / 620), race.player.drifting, race.phase === 'racing');
}

function updateCamera(dt) {
  const player = race.player;
  const lookX = player.x + Math.cos(player.angle) * Math.min(150, (player.speed || 0) * 0.34);
  const lookY = player.y + Math.sin(player.angle) * Math.min(150, (player.speed || 0) * 0.34);
  const blend = Math.min(1, dt * 4.2);
  camera.x += (lookX - camera.x) * blend;
  camera.y += (lookY - camera.y) * blend;
  const targetZoom = player.boosting ? 0.86 : 0.95;
  camera.zoom += (targetZoom - camera.zoom) * Math.min(1, dt * 2.4);
}

// Screenshot staging poses the real game and freezes the camera on it.
let stagedCamera = null;
if (shotName && SHOT_STAGERS[shotName]) {
  hideOverlays();
  stagedCamera = SHOT_STAGERS[shotName](race);
  camera = { ...stagedCamera };
  if (shotName !== 'finish') document.getElementById('results-overlay').hidden = true;
  // A few warm-up steps so particles/effects settle into the frame.
  for (let i = 0; i < 26; i++) {
    spawnParticles(race, race.player.x - 30, race.player.y + 10, 1, '#ffffff', 60, 0.8, 7);
    updateParticles(race, 1 / 60);
  }
}

let lastTimestamp = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!paused && !stagedCamera) {
    stepRace(dt);
    updateCamera(dt);
  }
  const viewW = canvas.width, viewH = canvas.height;
  const scale = viewW / 1280;
  const drawCamera = { x: camera.x, y: camera.y, zoom: camera.zoom * scale };
  drawWorld(ctx, worldCanvas, drawCamera, viewW, viewH);
  drawKartsAndEffects(ctx, race, drawCamera, viewW, viewH, now / 1000);
  ctx.save();
  ctx.scale(scale, scale);
  drawHud(ctx, race, 1280, 720, now / 1000);
  ctx.restore();
}
requestAnimationFrame(frame);

// Playtest hooks: headless checks drive the real race through these.
window.__ketapel = {
  get race() { return race; },
  beginRace,
  stepRace,
  version: 'ketapel-karts-1',
};
