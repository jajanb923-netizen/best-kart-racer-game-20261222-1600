// Kart and effects rendering: detailed top-down karts distinct by colour
// (body, trim, helmet, race number, driver), drift smoke and sparks, boost
// flames, ketapel slipstream ribbons, shield bubbles, item crates that read
// before you reach them, durians and the homing Magnet Mango.
import { KART_ROSTER } from './kart-physics-drift.js';
import { worldToScreen } from './render-track-scenery.js';

export function spawnParticles(race, x, y, count, color, speed, life, size) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28, v = speed * (0.35 + Math.random() * 0.85);
    race.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: life * (0.6 + Math.random() * 0.7), maxLife: life, color, size: size * (0.6 + Math.random() * 0.8),
    });
  }
}

export function updateParticles(race, dt) {
  for (const p of race.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.exp(-2.4 * dt); p.vy *= Math.exp(-2.4 * dt);
  }
  race.particles = race.particles.filter((p) => p.life > 0);
}

function drawKartBody(ctx, kart, time) {
  const look = KART_ROSTER[kart.rosterIndex];
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.rotate(kart.angle + (kart.spinTimer > 0 ? kart.spinAngle : 0));
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(4, 9, 34, 22, 0, 0, 6.29); ctx.fill();
  // Boost flames read instantly: orange core, gold tip, flickering.
  if (kart.boosting) {
    const flicker = 30 + Math.sin(time * 42 + kart.rosterIndex * 2) * 11;
    for (const side of [-11, 11]) {
      const grad = ctx.createLinearGradient(-26, side, -26 - flicker - 22, side);
      grad.addColorStop(0, '#fff3d6'); grad.addColorStop(0.35, '#ffb703'); grad.addColorStop(1, 'rgba(230,57,70,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-24, side - 7); ctx.lineTo(-30 - flicker, side); ctx.lineTo(-24, side + 7);
      ctx.closePath(); ctx.fill();
    }
  }
  // Wheels (front pair steers).
  ctx.fillStyle = '#14181f';
  for (const [wx, wy, front] of [[19, -21, 1], [19, 21, 1], [-19, -22, 0], [-19, 22, 0]]) {
    ctx.save(); ctx.translate(wx, wy); if (front) ctx.rotate(kart.steerVisual * 0.42);
    ctx.beginPath(); ctx.roundRect(-10, -6, 20, 12, 5); ctx.fill();
    ctx.fillStyle = '#9aa5b1'; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#14181f'; ctx.restore();
  }
  // Chassis + nose cone + side pods, in the kart's own colours.
  ctx.fillStyle = look.body;
  ctx.beginPath(); ctx.roundRect(-27, -18, 54, 36, 13); ctx.fill();
  ctx.beginPath(); ctx.moveTo(24, -13); ctx.lineTo(42, 0); ctx.lineTo(24, 13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = look.trim;
  ctx.beginPath(); ctx.roundRect(-24, -21, 30, 8, 4); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-24, 13, 30, 8, 4); ctx.fill();
  ctx.fillRect(8, -4, 26, 8);
  // Rear wing.
  ctx.fillStyle = look.trim;
  ctx.beginPath(); ctx.roundRect(-34, -24, 10, 48, 4); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-30, -24, 3, 48);
  // Seat, driver suit and helmet with visor stripe.
  ctx.fillStyle = '#23272f';
  ctx.beginPath(); ctx.roundRect(-16, -13, 26, 26, 8); ctx.fill();
  ctx.fillStyle = look.body;
  ctx.beginPath(); ctx.arc(-4, 0, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = look.helmet;
  ctx.beginPath(); ctx.arc(1, 0, 10.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = look.body; ctx.fillRect(-9, -3, 20, 6);
  ctx.fillStyle = '#14181f';
  ctx.beginPath(); ctx.arc(7, 0, 6.4, -1.05, 1.05); ctx.lineTo(7, 0); ctx.fill();
  // Steering wheel.
  ctx.strokeStyle = '#14181f'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(13, 0, 7, 0, 6.29); ctx.stroke();
  // Race number roundel.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(27, 0, 8.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#14181f'; ctx.font = '900 12px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.rosterIndex + 1), 27, 0.5);
  ctx.restore();

  // Shield bubble + name tag stay unrotated so they always read.
  if (kart.shieldTimer > 0) {
    ctx.save(); ctx.translate(kart.x, kart.y);
    ctx.fillStyle = 'rgba(87,204,106,0.20)';
    ctx.strokeStyle = 'rgba(140,241,226,0.95)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, 0, 44 + Math.sin(time * 6) * 2.4, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 44, -2.4, -1.5); ctx.stroke();
    ctx.restore();
  }
}

function drawNameTag(ctx, kart, isPlayer) {
  const look = KART_ROSTER[kart.rosterIndex];
  ctx.save(); ctx.translate(kart.x, kart.y - 52);
  ctx.font = '900 15px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  const label = isPlayer ? '▼ YOU' : look.short;
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = isPlayer ? '#e63946' : 'rgba(7,59,76,0.82)';
  ctx.beginPath(); ctx.roundRect(-w / 2, -13, w, 24, 12); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 0.5);
  ctx.restore();
}

// Glowing item crates: rainbow cube, bouncing, with a star — unmistakable.
export function drawCrates(ctx, race, time) {
  for (const crate of race.crates) {
    if (crate.taken) continue;
    const bob = Math.sin(time * 3.2 + crate.bob) * 5;
    ctx.save(); ctx.translate(crate.x, crate.y + bob); ctx.rotate(Math.sin(time * 2 + crate.bob) * 0.16);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 24 - bob, 24, 9, 0, 0, 6.29); ctx.fill();
    const hue = (time * 90 + crate.bob * 60) % 360;
    ctx.fillStyle = `hsl(${hue} 92% 60%)`;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-21, -21, 42, 42, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '900 30px Trebuchet MS, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 2);
    ctx.restore();
  }
}

