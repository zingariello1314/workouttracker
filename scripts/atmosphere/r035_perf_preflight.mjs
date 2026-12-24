/**
 * R035 C-05 — préflight infra / immersif. N’écrase pas les preuves R034.
 * Soak 30 min uniquement si immersiveReady.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
mkdirSync(PROOF, { recursive: true });
const r034 = join(PROOF, 'r034_perf_preflight.json');
const bak = join(PROOF, 'r034_perf_preflight.json.r035bak');
if (existsSync(r034)) copyFileSync(r034, bak);

const run = spawnSync(process.execPath, [join(__dirname, 'r034_perf_preflight.mjs')], {
  stdio: 'inherit',
  env: { ...process.env, R034_ORIGIN: process.env.R035_ORIGIN || 'http://127.0.0.1:4173' }
});

let immersiveReady = false;
if (existsSync(r034)) {
  const json = JSON.parse(readFileSync(r034, 'utf8'));
  json.mission = 'R035-PERF-PREFLIGHT';
  json.replayedFrom = 'r034_perf_preflight.mjs';
  json.soakStarted = false;
  json.soakNote = json.immersiveReady
    ? 'immersiveReady true — soak 30 min encore à lancer séparément, non démarré automatiquement ici'
    : 'immersiveReady false — soak 30 min non lancé';
  immersiveReady = Boolean(json.immersiveReady);
  writeFileSync(join(PROOF, 'r035_perf_preflight.json'), JSON.stringify(json, null, 2));
}
if (existsSync(bak)) copyFileSync(bak, r034);

console.log(JSON.stringify({ immersiveReady, soakStarted: false }, null, 2));
process.exit(run.status ?? 1);
