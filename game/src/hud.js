// HUD: title banner, objective checklist, the statue's dialogue card,
// oil gauge, run clock / steps / stars pills, the two-slot inventory
// strip, controls hint, and the finish card. Every run is timed and
// counted, and the HUD says so in every screenshot.

import { OIL_MAX, oilState } from './lantern.js';
import { mapFraction } from './minimap.js';
import { statueLine } from './dialogue.js';
import { drawBrassKey } from './garden-paint.js';

export const PANEL_X = 936;
export const PANEL_W = 308;
export const STRIP_Y = 628;
export const STRIP_H = 80;

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${m}:${String(rest).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13, 16, 42, 0.88)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
}

export function drawTitleBanner(ctx, state) {
  panel(ctx, 26, 10, 900, 68);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillText('Lantern of the Sunken Garden', 46, 34);
  ctx.fillStyle = '#e8e4f5';
  ctx.font = 'italic 16.5px Georgia, serif';
  ctx.fillText(
    'Find the brass key, open the ivy gate, reach the way out — before the oil runs out.',
    46, 62,
  );
  // Best-escape record, right side of the banner.
  if (state.best != null) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fd8e8';
    ctx.font = '700 14px Georgia, serif';
    ctx.fillText('BEST ESCAPE', 906, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px Georgia, serif';
    ctx.fillText(formatClock(state.best), 906, 54);
  }
}

export function drawControlsHint(ctx) {
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(232, 228, 245, 0.92)';
  ctx.font = '700 14.5px Georgia, serif';
  ctx.fillText('Arrows / WASD — walk', 1152, 30);
  ctx.fillText('Click a neighbour cell · R — restart', 1152, 52);
  ctx.restore();
}

export function objectiveRows(state) {
  const stars = state.gems.filter(Boolean).length;
  return [
    { text: 'Find the brass key', done: state.hasKey },
    { text: 'Open the ivy gate', done: state.gateOpen },
    { text: 'Reach the way out', done: state.phase === 'escaped' },
    { text: `Gather drowned stars  ${stars}/5`, done: stars >= 5 },
    { text: 'Refill oil at a brazier', done: !!state.hasFlask },
  ];
}

