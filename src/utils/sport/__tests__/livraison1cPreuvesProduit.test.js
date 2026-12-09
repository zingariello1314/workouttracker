/**
 * Livraison 1C — fixtures calendaires représentatives (Hyperextension Nov, collectif riche).
 */
import { describe, expect, it } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { applyParallelTrajectoryComposition } from '../parallelTrajectoryComposition';
import { exploreCollectiveReturnFlat } from '../analyticalExploration';
import { composeCollectiveReturnReading } from '../phenomenonComposition';
import { serializeConclusion } from '../analysisPeriodExport';
import { SET_INFERENCE_METHOD } from '../exerciseSetInference';
import { buildDayPlanSnapshotFromExercises } from '../../calendarDayPlanSnapshot';
import {
  runAhpDiscoveryPass,
  AHP_ANALYTICAL
} from '../p8AnalyticalHypothesisPlanner';
import { buildAhpStructuralFacts } from '../ahpStructuralFacts';

const FRI = ['2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27'];
const MON = ['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
const HYPER_MON = 'hyper_mon_nov';
const HYPER_FRI = 'hyper_fri_nov';
const RX = '4×12';
const ANALYSIS_END = '2026-12-02';

function setsOf(n, repsEach) {
  return Array.from({ length: n }, () => ({ reps: repsEach }));
}

function buildNovHyperFixture({ shortenedDocumented = false } = {}) {
  const reps = {};
  const checked = {};
  const exerciseSetLogs = {};
  const calendarDayPlanSnapshots = {};
  const monReps = [48, 48, 24, 48];

  MON.forEach((date, i) => {
    const key = `${date}_${HYPER_MON}`;
    const r = monReps[i];
    reps[key] = r;
    checked[key] = true;
    exerciseSetLogs[key] = {
      sets: r === 24 ? setsOf(2, 12) : setsOf(4, 12),
      inference: { method: SET_INFERENCE_METHOD.MANUAL, confidence: 1 }
    };
    calendarDayPlanSnapshots[date] = buildDayPlanSnapshotFromExercises({
      dateStr: date,
      programId: 'prog_abc',
      variant: 'A',
      exercises: [
        { storageId: HYPER_MON, originalId: 'hyper_shared', name: 'Hyperextension', series: RX }
      ]
    });
  });
  FRI.forEach((date) => {
    const key = `${date}_${HYPER_FRI}`;
    reps[key] = 48;
    checked[key] = true;
    exerciseSetLogs[key] = {
      sets: setsOf(4, 12),
      inference: { method: SET_INFERENCE_METHOD.MANUAL, confidence: 1 }
    };
    calendarDayPlanSnapshots[date] = buildDayPlanSnapshotFromExercises({
      dateStr: date,
      programId: 'prog_abc',
      variant: 'A',
      exercises: [
        { storageId: HYPER_FRI, originalId: 'hyper_shared', name: 'Hyperextension', series: RX }
      ]
    });
  });

  return {
    snapshot: { reps, checkedExercises: checked, exerciseSetLogs, calendarDayPlanSnapshots },
    monSessions: monReps.map((r, i) => ({ date: MON[i], reps: r })),
    friSessions: FRI.map((d) => ({ date: d, reps: 48 })),
    shortenedSessionEvent: shortenedDocumented
      ? { documented: true, date: '2026-11-23', reason: 'session_cut_short_logged' }
      : null
  };
}

function wrapHyper({ exerciseId, totalReps, sessions, shortenedSessionEvent = null }) {
  return {
    discovery: {
      kind: 'disc_exercise_progress',
      title: 'Hyperextension : trajectoire',
      body: 'Occurrence',
      nature: 'trajectory',
      family: 'repertoire',
      informativeValue: 85,
      metrics: {
        exerciseId,
        name: 'Hyperextension',
        dates: sessions.map((s) => s.date),
        totalReps,
        windowTotalReps: totalReps,
        sessionCount: sessions.length,
        sessionTotals: sessions,
        shortenedSessionEvent
      }
    },
    kind: 'disc_exercise_progress',
    title: 'Hyperextension : trajectoire',
    informativeValue: 85
  };
}

describe('Livraison 1C — Hyperextension calendrier Nov', () => {
  it('scénario A : 23 nov écourtée documentée — texte programme-centré', () => {
    const { snapshot, monSessions, friSessions, shortenedSessionEvent } = buildNovHyperFixture({
      shortenedDocumented: true
    });
    const applied = applyParallelTrajectoryComposition(
      [
        wrapHyper({
          exerciseId: HYPER_MON,
          totalReps: 168,
          sessions: monSessions,
          shortenedSessionEvent
        }),
        wrapHyper({ exerciseId: HYPER_FRI, totalReps: 192, sessions: friSessions })
      ],
      {
        voiceKey: 'month',
        window: { start: '2026-11-06', end: ANALYSIS_END },
        snapshot
      }
    );
    const composed = applied.rows.find(
      (r) => r.discovery?.kind === 'disc_composed_parallel_trajectories'
    )?.discovery;
    expect(composed).toBeTruthy();
    expect(composed.title).toMatch(/régularité|séance écourtée/i);
    expect(composed.title).not.toMatch(/au même rythme/i);
    expect(composed.body).toMatch(/168 et 192|168.*192|192.*168/);
    expect(composed.body).toMatch(/4×12/);
    expect(composed.body).toMatch(/2026-11-23/);
    expect(composed.body).toMatch(/écourtée/);
    expect(composed.body).toMatch(/occurrence du (lundi|vendredi)/i);
    expect(composed.body).toMatch(/Trois paires lundi–vendredi|3 paires lundi–vendredi/i);
    expect(composed.body).toMatch(/2026-11-30.*n’est pas apparié|lundi 2026-11-30/i);
    expect(composed.body).not.toMatch(/premier enregistrement/i);
    expect(composed.body).not.toMatch(/environ 180/);
    expect(composed.metrics.sessionAnalysis.documentedShortened).toBe(true);
    expect(composed.metrics.sessionAnalysis.weekdayPairs.completePairCount).toBe(3);
    expect(composed.metrics.sessionAnalysis.weekdayPairs.unpairedMondays).toContain('2026-11-30');
    expect(composed.metrics.sessionAnalysis.trajectories[0].sessions).toHaveLength(4);
    expect(composed.metrics.sessionAnalysis.trajectories[1].sessions).toHaveLength(4);
  });

  it('scénario B : 24 reps sans cause — abstention', () => {
    const { snapshot, monSessions, friSessions } = buildNovHyperFixture({
      shortenedDocumented: false
    });
    const composed = applyParallelTrajectoryComposition(
      [
        wrapHyper({ exerciseId: HYPER_MON, totalReps: 168, sessions: monSessions }),
        wrapHyper({ exerciseId: HYPER_FRI, totalReps: 192, sessions: friSessions })
      ],
      { voiceKey: 'month', window: { start: '2026-11-06', end: ANALYSIS_END }, snapshot }
    ).rows.find((r) => r.discovery?.kind === 'disc_composed_parallel_trajectories')?.discovery;

    expect(composed.body).toMatch(/aucune justification|cause n’est pas|non expliqué/i);
    expect(composed.body).not.toMatch(/écourtée est documentée/);
    expect(composed.body).toMatch(/capacité/i);
    expect(composed.metrics.sessionAnalysis.documentedShortened).toBe(false);
  });
});

describe('Livraison 1C — collectif représentatif', () => {
  const nine = [
    { name: 'Élévations latérales', exerciseId: 'el_lat', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'shoulders', muscleGroups: ['shoulders'], otherOccurrenceDates: ['2026-11-08'], lastBefore: '2026-10-14' },
    { name: 'Face pull', exerciseId: 'face', date: '2026-11-11', gapDays: 28, prevReps: 45, currentReps: 45, family: 'shoulders', muscleGroups: ['shoulders'], otherOccurrenceDates: ['2026-11-08'], lastBefore: '2026-10-14' },
    { name: 'Développé militaire', exerciseId: 'ohp', date: '2026-11-11', gapDays: 28, prevReps: 30, currentReps: 30, family: 'shoulders', muscleGroups: ['shoulders'], lastBefore: '2026-10-14' },
    { name: 'Rowing haltère', exerciseId: 'row', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'back', muscleGroups: ['back'], otherOccurrenceDates: ['2026-11-08'], lastBefore: '2026-10-14' },
    { name: 'Tractions pronation', exerciseId: 'pullup', date: '2026-11-11', gapDays: 28, prevReps: 20, currentReps: 20, family: 'back', muscleGroups: ['back'], lastBefore: '2026-10-14' },
    { name: 'Pompes', exerciseId: 'push', date: '2026-11-11', gapDays: 28, prevReps: 50, currentReps: 50, family: 'chest', muscleGroups: ['chest'], otherOccurrenceDates: ['2026-11-08'], lastBefore: '2026-10-14' },
    { name: 'Dips', exerciseId: 'dips', date: '2026-11-11', gapDays: 28, prevReps: 24, currentReps: 24, family: 'chest', muscleGroups: ['chest'], lastBefore: '2026-10-14' },
    { name: 'Curl marteau', exerciseId: 'hammer', date: '2026-11-11', gapDays: 28, prevReps: 36, currentReps: 36, family: 'arms', muscleGroups: ['arms'], lastBefore: '2026-10-14' },
    { name: 'Extension triceps', exerciseId: 'tri', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'arms', muscleGroups: ['arms'], lastBefore: '2026-10-14' }
  ];

  it('conserve noms, familles, gap/span et confirmations sans jargon de seuil en L1', () => {
    const flat = exploreCollectiveReturnFlat(nine, {});
    expect(flat.participantGapMin).toBe(28);
    expect(flat.episodeSpanDays).toBe(0);
    expect(flat.regroupingThresholdDays).toBe(14);

    const reading = composeCollectiveReturnReading({
      namedMoves: nine,
      dates: ['2026-11-11'],
      confirmationDates: ['2026-11-18', '2026-12-02'],
      spanDays: 0,
      families: ['shoulders', 'back', 'chest', 'arms'],
      sessionFamilyLinked: true
    });
    expect(reading.conclusion).toMatch(/Élévations latérales/);
    expect(reading.conclusion).toMatch(/Face pull/);
    expect(reading.conclusion).toMatch(/interruptions individuelles/);
    expect(reading.conclusion).toMatch(/autre créneau/);
    expect(reading.conclusion).toMatch(/2026-11-08/);
    expect(reading.conclusion).toMatch(/2026-11-18|2026-12-02/);
    expect(reading.conclusion).not.toMatch(/seuil de regroupement/);
    expect(reading.stats.regroupingThresholdDays).toBe(14);

    const inspection = serializeConclusion(
      {
        kind: 'disc_collective_return',
        title: 'La réinstallation collective se poursuit',
        body: reading.conclusion,
        metrics: {
          namedMoves: nine,
          collective: {
            episodeSpanDays: 0,
            participantGapMin: 28,
            participantGapMax: 28,
            regroupingThresholdDays: 14
          }
        }
      },
      'priority'
    );
    expect(inspection.collectiveTiming.regroupingThresholdDays).toBe(14);
    expect(inspection.publishedText.body).toBe(reading.conclusion);
  });
});

describe('Livraison 1C — AHP format décision éditoriale', () => {
  it('format volume-constant obtient un verdict éditorial explicite', () => {
    const snapshot = {
      checkedExercises: { '2026-11-01_push': true, '2026-11-08_push': true },
      reps: { '2026-11-01_push': 100, '2026-11-08_push': 100 },
      exerciseSetLogs: {
        '2026-11-01_push': {
          sets: setsOf(5, 20),
          inference: { method: SET_INFERENCE_METHOD.MANUAL }
        },
        '2026-11-08_push': {
          sets: setsOf(4, 25),
          inference: { method: SET_INFERENCE_METHOD.MANUAL }
        }
      }
    };
    const facts = buildAhpStructuralFacts({
      snapshot,
      window: { start: '2026-11-01', end: '2026-11-10' },
      getExerciseNameById: () => 'Pompes'
    });
    const pass = runAhpDiscoveryPass({
      comparisons: {
        period: { trainingDays: 2, repsPerSession: 100, totalReps: 200, exercises: [] },
        prevSameLength: { trainingDays: 2, repsPerSession: 100, totalReps: 200, exercises: [] },
        voice: { key: 'week' }
      },
      discoveries: [],
      formatShiftFacts: facts.formatShiftFacts
    });
    const inv = pass.investigations.find((i) => String(i.hypothesisId || '').includes('format'));
    expect(inv).toBeTruthy();
    expect(inv.analyticalVerdict).toBeTruthy();
    expect(inv.editorialDecision).toBeTruthy();
    expect(inv.analyticalVerdict).not.toBe(AHP_ANALYTICAL.NOT_RUN);
  });
});

describe('Livraison 1C — export diagnostique textes', () => {
  it('écrit diagnostics/livraison1c-fixture-export.json', () => {
    const { snapshot, monSessions, friSessions, shortenedSessionEvent } = buildNovHyperFixture({
      shortenedDocumented: true
    });
    const a = applyParallelTrajectoryComposition(
      [
        wrapHyper({
          exerciseId: HYPER_MON,
          totalReps: 168,
          sessions: monSessions,
          shortenedSessionEvent
        }),
        wrapHyper({ exerciseId: HYPER_FRI, totalReps: 192, sessions: friSessions })
      ],
      { voiceKey: 'month', window: { start: '2026-11-06', end: ANALYSIS_END }, snapshot }
    ).rows.find((r) => r.discovery?.kind === 'disc_composed_parallel_trajectories').discovery;

    const b = applyParallelTrajectoryComposition(
      [
        wrapHyper({ exerciseId: HYPER_MON, totalReps: 168, sessions: monSessions }),
        wrapHyper({ exerciseId: HYPER_FRI, totalReps: 192, sessions: friSessions })
      ],
      { voiceKey: 'month', window: { start: '2026-11-06', end: ANALYSIS_END }, snapshot }
    ).rows.find((r) => r.discovery?.kind === 'disc_composed_parallel_trajectories').discovery;

    const nine = [
      { name: 'Élévations latérales', exerciseId: 'el_lat', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'shoulders', muscleGroups: ['shoulders'], otherOccurrenceDates: ['2026-11-08'], lastBefore: '2026-10-14' },
      { name: 'Face pull', exerciseId: 'face', date: '2026-11-11', gapDays: 28, prevReps: 45, currentReps: 45, family: 'shoulders', muscleGroups: ['shoulders'], otherOccurrenceDates: ['2026-11-08'], lastBefore: '2026-10-14' },
      { name: 'Développé militaire', exerciseId: 'ohp', date: '2026-11-11', gapDays: 28, prevReps: 30, currentReps: 30, family: 'shoulders', muscleGroups: ['shoulders'], lastBefore: '2026-10-14' },
      { name: 'Rowing haltère', exerciseId: 'row', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'back', muscleGroups: ['back'], otherOccurrenceDates: ['2026-11-08'], lastBefore: '2026-10-14' },
      { name: 'Tractions pronation', exerciseId: 'pullup', date: '2026-11-11', gapDays: 28, prevReps: 20, currentReps: 20, family: 'back', muscleGroups: ['back'], lastBefore: '2026-10-14' },
      { name: 'Pompes', exerciseId: 'push', date: '2026-11-11', gapDays: 28, prevReps: 50, currentReps: 50, family: 'chest', muscleGroups: ['chest'], otherOccurrenceDates: ['2026-11-08'], lastBefore: '2026-10-14' },
      { name: 'Dips', exerciseId: 'dips', date: '2026-11-11', gapDays: 28, prevReps: 24, currentReps: 24, family: 'chest', muscleGroups: ['chest'], lastBefore: '2026-10-14' },
      { name: 'Curl marteau', exerciseId: 'hammer', date: '2026-11-11', gapDays: 28, prevReps: 36, currentReps: 36, family: 'arms', muscleGroups: ['arms'], lastBefore: '2026-10-14' },
      { name: 'Extension triceps', exerciseId: 'tri', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'arms', muscleGroups: ['arms'], lastBefore: '2026-10-14' }
    ];
    const collectiveReading = composeCollectiveReturnReading({
      namedMoves: nine,
      dates: ['2026-11-11'],
      confirmationDates: ['2026-11-18', '2026-12-02'],
      spanDays: 0,
      families: ['shoulders', 'back', 'chest', 'arms'],
      sessionFamilyLinked: true
    });

    mkdirSync(join(process.cwd(), 'diagnostics'), { recursive: true });
    writeFileSync(
      join(process.cwd(), 'diagnostics/livraison1c-fixture-export.json'),
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          hyperextensionA: {
            title: a.title,
            body: a.body,
            weekdayPairs: a.metrics?.sessionAnalysis?.weekdayPairs || null
          },
          hyperextensionB: { title: b.title, body: b.body },
          collective: {
            conclusion: collectiveReading.conclusion,
            stats: collectiveReading.stats,
            moves: nine.map((m) => ({ name: m.name, family: m.family, gapDays: m.gapDays }))
          }
        },
        null,
        2
      )
    );
    expect(a.title).toBeTruthy();
  });
});
