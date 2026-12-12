// garden-paint.js — painting the sunken garden at dusk: flooded paths
// that mirror the lantern, topiary hedges with lit crowns, a glowing
// exit gate across the water, braziers, and the keeper with her lantern.
// Everything is drawn in code; there are no image assets to load.

import { COLS, ROWS, cellAt } from './maze-gen.js';
import { lanternRadius } from './lantern.js';

export const VIEW = { x: 36, y: 88, cellW: 52, cellH: 48 };
VIEW.w = COLS * VIEW.cellW;
VIEW.h = ROWS * VIEW.cellH;

export function cellCenter(cx, cy) {
  return { x: VIEW.x + (cx + 0.5) * VIEW.cellW, y: VIEW.y + (cy + 0.5) * VIEW.cellH };
}

// Small deterministic hash so foliage and ripples never shimmer between frames.
function hash2(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function paintDuskSky(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1b2450');
  sky.addColorStop(0.45, '#2c2a5e');
  sky.addColorStop(0.75, '#59355e');
  sky.addColorStop(1, '#8a4a52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Early stars and a low moon over the garden wall.
  ctx.fillStyle = 'rgba(255,244,214,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = hash2(i, 7) * w, sy = hash2(i, 13) * 150;
    ctx.globalAlpha = 0.25 + hash2(i, 29) * 0.6;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  const moon = ctx.createRadialGradient(1180, 52, 4, 1180, 52, 60);
  moon.addColorStop(0, 'rgba(255,240,200,0.95)');
  moon.addColorStop(0.35, 'rgba(255,240,200,0.35)');
  moon.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(1100, 0, 180, 140);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(1180, 52, 17, 0, Math.PI * 2); ctx.fill();
}

export function paintFloodedPaths(ctx, garden, timeMs) {
  // The whole garden floor is ankle-deep water at dusk.
  const water = ctx.createLinearGradient(0, VIEW.y, 0, VIEW.y + VIEW.h);
  water.addColorStop(0, '#274b73');
  water.addColorStop(0.6, '#1d3a5f');
  water.addColorStop(1, '#16294a');
  ctx.fillStyle = water;
  ctx.fillRect(VIEW.x - 10, VIEW.y - 10, VIEW.w + 20, VIEW.h + 20);
  // Ripple streaks catching the sky.
  ctx.strokeStyle = 'rgba(170,205,255,0.28)';
  ctx.lineWidth = 2;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const c = cellCenter(x, y);
      const drift = Math.sin(timeMs / 900 + hash2(x, y) * 6.28) * 3;
      ctx.beginPath();
      ctx.moveTo(c.x - 14 + drift, c.y + 12 + hash2(x, y, 3) * 8);
      ctx.lineTo(c.x + 6 + drift, c.y + 12 + hash2(x, y, 3) * 8);
      ctx.stroke();
    }
  }
  // Stone edging around the garden.
  ctx.strokeStyle = '#0e1730';
  ctx.lineWidth = 6;
  ctx.strokeRect(VIEW.x - 12, VIEW.y - 12, VIEW.w + 24, VIEW.h + 24);
  ctx.strokeStyle = 'rgba(255,210,120,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(VIEW.x - 15, VIEW.y - 15, VIEW.w + 30, VIEW.h + 30);
}