export function drawObjectiveChecklist(ctx, state) {
  const x = PANEL_X;
  const y = 330;
  const h = 140;
  panel(ctx, x, y, PANEL_W, h);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('TONIGHT’S ESCAPE', x + 16, y + 20);
  const rows = objectiveRows(state);
  rows.forEach((row, i) => {
    const ry = y + 46 + i * 19.5;
    // Checkbox.
    ctx.strokeStyle = row.done ? '#7ed491' : 'rgba(232, 228, 245, 0.75)';
    ctx.lineWidth = 2;
    roundRect(ctx, x + 16, ry - 7.5, 15, 15, 4);
    ctx.stroke();
    if (row.done) {
      ctx.strokeStyle = '#7ed491';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 19, ry);
      ctx.lineTo(x + 22.5, ry + 4);
      ctx.lineTo(x + 29, ry - 5);
      ctx.stroke();
    }
    ctx.fillStyle = row.done ? '#a8e6b0' : '#e8e4f5';
    ctx.font = `${row.done ? '700' : '400'} 16px Georgia, serif`;
    ctx.fillText(row.text, x + 42, ry + 0.5);
  });
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawDialogueLine(ctx, state) {
  const x = PANEL_X;
  const y = 480;
  const h = 136;
  panel(ctx, x, y, PANEL_W, h);
  // Little statue glyph.
  ctx.fillStyle = '#b7b0a0';
  ctx.beginPath();
  ctx.arc(x + 30, y + 26, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 30, y + 19, 17, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8f8674';
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('THE GARDENER STATUE', x + 56, y + 24);
  ctx.fillStyle = '#f3ecd8';
  ctx.font = 'italic 17.5px Georgia, serif';
  const lines = wrapText(ctx, statueLine(state), PANEL_W - 36);
  lines.slice(0, 4).forEach((line, i) => {
    ctx.fillText(line, x + 18, y + 54 + i * 23);
  });
}

export function drawOilGauge(ctx, state, x, y, w) {
  const frac = Math.max(0, Math.min(1, state.oil / OIL_MAX));
  const mood = oilState(state.oil);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('LANTERN OIL', x, y + 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = mood === 'dying' || mood === 'dark' ? '#ff9d7a' : '#9fd8e8';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText(
    mood === 'dark' ? 'OUT!' : mood === 'dying' ? 'DYING — FIND A BRAZIER' : mood.toUpperCase(),
    x + w, y + 10,
  );
  // Bar.
  const barY = y + 22;
  const barH = 26;
  ctx.fillStyle = 'rgba(8, 10, 30, 0.9)';
  roundRect(ctx, x, barY, w, barH, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.6)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  if (frac > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#e8762a');
    g.addColorStop(0.55, '#f2b64f');
    g.addColorStop(1, '#ffd94d');
    ctx.save();
    roundRect(ctx, x, barY, w, barH, 13);
    ctx.clip();
    ctx.fillStyle = g;
    ctx.fillRect(x, barY, w * frac, barH);
    ctx.restore();
  }
  // Percentage, readable at any fill: white with a dark stroke.
  const pctText = `${Math.round(state.oil)}%`;
  ctx.font = '700 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20, 12, 2, 0.9)';
  ctx.strokeText(pctText, x + w / 2, barY + barH / 2 + 0.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(pctText, x + w / 2, barY + barH / 2 + 0.5);
}

export function drawRunClock(ctx, state, x, y) {
  const stars = state.gems.filter(Boolean).length;
  const pills = [
    { label: 'RUN TIME', value: formatClock(state.clock) },
    { label: 'STEPS', value: String(state.steps) },
    { label: 'STARS', value: `${stars}/5` },
  ];
  let px = x;
  ctx.textBaseline = 'middle';
  for (const pill of pills) {
    const w = 112;
    panel(ctx, px, y, w, 52);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fd8e8';
    ctx.font = '700 12.5px Georgia, serif';
    ctx.fillText(pill.label, px + w / 2, y + 15);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px Georgia, serif';
    ctx.fillText(pill.value, px + w / 2, y + 37);
    px += w + 12;
  }
  return px - 12;
}

function drawOilFlask(ctx, x, y, held) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = held ? 1 : 0.38;
  // Flask body.
  const g = ctx.createLinearGradient(-11, -16, 11, 16);
  g.addColorStop(0, '#8a5a2a');
  g.addColorStop(1, '#5e3c16');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-4, -15);
  ctx.lineTo(4, -15);
  ctx.lineTo(6, -6);
  ctx.quadraticCurveTo(12, 2, 10, 11);
  ctx.quadraticCurveTo(8, 17, 0, 17);
  ctx.quadraticCurveTo(-8, 17, -10, 11);
  ctx.quadraticCurveTo(-12, 2, -6, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 18, 4, 0.8)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Oil shine + cork.
  ctx.fillStyle = 'rgba(255, 205, 110, 0.85)';
  ctx.beginPath();
  ctx.ellipse(-3.5, 4, 3, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b98a';
  roundRect(ctx, -4.5, -20, 9, 6, 2);
  ctx.fill();
  ctx.restore();
}

export function drawInventoryStrip(ctx, state, x, y) {
  const slots = [
    { name: 'BRASS KEY', held: state.hasKey, icon: 'key' },
    { name: 'OIL FLASK', held: !!state.hasFlask, icon: 'flask' },
  ];
  const slotW = 228;
  const slotH = 64;
  let sx = x;
  ctx.textBaseline = 'middle';
  for (const slot of slots) {
    panel(ctx, sx, y, slotW, slotH);
    if (slot.held) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.4;
      roundRect(ctx, sx, y, slotW, slotH, 12);
      ctx.stroke();
    }
    if (slot.icon === 'key') {
      ctx.save();
      ctx.globalAlpha = slot.held ? 1 : 0.35;
      drawBrassKey(ctx, sx + 40, y + slotH / 2, 1.25, -0.35);
      ctx.restore();
    } else {
      drawOilFlask(ctx, sx + 40, y + slotH / 2, slot.held);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = slot.held ? '#ffffff' : 'rgba(232, 228, 245, 0.65)';
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(slot.name, sx + 82, y + 22);
    ctx.fillStyle = slot.held ? '#7ed491' : 'rgba(232, 228, 245, 0.55)';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(slot.held ? '● HELD' : '○ NOT YET', sx + 82, y + 45);
    sx += slotW + 12;
  }
  return sx - 12;
}

export function drawBottomStrip(ctx, state) {
  panel(ctx, 26, STRIP_Y, 1228, STRIP_H);
  drawOilGauge(ctx, state, 46, STRIP_Y + 14, 330);
  drawRunClock(ctx, state, 396, STRIP_Y + 14);
  drawInventoryStrip(ctx, state, 776, STRIP_Y + 8);
}

export function drawFinishCard(ctx, state) {
  if (state.phase !== 'escaped' && state.phase !== 'dark') return;
  const won = state.phase === 'escaped';
  // Dim the garden behind the card (translucent — maze still visible).
  ctx.fillStyle = 'rgba(6, 8, 26, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);

  const w = 540;
  const h = 408;
  const x = (1280 - w) / 2;
  const y = (720 - h) / 2 - 26;
  ctx.fillStyle = 'rgba(16, 19, 48, 0.96)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = won ? '#ffd94d' : '#8a93b8';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = won ? '#ffd94d' : '#c8cdea';
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText(won ? 'You reached the way out!' : 'The lantern went dark…', 640, y + 48);
  ctx.fillStyle = '#e8e4f5';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(
    won
      ? 'Dawn over the flooded garden. The statue approves.'
      : 'The garden keeps its keeper tonight. Light it again.',
    640, y + 82,
  );

  const stars = state.gems.filter(Boolean).length;
  const rows = [
    ['Run time', formatClock(state.clock)],
    ['Steps counted', String(state.steps)],
    ['Drowned stars', `${stars} / 5`],
    ['Map inked', `${Math.round(mapFraction(state) * 100)}%`],
    ['Oil left', `${Math.round(state.oil)}%`],
    ['Best escape', state.best != null ? formatClock(state.best) : '—'],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 126 + i * 36;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      roundRect(ctx, x + 36, ry - 16, w - 72, 32, 8);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b9c2e8';
    ctx.font = '400 19px Georgia, serif';
    ctx.fillText(label, x + 58, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 21px Georgia, serif';
    ctx.fillText(value, x + w - 58, ry);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd8e8';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('Press R — or the button below — to walk the garden again', 640, y + h - 26);
}
