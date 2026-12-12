import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { windowFor } from '../src/utils/sport/evaluation/incrementalP6Replay.js';
import { buildPeriodDiscoveryBundle } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { discoveryInformativeValue } from '../src/utils/sport/recapPeriodDiscoveries.js';
import { editorialValueAdjustments } from '../src/utils/sport/recapEditorialSelection.js';
import { exerciseDatabase } from '../src/data/exerciseDatabase.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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
  exerciseSetLogs: sources.exerciseSetLogs || {},
  enduranceData: enduranceBase,
  nameMap: nameMapObj,
  activeProgram: pack.program,
  garminData: pack.garmin
};
const getName = (id) => nameMapObj[id] || exerciseDatabase?.[id]?.name || '';
const bundle = buildPeriodDiscoveryBundle({
  snapshot,
  period: '6m',
  window: windowFor('6m', '2026-12-11', '2026-01-05'),
  getExerciseNameById: getName,
  activeProgram: pack.program,
  garminData: pack.garmin
});
const all = bundle.all || [];
const oiseaux = all.find((d) => String(d.metrics?.exerciseId) === '305' && d.metrics?.q06LoadDimensional);
const curl = all.find((d) => /Curl concentration/i.test(d.title || '') && /volume par séance stable/i.test(d.title || ''));
for (const [label, d] of [
  ['oiseaux', oiseaux],
  ['curl_stable', curl]
]) {
  if (!d) {
    console.log(label, 'MISSING');
    continue;
  }
  const iv = discoveryInformativeValue(d, 'year');
  const adj = editorialValueAdjustments(d, 'year');
  console.log(
    JSON.stringify(
      {
        label,
        title: d.title,
        kind: d.kind,
        iv,
        adj,
        weights: d.weights,
        score: d.score,
        informativeValue: d.informativeValue
      },
      null,
      2
    )
  );
}
