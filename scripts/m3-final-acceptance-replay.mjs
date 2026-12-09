/**
 * M3 — Rejeu P6 complet post-corrections sur LIVE digest 52cff6af (copie isolée).
 * Usage: npx vite-node scripts/m3-qual-live-post-corrections-replay.mjs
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
import { runSemanticSportingChecks } from '../src/utils/sport/evaluation/semanticSportingChecks.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE_PATH = path.join(
  root,
  'diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json'
);
const BACKUP_PATH = path.join(
  root,
  'diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json'
);
const BEFORE_AUDIT = path.join(
  root,
  'diagnostics/m3-qual-audit-2026-12-09/analytical-audit.json'
);
const OUT_DIR = path.join(root, 'diagnostics/m3-final-acceptance');
const EXPECTED_DIGEST = '52cff6af';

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

function pickCaseCards(cardRegistry) {
  const cards = Object.values(cardRegistry || {});
  const pick = (re, horizon = null) =>
    cards.filter(
      (c) =>
        re.test(`${c.title || ''} ${c.body || ''}`) &&
        (!horizon || c.horizon === horizon || c.period === horizon)
    );
  return {
    facePull: pick(/Face pull/i).slice(0, 12),
    elevations: pick(/Élévations latérales/i).slice(0, 12),
    hyperextension: pick(/Hyperextension/i).slice(0, 12),
    pseudoPlanche: pick(/pseudo-planche/i).slice(0, 8),
    curlConcentration: pick(/Curl concentration/i).slice(0, 6)
  };
}

if (!fs.existsSync(LIVE_PATH)) {
  console.error('LIVE_INPUTS introuvable:', LIVE_PATH);
  process.exit(1);
}

const pack = JSON.parse(fs.readFileSync(LIVE_PATH, 'utf8'));
const sources = pack.sources || {};
const program = pack.program || null;
const garmin = pack.garmin || null;
const nameMapObj = pack.identities?.nameMap || pack.identities?.exerciseNameMap || {};

const enduranceBase =
  sources.enduranceData && typeof sources.enduranceData === 'object'
    ? { ...sources.enduranceData }
    : {};

// LIVE exporte parfois challenges=null alors que le fingerprint source comptait challengeKeys=1.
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
const end = params.analysisWindowEnd || params.lastSessionDate || last || '2026-12-09';
const getName = nameMapFromPack(pack);

const fp = snapshotFingerprint(snapshot, {
  activeProgram: program,
  garminData: garmin,
  nameMap: nameMapObj
});

console.log('[m3-qual] fingerprint', fp.digest, 'expected', EXPECTED_DIGEST, 'match', fp.digest === EXPECTED_DIGEST, {
  challengeKeys: fp.challengeKeys,
  challengesSource,
  nameMapSize: fp.nameMapSize,
  nameMapDigest: fp.nameMapDigest
});

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, 'chatgpt-pack'), { recursive: true });

const eightPeriodExport = {
  schema: 'momentum.analysisEightPeriodExport.v1',
  capturedAt: new Date().toISOString(),
  complete: false,
  periods: {},
  comparisons: {},
  unavailable: [],
  provenance: 'm3_final_acceptance_gate'
};

const periodSummaries = {};
const priorityByPeriod = {};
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
    snapshot,
    timings: { ms }
  });
  eightPeriodExport.periods[period] = dossier;
  if (period === '7d') {
    primaryInsights = insightsPeriod;
    primaryP6 = p6Period;
  }
  const prioCards = dossier?.userAccessible?.priority || [];
  const reserveCards = dossier?.userAccessible?.reserve || [];
  periodSummaries[period] = {
    window,
    ms,
    all: (discoveryBundle.all || []).length,
    selected: (discoveryBundle.selected || []).length,
    accessible: prioCards.length + reserveCards.length,
    priority: prioCards.length,
    reserve: reserveCards.length
  };
  priorityByPeriod[period] = {
    priority: prioCards.map((c) => ({
      id: c.id,
      kind: c.kind,
      title: c.title,
      disposition: c.disposition || c.p6Disposition || null
    })),
    reserveTop: reserveCards.slice(0, 15).map((c) => ({
      id: c.id,
      kind: c.kind,
      title: c.title,
      disposition: c.disposition || c.p6Disposition || null
    }))
  };
  console.log(`[${period}] prio=${prioCards.length} reserve=${reserveCards.length} (${ms}ms)`);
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

const allCards = Object.values(audit.cardRegistry || {}).map((c) => ({
  ...c,
  horizon: c.period || c.horizon
}));
const semanticSport = runSemanticSportingChecks(allCards);

let semanticCompare = null;
if (fs.existsSync(BEFORE_AUDIT)) {
  const old = JSON.parse(fs.readFileSync(BEFORE_AUDIT, 'utf8'));
  semanticCompare = compareSemanticEditions({
    before: old,
    after: audit,
    labelBefore: 'audit-18h46-pre-corrections-or-snapshot',
    labelAfter: 'recette-corrective-replay'
  });
}

const caseCards = pickCaseCards(audit.cardRegistry);
const underexploration = p6?.underexploration || audit?.diagnostics?.underexploration || null;

const auditFp = audit?.snapshots?.live?.fingerprint || null;
const periodFpSample =
  eightPeriodExport?.periods?.['7d']?.engine?.dataFingerprint ||
  eightPeriodExport?.periods?.today?.engine?.dataFingerprint ||
  null;

const summary = {
  schema: 'momentum.m3FinalAcceptance.v1',
  generatedAt: new Date().toISOString(),
  expectedDigest: EXPECTED_DIGEST,
  fingerprint: fp,
  digestMatch: fp.digest === EXPECTED_DIGEST,
  fingerprintLayers: {
    calculationData: {
      digest: fp.digest,
      nameMapSize: fp.nameMapSize,
      role: 'empreinte des sources ayant réellement permis le calcul P6'
    },
    auditEnvironment: {
      digest: auditFp?.digest || null,
      nameMapSize: auditFp?.nameMapSize ?? null,
      role: 'empreinte restampée dans ANALYTICAL_AUDIT (doit inclure nameMap si snapshot le porte)'
    },
    periodExportEnvironment: {
      digest: periodFpSample?.digest || null,
      nameMapSize: periodFpSample?.nameMapSize ?? null,
      totalReps: periodFpSample?.totalReps ?? null,
      role:
        periodFpSample?.totalReps === 0 && periodFpSample?.digest
          ? 'empreinte d’environnement d’export — ne pas présenter comme données de calcul si sources absentes du dossier période'
          : 'empreinte des sources attachées au dossier période',
      emptySourcesWarning:
        periodFpSample?.totalReps === 0
          ? 'digest vide (ex. historique 93eaa437) = snapshot non fourni à l’export, pas l’édition canonique'
          : null
    }
  },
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
  populationMetricChecks: audit?.diagnostics?.populationMetricChecks?.counts || null,
  semanticSportingChecks: semanticSport.counts,
  semanticSportingFails: semanticSport.fails,
  games: {
    A: { pass: gameA.pass, counters: gameA.counters, note: 'exécuté sur insights 7d' },
    B: { pass: gameB.pass, counters: gameB.counters, note: 'exécuté sur insights 7d' },
    C: {
      pass: gameC.pass,
      counters: gameC.counters,
      caseIds: (gameC.cases || []).map((c) => c.id),
      note: 'ne pas assimiler à C-2 si absent des cases'
    }
  },
  semanticCompareClasses: semanticCompare?.classes || null,
  priority7d: priorityByPeriod['7d'] || null,
  underexplorationSessionXCycle:
    underexploration?.coverageMatrix?.rows?.find((r) => r.relation === 'session_x_cycle') || null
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
fs.writeFileSync(path.join(OUT_DIR, 'priority-by-period.json'), JSON.stringify(priorityByPeriod, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'semantic-sporting-checks.json'), JSON.stringify(semanticSport, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'semantic-compare.json'), JSON.stringify(semanticCompare, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'case-cards-after-replay.json'), JSON.stringify(caseCards, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'SUMMARY.json'), JSON.stringify(summary, null, 2));

// Pack ChatGPT compact
const chatgpt = {
  digest: fp.digest,
  digestMatch: fp.digest === EXPECTED_DIGEST,
  edition: summary.edition,
  integrity: { schemaOk: summary.schemaOk, integrityOk: summary.integrityOk },
  counts: { cards: summary.cardCount, claims: summary.claimCount },
  periodSummaries,
  priority7d: priorityByPeriod['7d'],
  caseCards,
  semanticSportingFails: semanticSport.fails,
  games: summary.games,
  underexplorationSessionXCycle: summary.underexplorationSessionXCycle,
  semanticCompareClasses: summary.semanticCompareClasses
};
fs.writeFileSync(
  path.join(OUT_DIR, 'chatgpt-pack/INDEX.json'),
  JSON.stringify(chatgpt, null, 2)
);

console.log('[m3-qual] done', {
  digest: fp.digest,
  digestMatch: summary.digestMatch,
  cards: summary.cardCount,
  claims: summary.claimCount,
  schemaOk: summary.schemaOk,
  integrityOk: summary.integrityOk,
  semanticFails: semanticSport.counts.fail,
  elapsedMs: summary.elapsedMs,
  gameCCases: summary.games.C.caseIds
});
