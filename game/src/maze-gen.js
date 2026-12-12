// Maze generation for the Sunken Garden.
//
// A 17x11 hedge maze carved by a recursive backtracker from the keeper's
// start in the south-west corner, with a handful of extra loops knocked
// through so the garden is not one single corridor. The way out sits in
// the north-east corner; the ivy gate is its sole approach cell, so the
// brass key (hidden in the farthest dead end) is always required. Three
// braziers and five drowned-star gems are spread by walking distance,
// and the gardener statue stands at the garden's heart.

export const COLS = 17;
export const ROWS = 11;

export const DIRS = {
  N: { dx: 0, dy: -1, opp: 'S' },
  E: { dx: 1, dy: 0, opp: 'W' },
  S: { dx: 0, dy: 1, opp: 'N' },
  W: { dx: -1, dy: 0, opp: 'E' },
};
export const DIR_NAMES = Object.keys(DIRS);

// mulberry32: tiny deterministic PRNG, so a seed always grows the
// same garden (the screenshots and the tests rely on that).
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cellAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  return maze.cells[y * maze.cols + x];
}

function freshCells(cols, rows) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { N: true, E: true, S: true, W: true } });
    }
  }
  return cells;
}

function knockWall(maze, cell, dirName) {
  const d = DIRS[dirName];
  const other = cellAt(maze, cell.x + d.dx, cell.y + d.dy);
  if (!other) return false;
  cell.walls[dirName] = false;
  other.walls[d.opp] = false;
  return true;
}

function raiseWall(maze, cell, dirName) {
  const d = DIRS[dirName];
  const other = cellAt(maze, cell.x + d.dx, cell.y + d.dy);
  cell.walls[dirName] = true;
  if (other) other.walls[d.opp] = true;
}

