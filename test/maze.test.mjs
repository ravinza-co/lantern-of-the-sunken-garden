// Proof tests for Lantern of the Sunken Garden (node --test).
// The garden must always be solvable, the ivy gate must be the way
// out's sole approach, the key must be reachable without the gate,
// and the full loop — locked gate, key, open gate, escape — must work.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  COLS, ROWS, DIR_NAMES, DIRS, cellAt, generateGardenMaze, distancesFrom,
} from '../game/src/maze-gen.js';
import { OIL_MAX, burnOil, refillAtBrazier, lanternRadius, oilState } from '../game/src/lantern.js';
import { makeKeeper, moveKeeper, glideKeeper } from '../game/src/player.js';
import { revealAround, mapFraction } from '../game/src/minimap.js';
import { statueLine, STATUE_LINES } from '../game/src/dialogue.js';
import { baseState, stagedShot, solutionPath, pathBetween, SHOT_SEED } from '../game/src/shots.js';

const SEEDS = [SHOT_SEED, 1, 42, 777, 20260101, 987654321];

function dirBetween(from, to) {
  for (const name of DIR_NAMES) {
    const d = DIRS[name];
    if (from.x + d.dx === to.x && from.y + d.dy === to.y) return name;
  }
  throw new Error(`cells not adjacent: ${JSON.stringify(from)} -> ${JSON.stringify(to)}`);
}

test('garden is solvable across seeds: key, gate, exit all reachable in order', () => {
  for (const seed of SEEDS) {
    const maze = generateGardenMaze(seed);
    const path = solutionPath(maze);
    assert.ok(path, `seed ${seed}: solution path exists`);
    assert.deepEqual(path[0], maze.start);
    assert.deepEqual(path[path.length - 1], maze.exit);
    assert.ok(path.some((c) => c.x === maze.key.x && c.y === maze.key.y), 'path visits key');
    assert.ok(path.some((c) => c.x === maze.gate.x && c.y === maze.gate.y), 'path visits gate');
    // Every step crosses an open wall.
    for (let i = 1; i < path.length; i++) {
      const dir = dirBetween(path[i - 1], path[i]);
      assert.equal(cellAt(maze, path[i - 1].x, path[i - 1].y).walls[dir], false);
    }
  }
});

test('ivy gate is the sole approach to the way out', () => {
  for (const seed of SEEDS) {
    const maze = generateGardenMaze(seed);
    const exitCell = cellAt(maze, maze.exit.x, maze.exit.y);
    const open = DIR_NAMES.filter((name) => !exitCell.walls[name]);
    assert.equal(open.length, 1, `seed ${seed}: exactly one entrance`);
    const d = DIRS[open[0]];
    assert.deepEqual(
      { x: maze.exit.x + d.dx, y: maze.exit.y + d.dy },
      maze.gate,
      'the one entrance leads from the gate cell',
    );
    // Without the gate cell, the exit is unreachable.
    const blocked = new Set([`${maze.gate.x},${maze.gate.y}`]);
    const dist = distancesFrom(maze, maze.start, blocked);
    assert.equal(dist.has(`${maze.exit.x},${maze.exit.y}`), false);
    // The key is reachable without passing the gate.
    assert.ok(dist.has(`${maze.key.x},${maze.key.y}`), 'key reachable pre-gate');
  }
});

test('placement: 3 braziers, 5 gems, statue centred, nothing overlapping', () => {
  for (const seed of SEEDS) {
    const maze = generateGardenMaze(seed);
    assert.equal(maze.braziers.length, 3);
    assert.equal(maze.gems.length, 5);
    assert.deepEqual(maze.statue, { x: 8, y: 5 });
    assert.deepEqual(maze.exit, { x: COLS - 1, y: 0 });
    assert.deepEqual(maze.start, { x: 0, y: ROWS - 1 });
    const spots = [maze.start, maze.exit, maze.gate, maze.key, maze.statue,
      ...maze.braziers, ...maze.gems];
    const keys = spots.map((c) => `${c.x},${c.y}`);
    assert.equal(new Set(keys).size, keys.length, `seed ${seed}: all distinct`);
    // Braziers and gems are all reachable before the gate.
    const blocked = new Set([`${maze.gate.x},${maze.gate.y}`, `${maze.exit.x},${maze.exit.y}`]);
    const dist = distancesFrom(maze, maze.start, blocked);
    for (const spot of [...maze.braziers, ...maze.gems]) {
      assert.ok(dist.has(`${spot.x},${spot.y}`), `reachable ${spot.x},${spot.y}`);
    }
  }
});

