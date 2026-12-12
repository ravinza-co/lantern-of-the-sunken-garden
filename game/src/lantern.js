// The keeper's lantern: the run's clock made visible.
//
// Oil burns a little with every step and a little with every second,
// so dawdling and backtracking both cost light. Braziers refill it.
// The light radius shrinks as the oil falls and starts to gutter when
// the lantern is dying — the maze stays readable, but the dark closes in.

export const OIL_MAX = 100;
export const OIL_PER_STEP = 0.55;
export const OIL_PER_SECOND = 0.32;

export function burnOil(state, dtSeconds, stepped) {
  let burn = OIL_PER_SECOND * Math.max(0, dtSeconds);
  if (stepped) burn += OIL_PER_STEP;
  state.oil = Math.max(0, Math.min(OIL_MAX, state.oil - burn));
  return state.oil;
}

export function refillAtBrazier(state) {
  state.oil = OIL_MAX;
  state.hasFlask = true;
  return state.oil;
}

// Light radius in pixels for the darkness overlay. Full oil throws a
// wide warm circle; a dying lantern gutters around the keeper.
export function lanternRadius(oil, timeSeconds = 0) {
  const frac = Math.max(0, Math.min(1, oil / OIL_MAX));
  let radius = 120 + 230 * frac;
  if (oil <= 25 && oil > 0) {
    const gutter = Math.sin(timeSeconds * 11) * 0.5 + Math.sin(timeSeconds * 23 + 1.7) * 0.5;
    radius += gutter * 14 * (1 - frac * 4 > 0 ? 1 - frac * 4 : 0.15);
  }
  return radius;
}

export function oilState(oil) {
  if (oil <= 0) return 'dark';
  if (oil <= 25) return 'dying';
  if (oil <= 55) return 'low';
  return 'bright';
}
