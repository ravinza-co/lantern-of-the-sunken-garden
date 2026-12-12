// player.js — the keeper's movement and hands: step between cells
// (smoothly, with a walking bob), pick up the brass key and drowned-star
// gems, unlock the ivy gate, and step out through the way out.
// Every step is counted; the run clock and step count are the score.

import { DIRS, cellAt } from './maze-gen.js';
import { burnOil, refillAtBrazier } from './lantern.js';
import { revealAround } from './minimap.js';

export function makeKeeper(garden) {
  return {
    cellX: garden.start.x,
    cellY: garden.start.y,
    px: garden.start.x, // smooth position in cell units
    py: garden.start.y,
    facing: { x: 1, y: 0 },
    walking: false,
  };
}

// Try to step one cell. Returns an event string for sound/dialogue:
// 'step' | 'bump' | 'key' | 'gem' | 'refill' | 'gate-locked' |
// 'gate-open' | 'escaped' | 'dark' | null (already moving / run over).
export function moveKeeper(state, dirIndex) {
  if (state.phase !== 'playing' || state.player.walking) return null;
  const { garden, player } = state;
  const d = DIRS[dirIndex];
  player.facing = { x: d.dx, y: d.dy };
  const here = cellAt(garden.cells, player.cellX, player.cellY);
  if (here.walls[d.wall]) return 'bump';
  const nx = player.cellX + d.dx;
  const ny = player.cellY + d.dy;

  // The ivy gate cell bars the way out until the brass key turns.
  if (nx === garden.gate.x && ny === garden.gate.y && !state.gateOpen) {
    if (!state.hasKey) return 'gate-locked';
    state.gateOpen = true;
    state.gateSwing = 0;
    stepInto(state, nx, ny);
    return 'gate-open';
  }
  stepInto(state, nx, ny);
  if (nx === garden.exit.x && ny === garden.exit.y) {
    state.phase = 'escaped';
    return 'escaped';
  }
  if (!state.hasKey && nx === garden.key.x && ny === garden.key.y) {
    state.hasKey = true;
    return 'key';
  }
  const gem = garden.gems.find((g) => !g.taken && g.x === nx && g.y === ny);
  if (gem) {
    collectGem(state, gem);
    return 'gem';
  }
  const brazier = garden.braziers.find((b) => b.x === nx && b.y === ny);
  if (brazier && state.lantern.oil < 92) {
    unlockRefill(state);
    return 'refill';
  }
  if (state.lantern.oil <= 0) {
    state.phase = 'dark';
    return 'dark';
  }
  return 'step';
}

function stepInto(state, nx, ny) {
  state.player.cellX = nx;
  state.player.cellY = ny;
  state.player.walking = true;
  state.steps++;
  burnOil(state.lantern, 1, 0);
  revealAround(state.garden, nx, ny, 2);
}

export function collectGem(state, gem) {
  gem.taken = true;
  state.gems++;
  state.justGotGem = true;
  return state.gems;
}

export function unlockIvyGate(state) {
  if (!state.hasKey || state.gateOpen) return false;
  state.gateOpen = true;
  state.gateSwing = 0;
  return true;
}

export function unlockRefill(state) {
  const gained = refillAtBrazier(state.lantern);
  state.justRefilled = true;
  return gained;
}

// Smooth-glide the keeper toward her cell; returns true while moving.
export function glideKeeper(state, dtMs) {
  const p = state.player;
  const speed = dtMs / 150; // one cell per 150ms
  const dx = p.cellX - p.px;
  const dy = p.cellY - p.py;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) { p.px = p.cellX; p.py = p.cellY; p.walking = false; return false; }
  const move = Math.min(dist, speed);
  p.px += (dx / dist) * move;
  p.py += (dy / dist) * move;
  p.walking = dist > move;
  return true;
}