// Hedges are the walls: thick topiary blocks with a lit crown of leaves.
export function paintHedges(ctx, garden) {
  const { cells } = garden;
  const hedge = (x, y, w, h, seedX, seedY) => {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#2e6b46');
    g.addColorStop(0.35, '#1f5236');
    g.addColorStop(1, '#123524');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
    // Leaf clusters on the crown.
    for (let i = 0; i < Math.max(3, (w * h) / 260); i++) {
      const lx = x + 4 + hash2(seedX, seedY, i) * Math.max(1, w - 8);
      const ly = y + 3 + hash2(seedY, seedX, i + 40) * Math.max(1, h * 0.55);
      ctx.fillStyle = hash2(seedX, i, seedY) > 0.5 ? 'rgba(126,204,140,0.55)' : 'rgba(74,160,102,0.6)';
      ctx.beginPath(); ctx.arc(lx, ly, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    // Dusk rim light on top.
    ctx.fillStyle = 'rgba(255,176,102,0.35)';
    ctx.beginPath(); ctx.roundRect(x + 2, y + 1, w - 4, 4, 2); ctx.fill();
  };
  const T = 17; // hedge thickness
  for (const cell of cells) {
    const px = VIEW.x + cell.x * VIEW.cellW;
    const py = VIEW.y + cell.y * VIEW.cellH;
    if (cell.walls[0]) hedge(px - 2, py - T / 2, VIEW.cellW + 4, T, cell.x, cell.y * 3);
    if (cell.walls[3]) hedge(px - T / 2, py - 2, T, VIEW.cellH + 4, cell.x * 5, cell.y);
    if (cell.y === ROWS - 1 && cell.walls[2]) hedge(px - 2, py + VIEW.cellH - T / 2, VIEW.cellW + 4, T, cell.x, 99);
    if (cell.x === COLS - 1 && cell.walls[1]) hedge(px + VIEW.cellW - T / 2, py - 2, T, VIEW.cellH + 4, 77, cell.y);
  }
}

export function paintExitGate(ctx, garden, timeMs, gateOpen) {
  const c = cellCenter(garden.exit.x, garden.exit.y);
  const pulse = 0.75 + Math.sin(timeMs / 420) * 0.25;
  const glow = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, 95);
  glow.addColorStop(0, `rgba(255,224,130,${0.85 * pulse})`);
  glow.addColorStop(0.5, `rgba(255,180,80,${0.35 * pulse})`);
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(c.x - 100, c.y - 100, 200, 200);
  // Stone arch with a door of light.
  ctx.fillStyle = '#3a4266';
  ctx.beginPath(); ctx.roundRect(c.x - 21, c.y - 26, 42, 52, 8); ctx.fill();
  const door = ctx.createLinearGradient(0, c.y - 22, 0, c.y + 24);
  door.addColorStop(0, '#fff6d8');
  door.addColorStop(1, '#ffb84d');
  ctx.fillStyle = door;
  ctx.beginPath();
  ctx.moveTo(c.x - 13, c.y + 24);
  ctx.lineTo(c.x - 13, c.y - 8);
  ctx.quadraticCurveTo(c.x, c.y - 26, c.x + 13, c.y - 8);
  ctx.lineTo(c.x + 13, c.y + 24);
  ctx.closePath(); ctx.fill();
}

export function paintIvyGate(ctx, garden, gateOpen, swing) {
  if (gateOpen && swing >= 1) return;
  const c = cellCenter(garden.gate.x, garden.gate.y);
  const angle = gateOpen ? swing * 1.9 : 0;
  ctx.save();
  ctx.translate(c.x - 20, c.y);
  ctx.rotate(-angle * 0.55);
  ctx.scale(1 - angle * 0.45, 1);
  // Iron bars wrapped in ivy.
  ctx.fillStyle = 'rgba(24,40,34,0.92)';
  ctx.beginPath(); ctx.roundRect(0, -24, 40, 48, 6); ctx.fill();
  ctx.strokeStyle = '#9fb4a8';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(5 + i * 8, -22); ctx.lineTo(5 + i * 8, 22); ctx.stroke();
  }
  ctx.strokeStyle = '#57a773';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, 20); ctx.quadraticCurveTo(14, -6, 26, 12); ctx.quadraticCurveTo(34, 22, 38, -14);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#6fbf8a' : '#4c9a68';
    ctx.beginPath();
    ctx.arc(4 + hash2(i, 5) * 34, -20 + hash2(i, 9) * 42, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Brass lock.
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath(); ctx.roundRect(14, -4, 13, 12, 3); ctx.fill();
  ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(20.5, -4, 5, Math.PI, 0); ctx.stroke();
  ctx.restore();
}

export function paintBraziers(ctx, garden, timeMs) {
  for (const b of garden.braziers) {
    const c = cellCenter(b.x, b.y);
    const flick = Math.sin(timeMs / 110 + b.x * 3 + b.y) * 2;
    const glow = ctx.createRadialGradient(c.x, c.y - 8, 2, c.x, c.y - 8, 62);
    glow.addColorStop(0, 'rgba(255,190,90,0.75)');
    glow.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(c.x - 64, c.y - 72, 128, 128);
    // Stone bowl on a tripod.
    ctx.strokeStyle = '#2c3350'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(c.x - 9, c.y + 16); ctx.lineTo(c.x, c.y + 2);
    ctx.moveTo(c.x + 9, c.y + 16); ctx.lineTo(c.x, c.y + 2);
    ctx.stroke();
    ctx.fillStyle = '#454e74';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 1, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Flame.
    const flame = ctx.createLinearGradient(0, c.y - 26, 0, c.y);
    flame.addColorStop(0, '#fff3b0');
    flame.addColorStop(0.55, '#ffb84d');
    flame.addColorStop(1, '#ff7a2f');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(c.x - 8, c.y);
    ctx.quadraticCurveTo(c.x - 9, c.y - 16, c.x + flick, c.y - 27);
    ctx.quadraticCurveTo(c.x + 9, c.y - 16, c.x + 8, c.y);
    ctx.closePath(); ctx.fill();
  }
}

