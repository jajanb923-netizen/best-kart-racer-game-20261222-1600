// AI rivals: each steers toward a look-ahead point on the centreline with a
// personal racing-line offset, brakes for sharp bends, drifts the hairpins,
// dodges durians, uses items, and rubber-bands gently so the pack stays a
// pack — comebacks stay possible, runaways stay rare.
import { CENTRELINE, SAMPLE_COUNT, SHORTCUT } from './track-layout.js';

function angleDelta(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function makeAiBrain(kart, random) {
  return {
    kart,
    lineOffset: (random() - 0.5) * 74,
    wanderPhase: random() * 6.28,
    aggression: 0.85 + random() * 0.3,
    itemDelay: 1 + random() * 3,
    takesShortcut: random() < 0.45,
  };
}

// Produce a control { throttle, steer, drift } for one AI kart this frame.
export function aiControl(brain, race, dt) {
  const kart = brain.kart;
  brain.wanderPhase += dt * 0.35;
  const speed = kart.speed || 0;
  const lookAhead = Math.floor(26 + speed * 0.11);
  const targetIndex = (kart.sampleHint + lookAhead) % SAMPLE_COUNT;
  const p = CENTRELINE[targetIndex];
  let tx = p.x + p.nx * (brain.lineOffset + Math.sin(brain.wanderPhase) * 18);
  let ty = p.y + p.ny * (brain.lineOffset + Math.sin(brain.wanderPhase) * 18);

  // Shortcut takers aim through the bamboo chord on the northern hairpin.
  const frac = kart.sampleHint / SAMPLE_COUNT;
  if (brain.takesShortcut && frac > 0.44 && frac < 0.56) {
    const via = frac < 0.50 ? SHORTCUT.via : SHORTCUT.to;
    tx = via[0]; ty = via[1];
  }

  // Swerve around a durian sitting on the line ahead.
  for (const hazard of race.projectiles) {
    if (hazard.type !== 'durian') continue;
    const dx = hazard.x - kart.x, dy = hazard.y - kart.y;
    const ahead = dx * Math.cos(kart.angle) + dy * Math.sin(kart.angle);
    if (ahead > 0 && ahead < 130 && Math.abs(dx * -Math.sin(kart.angle) + dy * Math.cos(kart.angle)) < 46) {
      tx += -Math.sin(kart.angle) * 90; ty += Math.cos(kart.angle) * 90;
    }
  }

  const desired = Math.atan2(ty - kart.y, tx - kart.x);
  const turn = angleDelta(kart.angle, desired);
  const steer = Math.max(-1, Math.min(1, turn * 2.4));

  // Brake by curvature ahead; drift the really sharp ones for the boost.
  const far = CENTRELINE[(kart.sampleHint + 95) % SAMPLE_COUNT];
  const curvature = Math.abs(angleDelta(p.angle, far.angle));
  let throttle = 1;
  if (curvature > 0.85 && speed > 330) throttle = 0.25;
  else if (curvature > 0.55 && speed > 385) throttle = 0.55;
  const drift = curvature > 0.62 && speed > 300 && Math.abs(steer) > 0.45;

  // Gentle rubber-banding around the player's progress keeps races honest.
  const gap = kart.progress - race.player.progress;
  kart.skill = Math.max(0.86, Math.min(1.06, (0.93 + brain.aggression * 0.07) - gap * 0.000012));

  // Use a held item after a human-ish delay.
  brain.itemDelay -= dt;
  const wantsItem = Boolean(kart.item) && brain.itemDelay <= 0;
  if (wantsItem) brain.itemDelay = 2.5 + Math.random() * 3.5;
  return { throttle, steer, drift, useItem: wantsItem };
}
