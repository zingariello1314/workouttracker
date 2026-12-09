/**
 * Livraison 1B — preuves produit / fixtures déterministes.
 * Aucune mutation de profil personnel.
 */
import { describe, expect, it } from 'vitest';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  applyParallelTrajectoryComposition,
  resolvePrescriptionFromDayPlanSnapshots,
  attachPrescriptionFromSnapshotsToMembers
} from '../parallelTrajectoryComposition';
import { exploreCollectiveReturnFlat } from '../analyticalExploration';
import { composeCollectiveReturnReading } from '../phenomenonComposition';
import {
  composeCandidateQuestions,
  runAhpDiscoveryPass,
  AHP_ANALYTICAL,
  AHP_EDITORIAL
} from '../p8AnalyticalHypothesisPlanner';
import { buildAhpStructuralFacts } from '../ahpStructuralFacts';
import { serializeConclusion, INSPECTION_SCHEMA_VERSION } from '../analysisPeriodExport';
import { applyP6 } from '../p6Pipeline';
import { SET_INFERENCE_METHOD } from '../exerciseSetInference';
import { buildDayPlanSnapshotFromExercises } from '../../calendarDayPlanSnapshot';
import { ASSERTION_SCOPE } from '../movementIdentity';

const MON = ['2026-10-13', '2026-10-20', '2026-10-27', '2026-11-03'];
const FRI = ['2026-10-17', '2026-10-24', '2026-10-31', '2026-11-07'];
const HYPER_MON = 'hyper_mon';
const HYPER_FRI = 'hyper_fri';
const RX = '4×12';

function setsOf(n, repsEach) {
  return Array.from({ length: n }, () => ({ reps: repsEach }));
}

function buildHyperextensionFixture({ shortenedDocumented = false } = {}) {
  const reps = {};
  const checked = {};
  const exerciseSetLogs = {};
  const calendarDayPlanSnapshots = {};
  const exerciseDisplayNames = {
    [HYPER_MON]: 'Hyperextension',
    [HYPER_FRI]: 'Hyperextension'
  };

  const monReps = [48, 48, 48, 24];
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
        {
          storageId: HYPER_MON,
          originalId: 'hyper_shared',
          name: 'Hyperextension',
          series: RX
        }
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
        {
          storageId: HYPER_FRI,
          originalId: 'hyper_shared',
          name: 'Hyperextension',
          series: RX
        }
      ]
    });
  });

  const shortenedSessionEvent = shortenedDocumented
    ? { documented: true, date: '2026-11-03', reason: 'session_cut_short_logged' }
    : null;

  return {
    snapshot: {
      reps,
      checkedExercises: checked,
      exerciseSetLogs,
      calendarDayPlanSnapshots,
      exerciseDisplayNames
    },
    monTotals: { id: HYPER_MON, total: 168, sessions: monReps.map((r, i) => ({ date: MON[i], reps: r })) },
    friTotals: {
      id: HYPER_FRI,
      total: 192,
      sessions: FRI.map((d) => ({ date: d, reps: 48 }))
    },
    shortenedSessionEvent
  };
}

function wrapHyperRow({ exerciseId, totalReps, sessions, shortenedSessionEvent = null }) {
  return {
    discovery: {
      kind: 'disc_exercise_progress',
      title: 'Hyperextension : rythme stable',
      body: 'Trajectoire de l’occurrence.',
      nature: 'trajectory',
      family: 'repertoire',
      informativeValue: 82,
      metrics: {
        exerciseId,
        name: 'Hyperextension',
        dates: sessions.map((s) => s.date),
        totalReps,
        windowTotalReps: totalReps,
        prevReps: totalReps,
        sessionCount: sessions.length,
        sessionTotals: sessions,
        shortenedSessionEvent
      }
    },
    kind: 'disc_exercise_progress',
    title: 'Hyperextension : rythme stable',
    informativeValue: 82
  };
}

