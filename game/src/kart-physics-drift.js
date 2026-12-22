// Kart physics: velocity split into forward/lateral parts so grip, drift
// with intent, drift-charge boost, offroad drag, spin-outs and the ketapel
// slipstream sling all read clearly. One step function drives every kart.

export const KART_ROSTER = [
  { name: 'YOU · BIMA', short: 'BIMA', body: '#e63946', trim: '#ffd166', helmet: '#fff3d6' },
  { name: 'SARI', short: 'SARI', body: '#2a9d8f', trim: '#e9f5ec', helmet: '#ffd166' },
  { name: 'RAKA', short: 'RAKA', body: '#4361ee', trim: '#b8f1ff', helmet: '#ffffff' },
  { name: 'DEWI', short: 'DEWI', body: '#f72585', trim: '#ffe5f1', helmet: '#4361ee' },
  { name: 'JOKO', short: 'JOKO', body: '#ffb703', trim: '#7f4f24', helmet: '#e63946' },
  { name: 'LALA', short: 'LALA', body: '#8338ec', trim: '#e0aaff', helmet: '#8ef1e2' },
  { name: 'BIMO', short: 'BIMO', body: '#06d6a0', trim: '#073b4c', helmet: '#f72585' },
  { name: 'NINA', short: 'NINA', body: '#fb8500', trim: '#fff3d6', helmet: '#073b4c' },
];

export function makeKart(rosterIndex, slot) {
  return {
    rosterIndex, slot,
    x: slot.x, y: slot.y, angle: slot.angle, vx: 0, vy: 0,
    sampleHint: slot.sample, surface: 'asphalt',
    lap: 1, nextGate: 1, gatesPassed: 0, finished: false, finishTime: 0,
    position: rosterIndex + 1, progress: 0,
    drifting: false, driftCharge: 0, driftSide: 0,
    boostTimer: 0, spinTimer: 0, spinAngle: 0, shieldTimer: 0,
    item: null, itemRoulette: 0, slingMeter: 0, slingTimer: 0, inSlipstream: false,
    steerVisual: 0, wheelSpin: 0, skill: 0.9 + rosterIndex * 0.016,
  };
}

const BASE_TOP_SPEED = 430;      // px/s on asphalt
const BOOST_TOP_SPEED = 620;
const ACCEL = 360;
const REVERSE_TOP = 130;

// Advance one kart. control = { throttle:-1..1, steer:-1..1, drift:boolean }.
export function stepKart(kart, control, dt, surfaceKind) {
  kart.surface = surfaceKind;
  if (kart.spinTimer > 0) {
    kart.spinTimer -= dt;
    kart.spinAngle += dt * 11;               // exactly one readable spin-out
    kart.vx *= Math.pow(0.12, dt); kart.vy *= Math.pow(0.12, dt);
    kart.x += kart.vx * dt; kart.y += kart.vy * dt;
    return;
  }
  kart.spinAngle = 0;
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  let forward = kart.vx * fx + kart.vy * fy;
  let lateral = kart.vx * -fy + kart.vy * fx;
  const speed = Math.hypot(kart.vx, kart.vy);

  // Steering: sharper while drifting, gentle at a standstill.
  const steerAuthority = Math.min(1, Math.abs(forward) / 140) * (kart.drifting ? 1.55 : 1);
  kart.angle += control.steer * 2.55 * steerAuthority * dt * (forward < 0 ? -1 : 1);
  kart.steerVisual += (control.steer - kart.steerVisual) * Math.min(1, dt * 10);

  // Drift: hold drift + steer at speed to slide; charge banks a boost that
  // fires on release — blue sparks, then gold, so the boost reads.
  const wantsDrift = control.drift && Math.abs(control.steer) > 0.25 && forward > 210;
  if (wantsDrift) {
    if (!kart.drifting) { kart.drifting = true; kart.driftSide = Math.sign(control.steer); kart.driftCharge = 0; }
    kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);
  } else if (kart.drifting) {
    kart.drifting = false;
    if (kart.driftCharge > 0.55) kart.boostTimer = Math.max(kart.boostTimer, 0.55 + kart.driftCharge * 0.55);
    kart.driftCharge = 0;
  }

  const boosting = kart.boostTimer > 0 || kart.slingTimer > 0;
  if (kart.boostTimer > 0) kart.boostTimer -= dt;
  if (kart.slingTimer > 0) kart.slingTimer -= dt;
  if (kart.shieldTimer > 0) kart.shieldTimer -= dt;

  let top = boosting ? BOOST_TOP_SPEED : BASE_TOP_SPEED * kart.skill;
  if (surfaceKind === 'offroad') top = Math.min(top, 175);
  if (surfaceKind === 'shortcut') top = Math.min(top, 385);

  if (control.throttle > 0) forward += ACCEL * control.throttle * dt * (boosting ? 1.5 : 1);
  else if (control.throttle < 0) forward += (forward > 20 ? -560 : -240) * dt;
  forward -= forward * (surfaceKind === 'offroad' ? 1.15 : 0.32) * dt;   // drag
  forward = Math.max(-REVERSE_TOP, Math.min(top, forward));

  // Grip: lateral velocity bleeds off fast normally, slowly in a drift.
  const grip = kart.drifting ? 2.1 : 9.5;
  lateral *= Math.exp(-grip * dt);

  const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
  kart.vx = nfx * forward + -nfy * lateral;
  kart.vy = nfy * forward + nfx * lateral;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.wheelSpin += speed * dt * 0.09;
  kart.speed = Math.hypot(kart.vx, kart.vy);
  kart.boosting = boosting;
}

// A hit spins a kart exactly once — unless a bamboo bubble shield eats it.
export function applyHit(kart) {
  if (kart.shieldTimer > 0) { kart.shieldTimer = 0; return 'shielded'; }
  if (kart.spinTimer > 0 || kart.finished) return 'ignored';
  kart.spinTimer = 1.15;
  kart.boostTimer = 0; kart.slingTimer = 0; kart.drifting = false; kart.driftCharge = 0;
  return 'spun';
}

// Ketapel slipstream: tail a rival closely and the meter winds up; full
// meter slings you past with a burst. The named hook, in the HUD.
export function updateKetapelSling(kart, rivals, dt) {
  kart.inSlipstream = false;
  if (kart.spinTimer > 0 || kart.finished) return null;
  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  for (const rival of rivals) {
    if (rival === kart) continue;
    const dx = rival.x - kart.x, dy = rival.y - kart.y;
    const ahead = dx * fx + dy * fy;
    const side = Math.abs(dx * -fy + dy * fx);
    if (ahead > 46 && ahead < 185 && side < 44 && (kart.speed || 0) > 200) {
      kart.inSlipstream = true;
      kart.slingMeter = Math.min(1, kart.slingMeter + dt / 1.5);
      if (kart.slingMeter >= 1) {
        kart.slingMeter = 0;
        kart.slingTimer = 1.5;
        return 'sling-fired';
      }
      return null;
    }
  }
  kart.slingMeter = Math.max(0, kart.slingMeter - dt * 0.22);
  return null;
}

// Soft kart-vs-kart bumps: push apart, trade a little speed, never a spin.
export function resolveKartBumps(karts) {
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 0.01 && d2 < 46 * 46) {
        const d = Math.sqrt(d2), push = (46 - d) / 2;
        const ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (rel < 0) {
          a.vx += ux * rel * 0.42; a.vy += uy * rel * 0.42;
          b.vx -= ux * rel * 0.42; b.vy -= uy * rel * 0.42;
        }
      }
    }
  }
}
