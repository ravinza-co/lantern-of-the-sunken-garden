// The gardener statue at the garden's heart. It remembers what the
// keeper has done — its line changes with the state of the run, so
// passing the middle of the maze always tells you where you stand.

export const STATUE_LINES = {
  dark: '“The dark took another keeper. Light it again, and walk softer.”',
  escaped: '“Out, with light to spare. The garden bows to you, keeper.”',
  gateOpen: '“The ivy gate stands open. The way out is lit — go, before the oil sighs.”',
  hasKey: '“Brass in your pocket. The ivy gate, north-east, is waiting for that key.”',
  lowOil: '“Your flame is thin, keeper. A brazier will feed it — follow the fire.”',
  someStars: '“Drowned stars in your pocket. Greedy — but the garden likes greedy.”',
  start: '“Keeper. The brass key sleeps in a far dead end. Mind your oil.”',
};

export function statueLine(state) {
  if (state.phase === 'dark') return STATUE_LINES.dark;
  if (state.phase === 'escaped') return STATUE_LINES.escaped;
  if (state.gateOpen) return STATUE_LINES.gateOpen;
  if (state.hasKey) return STATUE_LINES.hasKey;
  if (state.oil <= 30) return STATUE_LINES.lowOil;
  const stars = state.gems ? state.gems.filter(Boolean).length : 0;
  if (stars >= 2) return STATUE_LINES.someStars;
  return STATUE_LINES.start;
}
