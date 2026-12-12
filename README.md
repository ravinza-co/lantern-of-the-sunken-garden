# Lantern of the Sunken Garden

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/ravinza-co/lantern-of-the-sunken-garden/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/ravinza-co/lantern-of-the-sunken-garden/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A dusk hedge-maze escape. You are the keeper, carrying a dying lantern
through a flooded topiary garden. Find the brass key, open the ivy gate,
and reach the glowing way out before the oil runs out.

- **A maze you can see** — a seeded hedge maze with loops, flooded paths
  that mirror the lantern light, braziers, gems and a gardener statue.
- **A way out worth finding** — the glowing gate across the garden,
  locked behind an ivy gate; the brass key sleeps in a dead end.
- **A map that fills as you go** — the parchment minimap inks itself in
  within lantern reach, with the exit, braziers and key marked once seen.
- **A run that is timed and counted** — run clock, step counter, gem
  count, map percentage and a best-escape record on the finish card.
- **One mechanic, always visible** — lantern oil drains as you walk and
  as time passes; the light radius shrinks with it; braziers refill it.
  Oil out = the garden goes dark and the run ends.

The gardener statue watches from the middle of the garden and comments on
your oil, your key and your map — it remembers every keeper.

## Run it

```sh
node serve.ts
# open http://localhost:8093
```

Play with arrow keys / WASD, or click a neighbouring path. `R` grows a
new garden. Everything is drawn and sounded in code — no assets, no
network; `game/index.html` also plays offline straight from disk.

Hand in the entry files the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run the local proof (maze solvability across seeds, key/gate/exit chain,
oil burn and brazier refill, map inking, staged screenshot states):

```sh
node --test test/
```

## How it is built

- `game/src/maze-gen.js` — seeded garden generation with loops, gate/key
  placement, distances
- `game/src/garden-paint.js` — dusk sky, flooded paths, hedges, gates,
  braziers, keeper, lantern darkness
- `game/src/lantern.js` — the oil mechanic: burn, refill, light radius
- `game/src/minimap.js` — reveal radius and the inking parchment map
- `game/src/player.js` — keeper movement, key/gem/gate interactions
- `game/src/hud.js` — oil gauge, run clock, steps, inventory, finish card
- `game/src/dialogue.js` — the statue's state-aware lines
- `game/src/sound.js` — WebAudio splashes, chimes, crickets, gate creak
- `game/src/shots.js` — staged screenshot states (`?shot=cover|explore|gate|escape`)
- `main.ts` — dossier hand-in with the vendored make.fun library

Built for the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).
MIT licensed — see `LICENSE`.