test('determinism: same seed grows the same garden', () => {
  const a = generateGardenMaze(SHOT_SEED);
  const b = generateGardenMaze(SHOT_SEED);
  assert.deepEqual(a, b);
  const c = generateGardenMaze(SHOT_SEED + 1);
  assert.notDeepEqual(a.cells, c.cells);
});

test('full loop: gate refuses without key, key opens it, keeper escapes', () => {
  const state = baseState(SHOT_SEED);
  const maze = state.maze;

  // Walk to the gate's doorstep without the key: locked.
  const sealed = new Set([`${maze.exit.x},${maze.exit.y}`, `${maze.key.x},${maze.key.y}`]);
  const toGate = pathBetween(maze, maze.start, maze.gate, sealed);
  assert.ok(toGate, 'gate reachable without key cell');
  for (let i = 1; i < toGate.length - 1; i++) {
    moveKeeper(state, dirBetween(toGate[i - 1], toGate[i]));
  }
  const doorstep = toGate[toGate.length - 2];
  assert.deepEqual({ x: state.keeper.x, y: state.keeper.y }, doorstep);
  const stepsBefore = state.steps;
  assert.equal(moveKeeper(state, dirBetween(doorstep, maze.gate)), 'gate-locked');
  assert.equal(state.steps, stepsBefore, 'locked gate costs no step');
  assert.equal(state.gateOpen, false);

  // Fetch the key, return, open the gate, step out.
  state.oil = OIL_MAX;
  const toKey = pathBetween(maze, doorstep, maze.key,
    new Set([`${maze.gate.x},${maze.gate.y}`, `${maze.exit.x},${maze.exit.y}`]));
  let event = null;
  for (let i = 1; i < toKey.length; i++) {
    event = moveKeeper(state, dirBetween(toKey[i - 1], toKey[i]));
    state.oil = OIL_MAX; // keep the lantern lit for the mechanics test
  }
  assert.equal(event, 'key');
  assert.equal(state.hasKey, true);

  const back = pathBetween(maze, maze.key, maze.gate,
    new Set([`${maze.exit.x},${maze.exit.y}`]));
  const events = [];
  for (let i = 1; i < back.length; i++) {
    events.push(moveKeeper(state, dirBetween(back[i - 1], back[i])));
    state.oil = OIL_MAX;
  }
  assert.equal(events[events.length - 1], 'gate-open');
  assert.equal(state.gateOpen, true);

  assert.equal(moveKeeper(state, dirBetween(maze.gate, maze.exit)), 'escaped');
  assert.equal(state.phase, 'escaped');
});

test('oil burns per step and per second, braziers refill, radius shrinks', () => {
  const state = baseState(SHOT_SEED);
  assert.equal(state.oil, OIL_MAX);
  burnOil(state, 10, false);
  assert.ok(state.oil < OIL_MAX && state.oil > 90, 'time burns oil');
  const afterTime = state.oil;
  burnOil(state, 0, true);
  assert.ok(state.oil < afterTime, 'a step burns oil');
  refillAtBrazier(state);
  assert.equal(state.oil, OIL_MAX);
  assert.equal(state.hasFlask, true);

  assert.ok(lanternRadius(100) > lanternRadius(50));
  assert.ok(lanternRadius(50) > lanternRadius(10));
  assert.equal(oilState(90), 'bright');
  assert.equal(oilState(40), 'low');
  assert.equal(oilState(10), 'dying');
  assert.equal(oilState(0), 'dark');

  // Running dry mid-garden ends the run in the dark.
  const doomed = baseState(SHOT_SEED);
  doomed.oil = 0.1;
  const openDir = DIR_NAMES.find(
    (name) => !cellAt(doomed.maze, doomed.keeper.x, doomed.keeper.y).walls[name],
  );
  assert.equal(moveKeeper(doomed, openDir), 'dark');
  assert.equal(doomed.phase, 'dark');
});

test('bump into a hedge costs no step and does not move the keeper', () => {
  const state = baseState(SHOT_SEED);
  const here = cellAt(state.maze, state.keeper.x, state.keeper.y);
  const wallDir = DIR_NAMES.find((name) => here.walls[name]);
  assert.ok(wallDir, 'start cell has at least one hedge');
  const before = { x: state.keeper.x, y: state.keeper.y, steps: state.steps, oil: state.oil };
  assert.equal(moveKeeper(state, wallDir), 'bump');
  assert.equal(state.keeper.x, before.x);
  assert.equal(state.keeper.y, before.y);
  assert.equal(state.steps, before.steps);
  assert.equal(state.oil, before.oil);
});

