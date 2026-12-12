/**
 * Q06 — rejeu instrumenté 8 horizons (a58e35de, end 2026-12-11).
 * Read-only : aucune mutation IDB.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshotFingerprint } from '../src/utils/sport/analysisEnvironmentDossier.js';
import { windowFor } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { insightsFromP6 } from '../src/utils/sport/p6Publication.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';
import { analysisEditionKey } from '../src/utils/sport/analysisEdition.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/q06-jugement-editorial');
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
const nameMapObj = pack.identities?.nameMap || {};
const snapshot = {
  reps: sources.reps || {},
  checkedExercises: sources.checkedExercises || {},
  exerciseWeights: sources.exerciseWeights || {},
  exerciseWeightPerArm: sources.exerciseWeightPerArm || {},
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  challenges: enduranceBase.challenges,
  sessionDurations: sources.sessionDurations || {},
  activeProgram: pack.program,
  garminData: pack.garmin,
  nameMap: nameMapObj,
  analyticalMemory: pack.memoryInitial || null
};
const getName = (id) => nameMapObj[id] || exerciseDatabase?.[id]?.name || '';
const end = process.env.Q06_RECIPE_END || '2026-12-11';
const first = '2026-01-05';
const PERIODS = ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'];
const FOCUS_IDS = new Set(['305', '303', '103', '503']);

const fp = snapshotFingerprint(snapshot, {
  activeProgram: pack.program,
  garminData: pack.garmin,
  nameMap: nameMapObj
});

const summary = {
  schema: 'momentum.q06.eightHorizonSummary.v1',
  digest: fp?.digest || null,
  end,
  edition: analysisEditionKey(),
  periods: {},
  focusHits: [],
  q06LoadDimensional: [],
  totals: { priority: 0, reserve: 0, all: 0 }
};

const beforeAfter = [];
const t0 = Date.now();
console.log('Q06 recipe replay end=', end, 'digest=', fp?.digest, 'edition=', summary.edition);

for (const period of PERIODS) {
  const t = Date.now();
  const window = windowFor(period, end, first);
  const bundle = buildPeriodDiscoveryBundle({
    snapshot,
    period,
    window,
    getExerciseNameById: getName,
    activeProgram: pack.program,
    garminData: pack.garmin
  });
  const p6 = bundle.p6 || {};
  const insights = insightsFromP6(p6, { period, window }) || {};
  const priority = p6.priority || insights.priority || bundle.accessibleCatalog?.priority || [];
  const reserve = p6.reserve || insights.reserve || bundle.accessibleCatalog?.deferred || [];
  const all = bundle.all || [];
  const slim = (rows, lane) =>
    (rows || []).map((d, i) => ({
      lane,
      rank: i,
      kind: d.kind,
      title: d.title,
      disposition: d.disposition || null,
      exerciseId: d.metrics?.exerciseId || null,
      q06LoadDimensional: d.metrics?.q06LoadDimensional === true,
      loadReading: d.metrics?.loadSeriesReps?.primaryReading || null,
      mayClaim: d.metrics?.loadSeriesReps?.mayClaimGlobalProgress === true,
      f4Abstain: d.metrics?.f4Narration?.abstainReasons || null
    }));

  const periodPack = {
    period,
    window,
    ms: Date.now() - t,
    allN: all.length,
    priorityN: priority.length,
    reserveN: reserve.length,
    priority: slim(priority, 'priority').slice(0, 12),
    reserve: slim(reserve, 'reserve').slice(0, 12),
    q06InAll: slim(
      all.filter((d) => d.metrics?.q06LoadDimensional === true),
      'all'
    ),
    focusInSelected: slim(
      [...priority, ...reserve].filter((d) => FOCUS_IDS.has(String(d.metrics?.exerciseId || ''))),
      'selected'
    ),
    loadUpInAll: slim(
      all.filter(
        (d) =>
          d.metrics?.loadSeriesReps?.primaryReading === 'load_up_reps_stable' ||
          /charge en hausse/i.test(d.title || '')
      ),
      'all'
    ).slice(0, 20)
  };
  summary.periods[period] = periodPack;
  summary.totals.priority += priority.length;
  summary.totals.reserve += reserve.length;
  summary.totals.all += all.length;
  for (const row of periodPack.q06InAll) {
    summary.q06LoadDimensional.push({ period, ...row });
  }
  for (const row of periodPack.focusInSelected) {
    summary.focusHits.push({ period, ...row });
  }
  console.log(
    period,
    'all=',
    all.length,
    'prio=',
    priority.length,
    'res=',
    reserve.length,
    'q06=',
    periodPack.q06InAll.length,
    'loadUpTitles=',
    periodPack.loadUpInAll.filter((r) => /charge en hausse/i.test(r.title || '')).length
  );
}

summary.elapsedMs = Date.now() - t0;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'EIGHT_HORIZON_SUMMARY.json'), JSON.stringify(summary, null, 2));

const baPath = path.join(OUT, 'BEFORE_AFTER_FULL_TEXTS.md');
const ba = [
  '# Q06 — Avant / après (textes complets)',
  '',
  `Digest \`${summary.digest}\` · end ${end} · édition ${summary.edition}`,
  '',
  '## Correctifs appliqués',
  '',
  '1. Fenêtre : `mayClaimGlobalProgress` forcé false hors séances sélectionnées.',
  '2. Producteur : émission `disc_exercise_progress` dimensionnelle (Q05 load↑ reps stables) plafonnée.',
  '3. F4 : préservation titre/corps des cartes `q06LoadDimensional` ; titre composé préfère la lecture charge.',
  '4. Éditorial : +7 si thèse charge portée ; −14 si titre « volume stable » masque une hausse de charge.',
  '',
  '## Cartes Q06 load dimensionnelles après rejeu',
  ''
];
for (const row of summary.q06LoadDimensional) {
  ba.push(`### ${row.period} — ${row.title}`);
  ba.push('');
  ba.push(`- kind: \`${row.kind}\``);
  ba.push(`- exerciseId: \`${row.exerciseId}\``);
  ba.push(`- reading: \`${row.loadReading}\``);
  ba.push('');
}
if (!summary.q06LoadDimensional.length) {
  ba.push('_Aucune carte `q06LoadDimensional` dans `all` — vérifier producteur._');
  ba.push('');
}
ba.push('## Focus 305/303/103/503 dans priorité+réserve');
ba.push('');
for (const row of summary.focusHits) {
  ba.push(`- **${row.period}** [${row.lane}] ${row.title} (\`${row.kind}\`, mayClaim=${row.mayClaim})`);
}
fs.writeFileSync(baPath, ba.join('\n'));
console.log('Wrote', path.join(OUT, 'EIGHT_HORIZON_SUMMARY.json'), 'and BEFORE_AFTER');
console.log('q06LoadDimensional cards=', summary.q06LoadDimensional.length);
