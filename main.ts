// Lantern of the Sunken Garden — entry program (Node 22, standard library
// only). The game is the static site under game/: a dusk hedge-maze escape
// where a keeper carries a dying lantern through a flooded topiary garden,
// inks her map as she walks, finds the brass key, opens the ivy gate and
// reaches the glowing way out on a timed, step-counted run.
// This program hands the entry in: it copies game/ and screenshots/ beside
// this file into the output directory and writes dossier.json with the
// vendored make.fun library, the summary the judge reads with the shots.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts, then open http://localhost:8093

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty. Only text_max_bytes shapes the dossier
// bytes; the rest refuse an entry the scorer would refuse, so a local run
// fails here first instead of at grading.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handInTheGarden(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
}

try {
  handInTheGarden();
  console.log('Lantern of the Sunken Garden: game, screenshots and dossier.json written to', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: dossier refused:', err.message);
    console.error('Fix the named file, then run again: MAKEFUN_OUTPUT_DIR=out node main.ts');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