export function paintKeyAndGems(ctx, garden, state, timeMs) {
  if (!state.hasKey) {
    const c = cellCenter(garden.key.x, garden.key.y);
    const bob = Math.sin(timeMs / 380) * 3;
    const glow = ctx.createRadialGradient(c.x, c.y + bob, 2, c.x, c.y + bob, 44);
    glow.addColorStop(0, 'rgba(255,220,120,0.8)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(c.x - 46, c.y - 46 + bob, 92, 92);
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(c.x - 9, c.y + bob, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c.x - 2, c.y + bob); ctx.lineTo(c.x + 16, c.y + bob);
    ctx.moveTo(c.x + 10, c.y + bob); ctx.lineTo(c.x + 10, c.y + bob + 8);
    ctx.moveTo(c.x + 16, c.y + bob); ctx.lineTo(c.x + 16, c.y + bob + 10);
    ctx.stroke();
  }
  for (const gem of garden.gems) {
    if (gem.taken) continue;
    const c = cellCenter(gem.x, gem.y);
    const bob = Math.sin(timeMs / 460 + gem.x) * 2.5;
    ctx.fillStyle = '#7ee8fa';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - 13 + bob);
    ctx.lineTo(c.x + 9, c.y - 2 + bob);
    ctx.lineTo(c.x, c.y + 12 + bob);
    ctx.lineTo(c.x - 9, c.y - 2 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - 13 + bob);
    ctx.lineTo(c.x + 9, c.y - 2 + bob);
    ctx.lineTo(c.x - 9, c.y - 2 + bob);
    ctx.closePath(); ctx.fill();
  }
}

