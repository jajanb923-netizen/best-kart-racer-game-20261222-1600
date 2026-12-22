// Track and scenery rendering: the whole Nusa Loop island is pre-rendered
// once to an offscreen canvas — ocean, sand, grass, asphalt with clear
// teal-and-cream edges, the dirt bamboo shortcut, start gantry, grandstand,
// palms, warung houses, a volcano and banners — then blitted under a
// following camera each frame.
import { CENTRELINE, SAMPLE_COUNT, SHORTCUT, START_LINE, TRACK_HALF_WIDTH, WORLD } from './track-layout.js';

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function strokeCentreline(ctx, width, style, dash = null) {
  ctx.beginPath();
  CENTRELINE.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.closePath();
  ctx.lineWidth = width; ctx.strokeStyle = style;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function distanceToTrackCoarse(x, y) {
  let best = Infinity;
  for (let i = 0; i < SAMPLE_COUNT; i += 6) {
    const p = CENTRELINE[i];
    best = Math.min(best, Math.hypot(x - p.x, y - p.y));
  }
  return best;
}

function drawPalm(ctx, x, y, scale, random) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(10, 8, 30, 12, 0.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -26, 14, -44); ctx.stroke();
  ctx.strokeStyle = '#1d9e75'; ctx.lineWidth = 6;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + random() * 0.4;
    ctx.beginPath(); ctx.moveTo(14, -44);
    ctx.quadraticCurveTo(14 + Math.cos(a) * 30, -44 + Math.sin(a) * 16 - 12, 14 + Math.cos(a) * 46, -44 + Math.sin(a) * 26 + 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4423';
  ctx.beginPath(); ctx.arc(10, -40, 6, 0, 6.29); ctx.arc(19, -38, 6, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawHouse(ctx, x, y, angle, roof) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-34, -22, 76, 56);
  ctx.fillStyle = '#fff3d6'; ctx.fillRect(-38, -28, 76, 56);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(-46, -28); ctx.lineTo(0, -58); ctx.lineTo(46, -28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7f4f24'; ctx.fillRect(-9, 2, 18, 26);
  ctx.fillStyle = '#8ef1e2'; ctx.fillRect(-30, -12, 15, 15); ctx.fillRect(16, -12, 15, 15);
  ctx.restore();
}

function drawVolcano(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(16, 70, 190, 46, 0, 0, 6.29); ctx.fill();
  const grad = ctx.createLinearGradient(0, -190, 0, 90);
  grad.addColorStop(0, '#8d6e63'); grad.addColorStop(0.55, '#6d4c41'); grad.addColorStop(1, '#4e7a51');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(-200, 90); ctx.lineTo(-52, -178); ctx.lineTo(52, -178); ctx.lineTo(200, 90); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff6b35';
  ctx.beginPath(); ctx.ellipse(0, -178, 54, 17, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.ellipse(0, -180, 32, 10, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,107,53,0.85)'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -166); ctx.quadraticCurveTo(-40, -80, -70, 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(26, -166); ctx.quadraticCurveTo(44, -70, 84, 44); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, r] of [[-30, -222, 30], [8, -242, 38], [44, -220, 27]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawGrandstand(ctx, x, y, angle) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(-150, -52, 310, 118);
  for (let row = 0; row < 5; row++) {
    ctx.fillStyle = ['#e63946', '#ffb703', '#2a9d8f', '#4361ee', '#f72585'][row];
    ctx.fillRect(-150, -58 + row * 21, 300, 19);
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = `hsl(${(i * 47 + row * 91) % 360} 75% 72%)`;
      ctx.beginPath(); ctx.arc(-140 + i * 8.6, -49 + row * 21, 3.4, 0, 6.29); ctx.fill();
    }
  }
  ctx.fillStyle = '#073b4c'; ctx.fillRect(-158, -78, 316, 22);
  ctx.fillStyle = '#ffd166'; ctx.font = '900 17px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('★ KETAPEL KARTS ★ NUSA LOOP ★', 0, -62);
  ctx.restore();
}

export function makeWorldCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.width; canvas.height = WORLD.height;
  const ctx = canvas.getContext('2d');
  const random = seededRandom(20261222);

  // Ocean with depth bands and sparkle.
  const ocean = ctx.createLinearGradient(0, 0, WORLD.width, WORLD.height);
  ocean.addColorStop(0, '#0a7ea4'); ocean.addColorStop(0.5, '#06a8b8'); ocean.addColorStop(1, '#0b6e8c');
  ctx.fillStyle = ocean; ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 130; i++) {
    const x = random() * WORLD.width, y = random() * WORLD.height, w = 26 + random() * 60;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 7, x + w, y); ctx.stroke();
  }

  // Island: sand rim, then grass, following the circuit's ribbon.
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2 + 330, '#f4e1b6');
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2 + 300, '#ffeec4');
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2 + 238, '#58b368');
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2 + 205, '#6abe6f');
  // Mown-grass sheen along the ribbon beside the asphalt.
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2 + 150, 'rgba(255,255,255,0.10)');

  // Bamboo shortcut dirt chord, drawn under the asphalt joins.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(...SHORTCUT.from); ctx.lineTo(...SHORTCUT.via); ctx.lineTo(...SHORTCUT.to);
  ctx.lineWidth = SHORTCUT.halfWidth * 2 + 16; ctx.strokeStyle = '#e9d8a6'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(...SHORTCUT.from); ctx.lineTo(...SHORTCUT.via); ctx.lineTo(...SHORTCUT.to);
  ctx.lineWidth = SHORTCUT.halfWidth * 2; ctx.strokeStyle = '#c98f4e'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(...SHORTCUT.from); ctx.lineTo(...SHORTCUT.via); ctx.lineTo(...SHORTCUT.to);
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,243,214,0.75)'; ctx.setLineDash([26, 30]); ctx.stroke(); ctx.setLineDash([]);

  // Track edges: alternating teal / cream kerb segments, then asphalt.
  for (let i = 0; i < SAMPLE_COUNT; i += 10) {
    const a = CENTRELINE[i], b = CENTRELINE[(i + 10) % SAMPLE_COUNT];
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 26;
    ctx.strokeStyle = (i / 10) % 2 === 0 ? '#0e7c86' : '#fff3d6';
    ctx.stroke();
  }
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2, '#3d4451');
  strokeCentreline(ctx, TRACK_HALF_WIDTH * 2 - 26, '#454e5e');
  strokeCentreline(ctx, 8, 'rgba(255,248,231,0.85)', [44, 40]);
  // Direction chevrons so the racing direction reads at a glance.
  ctx.fillStyle = 'rgba(255,209,102,0.8)';
  for (let i = 40; i < SAMPLE_COUNT; i += 120) {
    const p = CENTRELINE[i];
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, -24); ctx.lineTo(-4, 0); ctx.lineTo(-14, 24); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Start/finish checker band across the full track width.
  ctx.save();
  ctx.translate(START_LINE.x + START_LINE.tx * 54, START_LINE.y + START_LINE.ty * 54);
  ctx.rotate(START_LINE.angle);
  const cell = 21.5;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#14181f' : '#ffffff';
    ctx.fillRect(-cell + r * cell, -TRACK_HALF_WIDTH + c * cell, cell, cell);
  }
  ctx.restore();
  // Start gantry with the game name, spanning the straight.
  ctx.save(); ctx.translate(START_LINE.x, START_LINE.y); ctx.rotate(START_LINE.angle);
  ctx.fillStyle = '#073b4c';
  ctx.fillRect(-16, -TRACK_HALF_WIDTH - 66, 32, 52); ctx.fillRect(-16, TRACK_HALF_WIDTH + 14, 32, 52);
  ctx.fillStyle = '#e63946'; ctx.fillRect(-22, -TRACK_HALF_WIDTH - 60, 44, TRACK_HALF_WIDTH * 2 + 120);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-22, -TRACK_HALF_WIDTH - 60, 44, 10); ctx.fillRect(-22, TRACK_HALF_WIDTH + 50, 44, 10);
  ctx.save(); ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#fff8e7'; ctx.font = '900 34px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('KETAPEL KARTS', 0, 12);
  ctx.restore(); ctx.restore();

  // Shortcut sign + bamboo thickets flanking the chord.
  ctx.save(); ctx.translate(1468, 378); ctx.rotate(-0.14); ctx.scale(0.82, 0.82);
  ctx.fillStyle = '#7f4f24'; ctx.fillRect(-6, 0, 12, 54);
  ctx.fillStyle = '#ffb703'; ctx.strokeStyle = '#7f4f24'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(-118, -52, 236, 56, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#432818'; ctx.font = '900 30px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SHORTCUT →', 0, -14);
  ctx.restore();
  for (let i = 0; i < 34; i++) {
    const t = random();
    const x = SHORTCUT.from[0] + (SHORTCUT.to[0] - SHORTCUT.from[0]) * t + (random() - 0.5) * 60;
    const y = SHORTCUT.from[1] + (SHORTCUT.to[1] - SHORTCUT.from[1]) * t + (random() < 0.5 ? -1 : 1) * (78 + random() * 52);
    ctx.strokeStyle = '#2f9e44'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + 26); ctx.lineTo(x + (random() - 0.5) * 14, y - 40 - random() * 26); ctx.stroke();
    ctx.strokeStyle = '#57cc6a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x + 24, y - 52); ctx.moveTo(x, y - 44); ctx.lineTo(x - 22, y - 64); ctx.stroke();
  }

  drawVolcano(ctx, 1240, 900);
  drawGrandstand(ctx, 730, 1606, 0.03);
  const roofs = ['#e63946', '#0e7c86', '#fb8500', '#8338ec', '#2a9d8f'];
  let houses = 0, palms = 0, guard = 0;
  while ((houses < 9 || palms < 70) && guard++ < 2600) {
    const x = 90 + random() * (WORLD.width - 180);
    const y = 90 + random() * (WORLD.height - 180);
    const d = distanceToTrackCoarse(x, y);
    if (d < TRACK_HALF_WIDTH + 74 || d > TRACK_HALF_WIDTH + 300) continue;
    if (Math.hypot(x - 1240, y - 900) < 300) continue;
    if (houses < 9 && random() < 0.16) { drawHouse(ctx, x, y, (random() - 0.5) * 0.9, roofs[houses % roofs.length]); houses++; }
    else if (palms < 70) { drawPalm(ctx, x, y, 0.8 + random() * 0.65, random); palms++; }
  }
  // Flowers and rocks sprinkled on the grass ribbon.
  for (let i = 0; i < 240; i++) {
    const x = random() * WORLD.width, y = random() * WORLD.height;
    const d = distanceToTrackCoarse(x, y);
    if (d < TRACK_HALF_WIDTH + 26 || d > TRACK_HALF_WIDTH + 150) continue;
    ctx.fillStyle = ['#ff8fab', '#ffd166', '#ffffff', '#c77dff'][i % 4];
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 6.29); ctx.fill();
  }
  return canvas;
}

// Blit the pre-rendered island under the camera; ocean colour fills any gap.
export function drawWorld(ctx, worldCanvas, camera, viewW, viewH) {
  ctx.fillStyle = '#0a7ea4';
  ctx.fillRect(0, 0, viewW, viewH);
  ctx.save();
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.drawImage(worldCanvas, 0, 0);
  ctx.restore();
}

export function worldToScreen(camera, viewW, viewH, x, y) {
  return [(x - camera.x) * camera.zoom + viewW / 2, (y - camera.y) * camera.zoom + viewH / 2];
}
