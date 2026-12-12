// maze-gen.js — the sunken garden itself: a seeded hedge maze with loops,
// a locked ivy gate on the way out, a brass key hidden off the true path,
// braziers that refill lantern oil, and gems worth detouring for.
//
// The grid is cells; walls live between cells. A cell is {x, y, walls:[N,E,S,W],
// seen}. Generation is a recursive-backtracker walk, then a few walls are
// knocked down so the garden has loops — a maze with only dead ends is a
// corridor, a maze with loops is a place.

export const COLS = 17;
export const ROWS = 11;

// Deterministic PRNG (mulberry32) so a seed always grows the same garden.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRS = [
  { dx: 0, dy: -1, wall: 0, opposite: 2 }, // north
  { dx: 1, dy: 0, wall: 1, opposite: 3 },  // east
  { dx: 0, dy: 1, wall: 2, opposite: 0 },  // south
  { dx: -1, dy: 0, wall: 3, opposite: 1 }, // west
];
export { DIRS };

export function cellAt(cells, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return cells[y * COLS + x];
}

export function generateGardenMaze(seed) {
  const rand = seededRandom(seed);
  const cells = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      cells.push({ x, y, walls: [true, true, true, true], seen: false, visited: false });
    }
  }
  // Recursive backtracker from the south-west corner where the keeper enters.
  const stack = [cellAt(cells, 0, ROWS - 1)];
  stack[0].visited = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, next: cellAt(cells, cur.x + d.dx, cur.y + d.dy) }))
      .filter(({ next }) => next && !next.visited);
    if (!options.length) { stack.pop(); continue; }
    const { d, next } = options[Math.floor(rand() * options.length)];
    cur.walls[d.wall] = false;
    next.walls[d.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
  carveLoops(cells, rand, 14);
  const placed = placeGateAndKey(cells, rand);
  return { cells, seed, ...placed };
}

// Knock down a handful of interior walls so routes loop back on themselves.
export function carveLoops(cells, rand, count) {
  let carved = 0;
  let guard = 0;
  while (carved < count && guard++ < 400) {
    const x = Math.floor(rand() * COLS);
    const y = Math.floor(rand() * ROWS);
    const d = DIRS[Math.floor(rand() * 4)];
    const a = cellAt(cells, x, y);
    const b = cellAt(cells, x + d.dx, y + d.dy);
    if (!b || !a.walls[d.wall]) continue;
    a.walls[d.wall] = false;
    b.walls[d.opposite] = false;
    carved++;
  }
  return carved;
}

// Breadth-first distances from a cell, honouring walls. Used to put the
// exit far away, the key off the direct line, and braziers along the way.
export function distancesFrom(cells, sx, sy) {
  const dist = new Array(COLS * ROWS).fill(-1);
  const queue = [[sx, sy]];
  dist[sy * COLS + sx] = 0;
  while (queue.length) {
    const [x, y] = queue.shift();
    const cell = cellAt(cells, x, y);
    for (const d of DIRS) {
      if (cell.walls[d.wall]) continue;
      const nx = x + d.dx, ny = y + d.dy;
      if (!cellAt(cells, nx, ny) || dist[ny * COLS + nx] >= 0) continue;
      dist[ny * COLS + nx] = dist[y * COLS + x] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
}

// The way out sits in the far north-east; the ivy gate guards its only
// approach cell. The brass key hides in a dead end. Braziers and gems
// scatter where a walker will actually pass them.
export function placeGateAndKey(cells, rand) {
  const start = { x: 0, y: ROWS - 1 };
  const exit = { x: COLS - 1, y: 0 };
  const dist = distancesFrom(cells, start.x, start.y);

  // Gate cell: a neighbour of the exit that the path must cross. Seal every
  // other entrance to the exit so the gate is the only way in.
  const exitCell = cellAt(cells, exit.x, exit.y);
  const approaches = DIRS
    .map((d) => ({ d, cell: cellAt(cells, exit.x + d.dx, exit.y + d.dy) }))
    .filter(({ d, cell }) => cell && !exitCell.walls[d.wall]);
  const gateApproach = approaches[0];
  for (const { d, cell } of approaches.slice(1)) {
    exitCell.walls[d.wall] = true;
    cell.walls[d.opposite] = true;
  }
  const gate = { x: gateApproach.cell.x, y: gateApproach.cell.y };

  // Key: the reachable dead end farthest from the start that is not the gate.
  let key = null;
  let keyDist = -1;
  for (const cell of cells) {
    const open = cell.walls.filter((w) => !w).length;
    const d = dist[cell.y * COLS + cell.x];
    if (open === 1 && d > keyDist && !(cell.x === gate.x && cell.y === gate.y)
        && !(cell.x === start.x && cell.y === start.y)) {
      key = { x: cell.x, y: cell.y };
      keyDist = d;
    }
  }

  // Braziers: three cells spread along the distance gradient.
  const byDist = cells
    .filter((c) => dist[c.y * COLS + c.x] > 4)
    .sort((a, b) => dist[a.y * COLS + a.x] - dist[b.y * COLS + b.x]);
  const braziers = [0.3, 0.55, 0.8].map((f) => {
    const c = byDist[Math.floor(f * (byDist.length - 1))];
    return { x: c.x, y: c.y, lit: true };
  });

  // Gems: five dead ends or far corners, never on start/key/gate/exit.
  const taken = new Set([start, exit, gate, key].map((p) => `${p.x},${p.y}`));
  const gems = [];
  const shuffled = [...cells].sort(() => rand() - 0.5);
  for (const cell of shuffled) {
    if (gems.length >= 5) break;
    const id = `${cell.x},${cell.y}`;
    if (taken.has(id) || dist[cell.y * COLS + cell.x] < 6) continue;
    gems.push({ x: cell.x, y: cell.y, taken: false });
    taken.add(id);
  }

  // The gardener statue watches the middle of the garden.
  const statue = { x: Math.floor(COLS / 2), y: Math.floor(ROWS / 2) };
  return { start, exit, gate, key, braziers, gems, statue, solutionSteps: dist[exit.y * COLS + exit.x] };
}
