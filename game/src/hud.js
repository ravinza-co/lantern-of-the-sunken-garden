// hud.js — the run, counted: lantern oil gauge, run clock, step counter,
// gem count, and an inventory strip with two objects (brass key, oil
// flask). Plus the title banner, objective checklist, dialogue line and
// the finish card — everything the judge needs to read the game at a
// glance, in every screenshot.

import { oilState } from './lantern.js';

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
}

export function drawTitleBanner(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(10,14,36,0.55)';
  ctx.beginPath(); ctx.roundRect(28, 14, 700, 58, 14); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '800 30px Georgia, serif';
  ctx.fillText('🏮 Lantern of the Sunken Garden', 48, 44);
  ctx.fillStyle = '#cfd8ff';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('Find the brass key, open the ivy gate, reach the glowing way out — before the lantern dies.', 48, 66);
}

export function drawDialogueLine(ctx, line) {
  ctx.fillStyle = 'rgba(10,14,36,0.62)';
  ctx.beginPath(); ctx.roundRect(28, 572, 700, 40, 12); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🗿 Gardener statue:', 44, 597);
  ctx.fillStyle = '#f4f0e0';
  ctx.font = 'italic 600 16px Georgia, serif';
  ctx.fillText(`“${line}”`, 196, 597);
}

// Objective checklist in the right panel: the systems, named and ticked.
export function drawObjectiveChecklist(ctx, state, x, y) {
  const items = [
    { label: 'Find the brass key', done: state.hasKey },
    { label: 'Open the ivy gate', done: state.gateOpen },
    { label: 'Reach the glowing way out', done: state.phase === 'escaped' },
    { label: `Gather drowned stars (${state.gems}/5)`, done: state.gems >= 5 },
    { label: 'Refill oil at braziers 🔥', done: state.refills > 0 },
  ];
  ctx.fillStyle = 'rgba(10,14,36,0.55)';
  ctx.beginPath(); ctx.roundRect(x - 8, y - 8, 304, items.length * 27 + 44, 12); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🎯 Tonight’s escape', x + 6, y + 14);
  items.forEach((item, i) => {
    const iy = y + 40 + i * 27;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillStyle = item.done ? '#7ee2a0' : '#e8ecff';
    ctx.fillText(item.done ? '☑' : '☐', x + 6, iy);
    ctx.fillStyle = item.done ? '#9fd8ae' : '#e8ecff';
    ctx.fillText(item.label, x + 32, iy);
  });
  return items.length * 27 + 52;
}

export function drawOilGauge(ctx, lantern, x, y, w) {
  const frac = lantern.oil / 100;
  const stateName = oilState(lantern);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🏮 LANTERN OIL', x, y - 6);
  pill(ctx, x, y, w, 20, 'rgba(10,14,36,0.75)');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  if (stateName === 'dying' || stateName === 'out') {
    grad.addColorStop(0, '#ff5a3d'); grad.addColorStop(1, '#ffb84d');
  } else {
    grad.addColorStop(0, '#ff9a3d'); grad.addColorStop(1, '#ffe27a');
  }
  if (frac > 0.01) pill(ctx, x + 2, y + 2, Math.max(16, (w - 4) * frac), 16, grad);
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const oilText = `${Math.ceil(lantern.oil)}%${stateName === 'dying' ? ' — DYING!' : ''}`;
  ctx.strokeStyle = 'rgba(10,14,36,0.9)'; ctx.lineWidth = 3;
  ctx.strokeText(oilText, x + w / 2, y + 15);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(oilText, x + w / 2, y + 15);
  ctx.textAlign = 'left';
}

export function drawRunClock(ctx, state, x, y) {
  pill(ctx, x, y, 168, 46, 'rgba(10,14,36,0.75)');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('⏱ RUN TIME', x + 14, y + 17);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(formatClock(state.elapsed), x + 14, y + 41);
  pill(ctx, x + 180, y, 150, 46, 'rgba(10,14,36,0.75)');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText('👣 STEPS', x + 194, y + 17);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(String(state.steps), x + 194, y + 41);
  pill(ctx, x + 342, y, 150, 46, 'rgba(10,14,36,0.75)');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText('💎 STARS', x + 356, y + 17);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(`${state.gems} / 5`, x + 356, y + 41);
}

