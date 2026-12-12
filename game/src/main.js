// main.js — Lantern of the Sunken Garden.
// A dusk hedge-maze escape: you are the keeper, carrying a dying lantern
// through a flooded topiary garden. Find the brass key, open the ivy
// gate, and reach the glowing way out before the oil runs out. Your map
// inks itself in as you walk; every run is timed and step-counted.
// Braziers refill the oil. Drowned stars reward detours. The gardener
// statue remembers you.
//
// Play: arrow keys / WASD, or click a neighbouring path. R = new garden.

import { generateGardenMaze } from './maze-gen.js';
import { burnOil } from './lantern.js';
import { makeKeeper, moveKeeper, glideKeeper } from './player.js';
import { revealAround, mapFraction, inkMapCanvas } from './minimap.js';
import {
  VIEW, cellCenter, paintDuskSky, paintFloodedPaths, paintHedges,
  paintExitGate, paintIvyGate, paintBraziers, paintKeyAndGems,
  paintStatue, paintKeeper, paintDarkness, paintHotspotLabels,
} from './garden-paint.js';
import {
  drawTitleBanner, drawDialogueLine, drawObjectiveChecklist,
  drawOilGauge, drawRunClock, drawInventoryStrip, drawControlsHint,
  drawFinishCard,
} from './hud.js';
import { statueLine } from './dialogue.js';
import { stagedShot, baseState } from './shots.js';
import { playEvent, startAmbient } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;
const againBtn = document.getElementById('again');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

function loadBest() {
  try {
    const raw = localStorage.getItem('sunken-garden-best');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function saveBest(best) {
  try { localStorage.setItem('sunken-garden-best', JSON.stringify(best)); } catch { /* offline file play */ }
}

function newRun(seed) {
  const state = baseState(seed);
  state.best = loadBest();
  revealAround(state.garden, state.player.cellX, state.player.cellY, 2);
  state.mapFrac = mapFraction(state.garden);
  return state;
}

let state = shotName ? stagedShot(shotName) : newRun((Math.random() * 1e9) | 0);
if (!state) state = newRun(20261212);
const staged = Boolean(shotName);

function handleEvent(event) {
  if (!event) return;
  playEvent(event === 'step' ? 'step' : event);
  if (event === 'refill') state.refills++;
  if (event === 'key') state.keyAnnounced = false;
  if (event === 'escaped') {
    if (!state.best || state.elapsed < state.best.time) {
      state.best = { time: Math.round(state.elapsed), steps: state.steps };
      saveBest(state.best);
    }
  }
  if (state.phase !== 'playing') againBtn.style.display = 'block';
}

const KEY_DIRS = {
  ArrowUp: 0, KeyW: 0,
  ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2,
  ArrowLeft: 3, KeyA: 3,
};
let heldDir = null;

window.addEventListener('keydown', (e) => {
  startAmbient();
  if (e.code === 'KeyR') { restart(); return; }
  const dir = KEY_DIRS[e.code];
  if (dir === undefined) return;
  e.preventDefault();
  heldDir = dir;
  handleEvent(moveKeeper(state, dir));
});
window.addEventListener('keyup', (e) => {
  if (KEY_DIRS[e.code] === heldDir) heldDir = null;
});

// Mouse: click a neighbouring cell to walk there (keyboard and mouse play).
canvas.addEventListener('click', (e) => {
  startAmbient();
  const rect = canvas.getBoundingClientRect();
  const mx = ((e.clientX - rect.left) / rect.width) * W;
  const my = ((e.clientY - rect.top) / rect.height) * H;
  const cx = Math.floor((mx - VIEW.x) / VIEW.cellW);
  const cy = Math.floor((my - VIEW.y) / VIEW.cellH);
  const dx = cx - state.player.cellX;
  const dy = cy - state.player.cellY;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return;
  const dir = dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0;
  handleEvent(moveKeeper(state, dir));
});

function restart() {
  state = newRun((Math.random() * 1e9) | 0);
  againBtn.style.display = 'none';
}
againBtn.addEventListener('click', restart);

function render(timeMs) {
  const { garden, player } = state;
  paintDuskSky(ctx, W, H);
  paintFloodedPaths(ctx, garden, timeMs);
  paintBraziers(ctx, garden, timeMs);
  paintKeyAndGems(ctx, garden, state, timeMs);
  paintStatue(ctx, garden);
  paintHedges(ctx, garden);
  paintExitGate(ctx, garden, timeMs, state.gateOpen);
  paintIvyGate(ctx, garden, state.gateOpen, state.gateSwing);
  paintHotspotLabels(ctx, garden, state);

  const keeperPx = VIEW.x + (player.px + 0.5) * VIEW.cellW;
  const keeperPy = VIEW.y + (player.py + 0.5) * VIEW.cellH;
  paintKeeper(ctx, keeperPx, keeperPy, player.facing, state.lantern, timeMs, player.walking);
  paintDarkness(ctx, W, H, keeperPx, keeperPy, state.lantern, garden, timeMs,
    state.phase === 'dark' ? 0.78 : 0.5);

  // Right panel: the map that fills, then the escape checklist.
  const mapH = inkMapCanvas(ctx, garden, state, { x: 952, y: 118, w: 288 });
  drawObjectiveChecklist(ctx, state, 952, 118 + mapH + 34);

  drawTitleBanner(ctx, state);
  const line = statueLine({
    ...state,
    oil: state.lantern.oil,
    atGate: Math.abs(player.cellX - garden.gate.x) + Math.abs(player.cellY - garden.gate.y) <= 1,
  });
  drawDialogueLine(ctx, line);

  // Bottom HUD strip: oil gauge, clock/steps/stars, inventory, controls.
  ctx.fillStyle = 'rgba(10,14,36,0.55)';
  ctx.beginPath(); ctx.roundRect(28, 620, 1224, 88, 14); ctx.fill();
  drawOilGauge(ctx, state.lantern, 48, 656, 300);
  drawRunClock(ctx, state, 372, 634);
  drawInventoryStrip(ctx, state, 1036, 640);
  drawControlsHint(ctx, 48, 700);

  if (state.phase !== 'playing') drawFinishCard(ctx, state, W, H);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (!staged) {
    if (state.phase === 'playing') {
      state.elapsed += dt / 1000;
      burnOil(state.lantern, 0, dt / 1000);
      if (state.lantern.oil <= 0) {
        state.phase = 'dark';
        handleEvent('dark');
      }
      if (heldDir !== null && !state.player.walking) {
        handleEvent(moveKeeper(state, heldDir));
      }
    }
    glideKeeper(state, dt);
    if (state.gateOpen && state.gateSwing < 1) {
      state.gateSwing = Math.min(1, state.gateSwing + dt / 700);
    }
    state.mapFrac = mapFraction(state.garden);
    // One-shot dialogue flags fade after a beat.
    if (state.justRefilled || state.justGotGem) {
      setTimeout(() => { state.justRefilled = false; state.justGotGem = false; }, 2600);
    }
  }
  render(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
