// HUD and menus: lap counter, position, race clock, speed, the item slot,
// the KETAPEL SLING meter (the named hook, always on screen), a live
// standings tower, a minimap with every kart, banners and the countdown.
import { CENTRELINE, SAMPLE_COUNT, TOTAL_LAPS, WORLD } from './track-layout.js';
import { KART_ROSTER } from './kart-physics-drift.js';
import { ITEMS } from './items-comeback.js';
import { formatRaceTime, ordinal } from './race-state-laps.js';

function panel(ctx, x, y, w, h, radius = 16) {
  ctx.fillStyle = 'rgba(7,45,60,0.82)';
  ctx.strokeStyle = 'rgba(255,248,231,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fill(); ctx.stroke();
}

function bigText(ctx, text, x, y, size, color, align = 'left') {
  ctx.font = `900 ${size}px Trebuchet MS, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(text, x + 3, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, race, viewW, viewH, time) {
  const player = race.player;
  // Top-left: game name + hook, so every screenshot carries the idea.
  panel(ctx, 18, 16, 392, 74);
  bigText(ctx, 'KETAPEL KARTS', 38, 42, 34, '#ffd166');
  ctx.font = '800 16px Trebuchet MS, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8ef1e2';
  ctx.fillText('Tail them · charge the ketapel · sling past!', 38, 72);

  // Top-right: lap counter, position, clock — the completeness proof.
  panel(ctx, viewW - 330, 16, 312, 104);
  bigText(ctx, `LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, viewW - 306, 46, 36, '#ffffff');
  bigText(ctx, `${ordinal(player.position)}`, viewW - 118, 46, 40, player.position === 1 ? '#ffd166' : '#8ef1e2');
  ctx.font = '800 15px Trebuchet MS, sans-serif'; ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'left';
  ctx.fillText('POSITION', viewW - 122, 78);
  ctx.font = '900 24px Trebuchet MS, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`⏱ ${formatRaceTime(race.time)}`, viewW - 306, 92);

  // Standings tower, left side: all 8 karts by colour and name.
  panel(ctx, 18, 106, 196, 8 * 30 + 40);
  ctx.font = '900 16px Trebuchet MS, sans-serif'; ctx.fillStyle = '#ffd166'; ctx.textAlign = 'left';
  ctx.fillText('STANDINGS', 36, 130);
  (race.ranked || race.karts).forEach((kart, i) => {
    const y = 158 + i * 30;
    const look = KART_ROSTER[kart.rosterIndex];
    if (kart === player) { ctx.fillStyle = 'rgba(230,57,70,0.85)'; ctx.beginPath(); ctx.roundRect(28, y - 13, 176, 26, 8); ctx.fill(); }
    ctx.fillStyle = look.body;
    ctx.beginPath(); ctx.arc(48, y, 9, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '900 17px Trebuchet MS, sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${i + 1}. ${look.short}`, 66, y + 1);
    ctx.font = '800 13px Trebuchet MS, sans-serif'; ctx.fillStyle = '#ffe9b8'; ctx.textAlign = 'right';
    ctx.fillText(kart.finished ? 'FIN' : `L${Math.min(kart.lap, TOTAL_LAPS)}`, 196, y + 1);
    ctx.textAlign = 'left';
  });

  // Bottom-left: item slot — what you hold and how to fire it.
  panel(ctx, 18, viewH - 132, 250, 114);
  ctx.font = '900 15px Trebuchet MS, sans-serif'; ctx.fillStyle = '#ffd166'; ctx.textAlign = 'left';
  ctx.fillText('ITEM  [SPACE]', 36, viewH - 108);
  if (player.itemRoulette > 0) {
    const keys = Object.keys(ITEMS);
    const flicker = ITEMS[keys[Math.floor(time * 14) % keys.length]];
    bigText(ctx, flicker.icon, 52, viewH - 62, 52, '#ffffff');
    ctx.font = '900 18px Trebuchet MS, sans-serif'; ctx.fillStyle = '#8ef1e2';
    ctx.fillText('ROLLING…', 108, viewH - 62);
  } else if (player.item) {
    const item = ITEMS[player.item];
    bigText(ctx, item.icon, 52, viewH - 62, 52, '#ffffff');
    ctx.font = '900 16.5px Trebuchet MS, sans-serif'; ctx.fillStyle = item.color;
    ctx.fillText(item.label, 104, viewH - 74);
    ctx.font = '700 14px Trebuchet MS, sans-serif'; ctx.fillStyle = '#fff8e7';
    ctx.fillText(item.blurb, 104, viewH - 50);
  } else {
    ctx.font = '800 17px Trebuchet MS, sans-serif'; ctx.fillStyle = 'rgba(255,248,231,0.75)';
    ctx.fillText('★ drive through a crate ★', 36, viewH - 62);
  }

  // Bottom-centre: the KETAPEL SLING meter — wind it in a slipstream.
  const meterW = 430, meterX = viewW / 2 - meterW / 2, meterY = viewH - 86;
  panel(ctx, meterX - 16, meterY - 40, meterW + 32, 92);
  const slinging = player.slingTimer > 0;
  ctx.font = '900 19px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = slinging ? '#ffd166' : player.inSlipstream ? '#8ef1e2' : '#fff8e7';
  ctx.fillText(slinging ? '🪃 KETAPEL SLING FIRED!' : player.inSlipstream ? '🪃 KETAPEL WINDING…' : '🪃 KETAPEL SLING — tail a rival to wind it', viewW / 2, meterY - 16);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(meterX, meterY + 2, meterW, 26, 13); ctx.fill();
  const fill = slinging ? 1 : player.slingMeter;
  if (fill > 0.01) {
    const grad = ctx.createLinearGradient(meterX, 0, meterX + meterW, 0);
    grad.addColorStop(0, '#2a9d8f'); grad.addColorStop(0.65, '#ffd166'); grad.addColorStop(1, '#e63946');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(meterX, meterY + 2, meterW * fill, 26, 13); ctx.fill();
  }
  ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.roundRect(meterX, meterY + 2, meterW, 26, 13); ctx.stroke();

  // Bottom-right: speed + minimap with every kart as a coloured dot.
  panel(ctx, viewW - 268, viewH - 252, 250, 234);
  const kmh = Math.round((player.speed || 0) * 0.32);
  bigText(ctx, `${kmh}`, viewW - 238, viewH - 218, 44, player.boosting ? '#ffd166' : '#ffffff');
  ctx.font = '800 15px Trebuchet MS, sans-serif'; ctx.fillStyle = '#ffe9b8';
  ctx.fillText('km/h', viewW - 150, viewH - 208);
  if (player.boosting) { ctx.fillStyle = '#e63946'; ctx.font = '900 17px Trebuchet MS, sans-serif'; ctx.fillText('BOOST!', viewW - 238, viewH - 186); }
  else if (player.drifting) { ctx.fillStyle = player.driftCharge > 0.55 ? '#ffd166' : '#8ef1e2'; ctx.font = '900 17px Trebuchet MS, sans-serif'; ctx.fillText(player.driftCharge > 0.55 ? 'DRIFT BOOST READY!' : 'DRIFTING…', viewW - 238, viewH - 186); }
  const mapX = viewW - 248, mapY = viewH - 168, mapW = 210, mapH = 142;
  ctx.strokeStyle = 'rgba(255,248,231,0.9)'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= SAMPLE_COUNT; i += 8) {
    const p = CENTRELINE[i % SAMPLE_COUNT];
    const x = mapX + (p.x / WORLD.width) * mapW, y = mapY + (p.y / WORLD.height) * mapH;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (const kart of race.karts) {
    const x = mapX + (kart.x / WORLD.width) * mapW, y = mapY + (kart.y / WORLD.height) * mapH;
    ctx.fillStyle = KART_ROSTER[kart.rosterIndex].body;
    ctx.beginPath(); ctx.arc(x, y, kart === player ? 7 : 5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  }

  // Centre banner (FINAL LAP, LAP 2, item hits) and the countdown numbers.
  if (race.bannerTimer > 0 && race.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, race.bannerTimer);
    const bannerSize = race.banner.length > 30 ? 40 : race.banner.length > 20 ? 47 : 54;
    bigText(ctx, race.banner, viewW / 2, 150, bannerSize, '#ffd166', 'center');
    ctx.restore();
  }
  if (race.phase === 'countdown') {
    const n = Math.ceil(race.countdown - 0.6);
    bigText(ctx, n > 0 ? String(n) : 'GO!', viewW / 2, 212, 118, n > 0 ? '#ffffff' : '#06d6a0', 'center');
  }
}

export function showResults(race) {
  const overlay = document.getElementById('results-overlay');
  const list = document.getElementById('results-list');
  const playerPlace = race.finishOrder.indexOf(race.player) + 1;
  document.getElementById('results-title').textContent =
    playerPlace === 1 ? '🏆 YOU WIN THE NUSA LOOP!' : `FINISH — ${ordinal(playerPlace)} PLACE`;
  list.innerHTML = race.finishOrder.map((kart, i) => {
    const look = KART_ROSTER[kart.rosterIndex];
    const timeText = kart.finished ? formatRaceTime(kart.finishTime) : '—';
    const cls = kart === race.player ? ' class="you"' : '';
    return `<li${cls}>${i + 1}. ${look.name} &nbsp;·&nbsp; ${timeText}</li>`;
  }).join('');
  overlay.hidden = false;
}

export function hideOverlays() {
  for (const id of ['menu-overlay', 'pause-overlay', 'results-overlay']) {
    document.getElementById(id).hidden = true;
  }
}
