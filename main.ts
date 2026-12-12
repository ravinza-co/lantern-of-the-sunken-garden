// Lantern of the Sunken Garden — entry builder.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with the kit's buildDossier, under the bounty's caps.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

try {
  mkdirSync(outDir, { recursive: true });
  cpSync('game', join(outDir, 'game'), { recursive: true });
  cpSync('screenshots', join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier.json written to ${outDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
