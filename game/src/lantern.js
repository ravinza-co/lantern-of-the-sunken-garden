// lantern.js — the one mechanic the whole run hangs on: oil.
// The lantern burns down as you walk and as time passes. A lit brazier
// refills it. When the oil is gone the garden goes dark and the run ends.
// The light radius shrinks with the oil, so danger is visible before it
// is fatal — the gauge and the glow always tell the same story.

export const OIL_MAX = 100;
export const OIL_PER_STEP = 0.55;   // walking is the main cost
export const OIL_PER_SECOND = 0.35; // standing still still burns

export function makeLantern() {
  return { oil: OIL_MAX, flicker: 0 };
}

export function burnOil(lantern, steps, seconds) {
  lantern.oil = Math.max(0, lantern.oil - steps * OIL_PER_STEP - seconds * OIL_PER_SECOND);
  return lantern.oil;
}

export function refillAtBrazier(lantern) {
  const before = lantern.oil;
  lantern.oil = OIL_MAX;
  return lantern.oil - before;
}

// Light radius in pixels: generous at full oil, a tight halo when dying.
export function lanternRadius(lantern, timeMs) {
  const frac = lantern.oil / OIL_MAX;
  const flicker = Math.sin(timeMs / 90) * 4 + Math.sin(timeMs / 37) * 2;
  return 90 + frac * 260 + (frac < 0.25 ? flicker : flicker * 0.3);
}

export function oilState(lantern) {
  if (lantern.oil <= 0) return 'out';
  if (lantern.oil < 25) return 'dying';
  if (lantern.oil < 55) return 'low';
  return 'bright';
}
