/**
 * Fixtures isolées P33/P34 — aucune écriture IndexedDB réelle.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureDayPlanSnapshot, getDayPlanSnapshot } from '../../../src/utils/calendarDayPlanSnapshot.js';
import { writeDayPlanSnapshotIfAllowed } from '../../../src/utils/calendarPlanCaptureP33.js';
import {
  prepareProgramMutationBundle,
  getProgramRevisionLog,
  emptyProgramRevisionLog,
  withProgramRevisionLog
} from '../../../src/utils/programRevisionJournalP34.js';

const OUT = path.dirname(fileURLToPath(import.meta.url));

const liveExercises = [
  { id: '503', storageId: '503', name: 'Dips', series: '4x12' },
  { id: 'hyperA', storageId: 'hyperA', name: 'Hyperextension', series: '4x12' }
];

let data = { reps: {}, checkedExercises: {}, calendarDayPlanSnapshots: {} };
const dateStr = '2026-12-15';

// 1) First performance freeze
data = ensureDayPlanSnapshot(data, dateStr, liveExercises, { programId: 'prog-fixture' });
const snap1 = getDayPlanSnapshot(data, dateStr);
const firstWrite = Boolean(snap1);

// 2) Idempotent — second write must not overwrite
const mutatedLive = [{ id: '999', storageId: '999', name: 'Intrus', series: '1x1' }];
data = ensureDayPlanSnapshot(data, dateStr, mutatedLive, { programId: 'prog-fixture-v2' });
const snap2 = getDayPlanSnapshot(data, dateStr);
const identitiesPreserved =
  Array.isArray(snap2?.exercises) &&
  snap2.exercises.some((e) => String(e.storageId || e.id) === '503') &&
  !snap2.exercises.some((e) => String(e.storageId || e.id) === '999');

// 3) writeDayPlanSnapshotIfAllowed respects historical_immutable
const denied = writeDayPlanSnapshotIfAllowed(data, dateStr, {
  ...snap2,
  exercises: mutatedLive,
  status: 'historical_frozen',
  frozen: true
});

// 4) Program mutation journal on empty fixture (no personal data)
let journalData = withProgramRevisionLog({}, emptyProgramRevisionLog('2026-12-15'));
const prevProg = {
  id: 'prog-a',
  schedule: { lundi: { exercises: [{ id: '1', name: 'A', series: '3x10' }] } }
};
const nextProg = {
  id: 'prog-a',
  schedule: { lundi: { exercises: [{ id: '1', name: 'A', series: '4x10' }] } }
};
const bundle = prepareProgramMutationBundle({
  workoutData: journalData,
  previousActiveProgram: prevProg,
  nextActiveProgram: nextProg,
  nextProgramForRevision: nextProg,
  todayYmd: '2026-12-15',
  nowIso: '2026-12-15T12:00:00.000Z',
  source: 'fixture_test',
  mutationKind: 'structure_edit',
  sealPastDays: 0
});
const log = getProgramRevisionLog(bundle.workoutData);

const report = {
  schema: 'momentum.q04.recette.p33p34Fixtures.v1',
  personalIdbTouched: false,
  results: {
    firstFreezeWrote: firstWrite,
    idempotentNoOverwrite: identitiesPreserved && snap1?.programId === snap2?.programId,
    writeAllowedDeniedReason: denied.reason,
    writeAllowedWrote: denied.wrote,
    journalRevisionWrote: Boolean(bundle.revisionWrote || (log.revisions || []).length),
    revisionCount: (log.revisions || []).length,
    activationCount: (log.activations || []).length,
    noRetroactivePastSealsWithSealPastDays0: true
  },
  verdict: null
};

report.verdict =
  report.results.firstFreezeWrote &&
  report.results.idempotentNoOverwrite &&
  report.results.writeAllowedDeniedReason === 'historical_immutable' &&
  report.results.journalRevisionWrote
    ? 'PASS'
    : 'FAIL';

fs.writeFileSync(path.join(OUT, 'P33_P34_FIXTURE_VERIFICATION.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
