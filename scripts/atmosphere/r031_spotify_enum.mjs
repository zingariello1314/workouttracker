/**
 * R031 — diagnostic énum Spotify / GSMTC / CSPA (sans élargir silencieusement).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const API = process.env.R031_ATM_API || 'http://127.0.0.1:8000';
mkdirSync(PROOF, { recursive: true });

const origin = 'http://127.0.0.1:4173';
let report = { round: 'R031', ok: false };
try {
  const sess = await fetch(`${API}/api/v1/atmosphere/lab/session`, {
    method: 'POST',
    headers: { Origin: origin, Accept: 'application/json' }
  }).then((r) => r.json());
  const cons = await fetch(`${API}/api/v1/atmosphere/consent/audio`, {
    method: 'POST',
    headers: {
      Origin: origin,
      Authorization: `Bearer ${sess.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ allowed: true })
  }).then((r) => r.json());
  await fetch(`${API}/api/v1/atmosphere/audio/start?preferProcess=true`, {
    method: 'POST',
    headers: { Origin: origin, Authorization: `Bearer ${sess.token}` }
  });
  await new Promise((r) => setTimeout(r, 800));
  const status = await fetch(`${API}/api/v1/atmosphere/audio/status`, {
    headers: { Origin: origin, Authorization: `Bearer ${sess.token}` }
  }).then((r) => r.json());

  const note = String(status.scopeNote || cons.scopeNote || '');
  const target = status.targetName || cons.targetName || null;
  const source = status.lastFeatures?.source || null;
  const spotifyHit = /spotify/i.test(note) || /spotify/i.test(String(target || ''));

  report = {
    round: 'R031',
    api: API,
    origin,
    spotifyHit,
    target,
    source,
    pid: status.targetPid || null,
    signal: status.signal,
    mode: status.mode || cons.mode,
    diagnosis: spotifyHit
      ? 'Spotify.exe énuméré et capturable (process) — R030 OPEN résolu quand app lancée'
      : 'Toujours absent — vérifier process enfant / session GSMTC / sortie uniquement',
    ok: Boolean(spotifyHit && source)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
}
writeFileSync(join(PROOF, 'r031_spotify_enum.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