test('parchment map inks in as the keeper walks and only grows', () => {
  const state = baseState(SHOT_SEED);
  const startFraction = mapFraction(state);
  assert.ok(startFraction > 0 && startFraction < 0.2, 'starts mostly blank');
  const path = solutionPath(state.maze);
  let last = startFraction;
  for (let i = 1; i < path.length; i++) {
    state.keeper.x = path[i].x;
    state.keeper.y = path[i].y;
    revealAround(state);
    const frac = mapFraction(state);
    assert.ok(frac >= last, 'map never un-inks');
    last = frac;
  }
  assert.ok(last > startFraction + 0.3, 'walking the solution inks much more');
});

test('glide eases the keeper into her cell and finishes', () => {
  const keeper = makeKeeper({ x: 0, y: 10 });
  keeper.x = 1;
  let arrived = false;
  for (let i = 0; i < 60 && !arrived; i++) arrived = glideKeeper(keeper, 1 / 60);
  assert.equal(arrived, true);
  assert.equal(keeper.px, 1);
  assert.equal(keeper.py, 10);
  assert.equal(keeper.moving, false);
});

test('staged shots are distinct moments with the promised numbers', () => {
  const cover = stagedShot('cover');
  const explore = stagedShot('explore');
  const gate = stagedShot('gate');
  const escape = stagedShot('escape');

  assert.equal(cover.oil, 78);
  assert.ok(mapFraction(cover) > 0.3 && mapFraction(cover) < 0.55, 'cover map ~40%');
  assert.equal(cover.gems.filter(Boolean).length, 2);
  assert.equal(cover.phase, 'playing');

  assert.equal(explore.oil, 34);
  assert.equal(explore.hasKey, false);
  assert.ok(mapFraction(explore) > 0.5 && mapFraction(explore) < 0.75, 'explore map ~60%');

  assert.equal(gate.hasKey, true);
  assert.equal(gate.gateOpen, true);
  assert.ok(gate.gateSwing > 0.3 && gate.gateSwing < 0.8, 'gate mid-swing');
  assert.equal(gate.oil, 22);
  assert.ok(mapFraction(gate) > 0.9, 'gate map nearly full');
  assert.deepEqual({ x: gate.keeper.x, y: gate.keeper.y }, gate.maze.gate);

  assert.equal(escape.phase, 'escaped');
  assert.equal(mapFraction(escape), 1);
  assert.ok(escape.best != null, 'best escape set');
  assert.deepEqual({ x: escape.keeper.x, y: escape.keeper.y }, escape.maze.exit);

  // Distinct keeper positions / clocks across the four moments.
  const clocks = [cover, explore, gate, escape].map((s) => s.clock);
  assert.equal(new Set(clocks).size, 4);
});

test('statue lines follow the state of the run', () => {
  const state = baseState(SHOT_SEED);
  assert.equal(statueLine(state), STATUE_LINES.start);
  state.gems[0] = true;
  state.gems[1] = true;
  assert.equal(statueLine(state), STATUE_LINES.someStars);
  state.oil = 20;
  assert.equal(statueLine(state), STATUE_LINES.lowOil);
  state.hasKey = true;
  assert.equal(statueLine(state), STATUE_LINES.hasKey);
  state.gateOpen = true;
  assert.equal(statueLine(state), STATUE_LINES.gateOpen);
  state.phase = 'escaped';
  assert.equal(statueLine(state), STATUE_LINES.escaped);
  state.phase = 'dark';
  assert.equal(statueLine(state), STATUE_LINES.dark);
});

test('gem and brazier cells fire their events', () => {
  const state = baseState(SHOT_SEED);
  const maze = state.maze;
  // Teleport next to a gem and step on it via a real open path.
  const gemPath = pathBetween(maze, maze.start, maze.gems[0],
    new Set([`${maze.gate.x},${maze.gate.y}`, `${maze.exit.x},${maze.exit.y}`]));
  let event = null;
  for (let i = 1; i < gemPath.length; i++) {
    event = moveKeeper(state, dirBetween(gemPath[i - 1], gemPath[i]));
    state.oil = Math.min(state.oil + 5, OIL_MAX);
    if (event === 'gem') break;
  }
  assert.equal(event, 'gem');
  assert.equal(state.gems.filter(Boolean).length >= 1, true);

  const brazierPath = pathBetween(maze,
    { x: state.keeper.x, y: state.keeper.y }, maze.braziers[0],
    new Set([`${maze.gate.x},${maze.gate.y}`, `${maze.exit.x},${maze.exit.y}`]));
  state.oil = 30;
  event = null;
  for (let i = 1; i < brazierPath.length; i++) {
    event = moveKeeper(state, dirBetween(brazierPath[i - 1], brazierPath[i]));
    if (event === 'refill') break;
    state.oil = Math.max(state.oil, 30);
  }
  assert.equal(event, 'refill');
  assert.ok(state.oil > 90, 'brazier refilled the lantern');
  assert.equal(state.hasFlask, true);
});