// Breadth-first walking distances from a cell, honouring walls.
// `blocked` is an optional Set of "x,y" keys treated as impassable.
export function distancesFrom(maze, from, blocked = null) {
  const dist = new Map();
  const key = (x, y) => `${x},${y}`;
  if (blocked && blocked.has(key(from.x, from.y))) return dist;
  dist.set(key(from.x, from.y), 0);
  const queue = [{ x: from.x, y: from.y }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const cell = cellAt(maze, cur.x, cur.y);
    const d0 = dist.get(key(cur.x, cur.y));
    for (const name of DIR_NAMES) {
      if (cell.walls[name]) continue;
      const d = DIRS[name];
      const nx = cur.x + d.dx;
      const ny = cur.y + d.dy;
      if (!cellAt(maze, nx, ny)) continue;
      if (blocked && blocked.has(key(nx, ny))) continue;
      if (dist.has(key(nx, ny))) continue;
      dist.set(key(nx, ny), d0 + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

// Pick `count` cells spread far apart (greedy max-min over walking
// distance), skipping anything in `taken`. Deterministic: ties break
// toward the cell farthest from the start, then scan order.
function spreadCells(maze, count, taken, distFromStart) {
  const picked = [];
  const blocked = new Set(taken);
  for (let n = 0; n < count; n++) {
    let best = null;
    let bestScore = -1;
    for (const cell of maze.cells) {
      const k = `${cell.x},${cell.y}`;
      if (blocked.has(k)) continue;
      const dStart = distFromStart.get(k);
      if (dStart === undefined) continue;
      let nearest = dStart;
      for (const p of picked) {
        const dp = distancesFrom(maze, p).get(k);
        if (dp !== undefined && dp < nearest) nearest = dp;
      }
      const score = nearest * 1000 + dStart;
      if (score > bestScore) {
        bestScore = score;
        best = cell;
      }
    }
    if (!best) break;
    picked.push({ x: best.x, y: best.y });
    blocked.add(`${best.x},${best.y}`);
  }
  return picked;
}

export function placeGateAndKey(maze) {
  const exit = { x: COLS - 1, y: 0 };
  const exitCell = cellAt(maze, exit.x, exit.y);

  // The gate is the exit's sole approach: choose the neighbour that is
  // reachable from the start without stepping through the exit (the
  // farther one, for a longer final approach), open its wall into the
  // exit, and seal every other entrance.
  const noExit = new Set([`${exit.x},${exit.y}`]);
  const distNoExit = distancesFrom(maze, maze.start, noExit);
  const neighbours = DIR_NAMES
    .map((name) => {
      const d = DIRS[name];
      const cell = cellAt(maze, exit.x + d.dx, exit.y + d.dy);
      return cell ? { name, cell } : null;
    })
    .filter(Boolean);
  let gatePick = null;
  for (const nb of neighbours) {
    const d = distNoExit.get(`${nb.cell.x},${nb.cell.y}`);
    if (d === undefined) continue;
    if (!gatePick || d > gatePick.dist) gatePick = { ...nb, dist: d };
  }
  // A connected maze always leaves at least one reachable neighbour.
  const gate = { x: gatePick.cell.x, y: gatePick.cell.y };
  for (const nb of neighbours) {
    if (nb.cell.x === gate.x && nb.cell.y === gate.y) {
      knockWall(maze, exitCell, nb.name);
    } else {
      raiseWall(maze, exitCell, nb.name);
    }
  }

  // Everything the keeper must reach before the gate: BFS that treats
  // the gate and the exit as impassable.
  const sealed = new Set([`${gate.x},${gate.y}`, `${exit.x},${exit.y}`]);
  const dist = distancesFrom(maze, maze.start, sealed);

  const statue = { x: 8, y: 5 };
  const taken = new Set([
    `${maze.start.x},${maze.start.y}`,
    `${gate.x},${gate.y}`,
    `${exit.x},${exit.y}`,
    `${statue.x},${statue.y}`,
  ]);

  // The brass key hides in the farthest dead end the keeper can reach
  // without the gate; fall back to the farthest reachable cell.
  let key = null;
  let keyDist = -1;
  for (const cell of maze.cells) {
    const k = `${cell.x},${cell.y}`;
    if (taken.has(k)) continue;
    const d = dist.get(k);
    if (d === undefined) continue;
    const open = DIR_NAMES.filter((name) => !cell.walls[name]).length;
    const score = d + (open === 1 ? 10000 : 0);
    if (score > keyDist) {
      keyDist = score;
      key = { x: cell.x, y: cell.y };
    }
  }
  taken.add(`${key.x},${key.y}`);

  const braziers = spreadCells(maze, 3, taken, dist);
  for (const b of braziers) taken.add(`${b.x},${b.y}`);
  const gems = spreadCells(maze, 5, taken, dist);

  maze.exit = exit;
  maze.gate = gate;
  maze.key = key;
  maze.statue = statue;
  maze.braziers = braziers;
  maze.gems = gems;
  return maze;
}

export function generateGardenMaze(seed) {
  const rand = seededRandom(seed);
  const maze = {
    cols: COLS,
    rows: ROWS,
    cells: freshCells(COLS, ROWS),
    start: { x: 0, y: ROWS - 1 },
    exit: null,
    gate: null,
    key: null,
    statue: null,
    braziers: [],
    gems: [],
  };

  // Recursive backtracker (iterative) from the start corner.
  const visited = new Set([`${maze.start.x},${maze.start.y}`]);
  const stack = [cellAt(maze, maze.start.x, maze.start.y)];
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const name of DIR_NAMES) {
      const d = DIRS[name];
      const next = cellAt(maze, cur.x + d.dx, cur.y + d.dy);
      if (next && !visited.has(`${next.x},${next.y}`)) options.push({ name, next });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[Math.floor(rand() * options.length)];
    knockWall(maze, cur, pick.name);
    visited.add(`${pick.next.x},${pick.next.y}`);
    stack.push(pick.next);
  }

  // Carve ~14 loops so there are real route choices (and detours worth
  // a drowned star). Only interior walls, never the garden boundary.
  let carved = 0;
  let guard = 0;
  while (carved < 14 && guard < 400) {
    guard++;
    const x = Math.floor(rand() * COLS);
    const y = Math.floor(rand() * ROWS);
    const name = DIR_NAMES[Math.floor(rand() * DIR_NAMES.length)];
    const cell = cellAt(maze, x, y);
    const d = DIRS[name];
    if (!cellAt(maze, x + d.dx, y + d.dy)) continue;
    if (!cell.walls[name]) continue;
    knockWall(maze, cell, name);
    carved++;
  }

  return placeGateAndKey(maze);
}