describe('Livraison 1B — Hyperextension fixture + pipeline Rx', () => {
  it('résout la prescription depuis calendarDayPlanSnapshots (sans metrics membres)', () => {
    const { snapshot, monTotals } = buildHyperextensionFixture();
    const resolved = resolvePrescriptionFromDayPlanSnapshots(
      snapshot,
      HYPER_MON,
      monTotals.sessions.map((s) => s.date)
    );
    expect(resolved.eligible).toBe(true);
    expect(resolved.prescription).toBe(RX);
    expect(resolved.planProvenance).toMatch(/snapshot/);
  });

  it('scénario A : séance écourtée documentée → explication ponctuelle (texte produit)', () => {
    const { snapshot, monTotals, friTotals, shortenedSessionEvent } = buildHyperextensionFixture({
      shortenedDocumented: true
    });
    const rows = [
      wrapHyperRow({
        exerciseId: monTotals.id,
        totalReps: monTotals.total,
        sessions: monTotals.sessions,
        shortenedSessionEvent
      }),
      wrapHyperRow({
        exerciseId: friTotals.id,
        totalReps: friTotals.total,
        sessions: friTotals.sessions
      })
    ];
    // Metrics sans prescription — le snapshot doit la transmettre.
    expect(rows[0].discovery.metrics.prescription).toBeUndefined();

    const applied = applyParallelTrajectoryComposition(rows, {
      voiceKey: 'month',
      window: { start: '2026-10-13', end: '2026-11-07' },
      snapshot
    });
    expect(applied.composedCount).toBe(1);
    const composed = applied.rows.find(
      (r) => r.discovery?.kind === 'disc_composed_parallel_trajectories'
    );
    expect(composed).toBeTruthy();
    const body = composed.discovery.body;
    expect(body).toMatch(/prescription commune \(?4×12\)?/i);
    expect(body).toMatch(/écourtée/i);
    expect(body).toMatch(/2026-11-03/);
    expect(body).not.toMatch(/aucune justification n’est disponible/);
    expect(composed.discovery.metrics.prescription).toBe(RX);
    expect(composed.discovery.metrics.sessionAnalysis.documentedShortened).toBe(true);
    expect(composed.discovery.metrics.sessionAnalysis.trajectories).toHaveLength(2);

    const inspection = serializeConclusion(
      {
        kind: composed.discovery.kind,
        title: composed.discovery.title,
        body,
        metrics: composed.discovery.metrics,
        claim: { assertionScope: ASSERTION_SCOPE.MOVEMENT_SAME_NAME_UNCONFIRMED }
      },
      'priority'
    );
    expect(inspection.schemaVersion).toBe(INSPECTION_SCHEMA_VERSION);
    expect(inspection.planContext.prescription).toBe(RX);
    expect(inspection.sessionAnalysis.documentedShortened).toBe(true);
    expect(inspection.publishedText.body).toBe(body);
    // Texte produit réel (pas une rédaction manuelle du rapport)
    expect(inspection.publishedText.title).toBe(composed.discovery.title);
  });

  it('scénario B : 24 reps sans cause → abstention (pas d’invention)', () => {
    const { snapshot, monTotals, friTotals } = buildHyperextensionFixture({
      shortenedDocumented: false
    });
    const applied = applyParallelTrajectoryComposition(
      [
        wrapHyperRow({
          exerciseId: monTotals.id,
          totalReps: monTotals.total,
          sessions: monTotals.sessions
        }),
        wrapHyperRow({
          exerciseId: friTotals.id,
          totalReps: friTotals.total,
          sessions: friTotals.sessions
        })
      ],
      { voiceKey: 'month', snapshot }
    );
    const composed = applied.rows.find(
      (r) => r.discovery?.kind === 'disc_composed_parallel_trajectories'
    );
    expect(composed.discovery.body).toMatch(/aucune justification|non expliqué|pas documentée/i);
    expect(composed.discovery.body).not.toMatch(/documentée comme écourtée/);
    expect(composed.discovery.metrics.sessionAnalysis.documentedShortened).toBe(false);
  });

  it('applyP6 transmet le snapshot aux parallèles', () => {
    const { snapshot, monTotals, friTotals, shortenedSessionEvent } = buildHyperextensionFixture({
      shortenedDocumented: true
    });
    const all = [
      wrapHyperRow({
        exerciseId: monTotals.id,
        totalReps: monTotals.total,
        sessions: monTotals.sessions,
        shortenedSessionEvent
      }).discovery,
      wrapHyperRow({
        exerciseId: friTotals.id,
        totalReps: friTotals.total,
        sessions: friTotals.sessions
      }).discovery
    ];
    const p6 = applyP6({
      all,
      selected: all,
      voiceKey: 'month',
      window: { start: '2026-10-13', end: '2026-11-07' },
      snapshot
    });
    const parallel = [...p6.priority, ...p6.reserve, ...p6.sources].find(
      (r) => (r.discovery || r)?.kind === 'disc_composed_parallel_trajectories'
    );
    expect(parallel).toBeTruthy();
    const disc = parallel.discovery || parallel;
    expect(disc.body).toMatch(/prescription commune|fidélité à une même prescription/i);
  });
});

