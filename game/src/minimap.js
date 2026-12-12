// The parchment map. It starts blank and inks itself in around the
// keeper as she walks — hedges, braziers, stars and the brass key all
// appear once seen. The way out is marked from the start: the keeper
// knows where freedom is, just not the way there.

import { COLS, ROWS, DIRS, DIR_NAMES, cellAt } from './maze-gen.js';

export const REVEAL_RADIUS = 2;

export function revealAround(state) {
  const { keeper } = state;
  for (let y = keeper.y - REVEAL_RADIUS; y <= keeper.y + REVEAL_RADIUS; y++) {
    for (let x = keeper.x - REVEAL_RADIUS; x <= keeper.x + REVEAL_RADIUS; x++) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      if (Math.abs(x - keeper.x) + Math.abs(y - keeper.y) > REVEAL_RADIUS + 1) continue;
      state.seen.add(`${x},${y}`);
    }
  }
  return state.seen;
}

export function mapFraction(state) {
  return Math.min(1, state.seen.size / (COLS * ROWS));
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

// Draw the parchment panel at (x, y) sized w x h.
export function inkMapCanvas(ctx, state, x, y, w, h) {
  const maze = state.maze;
  // Parchment card.
  ctx.save();
  ctx.fillStyle = '#e9d9ae';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6d35';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(138, 109, 53, 0.16)';
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 9);
  ctx.fill();

  // Header: title left, inked percentage right — never overlapping.
  const pct = Math.round(mapFraction(state) * 100);
  ctx.fillStyle = '#4a3410';
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MAP — fills as you walk', x + 14, y + 20);
  ctx.textAlign = 'right';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`${pct}% inked`, x + w - 14, y + 20);

  // Grid area under the header.
  const gx = x + 14;
  const gy = y + 36;
  const gw = w - 28;
  const gh = h - 50;
  const cw = gw / COLS;
  const ch = gh / ROWS;

  // Seen cells get a wash of ink; unseen stay blank parchment.
  for (let cy = 0; cy < ROWS; cy++) {
    for (let cx = 0; cx < COLS; cx++) {
      if (!state.seen.has(`${cx},${cy}`)) continue;
      ctx.fillStyle = 'rgba(94, 122, 74, 0.30)';
      ctx.fillRect(gx + cx * cw, gy + cy * ch, cw, ch);
    }
  }

  // Inked hedges for seen cells.
  ctx.strokeStyle = '#33502a';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let cy = 0; cy < ROWS; cy++) {
    for (let cx = 0; cx < COLS; cx++) {
      if (!state.seen.has(`${cx},${cy}`)) continue;
      const cell = cellAt(maze, cx, cy);
      const px = gx + cx * cw;
      const py = gy + cy * ch;
      for (const name of DIR_NAMES) {
        if (!cell.walls[name]) continue;
        ctx.moveTo(px + (name === 'E' ? cw : 0), py + (name === 'S' ? ch : 0));
        ctx.lineTo(
          px + (name === 'W' ? 0 : cw),
          py + (name === 'N' ? 0 : ch),
        );
      }
    }
  }
  ctx.stroke();

  const dot = (cell, fill, r) => {
    ctx.beginPath();
    ctx.arc(gx + (cell.x + 0.5) * cw, gy + (cell.y + 0.5) * ch, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(58, 40, 8, 0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
  };
  const seenCell = (cell) => state.seen.has(`${cell.x},${cell.y}`);

  for (const b of maze.braziers) if (seenCell(b)) dot(b, '#e8762a', 4);
  maze.gems.forEach((g, i) => {
    if (seenCell(g) && !state.gems[i]) dot(g, '#2a9db8', 3.4);
  });
  if (!state.hasKey && seenCell(maze.key)) dot(maze.key, '#c99700', 4.4);
  if (seenCell(maze.gate)) dot(maze.gate, state.gateOpen ? '#4d9b4d' : '#7a4a21', 4);

  // The way out is always marked, seen or not.
  const ex = gx + (maze.exit.x + 0.5) * cw;
  const ey = gy + (maze.exit.y + 0.5) * ch;
  ctx.beginPath();
  ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd94d';
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#4a3410';
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'right';
  // Below-left of the dot, so it never collides with the header row.
  ctx.fillText('EXIT', ex - 9, ey + 11);

  // Keeper dot with a white ring so she is findable at a glance.
  const kx = gx + (state.keeper.x + 0.5) * cw;
  const ky = gy + (state.keeper.y + 0.5) * ch;
  ctx.beginPath();
  ctx.arc(kx, ky, 5.6, 0, Math.PI * 2);
  ctx.fillStyle = '#0e7c86';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

// Re-exported for painters that need direction deltas alongside the map.
export { DIRS };
