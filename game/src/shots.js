// shots.js — staged screenshot states (?shot=cover|explore|gate|escape).
// Each state is a real moment of the real game on a fixed seed: the
// keeper is walked along the true solution path so the minimap inks
// exactly as it would in play, then oil, clock and steps are set to the
// moment being shown. Screenshots are renders of this code, never mockups.

import { COLS, DIRS, cellAt, generateGardenMaze } from './maze-gen.js';
import { makeLantern } from './lantern.js';
import { makeKeeper } from './player.js';
import { revealAround, mapFraction } from './minimap.js';

export const SHOT_SEED = 20261212;

// Breadth-first true path from start to a target cell.
export function solutionPath(garden, tx, ty) {
  const prev = new Map();
  const queue = [[garden.start.x, garden.start.y]];
  prev.set(`${garden.start.x},${garden.start.y}`, null);
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) break;
    const cell = cellAt(garden.cells, x, y);
    for (const d of DIRS) {
      if (cell.walls[d.wall]) continue;
      const nx = x + d.dx, ny = y + d.dy;
      const id = `${nx},${ny}`;
      if (!cellAt(garden.cells, nx, ny) || prev.has(id)) continue;
      prev.set(id, [x, y]);
      queue.push([nx, ny]);
    }
  }
  const path = [];
  let cur = [tx, ty];
  while (cur) {
    path.unshift(cur);
    cur = prev.get(`${cur[0]},${cur[1]}`);
  }
  return path;
}

function baseState(seed) {
  const garden = generateGardenMaze(seed);
  return {
    garden,
    player: makeKeeper(garden),
    lantern: makeLantern(),
    phase: 'playing',
    steps: 0,
    elapsed: 0,
    gems: 0,
    hasKey: false,
    keyAnnounced: false,
    gateOpen: false,
    gateSwing: 0,
    refills: 0,
    justRefilled: false,
    justGotGem: false,
    atGate: false,
    mapFrac: 0,
    best: null,
    seed,
  };
}

// Walk the keeper along a path, inking the map as real play would.
function walkAlong(state, path, upto) {
  const slice = path.slice(0, upto + 1);
  for (const [x, y] of slice) revealAround(state.garden, x, y, 2);
  const [x, y] = slice[slice.length - 1];
  const [px, py] = slice[Math.max(0, slice.length - 2)];
  state.player.cellX = x; state.player.cellY = y;
  state.player.px = x; state.player.py = y;
  state.player.facing = { x: Math.sign(x - px) || 1, y: Math.sign(y - py) };
  state.mapFrac = mapFraction(state.garden);
  return slice.length - 1;
}

export function stagedShot(name) {
  const state = baseState(SHOT_SEED);
  const { garden } = state;
  const toExit = solutionPath(garden, garden.exit.x, garden.exit.y);
  const toKey = solutionPath(garden, garden.key.x, garden.key.y);

  if (name === 'cover') {
    // Mid-garden moment: lantern bright, statue watching, gate glowing far.
    const steps = walkAlong(state, toExit, Math.floor(toExit.length * 0.42));
    state.steps = steps + 18;
    state.elapsed = 72;
    state.lantern.oil = 78;
    state.gems = 2;
    garden.gems[0].taken = true; garden.gems[1].taken = true;
  } else if (name === 'explore') {
    // Oil low, brazier in reach, map half inked, key still hidden.
    const steps = walkAlong(state, toKey, Math.floor(toKey.length * 0.8));
    state.steps = steps + 26;
    state.elapsed = 118;
    state.lantern.oil = 34;
    state.gems = 1;
    garden.gems[0].taken = true;
  } else if (name === 'gate') {
    // Key held, ivy gate swinging open, oil dying, exit light through gap.
    walkAlong(state, toKey, toKey.length - 1);
    const steps = walkAlong(state, toExit, toExit.length - 3);
    state.steps = steps + 44;
    state.elapsed = 167;
    state.lantern.oil = 22;
    state.hasKey = true;
    state.keyAnnounced = true;
    state.gateOpen = true;
    state.gateSwing = 0.55;
    state.refills = 1;
    state.gems = 3;
    garden.gems.slice(0, 3).forEach((g) => { g.taken = true; });
  } else if (name === 'escape') {
    // Finish card over the fully inked map: timed and counted, proved.
    const steps = walkAlong(state, toExit, toExit.length - 1);
    for (const cell of garden.cells) cell.seen = true;
    state.mapFrac = 1;
    state.steps = steps + 51;
    state.elapsed = 198;
    state.lantern.oil = 41;
    state.hasKey = true;
    state.keyAnnounced = true;
    state.gateOpen = true;
    state.gateSwing = 1;
    state.refills = 2;
    state.gems = 4;
    garden.gems.slice(0, 4).forEach((g) => { g.taken = true; });
    state.phase = 'escaped';
    state.best = { time: 214, steps: state.steps + 9 };
  } else {
    return null;
  }
  state.mapFrac = mapFraction(garden);
  return state;
}

export { baseState, COLS };
