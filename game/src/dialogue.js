// dialogue.js — the gardener statue remembers every keeper who walked
// this garden, and says so. Lines are state-aware: what the statue says
// depends on the oil, the key, and how much of the map you have inked.

export const STATUE_LINES = {
  start: 'The gate drinks light. Bring it a full lantern.',
  keyFound: 'Brass sings in your pocket, keeper. The ivy will listen now.',
  gateLocked: 'Ivy holds the way out. Somewhere, a brass key sleeps.',
  gateOpen: 'The ivy bows. Walk into the light, keeper.',
  oilLow: 'Your flame leans. A brazier burns somewhere — find it.',
  oilRefilled: 'Drink deep, little sun. The garden is still hungry.',
  gem: 'A drowned star. The garden keeps five; you may keep this one.',
  halfway: 'Half the garden inked on your map. It remembers you now.',
  escaped: 'Out. The gate closes behind you like a held breath released.',
  dark: 'Dark again. The garden keeps another keeper.',
};

export function statueLine(state) {
  if (state.phase === 'escaped') return STATUE_LINES.escaped;
  if (state.phase === 'dark') return STATUE_LINES.dark;
  if (state.justRefilled) return STATUE_LINES.oilRefilled;
  if (state.justGotGem) return STATUE_LINES.gem;
  if (state.gateOpen) return STATUE_LINES.gateOpen;
  if (state.atGate && !state.hasKey) return STATUE_LINES.gateLocked;
  if (state.hasKey && !state.keyAnnounced) return STATUE_LINES.keyFound;
  if (state.oil < 25) return STATUE_LINES.oilLow;
  if (state.mapFrac > 0.5) return STATUE_LINES.halfway;
  return STATUE_LINES.start;
}