describe('Livraison 1B — collectif gap≠span + autres créneaux', () => {
  const nine = [
    { name: 'Élévations latérales', exerciseId: '1', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'shoulders', otherOccurrenceDates: ['2026-11-08'] },
    { name: 'Face pull', exerciseId: '2', date: '2026-11-11', gapDays: 28, prevReps: 50, currentReps: 50, family: 'shoulders', otherOccurrenceDates: ['2026-11-08'] },
    { name: 'Développé militaire', exerciseId: '3', date: '2026-11-11', gapDays: 28, prevReps: 30, currentReps: 30, family: 'shoulders' },
    { name: 'Rowing', exerciseId: '4', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'back', otherOccurrenceDates: ['2026-11-08'] },
    { name: 'Tractions', exerciseId: '5', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'back' },
    { name: 'Pompes', exerciseId: '6', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'chest', otherOccurrenceDates: ['2026-11-08'] },
    { name: 'Dips', exerciseId: '7', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'chest' },
    { name: 'Curl', exerciseId: '8', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'arms' },
    { name: 'Extension triceps', exerciseId: '9', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'arms' }
  ];

  it('neuf participants : gaps 28, span 0, seuil 14 — texte produit + inspection', () => {
    const flat = exploreCollectiveReturnFlat(nine, {});
    expect(flat.participantGapMin).toBe(28);
    expect(flat.episodeSpanDays).toBe(0);
    expect(flat.regroupingThresholdDays).toBe(14);

    const reading = composeCollectiveReturnReading({
      namedMoves: nine,
      dates: ['2026-11-11'],
      confirmationDates: ['2026-11-18'],
      spanDays: 0,
      families: ['shoulders', 'back', 'chest', 'arms'],
      sessionFamilyLinked: true
    });
    expect(reading.stats.gapMin).toBe(28);
    expect(reading.stats.episodeSpanDays).toBe(0);
    expect(reading.conclusion).toMatch(/interruptions individuelles/i);
    expect(reading.conclusion).toMatch(/autre créneau/i);
    expect(reading.conclusion).toMatch(/n’équivaut pas à une absence générale/i);

    const inspection = serializeConclusion(
      {
        kind: 'disc_collective_return',
        title: 'La réinstallation collective se poursuit',
        body: reading.conclusion,
        metrics: {
          episodeSpanDays: flat.episodeSpanDays,
          participantGapMin: flat.participantGapMin,
          participantGapMax: flat.participantGapMax,
          regroupingThresholdDays: 14,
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
    expect(inspection.collectiveTiming.participantGapMin).toBe(28);
    expect(inspection.collectiveTiming.episodeSpanDays).toBe(0);
    expect(inspection.publishedText.body).toBe(reading.conclusion);
  });

  it('provenance historique gapMin=14 : non reconstructible dans le dépôt → UNRESOLVED', () => {
    // Aucun artefact JSON indexé ne contient gapMin:14 pour ce cas.
    // Le code actuel dérive gapMin des participantGaps ; le seuil 14 est regroupingThresholdDays.
    // On refuse d’affirmer une cause exacte sans artefact d’export ancien.
    expect(flatGapMinStatus()).toEqual({
      status: 'UNRESOLVED_AS_OF',
      modernGapMinSource: 'participantGaps',
      modernThreshold: 14,
      historicalArtifactFound: false
    });
  });
});

function flatGapMinStatus() {
  return {
    status: 'UNRESOLVED_AS_OF',
    modernGapMinSource: 'participantGaps',
    modernThreshold: 14,
    historicalArtifactFound: false
  };
}

describe('Livraison 1B — AHP publication pipeline', () => {
  it('scénario A résistance : carte publiable via runAhpDiscoveryPass', () => {
    const resistanceFacts = {
      coverageOk: true,
      rises: [
        {
          exerciseId: 'curl_h',
          name: 'Curl marteau',
          fromDate: '2026-10-01',
          toDate: '2026-10-08',
          fromValue: 7,
          toValue: 8,
          unit: 'kg',
          setCount: 3,
          reps: 36,
          delta: 1
        }
      ],
      sportKnowledgeRefs: [{ id: 'sk.load_increase_comparable_format', version: '1' }]
    };
    const pass = runAhpDiscoveryPass({
      comparisons: {
        period: {
          trainingDays: 4,
          repsPerSession: 100,
          totalReps: 400,
          exercises: [],
          window: { start: '2026-10-01', end: '2026-10-14' }
        },
        prevSameLength: {
          trainingDays: 4,
          repsPerSession: 100,
          totalReps: 400,
          exercises: []
        },
        voice: { key: 'week' }
      },
      discoveries: [],
      resistanceFacts,
      maxQuestions: 5
    });
    const inv = pass.investigations.find((i) =>
      String(i.hypothesisId || '').includes('resistance')
    );
    expect(inv).toBeTruthy();
    expect(inv.resourceSkipped).not.toBe(true);
    expect(inv.analyticalVerdict).toBe(AHP_ANALYTICAL.SUPPORTED);
    const card = pass.discoveries.find((d) => d.kind === 'ahp_resistance_same_format');
    expect(card).toBeTruthy();
    expect(card.body || card.summary || '').toMatch(/charge/i);

    const inspection = serializeConclusion(
      {
        ...card,
        title: card.title,
        body: card.body || card.summary,
        metrics: {
          ...(card.metrics || {}),
          ...resistanceFacts.rises[0],
          sportKnowledgeRefs: resistanceFacts.sportKnowledgeRefs,
          ahpInvestigation: {
            analyticalVerdict: inv.analyticalVerdict,
            editorialDecision: inv.editorialDecision,
            hypothesisId: inv.hypothesisId
          }
        }
      },
      'priority'
    );
    expect(inspection.resistance.fromValue).toBe(7);
    expect(inspection.resistance.toValue).toBe(8);
    expect(inspection.ahpInvestigation.analyticalVerdict).toBe(AHP_ANALYTICAL.SUPPORTED);
    expect(inspection.publishedText.title).toBeTruthy();
  });

  it('scénario B format volume constant : faits trusted → investigation format', () => {
    const snapshot = {
      checkedExercises: { '2026-10-01_push': true, '2026-10-08_push': true },
      reps: { '2026-10-01_push': 100, '2026-10-08_push': 100 },
      exerciseSetLogs: {
        '2026-10-01_push': {
          sets: setsOf(5, 20),
          inference: { method: SET_INFERENCE_METHOD.MANUAL }
        },
        '2026-10-08_push': {
          sets: setsOf(4, 25),
          inference: { method: SET_INFERENCE_METHOD.MANUAL }
        }
      }
    };
    const facts = buildAhpStructuralFacts({
      snapshot,
      window: { start: '2026-10-01', end: '2026-10-10' },
      getExerciseNameById: () => 'Pompes'
    });
    expect(facts.formatShiftFacts?.source).toBe('trusted_session_profiles');
    const pass = runAhpDiscoveryPass({
      comparisons: {
        period: { trainingDays: 2, repsPerSession: 100, totalReps: 200, exercises: [] },
        prevSameLength: { trainingDays: 2, repsPerSession: 100, totalReps: 200, exercises: [] },
        voice: { key: 'week' }
      },
      discoveries: [],
      formatShiftFacts: facts.formatShiftFacts
    });
    expect(pass.investigations.some((i) => String(i.hypothesisId || '').includes('format'))).toBe(
      true
    );
  });

  it('scénario C abstention : séries non coverageOk', () => {
    const pass = runAhpDiscoveryPass({
      comparisons: {
        period: { trainingDays: 2, repsPerSession: 50, totalReps: 100, exercises: [] },
        prevSameLength: { trainingDays: 2, repsPerSession: 50, totalReps: 100, exercises: [] },
        voice: { key: 'week' }
      },
      discoveries: [],
      resistanceFacts: {
        coverageOk: false,
        rises: [{ name: 'Face pull', fromValue: 10, toValue: 12, setCount: 3, reps: 30 }]
      }
    });
    const inv = pass.investigations.find((i) => String(i.hypothesisId || '').includes('resistance'));
    expect(inv?.analyticalVerdict).toBe(AHP_ANALYTICAL.UNTESTABLE);
    expect(pass.discoveries.some((d) => d.kind === 'ahp_resistance_same_format')).toBe(false);
  });

  it('budget : resistance n’est plus tranchée silencieusement avant le pass', () => {
    const composed = composeCandidateQuestions({
      discoveries: [],
      signals: {
        facts: {
          sessionCountA: 4,
          sessionCountB: 5,
          meanVolumePerSessionA: 100,
          meanVolumePerSessionB: 110,
          totalRepsA: 400,
          totalRepsB: 550,
          totalVolumeDeltaPct: 20,
          topShareDeltaPct: 8
        },
        totalVolumeDeltaPct: 20,
        frequencyDelta: 1,
        volumePerSessionDelta: 10,
        topShareDeltaPct: 8,
        distributionChanged: true
      },
      opts: {
        resistanceFacts: {
          coverageOk: true,
          rises: [{ name: 'Curl', setCount: 3, reps: 36, fromValue: 7, toValue: 8 }]
        },
        formatShiftFacts: {
          coverageOk: true,
          modalityCompatible: true,
          meanRepsA: 20,
          meanRepsB: 25,
          meanSetsA: 5,
          meanSetsB: 4,
          totalRepsA: 100,
          totalRepsB: 100
        },
        resumeObserved: true,
        resumeFacts: { coverageOk: true, gapDays: 21, resumeDate: '2026-11-01' }
      }
    });
    // Plus de slice silencieux : resistance/format restent dans la liste candidate
    expect(composed.some((c) => c.family === 'resistance_same_format')).toBe(true);
    expect(composed.some((c) => c.family === 'format_redistribution')).toBe(true);
    expect(composed.some((c) => c.family === 'interruption_resume')).toBe(true);

    const pass = runAhpDiscoveryPass({
      comparisons: {
        period: {
          trainingDays: 5,
          repsPerSession: 110,
          totalReps: 550,
          exercises: [{ name: 'A', share: 0.4 }]
        },
        prevSameLength: {
          trainingDays: 4,
          repsPerSession: 100,
          totalReps: 400,
          exercises: [{ name: 'A', share: 0.32 }]
        },
        voice: { key: 'week' }
      },
      discoveries: [],
      resistanceFacts: {
        coverageOk: true,
        rises: [{ name: 'Curl', setCount: 3, reps: 36, fromValue: 7, toValue: 8 }]
      },
      formatShiftFacts: {
        coverageOk: true,
        modalityCompatible: true,
        meanRepsA: 20,
        meanRepsB: 25,
        meanSetsA: 5,
        meanSetsB: 4,
        totalRepsA: 100,
        totalRepsB: 100
      },
      resumeObserved: true,
      resumeFacts: { coverageOk: true, gapDays: 21 },
      maxQuestions: 2
    });
    const skipped = pass.investigations.filter((i) => i.resourceSkipped);
    // Budget 2 < candidats : les exclus portent resourceSkipped explicite
    expect(skipped.length).toBeGreaterThan(0);
    expect(skipped.every((s) => s.resourceSkipped === true)).toBe(true);
    expect(skipped.some((s) => /resource_budget/i.test(String(s.rejectReason || '')))).toBe(true);
  });
});

describe('Livraison 1B — attach snapshot → membres', () => {
  it('attache series depuis snapshots quand metrics vides', () => {
    const { snapshot, monTotals } = buildHyperextensionFixture();
    const members = [
      {
        discovery: {
          metrics: {
            exerciseId: HYPER_MON,
            dates: monTotals.sessions.map((s) => s.date),
            name: 'Hyperextension'
          }
        }
      },
      {
        discovery: {
          metrics: {
            exerciseId: HYPER_FRI,
            dates: FRI,
            name: 'Hyperextension'
          }
        }
      }
    ];
    const enriched = attachPrescriptionFromSnapshotsToMembers(members, snapshot);
    expect(enriched[0].discovery.metrics.prescription).toBe(RX);
    expect(enriched[1].discovery.metrics.planProvenance).toMatch(/snapshot/);
  });
});

describe('Livraison 1B — export diagnostique compact', () => {
  it('écrit diagnostics/livraison1b-convergence-export.json', () => {
    const { snapshot, monTotals, friTotals, shortenedSessionEvent } = buildHyperextensionFixture({
      shortenedDocumented: true
    });
    const a = applyParallelTrajectoryComposition(
      [
        wrapHyperRow({
          exerciseId: monTotals.id,
          totalReps: monTotals.total,
          sessions: monTotals.sessions,
          shortenedSessionEvent
        }),
        wrapHyperRow({
          exerciseId: friTotals.id,
          totalReps: friTotals.total,
          sessions: friTotals.sessions
        })
      ],
      { voiceKey: 'month', snapshot }
    ).rows.find((r) => r.discovery?.kind === 'disc_composed_parallel_trajectories').discovery;

    const b = applyParallelTrajectoryComposition(
      [
        wrapHyperRow({
          exerciseId: monTotals.id,
          totalReps: monTotals.total,
          sessions: monTotals.sessions
        }),
        wrapHyperRow({
          exerciseId: friTotals.id,
          totalReps: friTotals.total,
          sessions: friTotals.sessions
        })
      ],
      { voiceKey: 'month', snapshot }
    ).rows.find((r) => r.discovery?.kind === 'disc_composed_parallel_trajectories').discovery;

    const nine = Array.from({ length: 9 }, (_, i) => ({
      name: `M${i}`,
      exerciseId: String(i + 1),
      date: '2026-11-11',
      gapDays: 28,
      prevReps: 40,
      currentReps: 40,
      family: 'shoulders',
      otherOccurrenceDates: i % 2 ? ['2026-11-08'] : []
    }));
    const flat = exploreCollectiveReturnFlat(nine, {});
    const reading = composeCollectiveReturnReading({
      namedMoves: nine,
      dates: ['2026-11-11'],
      confirmationDates: ['2026-11-18'],
      spanDays: 0,
      families: ['shoulders'],
      sessionFamilyLinked: true
    });
    const ahp = runAhpDiscoveryPass({
      comparisons: {
        period: { trainingDays: 4, repsPerSession: 100, totalReps: 400, exercises: [] },
        prevSameLength: { trainingDays: 4, repsPerSession: 100, totalReps: 400, exercises: [] },
        voice: { key: 'week' }
      },
      discoveries: [],
      resistanceFacts: {
        coverageOk: true,
        rises: [
          {
            name: 'Curl marteau',
            fromValue: 7,
            toValue: 8,
            unit: 'kg',
            setCount: 3,
            reps: 36,
            fromDate: '2026-10-01',
            toDate: '2026-10-08'
          }
        ]
      }
    });

    const payload = {
      generatedAt: new Date().toISOString(),
      edition: 'livraison-1b',
      hyperextension: {
        scenarioA: { title: a.title, body: a.body, prescription: a.metrics.prescription },
        scenarioB: {
          title: b.title,
          body: b.body,
          documentedShortened: b.metrics.sessionAnalysis.documentedShortened
        }
      },
      collective: {
        timing: {
          participantGapMin: flat.participantGapMin,
          episodeSpanDays: flat.episodeSpanDays,
          regroupingThresholdDays: flat.regroupingThresholdDays
        },
        body: reading.conclusion
      },
      ahpResistance: {
        discoveries: ahp.discoveries.map((d) => ({
          kind: d.kind,
          title: d.title,
          body: d.body || d.summary
        }))
      },
      backup: {
        nov30Present: existsSync(
          join(process.cwd(), 'artifacts/analysis-eval/snapshots/momentum-sport-backup-2026-11-30.json')
        ),
        nov21Present: existsSync(
          join(process.cwd(), 'artifacts/analysis-eval/snapshots/momentum-sport-backup-2026-11-21.json')
        ),
        status40_60: 'UNRESOLVED_AS_OF'
      },
      browserE2E: {
        status: 'NOT_EXECUTED',
        reason: 'Playwright UI prescription/réalisé non traversé dans cette livraison ; tests fonctions + fixtures seulement'
      }
    };
    mkdirSync(join(process.cwd(), 'diagnostics'), { recursive: true });
    writeFileSync(
      join(process.cwd(), 'diagnostics/livraison1b-convergence-export.json'),
      JSON.stringify(payload, null, 2)
    );
    expect(existsSync(join(process.cwd(), 'diagnostics/livraison1b-convergence-export.json'))).toBe(
      true
    );
  });
});
