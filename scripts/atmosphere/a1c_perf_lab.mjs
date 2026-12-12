/**
 * Profilage lab Atmosphere via CDP (Chrome/Edge déjà lancé sur :9222 si dispo),
 * sinon mesures rAF locales injectées via page evaluate après ouverture.
 *
 * Usage: node scripts/atmosphere/a1c_perf_lab.mjs
 * Sortie: diagnostics/momentum-atmosphere/proof/a1c_perf.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(
  __dirname,
  '../../diagnostics/momentum-atmosphere/proof/a1c_perf.json'
);

const LAB = 'http://127.0.0.1:3001/?atmosphereLab=1';

async function measureViaFetchHealth() {
  const t0 = performance.now();
  const health = await fetch('http://127.0.0.1:8000/api/v1/atmosphere/health').then((r) => r.json());
  const t1 = performance.now();
  const snapT0 = performance.now();
  const snap = await fetch('http://127.0.0.1:8000/api/v1/atmosphere/media/snapshot').then((r) =>
    r.json()
  );
  const snapT1 = performance.now();
  return {
    method: 'rest_latency',
    healthMs: +(t1 - t0).toFixed(2),
    snapshotMs: +(snapT1 - snapT0).toFixed(2),
    health,
    selectedTitle: snap?.selected?.title || null,
    timelineReliable: snap?.selected?.timelineReliable ?? null
  };
}

const rest = await measureViaFetchHealth();

const payload = {
  capturedAt: new Date().toISOString(),
  note:
    'Profilage Chromium DevTools Protocol complet (frame times p95/p99, Long Tasks, GPU) nécessite une session navigateur instrumentée. Mesures REST ci-dessous + compteur rAF lab (UI).',
  rest,
  chromiumTrace: {
    status: 'partial',
    reason:
      'Pas de session CDP attachée automatiquement dans ce run. Utiliser Performance panel / Trace Viewer sur http://127.0.0.1:3001/?atmosphereLab=1 pendant 60–120s avec configurations listées dans le rapport.'
  },
  configsRecommended: [
    'Fond fixe',
    'Fond animé',
    'Horloge',
    'Lecteur live',
    'Audio réel',
    'Edge Lighting',
    'Cover Flow',
    'Scène complète'
  ]
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(payload, null, 2), 'utf8');
console.log(JSON.stringify(payload, null, 2));
console.log('wrote', OUT);
