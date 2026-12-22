// Comeback items: crates on the racing line, a position-weighted roulette
// (trailing karts draw stronger tools), and the four original items —
// Sambal Surge boost, Bamboo Bubble shield, Durian Drop hazard and the
// Magnet Mango that homes to the kart ahead and spins it exactly once.

export const ITEMS = {
  sambal: { label: 'SAMBAL SURGE', icon: '🌶', color: '#e63946', blurb: 'fiery boost' },
  bubble: { label: 'BAMBOO BUBBLE', icon: '🫧', color: '#2a9d8f', blurb: 'shield, eats one hit' },
  durian: { label: 'DURIAN DROP', icon: '🦔', color: '#7fb069', blurb: 'spiky hazard behind you' },
  mango: { label: 'MAGNET MANGO', icon: '🥭', color: '#ffb703', blurb: 'homes to the kart ahead' },
};

// Leaders mostly draw defence; the back of the pack draws comebacks.
export function rollItem(position, fieldSize, random) {
  const backness = (position - 1) / Math.max(1, fieldSize - 1); // 0 leader, 1 last
  const table = [
    ['bubble', 0.42 - backness * 0.22],
    ['durian', 0.30 - backness * 0.08],
    ['sambal', 0.18 + backness * 0.22],
    ['mango', 0.10 + backness * 0.34],
  ];
  let roll = random();
  for (const [key, weight] of table) { roll -= weight; if (roll <= 0) return key; }
  return 'sambal';
}

export function makeCrates(rows) {
  return rows.map((p) => ({ x: p.x, y: p.y, taken: false, respawn: 0, bob: Math.random() * 6.28 }));
}

// Pickups: drive through a crate with empty hands to start the roulette.
export function updateCrates(crates, karts, dt, events) {
  for (const crate of crates) {
    if (crate.taken) {
      crate.respawn -= dt;
      if (crate.respawn <= 0) crate.taken = false;
      continue;
    }
    for (const kart of karts) {
      if (kart.item || kart.itemRoulette > 0 || kart.finished) continue;
      if (Math.hypot(kart.x - crate.x, kart.y - crate.y) < 40) {
        crate.taken = true; crate.respawn = 7;
        kart.itemRoulette = 0.85;
        events.push({ type: 'crate', kart });
        break;
      }
    }
  }
}

// Fire the held item. Returns a spawned projectile/hazard or null; instant
// items (boost, shield) apply directly to the kart.
export function useItem(kart, karts) {
  const key = kart.item;
  if (!key) return null;
  kart.item = null;
  if (key === 'sambal') { kart.boostTimer = Math.max(kart.boostTimer, 1.7); return { type: 'boost', kart }; }
  if (key === 'bubble') { kart.shieldTimer = 9; return { type: 'shield', kart }; }
  if (key === 'durian') {
    return {
      type: 'durian', owner: kart, life: 22,
      x: kart.x - Math.cos(kart.angle) * 44, y: kart.y - Math.sin(kart.angle) * 44,
    };
  }
  if (key === 'mango') {
    const ahead = karts.filter((k) => k !== kart && !k.finished && k.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0] || null;
    return {
      type: 'mango', owner: kart, target: ahead, life: 7,
      x: kart.x + Math.cos(kart.angle) * 40, y: kart.y + Math.sin(kart.angle) * 40,
      vx: Math.cos(kart.angle) * 460, vy: Math.sin(kart.angle) * 460,
    };
  }
  return null;
}

// Projectiles and hazards tick; hits are reported as events for the caller
// to apply (spin once / shield pop) with sound and particles.
export function updateProjectiles(projectiles, karts, dt, events) {
  for (const p of projectiles) {
    p.life -= dt;
    if (p.type === 'mango') {
      if (p.target && !p.target.finished) {
        const dx = p.target.x - p.x, dy = p.target.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        p.vx += (dx / d) * 1500 * dt; p.vy += (dy / d) * 1500 * dt;
        const sp = Math.hypot(p.vx, p.vy), cap = 560;
        if (sp > cap) { p.vx *= cap / sp; p.vy *= cap / sp; }
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      for (const kart of karts) {
        if (kart === p.owner || kart.finished) continue;
        if (Math.hypot(kart.x - p.x, kart.y - p.y) < 36) {
          events.push({ type: 'hit', kart, by: p.owner, item: 'mango' });
          p.life = 0; break;
        }
      }
    } else if (p.type === 'durian') {
      for (const kart of karts) {
        if (kart === p.owner || kart.finished || kart.spinTimer > 0) continue;
        if (Math.hypot(kart.x - p.x, kart.y - p.y) < 34) {
          events.push({ type: 'hit', kart, by: p.owner, item: 'durian' });
          p.life = 0; break;
        }
      }
    }
  }
  return projectiles.filter((p) => p.life > 0);
}