export function drawProjectiles(ctx, race, time) {
  for (const p of race.projectiles) {
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.type === 'durian') {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(3, 8, 20, 8, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#7fb069';
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#4c7a3f'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.28;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
        ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.stroke();
      }
      ctx.fillStyle = '#e9f5ec'; ctx.font = '900 13px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, 0.5);
    } else if (p.type === 'mango') {
      const wobble = Math.sin(time * 18) * 0.3;
      ctx.rotate(Math.atan2(p.vy, p.vx) + wobble);
      ctx.fillStyle = 'rgba(255,183,3,0.35)';
      ctx.beginPath(); ctx.ellipse(-26, 0, 30, 12, 0, 0, 6.29); ctx.fill();
      const grad = ctx.createRadialGradient(-4, -5, 3, 0, 0, 20);
      grad.addColorStop(0, '#ffe29a'); grad.addColorStop(0.6, '#ffb703'); grad.addColorStop(1, '#fb8500');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 15, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#2f9e44';
      ctx.beginPath(); ctx.ellipse(12, -13, 10, 5, -0.6, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 25 + Math.sin(time * 10) * 3, 0, 6.29); ctx.stroke();
    }
    ctx.restore();
  }
}

// Slipstream ribbons from the rival ahead into the player's kart: the
// ketapel winding up, visible in the world and mirrored in the HUD meter.
export function drawSlipstream(ctx, race, time) {
  const player = race.player;
  if (!player.inSlipstream) return;
  const fx = Math.cos(player.angle), fy = Math.sin(player.angle);
  ctx.save();
  ctx.strokeStyle = 'rgba(142,241,226,0.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.setLineDash([16, 14]); ctx.lineDashOffset = -time * 320;
  for (const side of [-26, 0, 26]) {
    ctx.beginPath();
    ctx.moveTo(player.x + fx * 150 - fy * side, player.y + fy * 150 + fx * side);
    ctx.quadraticCurveTo(
      player.x + fx * 80 - fy * side * 0.5, player.y + fy * 80 + fx * side * 0.5,
      player.x + fx * 26, player.y + fy * 26,
    );
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawKartsAndEffects(ctx, race, camera, viewW, viewH, time) {
  ctx.save();
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawCrates(ctx, race, time);
  drawProjectiles(ctx, race, time);
  drawSlipstream(ctx, race, time);
  for (const p of race.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.85;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) drawKartBody(ctx, kart, time);
  for (const kart of sorted) drawNameTag(ctx, kart, kart === race.player);
  ctx.restore();
}

export { worldToScreen };
