// minimap.js — the map that fills as you go. Cells ink themselves in
// within lantern reach of the keeper; the parchment panel on the right
// shows hedges, the exit, braziers, the key (once seen), and you.
// The brief asks for this in screenshots, so it is big and labelled.

import { COLS, ROWS, cellAt } from './maze-gen.js';

export function revealAround(garden, cx, cy, radius = 2) {
  let newly = 0;
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      const cell = cellAt(garden.cells, x, y);
      if (cell && !cell.seen && Math.abs(x - cx) + Math.abs(y - cy) <= radius + 1) {
        cell.seen = true;
        newly++;
      }
    }
  }
  return newly;
}

export function mapFraction(garden) {
  const seen = garden.cells.filter((c) => c.seen).length;
  return seen / garden.cells.length;
}

export function inkMapCanvas(ctx, garden, state, panel) {
  const { x, y, w } = panel;
  const cell = Math.floor(w / COLS);
  const mapH = cell * ROWS;
  // Parchment.
  const paper = ctx.createLinearGradient(0, y, 0, y + mapH + 44);
  paper.addColorStop(0, '#f4e3bb');
  paper.addColorStop(1, '#e3c88f');
  ctx.fillStyle = paper;
  ctx.beginPath(); ctx.roundRect(x - 8, y - 34, w + 16, mapH + 52, 12); ctx.fill();
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - 8, y - 34, w + 16, mapH + 52, 12); ctx.stroke();
  ctx.fillStyle = '#5a4218';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP — fills as you walk', x, y - 12);
  const frac = mapFraction(garden);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(frac * 100)}% inked`, x + w, y - 12);
  ctx.textAlign = 'left';

  for (const c of garden.cells) {
    const px = x + c.x * cell;
    const py = y + c.y * cell;
    if (!c.seen) {
      ctx.fillStyle = 'rgba(90,70,40,0.20)';
      ctx.fillRect(px, py, cell, cell);
      continue;
    }
    ctx.fillStyle = '#b9d6e8'; // flooded path on parchment
    ctx.fillRect(px, py, cell, cell);
    ctx.strokeStyle = '#2e6b46';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    if (c.walls[0]) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + cell, py); ctx.stroke(); }
    if (c.walls[1]) { ctx.beginPath(); ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); ctx.stroke(); }
    if (c.walls[2]) { ctx.beginPath(); ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); ctx.stroke(); }
    if (c.walls[3]) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + cell); ctx.stroke(); }
  }
  const dot = (cx, cy, color, r = 4.5) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + (cx + 0.5) * cell, y + (cy + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const b of garden.braziers) if (cellAt(garden.cells, b.x, b.y).seen) dot(b.x, b.y, '#ff8a3d');
  for (const g of garden.gems) if (!g.taken && cellAt(garden.cells, g.x, g.y).seen) dot(g.x, g.y, '#12a5c4', 3.6);
  if (!state.hasKey && cellAt(garden.cells, garden.key.x, garden.key.y).seen) dot(garden.key.x, garden.key.y, '#d99a16', 5);
  // Exit is always marked — a way out worth finding, glowing on the map.
  const ex = x + (garden.exit.x + 0.5) * cell;
  const ey = y + (garden.exit.y + 0.5) * cell;
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(ex, ey, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a12';
  ctx.font = '800 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', ex - 15, ey + 17);
  // Keeper.
  const kx = x + (state.player.cellX + 0.5) * cell;
  const ky = y + (state.player.cellY + 0.5) * cell;
  ctx.fillStyle = '#0f4c5c';
  ctx.beginPath(); ctx.arc(kx, ky, 6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(kx, ky, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.textAlign = 'left';
  return mapH;
}
