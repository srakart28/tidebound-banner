// Tidebound Banner — entrypoint (Node 22, standard library only).
// Validates the hand-in (game files, four screenshots, no network references),
// copies game/ + screenshots/ to the output directory and writes dossier.json
// with the vendored make.fun library so the judge can read the entry.
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const problems: string[] = [];

const REQUIRED = [
  'game/index.html', 'game/src/main.js', 'game/src/config.js', 'game/src/random.js',
  'game/src/units.js', 'game/src/missions.js', 'game/src/state.js', 'game/src/pathing.js',
  'game/src/combat.js', 'game/src/ai.js', 'game/src/art.js', 'game/src/hud.js',
  'game/src/render.js', 'game/src/input.js', 'game/src/audio.js', 'game/src/shots.js',
];
for (const rel of REQUIRED) if (!existsSync(join(here, rel))) problems.push(`missing ${rel}`);

const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) problems.push(`need 3-4 screenshots, found ${shots.length}`);
for (const shot of shots) {
  const size = statSync(join(here, 'screenshots', shot)).size;
  if (size > 262144) problems.push(`screenshot ${shot} is ${size} bytes, over the 256 KiB cap`);
  if (size < 8000) problems.push(`screenshot ${shot} looks blank (${size} bytes)`);
}

// The game must play offline: no http(s) references anywhere under game/.
function scanOffline(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) scanOffline(path);
    else if (/\.(html|js|css)$/.test(name)) {
      const text = readFileSync(path, 'utf8');
      if (/https?:\/\//.test(text)) problems.push(`${path.slice(here.length)} references the network`);
    }
  }
}
if (existsSync(join(here, 'game'))) scanOffline(join(here, 'game'));

if (problems.length) {
  console.error(`main.ts: refusing to hand in Tidebound Banner:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(out, caps);
  if (Buffer.byteLength(dossier) > DOSSIER_MAX_BYTES) throw new Error('dossier over size cap');
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Tidebound Banner handed in: ${shots.length} screenshots (${shots.join(', ')}), dossier ${Buffer.byteLength(dossier)} bytes.`);
} catch (err) {
  console.error(`main.ts: no dossier.json written: ${(err as Error).message}`);
  process.exit(1);
}
