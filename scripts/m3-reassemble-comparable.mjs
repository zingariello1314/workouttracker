/**
 * M3 — Rejeu comparable + challengeKeys depuis backup + comparaison sémantique + détail C-2.
 * Usage: npx vite-node scripts/m3-reassemble-comparable.mjs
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
  windowFor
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
import { compareSemanticEditions } from '../src/utils/sport/evaluation/semanticEditionCompare.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE_PATH = path.join(
  root,
  'diagnostics/l1d-audit-2026-12-09-ro/replay/LIVE_INPUTS.json'
);
const BACKUP_PATH = path.join(
  root,
  'diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json'
);
const ARCHIVE_AUDIT = path.join(
  root,
  'diagnostics/l1d-audit-2026-12-09-ro/ANALYTICAL_AUDIT.json'
);
const OUT_DIR = path.join(root, 'diagnostics/m3-p6-reassembly');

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

let challengesSource = 'live.sources.challenges';
let challenges = sources.challenges ?? enduranceBase.challenges ?? null;
if (challenges == null || (Array.isArray(challenges) && challenges.length === 0)) {
  if (fs.existsSync(BACKUP_PATH)) {
    const bak = JSON.parse(fs.readFileSync(BACKUP_PATH, 'utf8'));
    const bakCh = bak?.data?.enduranceData?.challenges;
    if (Array.isArray(bakCh) && bakCh.length) {
      challenges = bakCh;
      challengesSource = 'backup.data.enduranceData.challenges';
    }
  }
}
if (challenges) enduranceBase.challenges = challenges;

const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  manualSleepByDate: sources.manualSleepByDate || {},
  challenges: challenges || {},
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

const expectedDigest = 'ecc502e6';
const challengeDiag = {
  liveSourcesChallenges: sources.challenges,
  injectedFrom: challengesSource,
  challengeCount: Array.isArray(challenges) ? challenges.length : 0,
  fingerprintChallengeKeys: fp.challengeKeys,
  digest: fp.digest,
  expectedDigest,
  digestMatch: fp.digest === expectedDigest,
  note:
    sources.challenges == null
      ? 'LIVE_INPUTS.sources.challenges était null — cause principale du digest 57b08762 en L1F'
      : 'challenges présents dans LIVE_INPUTS'
};

console.log('[m3] fingerprint', fp.digest, 'challengeKeys', fp.challengeKeys, 'match', challengeDiag.digestMatch);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(
  path.join(OUT_DIR, 'challengeKeys-diagnosis.json'),
  JSON.stringify(challengeDiag, null, 2),
  'utf8'
);

const eightPeriodExport = {
  schema: 'momentum.analysisEightPeriodExport.v1',
  capturedAt: new Date().toISOString(),
  complete: false,
  periods: {},
  comparisons: {},
  unavailable: [],
  provenance: 'm3_reassembly_comparable_with_challenges'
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
  const prio = dossier?.userAccessible?.priority?.length || 0;
  const reserve = dossier?.userAccessible?.reserve?.length || 0;
  periodSummaries[period] = {
    window,
    ms,
    all: (discoveryBundle.all || []).length,
    selected: (discoveryBundle.selected || []).length,
    accessible: prio + reserve,
    priority: prio,
    reserve
  };
  console.log(`[${period}] prio=${prio} reserve=${reserve} (${ms}ms)`);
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

const c2 = (gameC.cases || []).find((c) => c.id === 'C-2' || /C-2|absorbs_many/i.test(c.id || c.title || '')) || null;
const PARENT_C2 =
  'disc_format_consolidation|ex:1993865426|2026-12-07';
const dispos = [
  ...(insights?.publicationDispositions || []),
  ...(audit?.publicationRuns?.dispositions || [])
];
// Après deepening_of_collective : chercher les enfants par collapsedInto / proof.parentId
const parentId =
  c2?.obtained?.parentId ||
  c2?.referenceData?.parentId ||
  (dispos.some(
    (d) =>
      d.collapsedInto === PARENT_C2 ||
      d.equivalence?.proof?.parentId === PARENT_C2
  )
    ? PARENT_C2
    : null);
const kids = parentId
  ? dispos.filter(
      (d) =>
        d.collapsedInto === parentId ||
        d.equivalence?.proof?.parentId === parentId
    )
  : [];
const deepeningsAccessible = (insights?.accessibleReserve || []).filter(
  (c) =>
    c.disposition === 'deepening_of_collective' ||
    c.disposition === 'deepening_accessible' ||
    c.parentId === parentId ||
    c.collapsedInto === parentId
);
const c2Detail = {
  parentId,
  absorbedCount: kids.length,
  withProof: kids.filter(
    (d) =>
      d.equivalence?.proof ||
      d.equivalence?.reason === 'verified_parent_child' ||
      d.reason === 'verified_parent_child'
  ).length,
  deepeningAccessibleCount: deepeningsAccessible.length,
  deepeningTitles: deepeningsAccessible.map((c) => c.title).slice(0, 12),
  children: kids.map((d) => ({
    id: d.id,
    title: d.title,
    disposition: d.disposition,
    reason: d.reason,
    groupingKind: d.equivalence?.proof?.groupingKind || null,
    equivalence: d.equivalence
  })),
  gameCStatus: c2?.status || null,
  gameCPass: gameC.pass
};

let semantic = null;
if (fs.existsSync(ARCHIVE_AUDIT)) {
  const old = JSON.parse(fs.readFileSync(ARCHIVE_AUDIT, 'utf8'));
  semantic = compareSemanticEditions({
    before: old,
    after: audit,
    labelBefore: 'archive-l1d-ecc502e6',
    labelAfter: 'm3-rejeu'
  });
}

const summary = {
  schema: 'momentum.m3P6Reassembly.v1',
  generatedAt: new Date().toISOString(),
  expectedDigest,
  fingerprint: fp,
  challengeDiag,
  edition: analysisEditionKey(),
  end,
  first,
  elapsedMs: Date.now() - tAll,
  periodSummaries,
  schemaOk: validation?.schemaValidation?.ok ?? validation?.ok ?? null,
  integrityOk: validation?.integrityValidation?.ok ?? null,
  cardCount:
    validation?.counts?.cards ?? Object.keys(audit.cardRegistry || {}).length,
  claimCount:
    validation?.counts?.claims ?? Object.keys(audit.claimRegistry || {}).length,
  games: {
    A: { pass: gameA.pass, counters: gameA.counters },
    B: { pass: gameB.pass, counters: gameB.counters },
    C: { pass: gameC.pass, counters: gameC.counters, c2, c2Detail }
  },
  semantic
};

fs.writeFileSync(path.join(OUT_DIR, 'ANALYTICAL_AUDIT.json'), JSON.stringify(audit, null, 2));
fs.writeFileSync(
  path.join(OUT_DIR, 'ANALYTICAL_AUDIT.validation.json'),
  JSON.stringify(validation, null, 2)
);
fs.writeFileSync(path.join(OUT_DIR, 'eight-period-export.json'), JSON.stringify(eightPeriodExport, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'game-A.json'), JSON.stringify(gameA, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'game-B.json'), JSON.stringify(gameB, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'game-C.json'), JSON.stringify(gameC, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'c2-detail.json'), JSON.stringify(c2Detail, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'semantic-compare.json'), JSON.stringify(semantic, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'REASSEMBLY_SUMMARY.json'), JSON.stringify(summary, null, 2));

console.log('[m3] done', {
  digest: fp.digest,
  digestMatch: challengeDiag.digestMatch,
  cards: summary.cardCount,
  gameC: gameC.pass,
  c2: c2?.status,
  withProof: c2Detail.withProof,
  elapsedMs: summary.elapsedMs
});
