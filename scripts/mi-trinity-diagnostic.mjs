/**
 * Export diagnostic unique (structure) — à enrichir après Playwright / probe navigateur.
 * Usage: node scripts/mi-trinity-diagnostic.mjs
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'fs';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'artifacts', 'mi-trinity-diag');
mkdirSync(outDir, { recursive: true });

function sha256(path) {
  if (!existsSync(path)) return null;
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

const timelinesDir = join(root, 'src/modules/intelligence/trinity/timelines');
const audioDir = join(root, 'public/trinity-assets');
const timelineFiles = [
  'hillz-end.json',
  'init.json',
  'train.json',
  'simulation.json',
  'trinity-face.json',
  'manuel.json',
  'welcome.json',
  'login.json',
  'interaction.json',
  'crash.json',
];

const timelines = timelineFiles.map((f) => {
  const p = join(timelinesDir, f);
  if (!existsSync(p)) return { file: f, missing: true };
  const doc = JSON.parse(readFileSync(p, 'utf8'));
  return {
    file: f,
    id: doc.id,
    audio: doc.audio || doc.file,
    durationMs: doc.durationMs ?? null,
    method: doc.method ?? null,
    quality: doc.quality ?? null,
    perceptualValidation: doc.quality?.perceptualValidation ?? false,
    lexicalAlignment: doc.quality?.lexicalAlignment ?? false,
    sha256: doc.sha256 || null,
    lineCount: (doc.lines || []).length || (doc.steps || []).length,
  };
});

const audio = [
  'welcome.mp3',
  'init.mp3',
  'login.mp3',
  'train.mp3',
  'hillz-end.mp3',
  'interaction.mp3',
  'simulation.mp3',
  'trinity-face.mp3',
  'manuel.mp3',
  'crash.mp3',
].map((f) => ({
  file: f,
  sha256: sha256(join(audioDir, f)),
  present: existsSync(join(audioDir, f)),
}));

const report = {
  kind: 'mi-trinity-diagnostic',
  revision: 'working-tree-uncommitted',
  generatedAt: new Date().toISOString(),
  browser: null,
  window: null,
  background: null,
  note:
    'Valeurs null = non mesurées (pas inventées). Perf / contraste / parcours navigateur à remplir via Playwright ou __miPerf.flush().',
  unitTests: { intelligence: 'voir vitest — dernière exécution manuelle 27/27' },
  timelines,
  audio,
  syncArchitecture: {
    clockMaster: 'audio.currentTime',
    typewriterMode: 'snapshotAt + rAF (setState only on text change)',
    legacyRemaining: 'délais artistiques UI sans parole (auth timers, crash canvas)',
    syncOffsetMsRange: [-1500, 1500],
  },
  discussPath: {
    pressureStatesRemovedFromNormalPath: true,
    crashLabel: 'CRASH DU SYSTÈME',
  },
  performance: {
    status: 'unavailable',
    scenarios: [],
    longTasks: null,
    memory: null,
  },
  contrast: { status: 'unavailable', samples: [] },
  browserValidation: {
    status: 'unavailable',
    trainingFullPath: false,
    discussFullPath: false,
    interactionCapture: false,
    multiBackground: false,
  },
  limits: [
    'Pas d’alignement lexical WhisperX/MFA (Python 3.14 / Windows — environnement align = énergie seule).',
    'Aucune validation perceptuelle cochée dans les timelines.',
    'Captures Playwright / multi-fonds non exécutées dans cette passe si serveurs absents.',
  ],
};

const outPath = join(outDir, `diag-${Date.now()}.json`);
writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
writeFileSync(join(outDir, 'latest.json'), JSON.stringify(report, null, 2), 'utf8');
console.log('wrote', outPath);
