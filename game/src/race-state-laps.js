// Race state: countdown, checkpoint gates, lap counting, live positions,
// finish order and timing. Progress is one number per kart (lap, gates and
// distance to the next gate folded in) so ranking is a single sort.
import { CENTRELINE, GATE_COUNT, TOTAL_LAPS, gateSample, gridSlot, surfaceAt } from './track-layout.js';
import { KART_ROSTER, makeKart } from './kart-physics-drift.js';
import { makeCrates } from './items-comeback.js';
import { ITEM_ROWS } from './track-layout.js';

export function makeRace(random = Math.random) {
  const karts = KART_ROSTER.map((_, i) => makeKart(i, gridSlot(i)));
  return {
    phase: 'menu',            // menu | countdown | racing | finished
    countdown: 3.6, time: 0, karts, player: karts[0],
    crates: makeCrates(ITEM_ROWS), projectiles: [], particles: [],
    banner: '', bannerTimer: 0, finishOrder: [], random,
  };
}

export function startCountdown(race) {
  race.phase = 'countdown';
  race.countdown = 3.6;
  race.time = 0;
  race.banner = '';
}

// Fold lap + gates + approach into one comparable progress score.
function progressScore(kart) {
  const gate = CENTRELINE[gateSample(kart.nextGate)];
  const toGate = Math.hypot(kart.x - gate.x, kart.y - gate.y);
  return kart.gatesPassed * 100000 - toGate + (kart.finished ? 1e9 - kart.finishTime * 1000 : 0);
}

// Per-frame bookkeeping: surfaces, gates, laps, positions, finish detection.
// Returns events (lap, final-lap, finish) for banners and sound.
export function updateRaceProgress(race, dt) {
  const events = [];
  for (const kart of race.karts) {
    const { kind, near } = surfaceAt(kart.x, kart.y, kart.sampleHint);
    kart.surfaceKind = kind;
    // Only accept sample jumps that are plausible, so the shortcut (a real
    // jump forward) works but a spin across the infield cannot teleport rank.
    const jump = ((near.index - kart.sampleHint) % CENTRELINE.length + CENTRELINE.length) % CENTRELINE.length;
    if (jump < 260 || jump > CENTRELINE.length - 260) kart.sampleHint = near.index;

    if (!kart.finished && (race.phase === 'racing' || race.phase === 'finished')) {
      const gate = CENTRELINE[gateSample(kart.nextGate)];
      if (Math.hypot(kart.x - gate.x, kart.y - gate.y) < 150) {
        kart.gatesPassed++;
        const crossedStart = kart.nextGate === 0;
        kart.nextGate = (kart.nextGate + 1) % GATE_COUNT;
        if (crossedStart) {
          kart.lap++;
          if (kart.lap === TOTAL_LAPS) events.push({ type: 'final-lap', kart });
          else if (kart.lap > TOTAL_LAPS) {
            kart.finished = true;
            kart.finishTime = race.time;
            race.finishOrder.push(kart);
            events.push({ type: 'finish', kart });
          } else events.push({ type: 'lap', kart, lap: kart.lap });
        }
      }
    }
    kart.progress = progressScore(kart);
  }
  const ranked = [...race.karts].sort((a, b) => b.progress - a.progress);
  ranked.forEach((kart, i) => { kart.position = i + 1; });
  race.ranked = ranked;
  if (race.player.finished && race.phase === 'racing') {
    // Let the field settle into a full order, then show results.
    race.phase = 'finished';
    for (const kart of ranked) if (!race.finishOrder.includes(kart)) race.finishOrder.push(kart);
  }
  return events;
}

export function formatRaceTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function ordinal(n) {
  return n + (['th', 'st', 'nd', 'rd'][((n % 100) > 10 && (n % 100) < 14) ? 0 : Math.min(n % 10, 4)] || 'th');
}
