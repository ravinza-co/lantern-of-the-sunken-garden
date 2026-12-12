// Painting the Sunken Garden: dusk sky, flooded paths, topiary hedges,
// the glowing way out, the ivy gate, braziers, the brass key, drowned
// stars, the gardener statue, and the keeper herself — large and
// readable, lantern held toward her facing, reflected in the water.
// Everything is drawn in code; leaf placement uses a deterministic
// hash so hedges never shimmer between frames.

import { COLS, ROWS, DIR_NAMES, cellAt } from './maze-gen.js';
import { lanternRadius } from './lantern.js';

export const VIEW = {
  width: 1280,
  height: 720,
  mazeX: 36,
  mazeY: 88,
  cellW: 52,
  cellH: 48,
};
VIEW.mazeW = COLS * VIEW.cellW; // 884
VIEW.mazeH = ROWS * VIEW.cellH; // 528

export function cellCenter(cx, cy) {
  return {
    x: VIEW.mazeX + (cx + 0.5) * VIEW.cellW,
    y: VIEW.mazeY + (cy + 0.5) * VIEW.cellH,
  };
}

// Deterministic 0..1 hash from two integers (stable leaf/stone layout).
function hash2(a, b) {
  let h = (a * 374761393 + b * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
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

export function paintDuskSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#131a45');
  g.addColorStop(0.45, '#27306b');
  g.addColorStop(0.78, '#5b3a63');
  g.addColorStop(1, '#8a4a52');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Early stars.
  ctx.fillStyle = 'rgba(255, 244, 214, 0.85)';
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, 7) * VIEW.width;
    const y = hash2(i, 13) * 300;
    const r = 0.7 + hash2(i, 21) * 1.5;
    ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon, top-right, with a soft halo.
  const mx = 1196;
  const my = 44;
  const halo = ctx.createRadialGradient(mx, my, 4, mx, my, 62);
  halo.addColorStop(0, 'rgba(255, 240, 200, 0.5)');
  halo.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 62, my - 62, 124, 124);
  ctx.beginPath();
  ctx.arc(mx, my, 21, 0, Math.PI * 2);
  ctx.fillStyle = '#f7ead0';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx - 8, my - 5, 17, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(39, 48, 107, 0.35)';
  ctx.fill();
}

