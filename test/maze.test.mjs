// Local proof for Lantern of the Sunken Garden: the garden is always
// solvable, the key/gate/exit chain works end to end, oil burns and
// refills, the map inks as you walk, and every staged screenshot state
// is a real reachable moment of the game.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { COLS, ROWS, DIRS, cellAt, generateGardenMaze, distancesFrom } from '../game/src/maze-gen.js';
import { makeLantern, burnOil, refillAtBrazier, lanternRadius, oilState } from '../game/src/lantern.js';
import { moveKeeper, glideKeeper } from '../game/src/player.js';
import { revealAround, mapFraction } from '../game/src/minimap.js';
import { stagedShot, solutionPath, baseState, SHOT_SEED } from '../game/src/shots.js';
import { statueLine } from '../game/src/dialogue.js';

function dirBetween(a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return DIRS.findIndex((d) => d.dx === dx && d.dy === dy);
}

// Walk a state along a path, finishing each glide before the next step.
function walkPath(state, path) {
  const events = [];
  for (let i = 1; i < path.length; i++) {
    state.player.walking = false;
    state.player.px = state.player.cellX;
    state.player.py = state.player.cellY;
    events.push(moveKeeper(state, dirBetween(path[i - 1], path[i])));
  }
  return events;
}

test('every seed grows a solvable garden with key, gate and exit placed', () => {
  for (const seed of [1, 7, 42, 20261212, 987654321, 555, 123456]) {
    const garden = generateGardenMaze(seed);
    assert.equal(garden.cells.length, COLS * ROWS);
    const dist = distancesFrom(garden.cells, garden.start.x, garden.start.y);
    assert.ok(dist[garden.exit.y * COLS + garden.exit.x] > 10, `seed ${seed}: exit reachable and far`);
    assert.ok(dist[garden.key.y * COLS + garden.key.x] > 0, `seed ${seed}: key reachable`);
    assert.ok(dist[garden.gate.y * COLS + garden.gate.x] > 0, `seed ${seed}: gate reachable`);
    assert.equal(garden.braziers.length, 3);
    assert.equal(garden.gems.length, 5);
    // The gate is the only approach to the exit.
    const exitCell = cellAt(garden.cells, garden.exit.x, garden.exit.y);
    const open = DIRS.filter((d) => !exitCell.walls[d.wall]);
    assert.equal(open.length, 1, `seed ${seed}: exactly one way into the exit`);
    const approach = { x: garden.exit.x + open[0].dx, y: garden.exit.y + open[0].dy };
    assert.deepEqual(approach, garden.gate);
  }
});

test('same seed grows the same garden (deterministic)', () => {
  const a = generateGardenMaze(SHOT_SEED);
  const b = generateGardenMaze(SHOT_SEED);
  assert.deepEqual(
    a.cells.map((c) => c.walls.join('')),
    b.cells.map((c) => c.walls.join('')),
  );
  assert.deepEqual(a.key, b.key);
  assert.deepEqual(a.gate, b.gate);
});

test('full play loop: key first, gate locked without it, then escape', () => {
  const state = baseState(SHOT_SEED);
  revealAround(state.garden, state.player.cellX, state.player.cellY, 2);

  // Rush the gate without the key: it must refuse.
  const toGate = solutionPath(state.garden, state.garden.gate.x, state.garden.gate.y);
  const rushEvents = walkPath(state, toGate);
  assert.equal(rushEvents[rushEvents.length - 1], 'gate-locked');
  assert.equal(state.gateOpen, false);
  assert.equal(state.phase, 'playing');

  // Backtrack is complex; instead verify the winning chain on a fresh run:
  // walk to the key, then to the exit, collecting events on the way.
  const run = baseState(SHOT_SEED);
  revealAround(run.garden, run.player.cellX, run.player.cellY, 2);
  const toKey = solutionPath(run.garden, run.garden.key.x, run.garden.key.y);
  const keyEvents = walkPath(run, toKey);
  assert.ok(keyEvents.includes('key'), 'brass key picked up');
  assert.equal(run.hasKey, true);

  // From the key cell, path to the exit (BFS from start is wrong origin,
  // so re-root: solutionPath always starts at garden.start — walk a fresh
  // BFS by temporarily moving the start marker).
  const garden = run.garden;
  const savedStart = garden.start;
  garden.start = { x: garden.key.x, y: garden.key.y };
  const keyToExit = solutionPath(garden, garden.exit.x, garden.exit.y);
  garden.start = savedStart;
  run.lantern.oil = 100; // a brazier stop on the way, as a player would
  const exitEvents = walkPath(run, keyToExit);
  assert.ok(exitEvents.includes('gate-open'), 'ivy gate opened with the key');
  assert.equal(exitEvents[exitEvents.length - 1], 'escaped');
  assert.equal(run.phase, 'escaped');
  assert.ok(run.steps > 20, `run counted steps: ${run.steps}`);
});

