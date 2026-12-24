/**
 * R035 C-01 — rejeu Edge R034 sans écraser les preuves R034.
 * Copie le runner R034 en redirigeant uniquement la sortie JSON.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
mkdirSync(PROOF, { recursive: true });
const r034 = join(PROOF, 'r034_edge_verify.json');
const bak = join(PROOF, 'r034_edge_verify.json.r035bak');
if (existsSync(r034)) copyFileSync(r034, bak);

const run = spawnSync(process.execPath, [join(__dirname, 'r034_edge_verify.mjs')], {
  stdio: 'inherit',
  env: { ...process.env, R034_ORIGIN: process.env.R035_ORIGIN || 'http://127.0.0.1:4173' }
});

if (existsSync(r034)) {
  const json = JSON.parse(readFileSync(r034, 'utf8'));
  json.mission = 'R035-EDGE-REGRESSION';
  json.replayedFrom = 'r034_edge_verify.mjs';
  writeFileSync(join(PROOF, 'r035_edge_verify.json'), JSON.stringify(json, null, 2));
}
if (existsSync(bak)) copyFileSync(bak, r034);

process.exit(run.status ?? 1);
