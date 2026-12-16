// The Midnight Sleeper — a night-train spot-the-difference game (make.fun bounty
// entry, Node 22, standard library only). The game is the game/ folder beside
// this file: 10 scenes, 7 differences each, 70 differences in all, drawn
// procedurally on canvas with no network request and no external assets.
// This program hands the entry in: it copies game/ and screenshots/ to the
// output directory and writes dossier.json with the vendored make.fun library.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_SUMMARY = {
  title: 'The Midnight Sleeper — Spot the Difference',
  scenes: 10,
  differencesPerScene: 7,
  totalDifferences: 70,
  starsAvailable: 30,
  features: [
    'click either picture to mark both',
    'remaining counter and per-scene timer',
    'score with streak bonus and time bonus',
    'hint pulse with cooldown',
    'magnifier lens',
    'keyboard focus ring',
    'level select with stars',
    'win and time-up screens',
    'WebAudio sound effects',
  ],
};

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function requireFile(path: string, what: string): void {
  if (!existsSync(path)) {
    console.error(`missing ${what}: ${path}`);
    process.exitCode = 1;
    throw new Error(`missing ${what}`);
  }
}

requireFile(join(here, 'game', 'index.html'), 'game/index.html');
requireFile(join(here, 'game', 'src', 'scenes.js'), 'game/src/scenes.js');

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
if (shots.length < 3 || shots.length > 4) {
  console.error(`screenshots: expected 3 or 4, found ${shots.length}`);
  process.exitCode = 1;
  throw new Error('screenshot count out of range');
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`${GAME_SUMMARY.title}`);
  console.log(`scenes=${GAME_SUMMARY.scenes} differencesPerScene=${GAME_SUMMARY.differencesPerScene} totalDifferences=${GAME_SUMMARY.totalDifferences}`);
  console.log(`features=${GAME_SUMMARY.features.join('; ')}`);
  console.log(`screenshots=${shots.sort().join(',')}`);
  console.log(`dossierBytes=${Buffer.byteLength(dossier, 'utf8')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
