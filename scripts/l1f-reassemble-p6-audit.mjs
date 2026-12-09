/**
 * L1F — Réassemblage audit P6 depuis LIVE_INPUTS (pack ecc502e6 @00:08).
 * Usage:
 *   npx vite-node scripts/l1f-reassemble-p6-audit.mjs
 * Ne touche pas à l’archive RO ni au backup sport 00:27.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analysisEditionKey } from '../src/utils/sport/analysisEdition.js';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import {
  buildAnalyticalAudit,
  validateAnalyticalAudit
} from '../src/utils/sport/evaluation/buildAnalyticalAudit.js';
import {
  REPLAY_PERIODS,
  windowFor,
  replayOnePeriod
} from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { buildPeriodAuditDossier } from '../src/utils/sport/analysisPeriodExport.js';
import { runGameAAccuracy } from '../src/utils/sport/evaluation/gameAAccuracy.js';
import { runGameBDiscoveryQuality } from '../src/utils/sport/evaluation/gameBDiscoveryQuality.js';
import { runGameCCollective } from '../src/utils/sport/evaluation/gameCCollective.js';
import {
  structureGameAReport,
  structureGameBReport,
  structureGameCReport
} from '../src/utils/sport/evaluation/structuredEvalReports.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE_PATH = path.join(
  root,
  'diagnostics/l1d-audit-2026-12-09-ro/replay/LIVE_INPUTS.json'
);
const ARCHIVE_AUDIT = path.join(
  root,
  'diagnostics/l1d-audit-2026-12-09-ro/ANALYTICAL_AUDIT.json'
);
const OUT_DIR = path.join(root, 'diagnostics/l1f-p6-reassembly');

function nameMapFromPack(pack) {
  const map = new Map();
  const raw = pack?.identities?.nameMap || pack?.identities?.exerciseNameMap || {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw)) {
      if (v) map.set(String(k), String(v));
    }
  }
  return (id) => {
    const key = String(id);
    if (map.has(key)) return map.get(key);
    const db = exerciseDatabase?.[key];
    return db?.name || '';
  };
}

function firstLast(reps) {
  const dates = Object.keys(reps || {})
    .map((k) => String(k).slice(0, 10))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  return { first: dates[0] || '2026-01-01', last: dates[dates.length - 1] || null };
}

if (!fs.existsSync(LIVE_PATH)) {
  console.error('LIVE_INPUTS introuvable:', LIVE_PATH);
  process.exit(1);
}

const pack = JSON.parse(fs.readFileSync(LIVE_PATH, 'utf8'));
const sources = pack.sources || {};
const program = pack.program || null;
const garmin = pack.garmin || null;
const nameMapObj =
  pack.identities?.nameMap ||
  pack.identities?.exerciseNameMap ||
  {};

const enduranceBase =
  sources.enduranceData && typeof sources.enduranceData === 'object'
    ? { ...sources.enduranceData }
    : {};
if (sources.challenges && !enduranceBase.challenges) {
  enduranceBase.challenges = sources.challenges;
}

const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  manualSleepByDate: sources.manualSleepByDate || {},
  challenges: sources.challenges || {},
  sessionDurations: sources.sessionDurations || {},
  sessionFeedbacks: sources.sessionDurations || {},
  activeProgram: program,
  garminData: garmin,
  nameMap: nameMapObj,
  analyticalMemory: pack.memoryInitial || null
};

const params = pack.parameters || {};
const { first, last } = firstLast(snapshot.reps);
const end =
  params.analysisWindowEnd ||
  params.lastSessionDate ||
  last ||
  '2026-12-09';
const getName = nameMapFromPack(pack);

const fp = snapshotFingerprint(snapshot, {
  activeProgram: program,
  garminData: garmin,
  nameMap: nameMapObj
});

console.log('Fingerprint digest:', fp?.digest, 'expected ecc502e6');
console.log('repKeys', fp?.repKeys, 'setLogKeys', fp?.setLogKeys, 'end', end);

fs.mkdirSync(OUT_DIR, { recursive: true });

const eightPeriodExport = {
  schema: 'momentum.analysisEightPeriodExport.v1',
  capturedAt: new Date().toISOString(),
  complete: false,
  periods: {},
  comparisons: {},
  unavailable: [],
  provenance: 'l1f_reassembly_from_live_inputs'
};

const periodSummaries = {};
const tAll = Date.now();

let primaryInsights = null;
let primaryP6 = null;

for (const period of REPLAY_PERIODS) {
  const window = windowFor(period, end, first);
  const t0 = Date.now();
  const discoveryBundle = buildPeriodDiscoveryBundle({
    snapshot,
    period,
    window,
    getExerciseNameById: getName,
    activeProgram: program,
    garminData: garmin,
    analyticalMemory: pack.memoryInitial || null
  });
  const ms = Date.now() - t0;
  const p6Period = discoveryBundle.p6 || null;
  const insightsPeriod = insightsFromP6(p6Period, { period });
  const auditBundle = {
    recapAssessment: {
      insights: insightsPeriod,
      periodDiscoveries: {
        p6: p6Period,
        all: discoveryBundle.all || [],
        selected: discoveryBundle.selected || [],
        dropped: discoveryBundle.dropped || []
      },
      insightsPublication: { status: 'ready', period }
    }
  };
  const dossier = buildPeriodAuditDossier({
    requestedPeriod: period,
    requestedWindow: window,
    bundle: auditBundle,
    provenance: 'computed_not_rendered',
    timings: { ms }
  });
  eightPeriodExport.periods[period] = dossier;
  if (period === '7d') {
    primaryInsights = insightsPeriod;
    primaryP6 = p6Period;
  }
  const selected = discoveryBundle.selected || [];
  const all = discoveryBundle.all || [];
  const prio = dossier?.userAccessible?.priority?.length || 0;
  const reserve = dossier?.userAccessible?.reserve?.length || 0;
  periodSummaries[period] = {
    window,
    ms,
    all: all.length,
    selected: selected.length,
    accessible: prio + reserve,
    priority: prio,
    reserve
  };
  console.log(
    `[${period}] all=${all.length} sel=${selected.length} prio=${prio} reserve=${reserve} (${ms}ms)`
  );
}
eightPeriodExport.complete = REPLAY_PERIODS.every((p) => Boolean(eightPeriodExport.periods[p]));

const insights = primaryInsights;
const p6 = primaryP6;

const audit = buildAnalyticalAudit({
  eightPeriodExport,
  insights,
  measure: null,
  p6,
  snapshot,
  activeProgram: program,
  memorySummary: pack.memoryInitial || null,
  underexploration: p6?.underexploration || null,
  currentPeriod: '7d',
  computedAt: new Date().toISOString()
});

const validation = validateAnalyticalAudit(audit);

const gameA = structureGameAReport(runGameAAccuracy({ insights, measure: null }));
const gameB = structureGameBReport(runGameBDiscoveryQuality({ insights }));
const gameC = structureGameCReport(runGameCCollective({ insights, p6 }));

// Comparaison archive vs nouveau
let archiveCompare = null;
if (fs.existsSync(ARCHIVE_AUDIT)) {
  const old = JSON.parse(fs.readFileSync(ARCHIVE_AUDIT, 'utf8'));
  const oldCards = old.cards || old.registers?.cards || [];
  const newCards = audit.cards || audit.registers?.cards || [];
  const oldByKey = new Map(
    (Array.isArray(oldCards) ? oldCards : Object.values(oldCards || {})).map((c) => [
      `${c.period || ''}|${c.kind || ''}|${c.title || ''}`,
      c
    ])
  );
  const changed = [];
  for (const c of Array.isArray(newCards) ? newCards : Object.values(newCards || {})) {
    const key = `${c.period || ''}|${c.kind || ''}|${c.title || ''}`;
    const prev = oldByKey.get(key);
    if (!prev) {
      changed.push({ key, change: 'added' });
      continue;
    }
    if (String(prev.body || '') !== String(c.body || '') || String(prev.thesis || '') !== String(c.thesis || '')) {
      changed.push({
        key,
        change: 'thesis_or_body',
        kind: c.kind,
        title: c.title
      });
    }
  }
  archiveCompare = {
    archiveCards: Array.isArray(oldCards) ? oldCards.length : Object.keys(oldCards || {}).length,
    newCards: Array.isArray(newCards) ? newCards.length : Object.keys(newCards || {}).length,
    archiveSchemaOk: old.schemaValidation?.ok ?? old.validation?.schema?.ok,
    archiveIntegrityOk: old.integrityValidation?.ok ?? old.validation?.integrity?.ok,
    changedCount: changed.length,
    changedSample: changed.slice(0, 40)
  };
}

const summary = {
  schema: 'momentum.l1fP6Reassembly.v1',
  generatedAt: new Date().toISOString(),
  sourceLiveInputs: 'diagnostics/l1d-audit-2026-12-09-ro/replay/LIVE_INPUTS.json',
  archiveIntact: 'diagnostics/l1d-audit-2026-12-09-ro/',
  expectedDigest: 'ecc502e6',
  fingerprint: fp,
  edition: analysisEditionKey(),
  end,
  first,
  elapsedMs: Date.now() - tAll,
  periodSummaries,
  schemaValidation: validation?.schema || audit.schemaValidation || null,
  integrityValidation: validation?.integrity || audit.integrityValidation || null,
  cardCount:
    validation?.counts?.cards ??
    Object.keys(audit.cardRegistry || {}).length,
  claimCount:
    validation?.counts?.claims ??
    Object.keys(audit.claimRegistry || {}).length,
  schemaOk: validation?.schemaValidation?.ok ?? validation?.ok ?? null,
  integrityOk: validation?.integrityValidation?.ok ?? null,
  divergences:
    audit.diagnostics?.cardClaimDivergences ||
    validation?.integrityValidation?.errors ||
    [],
  divergenceCount:
    audit.diagnostics?.cardClaimDivergenceCount ??
    (audit.diagnostics?.cardClaimDivergences || []).length,
  games: {
    A: { pass: gameA.pass, counters: gameA.counters, status: gameA.status },
    B: { pass: gameB.pass, counters: gameB.counters, status: gameB.status },
    C: {
      pass: gameC.pass,
      counters: gameC.counters,
      status: gameC.status,
      cases: gameC.cases || gameC.perCase || null
    }
  },
  archiveCompare
};

fs.writeFileSync(
  path.join(OUT_DIR, 'ANALYTICAL_AUDIT.json'),
  JSON.stringify(audit, null, 2),
  'utf8'
);
fs.writeFileSync(
  path.join(OUT_DIR, 'ANALYTICAL_AUDIT.validation.json'),
  JSON.stringify(validation, null, 2),
  'utf8'
);
fs.writeFileSync(path.join(OUT_DIR, 'eight-period-export.json'), JSON.stringify(eightPeriodExport, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'game-A.json'), JSON.stringify(gameA, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'game-B.json'), JSON.stringify(gameB, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'game-C.json'), JSON.stringify(gameC, null, 2), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'REASSEMBLY_SUMMARY.json'), JSON.stringify(summary, null, 2), 'utf8');

console.log(JSON.stringify({
  digest: fp?.digest,
  schemaOk: summary.schemaValidation?.ok,
  integrityOk: summary.integrityValidation?.ok,
  cards: summary.cardCount,
  claims: summary.claimCount,
  gameA: summary.games.A.pass,
  gameB: summary.games.B.pass,
  gameC: summary.games.C.pass,
  out: OUT_DIR
}, null, 2));
