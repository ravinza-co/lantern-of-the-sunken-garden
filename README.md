# Lantern of the Sunken Garden

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/ravinza-co/lantern-of-the-sunken-garden/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/ravinza-co/lantern-of-the-sunken-garden/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A dusk hedge-maze escape. You are the keeper, carrying a dying lantern
through a flooded topiary garden. Find the brass key in a far dead end,
open the ivy gate, and reach the glowing way out before the oil runs
out. Braziers refill the lantern, drowned-star gems reward detours, the
gardener statue at the garden's heart comments on your run, and your
parchment map inks itself in as you walk. Every run is timed and
step-counted, with a best-escape record kept between visits.

Built for the make.fun bounty
[Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200).

## How to play

- **Arrows / WASD** — walk the flooded paths (or click a neighbouring cell)
- **R** — light the lantern again and restart the run
- Oil burns with every step and every second. Step onto a **brazier**
  to refill it, grab the **brass key**, unlock the **ivy gate** (the
  sole approach to the way out), and escape through the door of light.
- The five **drowned stars** are optional — detours cost oil.
- The minimap starts blank and fills as you walk; the EXIT is always
  marked. You know where freedom is, just not the way there.

## Run it

Requires Node 22+ (stdlib only, no dependencies, no build step).

```sh
node serve.ts            # play at http://localhost:8093/
```

Staged screenshot moments: `http://localhost:8093/?shot=cover`
(also `explore`, `gate`, `escape`).

Build the submission dossier:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run the proof tests:

```sh
node --test test/maze.test.mjs
```

## Modules

- `main.ts` — copies `game/` + `screenshots/` to the output dir and
  writes `dossier.json` via the kit's `buildDossier` under the
  bounty's caps.
- `serve.ts` — tiny static server for `game/` on port 8093.
- `game/src/maze-gen.js` — seeded 17×11 hedge maze (recursive
  backtracker + carved loops), BFS distances, gate/key/brazier/gem
  placement. The ivy gate is the exit's sole approach; the key hides
  in the farthest reachable dead end.
- `game/src/lantern.js` — oil burn (per step + per second), brazier
  refill, light radius that shrinks and gutters as the oil dies.
- `game/src/minimap.js` — parchment map that inks in around the
  keeper; hedges, dots, EXIT, keeper.
- `game/src/player.js` — keeper movement and events (step / bump /
  key / gem / refill / gate-locked / gate-open / escaped / dark),
  smooth glide between cells.
- `game/src/garden-paint.js` — the painted scene: dusk sky, flooded
  paths, topiary hedges, glowing way out, ivy gate, braziers, key and
  gems, statue, the keeper with her lantern, translucent darkness,
  hotspot label pills.
- `game/src/hud.js` — title banner, objective checklist, statue
  dialogue card, oil gauge, run-time/steps/stars pills, two-slot
  inventory strip, finish card.
- `game/src/dialogue.js` — the gardener statue's state-aware lines.
- `game/src/sound.js` — WebAudio-generated sounds only (splash steps,
  key chime, gate creak, crickets and water); no audio files.
- `game/src/shots.js` — deterministic staged states for the four
  screenshots, walked through the real garden so the map inks as in
  play.
- `game/src/main.js` — composition, loop, keyboard/mouse input,
  best-escape record in localStorage.
- `test/maze.test.mjs` — node:test proof: solvability across seeds,
  gate as sole exit approach, determinism, the full key→gate→escape
  loop, oil behaviour, map inking, staged states, statue lines.

## License

MIT — see [LICENSE](LICENSE).
