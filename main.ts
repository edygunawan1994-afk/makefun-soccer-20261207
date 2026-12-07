// Floodlight Final — make.fun hand-in program (Node 22, standard library only).
// Copies game/ to MAKEFUN_OUTPUT_DIR (default /output), restores the four
// screenshots from their base64 copies in screenshots-data/ (so the entry
// survives a text-only GitHub push byte for byte), and writes dossier.json
// with the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });

// Screenshots travel as base64 text; decode them back to the exact bytes.
const dataDir = join(here, 'screenshots-data');
let restored = 0;
if (existsSync(dataDir)) {
  for (const name of readdirSync(dataDir).sort()) {
    if (!name.endsWith('.b64')) continue;
    const bytes = Buffer.from(readFileSync(join(dataDir, name), 'utf8').replace(/\s+/g, ''), 'base64');
    writeFileSync(join(out, 'screenshots', name.slice(0, -4)), bytes);
    restored++;
  }
}
if (restored === 0 && existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(`Floodlight Final handed in: game/, ${restored} screenshots and dossier.json written to ${out}`);
