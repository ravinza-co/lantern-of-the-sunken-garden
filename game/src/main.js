// Lantern of the Sunken Garden — composition and loop.
//
// You are the keeper, carrying a dying lantern through a flooded
// topiary garden at dusk. Find the brass key in a far dead end, open
// the ivy gate, and reach the glowing way out before the oil runs
// out. Braziers refill the lantern, drowned stars reward detours,
// the gardener statue comments on your run, and your parchment map
// inks itself in as you walk. Every run is timed and step-counted.

import { generateGardenMaze } from './maze-gen.js';
import { burnOil } from './lantern.js';
import { makeKeeper, moveKeeper, glideKeeper } from './player.js';
import { revealAround, inkMapCanvas } from './minimap.js';
import {
  VIEW, paintDuskSky, paintFloodedPaths, paintHedges, paintExitGate,
  paintIvyGate, paintBraziers, paintKeyAndGems, paintStatue,
  paintKeeper, paintDarkness, paintHotspotLabels,
} from './garden-paint.js';
import {
  PANEL_X, PANEL_W, drawTitleBanner, drawDialogueLine,
  drawObjectiveChecklist, drawBottomStrip, drawControlsHint,
  drawFinishCard,
} from './hud.js';
import { playEvent, startAmbient } from './sound.js';
import { stagedShot, SHOT_NAMES } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const againButton = document.getElementById('again');

const BEST_KEY = 'lantern-of-the-sunken-garden-best';
function loadBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const value = raw == null ? NaN : Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}
function saveBest(seconds) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(seconds)));
  } catch {
    // Private mode etc. — the record simply does not persist.
  }
}

// One garden per day for real play; staged shots use their fixed seed.
const dailySeed = Math.floor(Date.now() / 86400000);
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

function freshRun(seed) {
  const maze = generateGardenMaze(seed);
  const state = {
    maze,
    keeper: makeKeeper(maze.start),
    oil: 100,
    steps: 0,
    clock: 0,
    time: 0,
    gems: maze.gems.map(() => false),
    hasKey: false,
    hasFlask: false,
    gateOpen: false,
    gateSwing: 0,
    phase: 'playing',
    seen: new Set(),
    best: loadBest(),
    staged: false,
  };
  revealAround(state);
  return state;
}

let state = SHOT_NAMES.includes(shotName) ? stagedShot(shotName) : freshRun(dailySeed);

function syncButton() {
  againButton.style.display = state.phase === 'playing' ? 'none' : 'block';
}
syncButton();

function restart() {
  if (state.staged) return;
  state = freshRun(dailySeed);
  syncButton();
}
againButton.addEventListener('click', () => {
  startAmbient();
  restart();
});

function attemptMove(dirName) {
  if (state.staged || state.phase !== 'playing') return;
  startAmbient();
  const event = moveKeeper(state, dirName);
  playEvent(event);
  if (event === 'escaped') {
    if (state.best == null || state.clock < state.best) {
      state.best = Math.floor(state.clock);
      saveBest(state.clock);
    }
  }
  syncButton();
}

const KEY_DIRS = {
  ArrowUp: 'N', KeyW: 'N',
  ArrowRight: 'E', KeyD: 'E',
  ArrowDown: 'S', KeyS: 'S',
  ArrowLeft: 'W', KeyA: 'W',
};
window.addEventListener('keydown', (ev) => {
  if (ev.code === 'KeyR') {
    startAmbient();
    restart();
    return;
  }
  const dir = KEY_DIRS[ev.code];
  if (dir) {
    ev.preventDefault();
    attemptMove(dir);
  }
});

canvas.addEventListener('click', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const px = ((ev.clientX - rect.left) / rect.width) * VIEW.width;
  const py = ((ev.clientY - rect.top) / rect.height) * VIEW.height;
  const cx = Math.floor((px - VIEW.mazeX) / VIEW.cellW);
  const cy = Math.floor((py - VIEW.mazeY) / VIEW.cellH);
  const dx = cx - state.keeper.x;
  const dy = cy - state.keeper.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return;
  attemptMove(dx === 1 ? 'E' : dx === -1 ? 'W' : dy === 1 ? 'S' : 'N');
});

function render() {
  const t = state.time;
  paintDuskSky(ctx, t);
  paintFloodedPaths(ctx, state, t);
  paintBraziers(ctx, state, t);
  paintKeyAndGems(ctx, state, t);
  paintStatue(ctx, state, t);
  paintHedges(ctx, state);
  paintExitGate(ctx, state, t);
  paintIvyGate(ctx, state);
  paintHotspotLabels(ctx, state);
  paintKeeper(ctx, state, t);
  paintDarkness(ctx, state, t);
  inkMapCanvas(ctx, state, PANEL_X, 88, PANEL_W, 232);
  drawObjectiveChecklist(ctx, state);
  drawTitleBanner(ctx, state);
  drawDialogueLine(ctx, state);
  drawControlsHint(ctx);
  drawBottomStrip(ctx, state);
  drawFinishCard(ctx, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.staged) {
    state.time += dt;
    if (state.phase === 'playing') {
      state.clock += dt;
      burnOil(state, dt, false);
      if (state.oil <= 0) {
        state.phase = 'dark';
        playEvent('dark');
        syncButton();
      }
    }
    // The ivy gate swings once the key has turned.
    const swingTarget = state.gateOpen ? 1 : 0;
    if (state.gateSwing < swingTarget) {
      state.gateSwing = Math.min(swingTarget, state.gateSwing + dt * 1.5);
    }
    glideKeeper(state.keeper, dt);
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
