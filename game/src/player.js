// The keeper: movement, pickups, the ivy gate, and the smooth glide
// between cells. moveKeeper returns an event string the caller turns
// into sound and feedback:
//   step | bump | key | gem | refill | gate-locked | gate-open |
//   escaped | dark

import { DIRS, cellAt } from './maze-gen.js';
import { burnOil, refillAtBrazier } from './lantern.js';
import { revealAround } from './minimap.js';

export function makeKeeper(start) {
  return {
    x: start.x,
    y: start.y,
    px: start.x, // glide position, in cell units
    py: start.y,
    face: 'N',
    moving: false,
  };
}

export function collectGem(state, index) {
  if (state.gems[index]) return false;
  state.gems[index] = true;
  return true;
}

export function unlockIvyGate(state) {
  if (!state.hasKey || state.gateOpen) return false;
  state.gateOpen = true;
  return true;
}

function sameCell(a, b) {
  return a.x === b.x && a.y === b.y;
}

export function moveKeeper(state, dirName) {
  const keeper = state.keeper;
  if (state.phase !== 'playing') return 'bump';
  keeper.face = dirName;
  const here = cellAt(state.maze, keeper.x, keeper.y);
  if (!here || here.walls[dirName]) return 'bump';
  const d = DIRS[dirName];
  const target = { x: keeper.x + d.dx, y: keeper.y + d.dy };
  if (!cellAt(state.maze, target.x, target.y)) return 'bump';

  // The ivy gate bars its cell until the brass key turns.
  if (sameCell(target, state.maze.gate) && !state.gateOpen) {
    if (!state.hasKey) return 'gate-locked';
    unlockIvyGate(state);
    stepOnto(state, target);
    return finishStep(state, 'gate-open');
  }

  stepOnto(state, target);

  if (sameCell(target, state.maze.exit)) {
    state.phase = 'escaped';
    return 'escaped';
  }
  if (!state.hasKey && sameCell(target, state.maze.key)) {
    state.hasKey = true;
    return finishStep(state, 'key');
  }
  const gemIndex = state.maze.gems.findIndex((g) => sameCell(g, target));
  if (gemIndex >= 0 && collectGem(state, gemIndex)) {
    return finishStep(state, 'gem');
  }
  if (state.maze.braziers.some((b) => sameCell(b, target))) {
    refillAtBrazier(state);
    return finishStep(state, 'refill');
  }
  return finishStep(state, 'step');
}

function stepOnto(state, target) {
  state.keeper.x = target.x;
  state.keeper.y = target.y;
  state.keeper.moving = true;
  state.steps += 1;
  revealAround(state);
}

// Burn the step's oil after the move; escaping on the last drop of
// oil still counts as escaping.
function finishStep(state, event) {
  burnOil(state, 0, true);
  if (state.oil <= 0 && state.phase === 'playing') {
    state.phase = 'dark';
    return 'dark';
  }
  return event;
}

// Ease the glide position toward the keeper's cell. Returns true when
// she has arrived (tests and the render loop both use this).
export function glideKeeper(keeper, dtSeconds) {
  const speed = 6.5; // cells per second
  const dx = keeper.x - keeper.px;
  const dy = keeper.y - keeper.py;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) {
    keeper.px = keeper.x;
    keeper.py = keeper.y;
    keeper.moving = false;
    return true;
  }
  const travel = Math.min(dist, speed * Math.max(0, dtSeconds));
  keeper.px += (dx / dist) * travel;
  keeper.py += (dy / dist) * travel;
  keeper.moving = travel < dist;
  return !keeper.moving;
}
