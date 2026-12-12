// Staged screenshot states. Each shot walks the keeper through the
// real garden (a depth-first wander along open paths, inking the
// parchment map exactly as play does), then sets oil / clock / steps /
// stars to the moment being shown. Same seed, same garden, same shots
// every time — the cover is the mid-garden moment, not a mock-up.

import { COLS, ROWS, DIR_NAMES, DIRS, cellAt, generateGardenMaze } from './maze-gen.js';
import { OIL_MAX } from './lantern.js';
import { makeKeeper } from './player.js';
import { revealAround, mapFraction } from './minimap.js';

export const SHOT_SEED = 20261212;
const SHOT_BEST = 139; // 2:19 — a believable standing record

export function baseState(seed = SHOT_SEED) {
  const maze = generateGardenMaze(seed);
  const state = {
    maze,
    keeper: makeKeeper(maze.start),
    oil: OIL_MAX,
    steps: 0,
    clock: 0,
    time: 12.34,
    gems: maze.gems.map(() => false),
    hasKey: false,
    hasFlask: false,
    gateOpen: false,
    gateSwing: 0,
    phase: 'playing',
    seen: new Set(),
    best: SHOT_BEST,
    staged: false,
  };
  revealAround(state);
  return state;
}

// Shortest open path between two cells (BFS), honouring walls and an
// optional blocked set. Returns the cell list including both ends.
export function pathBetween(maze, from, to, blocked = null) {
  const key = (c) => `${c.x},${c.y}`;
  const prev = new Map([[key(from), null]]);
  const queue = [{ x: from.x, y: from.y }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === to.x && cur.y === to.y) break;
    const cell = cellAt(maze, cur.x, cur.y);
    for (const name of DIR_NAMES) {
      if (cell.walls[name]) continue;
      const d = DIRS[name];
      const next = { x: cur.x + d.dx, y: cur.y + d.dy };
      if (!cellAt(maze, next.x, next.y)) continue;
      if (blocked && blocked.has(key(next))) continue;
      if (prev.has(key(next))) continue;
      prev.set(key(next), cur);
      queue.push(next);
    }
  }
  if (!prev.has(key(to))) return null;
  const path = [];
  let cur = { x: to.x, y: to.y };
  while (cur) {
    path.unshift(cur);
    cur = prev.get(key(cur));
  }
  return path;
}

// The full solution: start → brass key → ivy gate → way out.
export function solutionPath(maze) {
  const sealed = new Set([`${maze.gate.x},${maze.gate.y}`, `${maze.exit.x},${maze.exit.y}`]);
  const toKey = pathBetween(maze, maze.start, maze.key, sealed);
  const toGate = pathBetween(maze, maze.key, maze.gate, new Set([`${maze.exit.x},${maze.exit.y}`]));
  const toExit = pathBetween(maze, maze.gate, maze.exit);
  if (!toKey || !toGate || !toExit) return null;
  return [...toKey, ...toGate.slice(1), ...toExit.slice(1)];
}

function applyCell(state, cell) {
  state.keeper.x = cell.x;
  state.keeper.y = cell.y;
  state.keeper.px = cell.x;
  state.keeper.py = cell.y;
  state.steps += 1;
  revealAround(state);
  const maze = state.maze;
  if (cell.x === maze.key.x && cell.y === maze.key.y) state.hasKey = true;
  maze.gems.forEach((g, i) => {
    if (g.x === cell.x && g.y === cell.y) state.gems[i] = true;
  });
  if (maze.braziers.some((b) => b.x === cell.x && b.y === cell.y)) {
    state.hasFlask = true;
  }
}

// Wander the garden depth-first (with backtracking) until the map is
// inked to `target` fraction, avoiding blocked cells. The keeper ends
// wherever the wander leaves her — a real position on a real walk.
function wanderUntil(state, target, blocked = new Set()) {
  const maze = state.maze;
  const key = (c) => `${c.x},${c.y}`;
  const visited = new Set([key(state.keeper)]);
  const parent = new Map();
  let guard = 0;
  while (mapFraction(state) < target && guard < 4000) {
    guard++;
    const cur = { x: state.keeper.x, y: state.keeper.y };
    const cell = cellAt(maze, cur.x, cur.y);
    let moved = false;
    // Prefer heading north-east, toward the way out, like a player.
    for (const name of ['E', 'N', 'W', 'S']) {
      if (cell.walls[name]) continue;
      const d = DIRS[name];
      const next = { x: cur.x + d.dx, y: cur.y + d.dy };
      if (!cellAt(maze, next.x, next.y)) continue;
      if (blocked.has(key(next)) || visited.has(key(next))) continue;
      visited.add(key(next));
      parent.set(key(next), cur);
      state.keeper.face = name;
      applyCell(state, next);
      moved = true;
      break;
    }
    if (moved) continue;
    const back = parent.get(key(cur));
    if (!back) break;
    applyCell(state, back);
  }
}

function setStars(state, n) {
  state.gems = state.maze.gems.map((_, i) => i < n);
}

export function stagedShot(name) {
  const state = baseState(SHOT_SEED);
  state.staged = true;
  const maze = state.maze;
  const gateKey = `${maze.gate.x},${maze.gate.y}`;
  const exitKey = `${maze.exit.x},${maze.exit.y}`;
  const keyKey = `${maze.key.x},${maze.key.y}`;

  if (name === 'cover') {
    // Mid-garden: map a third inked, two stars pocketed, key in hand.
    wanderUntil(state, 0.40, new Set([gateKey, exitKey]));
    state.oil = 78;
    state.clock = 47;
    state.steps = 38;
    setStars(state, 2);
    state.hasKey = true;
    state.hasFlask = true;
    state.keeper.face = 'E';
  } else if (name === 'explore') {
    // Deep in, oil low, key still hidden somewhere in a dead end.
    wanderUntil(state, 0.60, new Set([gateKey, exitKey, keyKey]));
    state.oil = 34;
    state.clock = 96;
    state.steps = 74;
    setStars(state, 1);
    state.hasKey = false;
    state.hasFlask = false;
    state.keeper.face = 'N';
  } else if (name === 'gate') {
    // The key turns: gate swinging open, lantern dying, map nearly full.
    wanderUntil(state, 0.97, new Set([exitKey]));
    applyCell(state, maze.gate);
    state.hasKey = true;
    state.hasFlask = true;
    state.gateOpen = true;
    state.gateSwing = 0.55;
    state.oil = 22;
    state.clock = 138;
    state.steps = 96;
    setStars(state, 3);
    state.keeper.face = maze.exit.x > maze.gate.x ? 'E' : 'N';
  } else if (name === 'escape') {
    // Out: full map, finish card, best escape on the books.
    wanderUntil(state, 1.0);
    applyCell(state, maze.exit);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) state.seen.add(`${x},${y}`);
    }
    state.hasKey = true;
    state.hasFlask = true;
    state.gateOpen = true;
    state.gateSwing = 1;
    state.phase = 'escaped';
    state.oil = 18;
    state.clock = 151;
    state.steps = 104;
    setStars(state, 4);
    state.best = SHOT_BEST;
    state.keeper.face = 'E';
  }
  return state;
}

export const SHOT_NAMES = ['cover', 'explore', 'gate', 'escape'];
