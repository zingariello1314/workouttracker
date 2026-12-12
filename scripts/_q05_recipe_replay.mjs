/**
 * Q04 recette finale — instrumented_recompute read-only 8 horizons.
 * Sources = LIVE_INPUTS Q02 (a58e35de). Aucune mutation IDB.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import {
  buildAnalyticalAudit,
  validateAnalyticalAudit
} from '../src/utils/sport/evaluation/buildAnalyticalAudit.js';
import { windowFor } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { buildPeriodAuditDossier } from '../src/utils/sport/analysisPeriodExport.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';
import { ANALYSIS_EDITION_PARTS, analysisEditionKey } from '../src/utils/sport/analysisEdition.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/q05-charge-series-reps');
const Q02_AUDIT = path.join(
  root,
  'diagnostics/qualite-convergence-2026-12-10/vague-q02/ANALYTICAL_AUDIT_END11.json'
);

const pack = JSON.parse(
  fs.readFileSync(path.join(root, 'diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json'), 'utf8')
);
const bak = JSON.parse(
  fs.readFileSync(
    path.join(root, 'diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json'),
    'utf8'
  )
);
const sources = pack.sources || {};
const enduranceBase = { ...(sources.enduranceData || {}) };
enduranceBase.challenges = bak?.data?.enduranceData?.challenges;
const program = pack.program;
const garmin = pack.garmin;
const nameMapObj = pack.identities?.nameMap || {};
const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  challenges: enduranceBase.challenges,
  sessionDurations: sources.sessionDurations || {},
  activeProgram: program,
  garminData: garmin,
  nameMap: nameMapObj,
  analyticalMemory: pack.memoryInitial || null
};
const getName = (id) => nameMapObj[id] || exerciseDatabase?.[id]?.name || '';
const end = process.env.Q04_RECIPE_END || '2026-12-11';
const first = '2026-01-05';
const PERIODS = ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'];

const eight = {
  schema: 'momentum.analysisEightPeriodExport.v1',
  periods: {},
  complete: false,
  executionMode: 'instrumented_recompute',
  provenance: 'q05_recette_readonly'
};
const periodSummaries = {};
const accessibleByPeriod = {};
let primaryInsights = null;
let primaryP6 = null;
const t0 = Date.now();

console.log('Q05 recipe replay end=', end, 'edition=', analysisEditionKey());

for (const period of PERIODS) {
  const t = Date.now();
  const window = windowFor(period, end, first);
  const bundle = buildPeriodDiscoveryBundle({
    snapshot,
    period,
    window,
    getExerciseNameById: getName,
    activeProgram: program,
    garminData: garmin,
    analyticalMemory: pack.memoryInitial || null
  });
  const insights = insightsFromP6(bundle.p6, { period });
  const dossier = buildPeriodAuditDossier({
    requestedPeriod: period,
    requestedWindow: window,
    bundle: {
      recapAssessment: {
        insights,
        periodDiscoveries: {
          p6: bundle.p6,
          all: bundle.all || [],
          selected: bundle.selected || [],
          dropped: bundle.dropped || []
        },
        insightsPublication: { status: 'ready', period }
      }
    },
    provenance: 'computed_not_rendered',
    snapshot,
    timings: { ms: Date.now() - t }
  });
  eight.periods[period] = dossier;
  if (period === '7d') {
    primaryInsights = insights;
    primaryP6 = bundle.p6;
  }
  const pri = dossier.userAccessible?.priority || [];
  const res = dossier.userAccessible?.reserve || [];
  periodSummaries[period] = {
    window,
    ms: Date.now() - t,
    candidates: (bundle.all || []).length,
    priority: pri.length,
    reserve: res.length,
    published: pri.length + res.length
  };
  accessibleByPeriod[period] = {
    priority: pri.map((c) => ({ id: c.id, kind: c.kind, title: c.title })),
    reserve: res.map((c) => ({ id: c.id, kind: c.kind, title: c.title }))
  };
  console.log(`[${period}] ${periodSummaries[period].ms}ms pub=${periodSummaries[period].published}`);
}

eight.complete = true;
const audit = buildAnalyticalAudit({
  eightPeriodExport: eight,
  insights: primaryInsights,
  p6: primaryP6,
  snapshot,
  activeProgram: program,
  memorySummary: pack.memoryInitial || null,
  underexploration: primaryP6?.underexploration || null,
  currentPeriod: '7d',
  computedAt: new Date().toISOString()
});
const validation = validateAnalyticalAudit(audit);
const fp = snapshotFingerprint(snapshot, {
  activeProgram: program,
  garminData: garmin,
  nameMap: nameMapObj
});

const cards = Object.values(audit.cardRegistry || {});

function pickParallel(c) {
  const cr = c.metrics?.cycleRelation || null;
  return {
    period: c.period,
    id: c.id,
    kind: c.kind,
    title: c.title,
    body: c.body,
    lane: c.lane || c.disposition || null,
    observedValues: c.observedValues || [],
    cycleRelation: cr
      ? {
          primaryReading: cr.primaryReading,
          publishAsPrimaryThesis: cr.publishAsPrimaryThesis,
          proseHint: cr.proseHint,
          totalsVsMeans: cr.totalsVsMeans,
          stability: cr.stability
            ? {
                reading: cr.stability.reading,
                mayClaimDurableChange: cr.stability.mayClaimDurableChange,
                modalLevel: cr.stability.modalLevel
              }
            : null,
          layerPrescribed: cr.layerPrescribed,
          prescribedIsHistoricalProof: cr.prescribedIsHistoricalProof,
          editorial: cr.editorial
        }
      : null,
    habitualLevel: c.metrics?.habitualLevel || null,
    thesisInfluenced:
      Boolean(cr?.publishAsPrimaryThesis && cr?.proseHint && String(c.body || '').includes(String(cr.proseHint).slice(0, 40))),
    computedOnly: Boolean(cr) && !(cr.publishAsPrimaryThesis && cr.proseHint)
  };
}

const parallelAll = cards
  .filter((c) => c.kind === 'disc_composed_parallel_trajectories')
  .map(pickParallel);

const focus = {
  dips3m: parallelAll.filter((c) => c.period === '3m' && /Dips/i.test(c.title || '')),
  dips6m: parallelAll.filter((c) => c.period === '6m' && /Dips/i.test(c.title || '')),
  hyper: parallelAll.filter((c) => /Hyperextension/i.test(c.title || '')),
  curl: parallelAll.filter((c) => /Curl/i.test(c.title || '')),
  tractions: parallelAll.filter((c) => /Traction/i.test(c.title || ''))
};

const withCycle = parallelAll.filter((c) => c.cycleRelation);
const thesisUsed = withCycle.filter((c) => c.thesisInfluenced);
const readings = {};
for (const c of withCycle) {
  const k = c.cycleRelation?.primaryReading || 'none';
  readings[k] = (readings[k] || 0) + 1;
}

// Observational compare vs Q02 audit (same digest expected)
let q02Compare = { available: false };
if (fs.existsSync(Q02_AUDIT)) {
  const q02 = JSON.parse(fs.readFileSync(Q02_AUDIT, 'utf8'));
  const q02Cards = Object.values(q02.cardRegistry || {});
  const q02Parallel = q02Cards.filter((c) => c.kind === 'disc_composed_parallel_trajectories');
  const byKey = (c) => `${c.period}|${c.title}`;
  const q02Map = new Map(q02Parallel.map((c) => [byKey(c), c]));
  const changed = [];
  for (const c of parallelAll) {
    const prev = q02Map.get(byKey(c));
    if (!prev) {
      changed.push({ key: byKey(c), status: 'new_or_retitled' });
      continue;
    }
    const bodyChanged = String(prev.body || '') !== String(c.body || '');
    const titleChanged = String(prev.title || '') !== String(c.title || '');
    if (bodyChanged || titleChanged) {
      changed.push({
        key: byKey(c),
        titleChanged,
        bodyChanged,
        beforeTitle: prev.title,
        afterTitle: c.title,
        beforeBody: prev.body,
        afterBody: c.body,
        cycleRelation: c.cycleRelation
      });
    }
  }
  q02Compare = {
    available: true,
    mode: 'observational_same_sources_same_end_digest_expected',
    q02ParallelCount: q02Parallel.length,
    q04ParallelCount: parallelAll.length,
    changedCount: changed.length,
    changedSample: changed.slice(0, 20)
  };
}

const q05HintRe =
  /charge comparable|Charge en hausse|Charge en baisse|sens global indéterminé|séries manuelles|charge non renseignée|par main et charge totale|Tenue isométrique|fréquence, pas par le contenu/i;
const q05BodyHits = cards.filter((c) => q05HintRe.test(c.body || ''));
const q05MetricsHits = cards.filter((c) => c.metrics?.loadSeriesReps?.primaryReading);
const q05Readings = {};
for (const c of q05MetricsHits) {
  const k = c.metrics.loadSeriesReps.primaryReading;
  q05Readings[k] = (q05Readings[k] || 0) + 1;
}

const summary = {
  schema: 'momentum.q05.recette.replay.v1',
  end,
  timezone: 'Europe/Paris (windowFor)',
  fingerprintDigest: fp?.digest || null,
  sameDigestAsReference: (fp?.digest || '') === 'a58e35de',
  analysisEdition: analysisEditionKey(),
  analysisEditionParts: ANALYSIS_EDITION_PARTS,
  schemaOk: validation?.schemaValidation?.ok ?? null,
  integrityOk: validation?.integrityValidation?.ok ?? null,
  cardCount: cards.length,
  claimCount: Object.keys(audit.claimRegistry || {}).length,
  periodSummaries,
  elapsedMs: Date.now() - t0,
  cycleRelationStats: {
    parallelCards: parallelAll.length,
    withCycleRelation: withCycle.length,
    thesisInfluencedNarration: thesisUsed.length,
    readings
  },
  loadSeriesRepsStats: {
    note: 'metrics.loadSeriesReps may be slimmed in audit; bodyHits count narration prose',
    withMetricsInAudit: q05MetricsHits.length,
    bodyNarrationHits: q05BodyHits.length,
    readingsInAudit: q05Readings,
    bodySample: q05BodyHits.slice(0, 8).map((c) => ({
      period: c.period,
      kind: c.kind,
      title: c.title,
      bodySlice: String(c.body || '').slice(0, 280)
    }))
  },
  focus,
  q02Compare
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'REPLAY_EIGHT_HORIZONS_SUMMARY.json'), JSON.stringify(summary, null, 2));
fs.writeFileSync(
  path.join(OUT, 'PARALLEL_CYCLE_RELATION_CARDS.json'),
  JSON.stringify({ schema: 'momentum.q04.parallelCycleCards.v1', cards: parallelAll }, null, 2)
);
fs.writeFileSync(
  path.join(OUT, 'ACCESSIBLE_IDS.json'),
  JSON.stringify({ schema: 'momentum.q04.accessibleIds.v1', end, accessibleByPeriod }, null, 2)
);
fs.writeFileSync(path.join(OUT, 'ANALYTICAL_AUDIT.json'), JSON.stringify(audit));
fs.writeFileSync(
  path.join(OUT, 'CODE_AND_SNAPSHOT.json'),
  JSON.stringify(
    {
      schema: 'momentum.q05.recette.codeSnapshot.v1',
      fingerprintTarget: 'a58e35de',
      fingerprintObserved: fp?.digest || null,
      end,
      sources: {
        liveInputs: 'diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json',
        challengesBackup: 'diagnostics/l1e-backup-2026-12-09-ro/momentum-sport-backup-2026-12-09.json'
      },
      codeTouchedByQ05: [
        'src/utils/sport/q05LoadSeriesRepsInteraction.js',
        'src/utils/sport/recordedLoad.js',
        'src/utils/sport/exerciseTrajectoryAnalysis.js',
        'src/utils/sport/sessionWorkProfile.js'
      ],
      analysisEdition: analysisEditionKey()
    },
    null,
    2
  )
);

console.log(
  JSON.stringify(
    {
      digest: fp?.digest,
      integrityOk: summary.integrityOk,
      parallel: parallelAll.length,
      withCycle: withCycle.length,
      thesisUsed: thesisUsed.length,
      readings,
      changedVsQ02: q02Compare.changedCount,
      elapsedMs: summary.elapsedMs
    },
    null,
    2
  )
);
