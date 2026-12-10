/**
 * Smoke 7d après correctifs F05/F06/F07/F11 — pas un rejeu 8 horizons.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { buildAnalyticalAudit } from '../src/utils/sport/evaluation/buildAnalyticalAudit.js';
import { buildPeriodAuditDossier } from '../src/utils/sport/analysisPeriodExport.js';
import { windowFor } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';
import { auditInsightsProse } from '../src/utils/sport/editorialProseGuard.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/vague-2');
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
const enduranceBase =
  sources.enduranceData && typeof sources.enduranceData === 'object'
    ? { ...sources.enduranceData }
    : {};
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
const end = '2026-12-10';
const first = '2026-01-05';
const period = '7d';
const window = windowFor(period, end, first);
const t0 = Date.now();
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
const prose = auditInsightsProse(insights || {});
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
  timings: { ms: Date.now() - t0 }
});
const eight = {
  schema: 'momentum.analysisEightPeriodExport.v1',
  periods: { '7d': dossier },
  complete: false,
  provenance: 'vague2_smoke_7d'
};
const audit = buildAnalyticalAudit({
  eightPeriodExport: eight,
  insights,
  p6: bundle.p6,
  snapshot,
  activeProgram: program,
  currentPeriod: '7d',
  computedAt: new Date().toISOString()
});
const cards = Object.values(audit.cardRegistry || {});
const pick = (re) =>
  cards.filter((c) => re.test(`${c.title || ''} ${c.body || ''}`)).map((c) => ({
    kind: c.kind,
    title: c.title,
    body: c.body,
    disposition: c.disposition
  }));
const pop = audit.diagnostics?.populationMetricChecks?.counts || null;
const out = {
  ms: Date.now() - t0,
  fingerprint: snapshotFingerprint(snapshot, {
    activeProgram: program,
    garminData: garmin,
    nameMap: nameMapObj
  }).digest,
  prose: { cardCount: prose.cardCount, issueCount: prose.issueCount },
  population: pop,
  sleepNight: pick(/2 min de sommeil profond|sommeil profond est atypique/i).slice(0, 3),
  triceps: pick(/exposition primaire.*triceps|triceps.*exposition primaire/i).slice(0, 3),
  hyper: pick(/niveau habituel 48/i).slice(0, 2),
  hours: pick(/heures|cumul chronométré/i).filter((c) => /disc_ms_hours|heure/i.test(c.kind + c.title)).slice(0, 5)
};
fs.writeFileSync(path.join(OUT, 'smoke-7d-after-f06-f11.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