export function paintStatue(ctx, garden) {
  const c = cellCenter(garden.statue.x, garden.statue.y);
  ctx.fillStyle = 'rgba(10,16,34,0.35)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 20, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6488';
  ctx.beginPath(); ctx.roundRect(c.x - 13, c.y + 8, 26, 12, 3); ctx.fill(); // plinth
  ctx.fillStyle = '#6d779c';
  ctx.beginPath(); // robe
  ctx.moveTo(c.x - 11, c.y + 10);
  ctx.quadraticCurveTo(c.x - 9, c.y - 12, c.x, c.y - 14);
  ctx.quadraticCurveTo(c.x + 9, c.y - 12, c.x + 11, c.y + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#828db1';
  ctx.beginPath(); ctx.arc(c.x, c.y - 19, 8, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#57a773'; // moss + leaf crown
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(c.x - 8 + i * 3.4, c.y - 25 + (i % 2) * 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The keeper: teal cloak, warm scarf, lantern held out front. Large enough
// to read at thumbnail size — she is the character in every screenshot.
export function paintKeeper(ctx, px, py, facing, lantern, timeMs, walking) {
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(1.32, 1.32);
  ctx.translate(-px, -py);
  const bob = walking ? Math.abs(Math.sin(timeMs / 130)) * 3 : Math.sin(timeMs / 700) * 1.2;
  const y = py - bob;
  // Reflection in the floodwater.
  ctx.fillStyle = 'rgba(120,200,220,0.20)';
  ctx.beginPath(); ctx.ellipse(px, py + 24, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(8,12,28,0.4)';
  ctx.beginPath(); ctx.ellipse(px, py + 21, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  const cloak = ctx.createLinearGradient(0, y - 26, 0, y + 22);
  cloak.addColorStop(0, '#27b3b0');
  cloak.addColorStop(1, '#146b7a');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(px - 15, y + 21);
  ctx.quadraticCurveTo(px - 16, y - 8, px - 7, y - 20);
  ctx.lineTo(px + 7, y - 20);
  ctx.quadraticCurveTo(px + 16, y - 8, px + 15, y + 21);
  ctx.quadraticCurveTo(px, y + 16, px - 15, y + 21);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,209,102,0.85)'; // cloak trim
  ctx.fillRect(px - 2, y - 18, 4, 36);
  // Head + hair bun + scarf.
  ctx.fillStyle = '#f2c09a';
  ctx.beginPath(); ctx.arc(px, y - 27, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a3f';
  ctx.beginPath(); ctx.arc(px, y - 31, 10.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 9, y - 36, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.roundRect(px - 10, y - 19, 20, 7, 3.5); ctx.fill();
  ctx.fillStyle = '#26203a';
  ctx.beginPath(); ctx.arc(px - 3.6, y - 26, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 3.6, y - 26, 1.7, 0, Math.PI * 2); ctx.fill();
  // Arm + lantern, held toward facing.
  const lx = px + facing.x * 24;
  const ly = y - 4 + facing.y * 10;
  ctx.strokeStyle = '#f2c09a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px + facing.x * 8, y - 8); ctx.lineTo(lx, ly - 8); ctx.stroke();
  const oilFrac = lantern.oil / 100;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 46 + oilFrac * 40);
  glow.addColorStop(0, `rgba(255,226,140,${0.55 + oilFrac * 0.4})`);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 90, ly - 90, 180, 180);
  ctx.fillStyle = '#2c3350';
  ctx.beginPath(); ctx.roundRect(lx - 8, ly - 11, 16, 22, 3); ctx.fill();
  const glass = ctx.createLinearGradient(0, ly - 8, 0, ly + 9);
  glass.addColorStop(0, '#fff6d8');
  glass.addColorStop(1, oilFrac < 0.25 ? '#ff8a3d' : '#ffc84d');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.roundRect(lx - 5.5, ly - 8, 11, 16, 2); ctx.fill();
  ctx.strokeStyle = '#2c3350'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(lx, ly - 13, 5, Math.PI, 0); ctx.stroke();
  ctx.restore();
}

// Dusk darkness with a hole of lantern light, plus brazier/exit glows.
// Kept translucent so the maze, goal and mechanic stay readable in shots.
export function paintDarkness(ctx, w, h, px, py, lantern, garden, timeMs, strength = 0.52) {
  const r = lanternRadius(lantern, timeMs);
  const dark = ctx.createRadialGradient(px, py, r * 0.35, px, py, r * 1.9);
  dark.addColorStop(0, 'rgba(8,10,32,0)');
  dark.addColorStop(0.55, `rgba(8,10,32,${strength * 0.45})`);
  dark.addColorStop(1, `rgba(8,10,32,${strength})`);
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, w, h);
  // Fireflies drifting over the water.
  ctx.fillStyle = 'rgba(255,240,170,0.9)';
  for (let i = 0; i < 26; i++) {
    const fx = VIEW.x + ((hash2(i, 31) * VIEW.w + timeMs / 60 * (0.4 + hash2(i, 37))) % VIEW.w);
    const fy = VIEW.y + hash2(i, 41) * VIEW.h + Math.sin(timeMs / 600 + i) * 8;
    ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(timeMs / 800 + i * 1.7));
    ctx.beginPath(); ctx.arc(fx, fy, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Hotspot labels, painted after the hedges so nothing clips them: every
// usable-looking thing in the garden names itself in the screenshots.
export function paintHotspotLabels(ctx, garden, state) {
  const label = (cx, cy, text, color = '#ffe9b0') => {
    const c = cellCenter(cx, cy);
    c.x = Math.max(VIEW.x + 78, Math.min(VIEW.x + VIEW.w - 78, c.x));
    ctx.font = '800 11px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 12;
    ctx.fillStyle = 'rgba(10,14,36,0.72)';
    ctx.beginPath(); ctx.roundRect(c.x - w / 2, c.y + 24, w, 17, 8); ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, c.x, c.y + 36.5);
  };
  for (const b of garden.braziers) label(b.x, b.y, '🔥 BRAZIER · REFILL OIL');
  if (!state.hasKey) label(garden.key.x, garden.key.y, '🗝 BRASS KEY');
  label(garden.statue.x, garden.statue.y, '🗿 GARDENER STATUE', '#dfe6ff');
  label(garden.gate.x, garden.gate.y, state.gateOpen ? 'IVY GATE — OPEN ✓' : '🔒 IVY GATE — LOCKED');
  label(garden.exit.x, garden.exit.y, state.gateOpen ? '🌅 WAY OUT' : '🔒 WAY OUT');
}