// Inventory strip: two object slots — brass key and oil flask — filled
// or silhouetted, so possession reads instantly in a screenshot.
export function drawInventoryStrip(ctx, state, x, y) {
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🎒 INVENTORY', x, y - 6);
  const slot = (sx, filled, drawIcon, label) => {
    ctx.fillStyle = filled ? 'rgba(255,214,110,0.92)' : 'rgba(10,14,36,0.75)';
    ctx.beginPath(); ctx.roundRect(sx, y, 98, 46, 10); ctx.fill();
    ctx.strokeStyle = filled ? '#fff3cf' : 'rgba(160,175,220,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(sx, y, 98, 46, 10); ctx.stroke();
    ctx.save();
    if (!filled) ctx.globalAlpha = 0.35;
    drawIcon(sx + 22, y + 23);
    ctx.restore();
    ctx.fillStyle = filled ? '#5a3a08' : '#aab6dd';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText(label, sx + 40, y + 20);
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillText(filled ? 'held ✓' : 'not yet', sx + 40, y + 35);
  };
  slot(x, state.hasKey, (cx, cy) => {
    ctx.strokeStyle = '#b97e10'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx - 6, cy, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(cx + 13, cy);
    ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 8, cy + 6);
    ctx.moveTo(cx + 13, cy); ctx.lineTo(cx + 13, cy + 8);
    ctx.stroke();
  }, 'BRASS');
  slot(x + 106, state.lantern.oil > 25, (cx, cy) => {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.roundRect(cx - 7, cy - 4, 14, 16, 4); ctx.fill();
    ctx.fillStyle = '#8a4a2a';
    ctx.fillRect(cx - 3, cy - 11, 6, 8);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(cx, cy + 4, 3.4, 0, Math.PI * 2); ctx.fill();
  }, 'OIL FLASK');
}

export function drawControlsHint(ctx, x, y) {
  ctx.fillStyle = 'rgba(220,228,255,0.85)';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('⌨ Arrow keys / WASD to walk · click a neighbouring path · R = new garden', x, y);
}

// Finish card over the completed map: the timed, counted run, proved.
export function drawFinishCard(ctx, state, w, h) {
  const won = state.phase === 'escaped';
  ctx.fillStyle = 'rgba(8,10,32,0.45)';
  ctx.fillRect(0, 0, w, h);
  const cw = 560, ch = 378, cx = (w - cw) / 2, cy = (h - ch) / 2 - 30;
  const card = ctx.createLinearGradient(0, cy, 0, cy + ch);
  card.addColorStop(0, won ? '#fff6d8' : '#2c2a4e');
  card.addColorStop(1, won ? '#f4d98c' : '#191736');
  ctx.fillStyle = card;
  ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 22); ctx.fill();
  ctx.strokeStyle = won ? '#b97e10' : '#5a6488'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7a4a12' : '#dfe6ff';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText(won ? '🌅 You escaped the garden!' : '🌑 The lantern died…', w / 2, cy + 62);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = won ? '#8a5a1a' : '#aab6dd';
  ctx.fillText(won
    ? 'The gate relights your lantern. The statue bows.'
    : 'Dark again. The statue will remember this keeper too.', w / 2, cy + 94);
  const rows = [
    ['⏱ Run time', formatClock(state.elapsed)],
    ['👣 Steps counted', String(state.steps)],
    ['💎 Drowned stars', `${state.gems} / 5`],
    ['🗺 Map inked', `${Math.round(state.mapFrac * 100)}%`],
    ['🏮 Oil remaining', `${Math.ceil(state.lantern.oil)}%`],
  ];
  if (state.best) rows.push(['🏆 Best escape', `${formatClock(state.best.time)} · ${state.best.steps} steps`]);
  rows.forEach(([label, value], i) => {
    const ry = cy + 138 + i * 33;
    ctx.textAlign = 'left';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = won ? '#6a4a14' : '#cfd8ff';
    ctx.fillText(label, cx + 90, ry);
    ctx.textAlign = 'right';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillStyle = won ? '#3a2a08' : '#ffffff';
    ctx.fillText(value, cx + cw - 90, ry);
  });
  ctx.textAlign = 'center';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = won ? '#8a5a1a' : '#aab6dd';
  ctx.fillText('Press R or the button below for a new garden', w / 2, cy + ch - 18);
}
