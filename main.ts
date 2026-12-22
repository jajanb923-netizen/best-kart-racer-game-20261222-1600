// Ketapel Karts hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it) and writes
// dossier.json with the vendored make.fun library. Deterministic: the same
// repository bytes always produce the same output bytes.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Preflight the hand-in before copying: the game entry page must exist and
// screenshots/ must hold 3-4 images within the gate's per-file cap, so a
// broken entry fails loudly here instead of at the sealed scorer.
function preflightEntry(): string[] {
  const problems: string[] = [];
  if (!existsSync(join(here, 'game', 'index.html'))) problems.push('game/index.html is missing');
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (needs 3-4)`);
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
  }
  return problems;
}

const problems = preflightEntry();
if (problems.length > 0) {
  for (const problem of problems) console.error('Ketapel Karts preflight:', problem);
  process.exitCode = 1;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Ketapel Karts: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('Ketapel Karts: dossier refused:', err.message);
  process.exitCode = 1;
}