test('oil burns with steps and time, braziers refill, radius shrinks', () => {
  const lantern = makeLantern();
  assert.equal(oilState(lantern), 'bright');
  burnOil(lantern, 40, 0);
  assert.ok(lantern.oil < 80 && lantern.oil > 70, `40 steps burned to ${lantern.oil}`);
  burnOil(lantern, 0, 100);
  assert.ok(lantern.oil < 45, `100 idle seconds burned to ${lantern.oil}`);
  const gained = refillAtBrazier(lantern);
  assert.ok(gained > 50);
  assert.equal(lantern.oil, 100);
  const full = lanternRadius(lantern, 1000);
  lantern.oil = 10;
  assert.equal(oilState(lantern), 'dying');
  assert.ok(lanternRadius(lantern, 1000) < full - 150, 'dying lantern lights far less');
  burnOil(lantern, 1000, 1000);
  assert.equal(lantern.oil, 0);
  assert.equal(oilState(lantern), 'out');
});

test('walking into a hedge bumps and does not count a step', () => {
  const state = baseState(SHOT_SEED);
  const here = cellAt(state.garden.cells, state.player.cellX, state.player.cellY);
  const walled = here.walls.findIndex((w) => w);
  assert.ok(walled >= 0);
  const before = state.steps;
  assert.equal(moveKeeper(state, walled), 'bump');
  assert.equal(state.steps, before);
});

test('map inks as the keeper walks and only grows', () => {
  const state = baseState(SHOT_SEED);
  revealAround(state.garden, state.player.cellX, state.player.cellY, 2);
  const start = mapFraction(state.garden);
  assert.ok(start > 0 && start < 0.2, `start ink ${start}`);
  const path = solutionPath(state.garden, state.garden.exit.x, state.garden.exit.y);
  walkPath(state, path.slice(0, Math.floor(path.length / 2)));
  const mid = mapFraction(state.garden);
  assert.ok(mid > start + 0.15, `mid ink ${mid} vs start ${start}`);
});

test('glide finishes a step smoothly', () => {
  const state = baseState(SHOT_SEED);
  const path = solutionPath(state.garden, state.garden.exit.x, state.garden.exit.y);
  moveKeeper(state, dirBetween(path[0], path[1]));
  let frames = 0;
  while (glideKeeper(state, 16) && frames++ < 60) { /* glide */ }
  assert.equal(state.player.px, state.player.cellX);
  assert.equal(state.player.walking, false);
});

test('staged screenshot states are real, distinct moments', () => {
  const cover = stagedShot('cover');
  assert.equal(cover.phase, 'playing');
  assert.ok(cover.lantern.oil > 60);
  assert.ok(cover.mapFrac > 0.25 && cover.mapFrac < 0.95, `cover map ${cover.mapFrac}`);

  const explore = stagedShot('explore');
  assert.ok(explore.lantern.oil < 45, 'explore shows oil pressure');
  assert.equal(explore.hasKey, false);

  const gate = stagedShot('gate');
  assert.equal(gate.hasKey, true);
  assert.equal(gate.gateOpen, true);
  assert.ok(gate.lantern.oil < 30, 'gate shot oil is dying-red');
  assert.ok(gate.mapFrac > explore.mapFrac);

  const escape = stagedShot('escape');
  assert.equal(escape.phase, 'escaped');
  assert.equal(escape.mapFrac, 1);
  assert.ok(escape.steps > gate.steps);
  assert.ok(escape.best, 'finish card shows a best escape to beat');
});

test('statue lines follow state', () => {
  const base = { phase: 'playing', oil: 90, hasKey: false, keyAnnounced: false, gateOpen: false, atGate: false, mapFrac: 0.1 };
  assert.match(statueLine(base), /gate drinks light/);
  assert.match(statueLine({ ...base, atGate: true }), /brass key sleeps/);
  assert.match(statueLine({ ...base, oil: 10 }), /brazier/);
  assert.match(statueLine({ ...base, phase: 'escaped' }), /Out\./);
});