export function paintFloodedPaths(ctx, state, time) {
  const { mazeX, mazeY, mazeW, mazeH, cellW, cellH } = VIEW;
  // Stone bed under the whole garden.
  ctx.fillStyle = '#2c3358';
  roundRect(ctx, mazeX - 10, mazeY - 10, mazeW + 20, mazeH + 20, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Flooded path water.
  const water = ctx.createLinearGradient(0, mazeY, 0, mazeY + mazeH);
  water.addColorStop(0, '#2e5f7a');
  water.addColorStop(0.55, '#27506e');
  water.addColorStop(1, '#1e4060');
  ctx.fillStyle = water;
  ctx.fillRect(mazeX, mazeY, mazeW, mazeH);

  // Per-cell tint variation + ripple streaks + stone edging dots.
  for (let cy = 0; cy < ROWS; cy++) {
    for (let cx = 0; cx < COLS; cx++) {
      const x = mazeX + cx * cellW;
      const y = mazeY + cy * cellH;
      const tint = hash2(cx * 3 + 1, cy * 5 + 2);
      ctx.fillStyle = tint > 0.5
        ? 'rgba(140, 210, 235, 0.07)'
        : 'rgba(6, 18, 40, 0.10)';
      ctx.fillRect(x, y, cellW, cellH);

      ctx.strokeStyle = 'rgba(190, 230, 250, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let s = 0; s < 2; s++) {
        const rx = x + 8 + hash2(cx * 7 + s, cy * 11) * (cellW - 26);
        const ry = y + 10 + hash2(cx * 13, cy * 7 + s) * (cellH - 20)
          + Math.sin(time * 1.6 + cx + cy * 2 + s * 3) * 1.2;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + 11 + hash2(s, cx + cy) * 8, ry);
        ctx.stroke();
      }

      // Pale stepping stones along the cell's south edge.
      ctx.fillStyle = 'rgba(214, 205, 180, 0.5)';
      for (let s = 0; s < 3; s++) {
        const sx = x + 9 + s * 17 + hash2(cx + s, cy) * 4;
        ctx.beginPath();
        ctx.ellipse(sx, y + cellH - 4, 5.5, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// One topiary hedge block along a wall segment.
function hedgeBlock(ctx, x, y, w, h, seedA, seedB) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#3f7a3a');
  g.addColorStop(0.5, '#2c5c2e');
  g.addColorStop(1, '#1d4223');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, Math.min(8, h / 2, w / 2));
  ctx.fill();

  // Leaf clusters (deterministic positions).
  const leaves = Math.max(3, Math.floor((w * h) / 130));
  for (let i = 0; i < leaves; i++) {
    const lx = x + 4 + hash2(seedA * 31 + i, seedB * 17) * Math.max(1, w - 8);
    const ly = y + 3 + hash2(seedA * 13, seedB * 29 + i) * Math.max(1, h - 6);
    const lr = 3.4 + hash2(i, seedA + seedB) * 3.6;
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fillStyle = hash2(i * 3, seedB) > 0.55
      ? 'rgba(110, 190, 92, 0.75)'
      : 'rgba(38, 92, 44, 0.85)';
    ctx.fill();
  }

  // Dusk rim light along the top edge.
  ctx.strokeStyle = 'rgba(255, 176, 102, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 2);
  ctx.lineTo(x + w - 3, y + 2);
  ctx.stroke();
}

export function paintHedges(ctx, state) {
  const { mazeX, mazeY, cellW, cellH } = VIEW;
  const T = 15; // hedge thickness
  // Draw each wall once: north + west of every cell, plus the far
  // south and east boundary rows.
  for (let cy = 0; cy < ROWS; cy++) {
    for (let cx = 0; cx < COLS; cx++) {
      const cell = cellAt(state.maze, cx, cy);
      const x = mazeX + cx * cellW;
      const y = mazeY + cy * cellH;
      if (cell.walls.N) hedgeBlock(ctx, x - 2, y - T / 2, cellW + 4, T, cx, cy * 2);
      if (cell.walls.W) hedgeBlock(ctx, x - T / 2, y - 2, T, cellH + 4, cx * 2 + 1, cy);
      if (cy === ROWS - 1 && cell.walls.S) {
        hedgeBlock(ctx, x - 2, y + cellH - T / 2, cellW + 4, T, cx, cy * 2 + 1);
      }
      if (cx === COLS - 1 && cell.walls.E) {
        hedgeBlock(ctx, x + cellW - T / 2, y - 2, T, cellH + 4, cx * 2 + 2, cy);
      }
    }
  }
  // Corner posts where hedges meet, so joints read as planted topiary.
  ctx.fillStyle = '#2c5c2e';
  for (let cy = 0; cy <= ROWS; cy++) {
    for (let cx = 0; cx <= COLS; cx++) {
      const x = mazeX + cx * cellW;
      const y = mazeY + cy * cellH;
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 1.5, y - 2, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(110, 190, 92, 0.8)';
      ctx.fill();
      ctx.fillStyle = '#2c5c2e';
    }
  }
}

export function paintExitGate(ctx, state, time) {
  const c = cellCenter(state.maze.exit.x, state.maze.exit.y);
  const pulse = 0.75 + 0.25 * Math.sin(time * 2.4);
  // Glow spilling from the door of light.
  const glow = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, 74);
  glow.addColorStop(0, `rgba(255, 224, 130, ${0.75 * pulse})`);
  glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(c.x - 74, c.y - 74, 148, 148);

  // Stone arch.
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(c.x, c.y + 14, 21, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#b39b6d';
  ctx.fillRect(c.x - 25, c.y + 10, 8, 16);
  ctx.fillRect(c.x + 17, c.y + 10, 8, 16);

  // Door of light.
  const door = ctx.createLinearGradient(0, c.y - 22, 0, c.y + 24);
  door.addColorStop(0, '#fff6d8');
  door.addColorStop(1, '#ffc766');
  ctx.fillStyle = door;
  ctx.beginPath();
  ctx.moveTo(c.x - 16, c.y + 24);
  ctx.lineTo(c.x - 16, c.y - 4);
  ctx.arc(c.x, c.y - 4, 16, Math.PI, 0);
  ctx.lineTo(c.x + 16, c.y + 24);
  ctx.closePath();
  ctx.fill();

  // Light path on the water leading in.
  ctx.fillStyle = `rgba(255, 224, 130, ${0.35 * pulse})`;
  ctx.beginPath();
  ctx.moveTo(c.x - 13, c.y + 24);
  ctx.lineTo(c.x + 13, c.y + 24);
  ctx.lineTo(c.x + 24, c.y + 44);
  ctx.lineTo(c.x - 24, c.y + 44);
  ctx.closePath();
  ctx.fill();
}

export function paintIvyGate(ctx, state) {
  const c = cellCenter(state.maze.gate.x, state.maze.gate.y);
  const swing = state.gateSwing || 0; // 0 shut … 1 open
  const w = 40;
  const h = 44;
  const x = c.x - w / 2;
  const y = c.y - h / 2 + 2;

  // Stone posts.
  ctx.fillStyle = '#8d8271';
  roundRect(ctx, x - 6, y - 4, 9, h + 8, 3);
  ctx.fill();
  roundRect(ctx, x + w - 3, y - 4, 9, h + 8, 3);
  ctx.fill();
  ctx.fillStyle = '#a89a80';
  ctx.beginPath();
  ctx.arc(x - 1.5, y - 6, 6, 0, Math.PI * 2);
  ctx.arc(x + w + 1.5, y - 6, 6, 0, Math.PI * 2);
  ctx.fill();

  // The barred door, foreshortened as it swings open.
  const doorW = w * (1 - swing * 0.82);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y - 6, w, h + 12);
  ctx.clip();
  ctx.fillStyle = 'rgba(24, 30, 44, 0.55)';
  ctx.fillRect(x, y, doorW, h);
  ctx.strokeStyle = '#3a4157';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, y + 2, Math.max(4, doorW - 4), h - 4);
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = '#59637e';
  const bars = 5;
  for (let i = 1; i < bars; i++) {
    const bx = x + (doorW / bars) * i;
    ctx.beginPath();
    ctx.moveTo(bx, y + 3);
    ctx.lineTo(bx, y + h - 3);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + 2, y + h / 2);
  ctx.lineTo(x + doorW - 2, y + h / 2);
  ctx.stroke();

  // Ivy crawling over the bars.
  for (let i = 0; i < 16; i++) {
    const ix = x + hash2(i, 41) * Math.max(6, doorW);
    const iy = y + hash2(i, 43) * h;
    ctx.beginPath();
    ctx.arc(ix, iy, 3.6 + hash2(i, 47) * 3, 0, Math.PI * 2);
    ctx.fillStyle = hash2(i, 53) > 0.5 ? 'rgba(84, 160, 74, 0.9)' : 'rgba(46, 110, 52, 0.9)';
    ctx.fill();
  }
  ctx.restore();

  // Brass lock (gone once the gate has swung).
  if (swing < 0.35) {
    const lx = x + doorW - 8;
    const ly = y + h / 2;
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lx, ly - 5, 5.5, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#e8b64c';
    roundRect(ctx, lx - 7, ly - 5, 14, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#5a3c08';
    ctx.beginPath();
    ctx.arc(lx, ly + 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(lx - 1, ly + 1, 2, 4);
  }
}

export function paintBraziers(ctx, state, time) {
  state.maze.braziers.forEach((b, i) => {
    const c = cellCenter(b.x, b.y);
    const flicker = 0.85 + 0.15 * Math.sin(time * 9 + i * 2.4);
    const glow = ctx.createRadialGradient(c.x, c.y - 8, 3, c.x, c.y - 8, 52 * flicker);
    glow.addColorStop(0, 'rgba(255, 170, 70, 0.55)');
    glow.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(c.x - 54, c.y - 62, 108, 108);

    // Tripod legs.
    ctx.strokeStyle = '#4a3a28';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    for (const dx of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.moveTo(c.x + dx * 0.45, c.y + 2);
      ctx.lineTo(c.x + dx, c.y + 19);
      ctx.stroke();
    }
    // Bowl.
    ctx.beginPath();
    ctx.moveTo(c.x - 17, c.y - 6);
    ctx.quadraticCurveTo(c.x, c.y + 10, c.x + 17, c.y - 6);
    ctx.closePath();
    ctx.fillStyle = '#6e5136';
    ctx.fill();
    ctx.strokeStyle = '#3d2c1a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(c.x, c.y - 6, 17, 4.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2e1f10';
    ctx.fill();

    // Flame: layered teardrops.
    const fh = 24 * flicker;
    const flame = (wHalf, height, color, sway) => {
      ctx.beginPath();
      ctx.moveTo(c.x - wHalf, c.y - 7);
      ctx.quadraticCurveTo(c.x - wHalf * 0.4 + sway, c.y - 7 - height * 0.6, c.x + sway, c.y - 7 - height);
      ctx.quadraticCurveTo(c.x + wHalf * 0.4 + sway, c.y - 7 - height * 0.6, c.x + wHalf, c.y - 7);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    const sway = Math.sin(time * 7 + i * 3) * 2.4;
    flame(10, fh, 'rgba(240, 110, 40, 0.92)', sway);
    flame(6.6, fh * 0.78, 'rgba(255, 176, 66, 0.95)', sway * 1.2);
    flame(3.4, fh * 0.52, 'rgba(255, 240, 190, 0.98)', sway * 1.4);
  });
}

export function paintKeyAndGems(ctx, state, time) {
  // Drowned stars: cyan gems bobbing on the water.
  state.maze.gems.forEach((g, i) => {
    if (state.gems[i]) return;
    const c = cellCenter(g.x, g.y);
    const bob = Math.sin(time * 2.2 + i * 1.7) * 2.4;
    const glow = ctx.createRadialGradient(c.x, c.y + bob, 2, c.x, c.y + bob, 26);
    glow.addColorStop(0, 'rgba(110, 230, 250, 0.6)');
    glow.addColorStop(1, 'rgba(110, 230, 250, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(c.x - 26, c.y - 26 + bob, 52, 52);

    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(Math.sin(time * 1.4 + i) * 0.16);
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(8, -2);
    ctx.lineTo(4.5, 11);
    ctx.lineTo(-4.5, 11);
    ctx.lineTo(-8, -2);
    ctx.closePath();
    const gem = ctx.createLinearGradient(0, -13, 0, 11);
    gem.addColorStop(0, '#c8f6ff');
    gem.addColorStop(0.55, '#3fc6de');
    gem.addColorStop(1, '#1a7d9b');
    ctx.fillStyle = gem;
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 255, 255, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(0, 11);
    ctx.moveTo(-8, -2);
    ctx.lineTo(8, -2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    // Ripple ring under the gem.
    ctx.strokeStyle = 'rgba(170, 235, 250, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 13, 13 + Math.sin(time * 2.2 + i) * 2, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // The brass key, floating with a golden halo until taken.
  if (!state.hasKey) {
    const c = cellCenter(state.maze.key.x, state.maze.key.y);
    const bob = Math.sin(time * 2.6) * 2.6;
    const glow = ctx.createRadialGradient(c.x, c.y + bob, 2, c.x, c.y + bob, 34);
    glow.addColorStop(0, 'rgba(255, 210, 90, 0.75)');
    glow.addColorStop(1, 'rgba(255, 210, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(c.x - 34, c.y - 34 + bob, 68, 68);
    drawBrassKey(ctx, c.x, c.y + bob, 1.15, -0.5);
  }
}

// A brass key drawn in code — reused by the inventory strip.
export function drawBrassKey(ctx, x, y, scale = 1, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#e8b64c';
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-9, 0, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2.5, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(10, 7);
  ctx.moveTo(16, 0);
  ctx.lineTo(16, 9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 244, 200, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-9, 0, 7, Math.PI * 0.9, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();
}

export function paintStatue(ctx, state, time) {
  const c = cellCenter(state.maze.statue.x, state.maze.statue.y);
  // Plinth in the water.
  ctx.fillStyle = '#7d7466';
  roundRect(ctx, c.x - 17, c.y + 12, 34, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#968b78';
  roundRect(ctx, c.x - 13, c.y + 5, 26, 9, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(170, 235, 250, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 23, 24 + Math.sin(time * 1.8) * 2, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Robed gardener figure, stone grey with moss.
  const stone = ctx.createLinearGradient(c.x - 14, c.y - 30, c.x + 14, c.y + 8);
  stone.addColorStop(0, '#b7b0a0');
  stone.addColorStop(1, '#7e7768');
  ctx.fillStyle = stone;
  ctx.beginPath();
  ctx.moveTo(c.x - 13, c.y + 7);
  ctx.quadraticCurveTo(c.x - 11, c.y - 16, c.x - 6, c.y - 22);
  ctx.lineTo(c.x + 6, c.y - 22);
  ctx.quadraticCurveTo(c.x + 11, c.y - 16, c.x + 13, c.y + 7);
  ctx.closePath();
  ctx.fill();
  // Head + wide gardener hat.
  ctx.beginPath();
  ctx.arc(c.x, c.y - 27, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(c.x, c.y - 32, 15, 4.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8f8674';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c.x, c.y - 34, 7, Math.PI, 0);
  ctx.fill();
  // Arms cradling a watering can.
  ctx.strokeStyle = '#8f8674';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(c.x - 8, c.y - 14);
  ctx.quadraticCurveTo(c.x - 13, c.y - 2, c.x - 5, c.y + 1);
  ctx.moveTo(c.x + 8, c.y - 14);
  ctx.quadraticCurveTo(c.x + 13, c.y - 2, c.x + 5, c.y + 1);
  ctx.stroke();
  ctx.fillStyle = '#6e6759';
  roundRect(ctx, c.x - 6, c.y - 3, 12, 9, 2);
  ctx.fill();
  // Moss patches.
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(
      c.x - 10 + hash2(i, 61) * 20,
      c.y - 20 + hash2(i, 67) * 26,
      2.6 + hash2(i, 71) * 2.6,
      0, Math.PI * 2,
    );
    ctx.fillStyle = 'rgba(84, 160, 74, 0.75)';
    ctx.fill();
  }
  // Eyes that glow faintly when the keeper is near.
  const near = Math.abs(state.keeper.x - state.maze.statue.x)
    + Math.abs(state.keeper.y - state.maze.statue.y) <= 3;
  ctx.fillStyle = near ? '#ffd94d' : 'rgba(60, 55, 45, 0.8)';
  ctx.beginPath();
  ctx.arc(c.x - 2.8, c.y - 27.5, 1.3, 0, Math.PI * 2);
  ctx.arc(c.x + 2.8, c.y - 27.5, 1.3, 0, Math.PI * 2);
  ctx.fill();
}

const FACE_VEC = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

export function paintKeeper(ctx, state, time) {
  const k = state.keeper;
  const cx = VIEW.mazeX + (k.px + 0.5) * VIEW.cellW;
  const feetY = VIEW.mazeY + (k.py + 0.5) * VIEW.cellH + 20;
  const bob = k.moving ? Math.abs(Math.sin(time * 11)) * 2.6 : Math.sin(time * 2) * 0.8;
  const [fx, fy] = FACE_VEC[k.face] || [0, -1];

  // Lantern glow pool on the water.
  const glowR = lanternRadius(state.oil, time) * 0.62;
  const pool = ctx.createRadialGradient(cx + fx * 16, feetY - 16, 4, cx + fx * 16, feetY - 16, glowR);
  pool.addColorStop(0, 'rgba(255, 196, 92, 0.42)');
  pool.addColorStop(1, 'rgba(255, 196, 92, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(cx - glowR, feetY - 16 - glowR, glowR * 2, glowR * 2);

  // Reflection: a soft flipped silhouette in the flooded path.
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.translate(cx, feetY + 4);
  ctx.scale(1, -0.55);
  ctx.fillStyle = '#0e5a63';
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.quadraticCurveTo(-12, -38, -6, -46);
  ctx.lineTo(6, -46);
  ctx.quadraticCurveTo(12, -38, 15, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Ripple ring at her feet.
  ctx.strokeStyle = 'rgba(190, 230, 250, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(cx, feetY + 2, 17 + Math.sin(time * 3) * 2, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  const topY = feetY - bob;
  // Cloak (teal, ~1.3x cell height so she reads at thumbnail size).
  const cloak = ctx.createLinearGradient(cx - 17, topY - 58, cx + 17, topY);
  cloak.addColorStop(0, '#14919b');
  cloak.addColorStop(0.6, '#0e6e7c');
  cloak.addColorStop(1, '#0a4f5e');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(cx - 17, topY);
  ctx.quadraticCurveTo(cx - 15, topY - 34, cx - 8, topY - 46);
  ctx.lineTo(cx + 8, topY - 46);
  ctx.quadraticCurveTo(cx + 15, topY - 34, cx + 17, topY);
  ctx.quadraticCurveTo(cx, topY + 5, cx - 17, topY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(4, 40, 48, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Cloak trim + belt.
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 14, topY - 6);
  ctx.quadraticCurveTo(cx, topY - 1, cx + 14, topY - 6);
  ctx.stroke();
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 11, topY - 24);
  ctx.lineTo(cx + 11, topY - 24);
  ctx.stroke();

  // Head, hair bun, face.
  const headY = topY - 56;
  ctx.beginPath();
  ctx.arc(cx, headY, 11.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c49b';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 50, 20, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Hair cap + bun.
  ctx.beginPath();
  ctx.arc(cx, headY - 2.5, 11.5, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(cx, headY - 9, cx - 11.5, headY - 2.5);
  ctx.closePath();
  ctx.fillStyle = '#3a2418';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 8.5, headY - 11, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 8.5, headY - 11, 5.6, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8762a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Eyes look toward facing.
  ctx.fillStyle = '#26221e';
  const ex = fx * 3;
  const ey = fy * 1.6;
  ctx.beginPath();
  ctx.arc(cx - 4 + ex, headY + 1 + ey, 1.7, 0, Math.PI * 2);
  ctx.arc(cx + 4 + ex, headY + 1 + ey, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150, 80, 50, 0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx + ex, headY + 4.5 + ey, 3.4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Cheeks.
  ctx.fillStyle = 'rgba(240, 130, 110, 0.55)';
  ctx.beginPath();
  ctx.arc(cx - 7.5, headY + 4, 2.6, 0, Math.PI * 2);
  ctx.arc(cx + 7.5, headY + 4, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Scarf (warm orange, tails flutter).
  ctx.fillStyle = '#e8762a';
  roundRect(ctx, cx - 10, headY + 9, 20, 7, 3.5);
  ctx.fill();
  ctx.beginPath();
  const flutter = Math.sin(time * 5) * 2;
  ctx.moveTo(cx - 9, headY + 14);
  ctx.lineTo(cx - 15 - flutter, headY + 27);
  ctx.lineTo(cx - 6, headY + 25);
  ctx.closePath();
  ctx.fill();

  // Arm + lantern held toward facing.
  const handX = cx + fx * 19 + (fx === 0 ? 14 : 0);
  const handY = topY - 34 + fy * 7;
  ctx.strokeStyle = '#0e6e7c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + (fx === 0 ? 8 : fx * 8), topY - 40);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(handX, handY, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c49b';
  ctx.fill();

  const lx = handX + fx * 5;
  const ly = handY + 12 + Math.sin(time * 3.2) * 1.4;
  // Lantern halo.
  const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 40);
  halo.addColorStop(0, 'rgba(255, 214, 120, 0.8)');
  halo.addColorStop(1, 'rgba(255, 190, 80, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lx - 40, ly - 40, 80, 80);
  // Handle + cage + flame glass.
  ctx.strokeStyle = '#4a3a28';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(lx, ly - 11);
  ctx.stroke();
  ctx.fillStyle = '#5a4630';
  roundRect(ctx, lx - 8, ly - 12, 16, 5, 2);
  ctx.fill();
  roundRect(ctx, lx - 8, ly + 9, 16, 5, 2);
  ctx.fill();
  const glass = ctx.createRadialGradient(lx, ly, 1, lx, ly, 10);
  glass.addColorStop(0, '#fff3c4');
  glass.addColorStop(0.6, '#ffbe55');
  glass.addColorStop(1, '#e8762a');
  ctx.fillStyle = state.oil > 0 ? glass : '#3a4157';
  roundRect(ctx, lx - 6.5, ly - 8, 13, 17, 3);
  ctx.fill();
  ctx.strokeStyle = '#4a3a28';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lx, ly - 8);
  ctx.lineTo(lx, ly + 9);
  ctx.stroke();
}

export function paintDarkness(ctx, state, time) {
  const k = state.keeper;
  const cx = VIEW.mazeX + (k.px + 0.5) * VIEW.cellW;
  const cy = VIEW.mazeY + (k.py + 0.5) * VIEW.cellH;
  const r = lanternRadius(state.oil, time);
  // Translucent dusk darkness with a lantern hole: strong enough to
  // feel the oil draining, never so strong the maze/goal/mechanic hide.
  const g = ctx.createRadialGradient(cx, cy, r * 0.35, cx, cy, r * 1.9);
  g.addColorStop(0, 'rgba(8, 10, 34, 0)');
  g.addColorStop(0.55, 'rgba(8, 10, 34, 0.22)');
  g.addColorStop(1, 'rgba(8, 10, 34, 0.5)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Fireflies drifting over the hedges.
  for (let i = 0; i < 26; i++) {
    const fx = VIEW.mazeX + hash2(i, 83) * VIEW.mazeW
      + Math.sin(time * 0.6 + i * 2.1) * 16;
    const fy = VIEW.mazeY + hash2(i, 89) * VIEW.mazeH
      + Math.cos(time * 0.8 + i * 1.3) * 11;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + i * 2.7));
    ctx.beginPath();
    ctx.arc(fx, fy, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 240, 160, ${0.75 * tw})`;
    ctx.fill();
  }
}

// Label pills for the usable-looking hotspots. Painted AFTER the
// hedges so nothing clips them; x is clamped inside the maze width.
export function paintHotspotLabels(ctx, state) {
  // Priority order: the way out and the gate claim their spots first,
  // braziers shuffle around them.
  const labels = [];
  labels.push({ cell: state.maze.exit, text: 'WAY OUT', dy: -42 });
  labels.push({
    cell: state.maze.gate,
    text: state.gateOpen ? 'IVY GATE — OPEN' : 'IVY GATE — LOCKED',
    dy: -44,
  });
  if (!state.hasKey) labels.push({ cell: state.maze.key, text: 'BRASS KEY', dy: -34 });
  labels.push({ cell: state.maze.statue, text: 'GARDENER STATUE', dy: -52 });
  for (const b of state.maze.braziers) {
    labels.push({ cell: b, text: 'BRAZIER · REFILL OIL', dy: -46 });
  }

  ctx.save();
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Place each pill above its hotspot, but never over another pill or
  // over the keeper: try below, then further above/below, until clear.
  const placed = [];
  const keeperRect = {
    x: VIEW.mazeX + state.keeper.px * VIEW.cellW - 6,
    y: VIEW.mazeY + state.keeper.py * VIEW.cellH - 18,
    w: VIEW.cellW + 12,
    h: VIEW.cellH + 26,
  };
  const overlaps = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  for (const label of labels) {
    const c = cellCenter(label.cell.x, label.cell.y);
    const w = ctx.measureText(label.text).width + 20;
    const h = 22;
    const clampX = (x) =>
      Math.max(VIEW.mazeX + 4, Math.min(x, VIEW.mazeX + VIEW.mazeW - w - 4));
    const candidates = [label.dy, 46, -72, 70, 94, -96].map((dy) => ({
      x: clampX(c.x - w / 2),
      y: Math.max(VIEW.mazeY + 4, Math.min(c.y + dy - h / 2, VIEW.mazeY + VIEW.mazeH - h - 4)),
      w,
      h,
    }));
    // Sideways escapes for the crowded north-east corner.
    candidates.push(
      { x: clampX(c.x - w - 30), y: candidates[0].y, w, h },
      { x: clampX(c.x - w - 30), y: candidates[1].y, w, h },
    );
    const rect = candidates.find(
      (cand) => !overlaps(cand, keeperRect) && !placed.some((p) => overlaps(cand, p)),
    ) || candidates[0];
    placed.push(rect);
    const { x, y } = rect;
    ctx.fillStyle = 'rgba(16, 18, 40, 0.88)';
    roundRect(ctx, x, y, w, h, 11);
    ctx.fill();
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(label.text, x + w / 2, y + h / 2 + 0.5);
  }
  ctx.restore();
}

export { DIR_NAMES };
