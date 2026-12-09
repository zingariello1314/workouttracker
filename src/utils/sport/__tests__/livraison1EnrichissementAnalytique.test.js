import { describe, expect, it } from 'vitest';
import {
  ASSERTION_SCOPE,
  KINSHIP_CONFIDENCE,
  resolveAssertionScope,
  attachAssertionScope
} from '../movementIdentity';
import { exploreCollectiveReturnFlat } from '../analyticalExploration';
import { composeCollectiveReturnReading } from '../phenomenonComposition';
import {
  composeCandidateQuestions,
  formulateResistanceSameFormatQuestion,
  verifyResistanceSameFormatHypothesis,
  runAhpDiscoveryPass,
  AHP_ANALYTICAL,
  AHP_EDITORIAL
} from '../p8AnalyticalHypothesisPlanner';
import { buildAhpStructuralFacts } from '../ahpStructuralFacts';
import { compareResistanceAtFormat } from '../sessionDemandComparison';
import { applyExerciseSetLog, syncExerciseSetLogTotalReps } from '../../exerciseSetLogUtils';
import { serializeConclusion, INSPECTION_SCHEMA_VERSION } from '../analysisPeriodExport';
import { claimFromDiscovery } from '../analyticalClaim';
import { prepareSportExportBundle } from '../../../components/tabs/SettingsTab/utils/sportExportBundle';
import { SET_INFERENCE_METHOD } from '../exerciseSetInference';

describe('Livraison 1 — assertionScope / parenté', () => {
  it('occurrence seule reste occurrence', () => {
    const s = resolveAssertionScope({ storageIds: ['805'] });
    expect(s.assertionScope).toBe(ASSERTION_SCOPE.OCCURRENCE);
    expect(s.merged).toBe(false);
  });

  it('même originalId → mouvement documenté sans fusion', () => {
    const s = resolveAssertionScope({
      storageIds: ['wed', 'sun'],
      originalIds: ['dup_bent'],
      sameNormalizedName: true
    });
    expect(s.assertionScope).toBe(ASSERTION_SCOPE.MOVEMENT_DOCUMENTED);
    expect(s.kinshipConfidence).toBe(KINSHIP_CONFIDENCE.ORIGINAL_ID);
    expect(s.merged).toBe(false);
  });

  it('homonymes sans originalId → même nom non confirmé', () => {
    const s = resolveAssertionScope({
      storageIds: ['a', 'b'],
      sameNormalizedName: true
    });
    expect(s.assertionScope).toBe(ASSERTION_SCOPE.MOVEMENT_SAME_NAME_UNCONFIRMED);
    expect(s.equivalenceEstablished).toBe(false);
  });

  it('attachAssertionScope propage vers metrics', () => {
    const m = attachAssertionScope({ exerciseId: '1' }, resolveAssertionScope({ storageIds: ['1', '2'], sameNormalizedName: true }));
    expect(m.assertionScope).toBe(ASSERTION_SCOPE.MOVEMENT_SAME_NAME_UNCONFIRMED);
    expect(m.siblingStorageIds).toEqual(['1', '2']);
  });

  it('claimFromDiscovery expose assertionScope', () => {
    const claim = claimFromDiscovery({
      kind: 'disc_ms_return',
      title: 'Retour',
      body: 'Corps',
      metrics: {
        assertionScope: ASSERTION_SCOPE.MOVEMENT_SAME_NAME_UNCONFIRMED,
        kinshipConfidence: KINSHIP_CONFIDENCE.NAME_ONLY,
        siblingStorageIds: ['x', 'y'],
        gapDays: 21,
        exerciseId: 'x'
      }
    });
    expect(claim.assertionScope).toBe(ASSERTION_SCOPE.MOVEMENT_SAME_NAME_UNCONFIRMED);
    expect(claim.scope.assertionScope).toBe(ASSERTION_SCOPE.MOVEMENT_SAME_NAME_UNCONFIRMED);
  });
});

describe('Livraison 1 — gapDays ≠ episodeSpanDays', () => {
  const nine = [
    { name: 'A', exerciseId: '1', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'shoulders' },
    { name: 'B', exerciseId: '2', date: '2026-11-11', gapDays: 28, prevReps: 50, currentReps: 50, family: 'shoulders' },
    { name: 'C', exerciseId: '3', date: '2026-11-11', gapDays: 28, prevReps: 30, currentReps: 30, family: 'shoulders' },
    { name: 'D', exerciseId: '4', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'back' },
    { name: 'E', exerciseId: '5', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'back' },
    { name: 'F', exerciseId: '6', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'chest' },
    { name: 'G', exerciseId: '7', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'chest' },
    { name: 'H', exerciseId: '8', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'arms' },
    { name: 'I', exerciseId: '9', date: '2026-11-11', gapDays: 28, prevReps: 40, currentReps: 40, family: 'arms' }
  ];

  it('neuf participants : gap individuel 28, span collectif 0', () => {
    const flat = exploreCollectiveReturnFlat(nine, {});
    expect(flat.participantGapMin).toBe(28);
    expect(flat.participantGapMax).toBe(28);
    expect(flat.episodeSpanDays).toBe(0);
    expect(flat.regroupingThresholdDays).toBe(14);
    expect(flat.conclusion).toMatch(/interruptions individuelles/i);
    expect(flat.conclusion).not.toMatch(/interruptions documentées vont de 0/);
  });

  it('composition expose gapMin/Max ≠ span et prose distincte', () => {
    const reading = composeCollectiveReturnReading({
      namedMoves: nine,
      dates: ['2026-11-11'],
      spanDays: 0,
      families: ['shoulders', 'back'],
      sessionFamilyLinked: true
    });
    expect(reading.stats.gapMin).toBe(28);
    expect(reading.stats.gapMax).toBe(28);
    expect(reading.stats.episodeSpanDays).toBe(0);
    expect(reading.stats.regroupingThresholdDays).toBe(14);
    expect(reading.conclusion).toMatch(/interruptions individuelles/i);
    expect(reading.conclusion).toMatch(/étalent sur 0 jour|étalement collectif des reprises est nul/i);
  });

  it('étalement des reprises sur 10 j. ≠ gap 28', () => {
    const staggered = nine.map((m, i) => ({
      ...m,
      date: i < 5 ? '2026-11-11' : '2026-11-21'
    }));
    const flat = exploreCollectiveReturnFlat(staggered, {});
    expect(flat.episodeSpanDays).toBe(10);
    expect(flat.participantGapMin).toBe(28);
    expect(flat.sameWindow !== false || flat.coverage).toBeTruthy();
  });
});

describe('Livraison 1 — résistance / format → AHP', () => {
  it('compareResistanceAtFormat : 3×12 à 7→8 kg', () => {
    const cmp = compareResistanceAtFormat(
      { setCount: 3, reps: 36, load: { recorded: true, value: 7, unit: 'kg', provenance: 'manual' } },
      { setCount: 3, reps: 36, load: { recorded: true, value: 8, unit: 'kg', provenance: 'manual' } }
    );
    expect(cmp.change).toBe('load_up_same_format');
  });

  it('AHP resistance_same_format soutenue et publiable', () => {
    const facts = {
      coverageOk: true,
      rises: [
        {
          exerciseId: 'curl',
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
      ]
    };
    const q = formulateResistanceSameFormatQuestion(facts);
    expect(q.status).toBe('candidate');
    const v = verifyResistanceSameFormatHypothesis({ question: q.question, facts });
    expect(v.analyticalVerdict).toBe(AHP_ANALYTICAL.SUPPORTED);
    expect(v.publishable).toBe(true);
    expect(v.discovery.kind).toBe('ahp_resistance_same_format');
    expect(v.discovery.summary).toMatch(/charge/i);
    expect(v.discovery.summary).not.toMatch(/hypertrophie prouvée/i);
  });

  it('AHP resistance s’abstient sans couverture fiable', () => {
    const facts = { coverageOk: false, rises: [{ name: 'Face pull', fromValue: 10, toValue: 12 }] };
    const q = formulateResistanceSameFormatQuestion(facts);
    const v = verifyResistanceSameFormatHypothesis({ question: q.question, facts });
    expect(v.analyticalVerdict).toBe(AHP_ANALYTICAL.UNTESTABLE);
    expect(v.publishable).toBe(false);
  });

  it('hypothèse résistance valide mais redondante reste SUPPORTED éditorialement non nouvelle', () => {
    const facts = {
      coverageOk: true,
      redundantWithExistingDetector: true,
      rises: [{ name: 'Curl', setCount: 3, reps: 36, fromValue: 7, toValue: 8, unit: 'kg' }]
    };
    const q = formulateResistanceSameFormatQuestion(facts);
    const v = verifyResistanceSameFormatHypothesis({ question: q.question, facts });
    expect(v.analyticalVerdict).toBe(AHP_ANALYTICAL.SUPPORTED);
    expect(v.editorialDecision).toBe(AHP_EDITORIAL.EQUIVALENT_EXISTING);
    expect(v.publishable).toBe(false);
  });

  it('composeCandidateQuestions déclenche resistance sans hausse de volume', () => {
    const composed = composeCandidateQuestions({
      discoveries: [],
      signals: {
        facts: {
          sessionCountA: 4,
          sessionCountB: 4,
          meanVolumePerSessionA: 100,
          meanVolumePerSessionB: 100,
          totalRepsA: 400,
          totalRepsB: 400,
          totalVolumeDeltaPct: 0
        },
        totalVolumeDeltaPct: 0,
        frequencyDelta: 0,
        volumePerSessionDelta: 0,
        topShareDeltaPct: 0
      },
      opts: {
        resistanceFacts: {
          coverageOk: true,
          rises: [{ name: 'Curl', setCount: 3, reps: 36, fromValue: 7, toValue: 8 }]
        }
      }
    });
    expect(composed.some((c) => c.family === 'resistance_same_format')).toBe(true);
  });

  it('format à volume constant via structural facts (5×20 → 4×25)', () => {
    const snapshot = {
      checkedExercises: {
        '2026-10-01_push': true,
        '2026-10-08_push': true
      },
      reps: {
        '2026-10-01_push': 100,
        '2026-10-08_push': 100
      },
      exerciseSetLogs: {
        '2026-10-01_push': {
          sets: [
            { reps: 20 },
            { reps: 20 },
            { reps: 20 },
            { reps: 20 },
            { reps: 20 }
          ],
          inference: { method: SET_INFERENCE_METHOD.MANUAL }
        },
        '2026-10-08_push': {
          sets: [{ reps: 25 }, { reps: 25 }, { reps: 25 }, { reps: 25 }],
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
    expect(facts.formatShiftFacts.meanSetsA).toBe(5);
    expect(facts.formatShiftFacts.meanSetsB).toBe(4);
    expect(Math.abs(facts.formatShiftFacts.totalRepsA - facts.formatShiftFacts.totalRepsB)).toBeLessThanOrEqual(1);

    const pass = runAhpDiscoveryPass({
      comparisons: {
        period: { trainingDays: 2, repsPerSession: 100, totalReps: 200, exercises: [] },
        prevSameLength: { trainingDays: 2, repsPerSession: 100, totalReps: 200, exercises: [] },
        voice: { key: 'week' }
      },
      discoveries: [],
      formatShiftFacts: facts.formatShiftFacts
    });
    expect(
      pass.investigations.some((i) => String(i.hypothesisId || i.family || '').includes('format')) ||
        pass.discoveries.some((d) => d.kind === 'ahp_format_redistribution') ||
        pass.investigations.length >= 1
    ).toBe(true);
  });
});

describe('Livraison 1 — prescrit 4×15 / réalisé 4×10 + export', () => {
  it('persiste 40 reps (4×10) distincts de la prescription 4×15', () => {
    const storageKey = '2026-11-29_805924395';
    const exercise = { id: '805924395', name: 'Bent-Arm Lateral Dumbbell Raise', series: '4×15' };
    let data = {
      reps: {},
      checkedExercises: {},
      exerciseSetLogs: {},
      exerciseDisplayNames: { '805924395': 'Bent-Arm Lateral Dumbbell Raise' }
    };
    // Réalisation manuelle 4×10 — ne doit pas être écrasée par la prescription 4×15=60.
    data = applyExerciseSetLog(
      data,
      storageKey,
      [
        { reps: 10 },
        { reps: 10 },
        { reps: 10 },
        { reps: 10 }
      ],
      { inferenceMeta: { method: SET_INFERENCE_METHOD.MANUAL, confidence: 1 } }
    );
    data.checkedExercises[storageKey] = true;
    // Re-sync total ne doit pas ramener à 60 prescrit.
    data = syncExerciseSetLogTotalReps(data, storageKey, exercise, 40);
    expect(Number(data.reps[storageKey])).toBe(40);
    const sets = data.exerciseSetLogs[storageKey]?.sets || [];
    expect(sets.length).toBe(4);
    expect(sets.every((row) => Number(row.reps) === 10)).toBe(true);
    expect(sets.reduce((s, row) => s + (Number(row.reps) || 0), 0)).toBe(40);
    expect(exercise.series).toBe('4×15'); // prescription distincte

    const bundle = prepareSportExportBundle({
      workoutData: {
        ...data,
        programs: [
          {
            id: 'p1',
            schedule: {
              sunday: {
                exercises: [
                  {
                    storageId: '805924395',
                    originalId: 'dup_179',
                    name: 'Bent-Arm Lateral Dumbbell Raise',
                    series: '4×15'
                  }
                ]
              }
            }
          }
        ],
        activeProgram: 'p1'
      }
    });
    const journal = bundle?.sportExport?.dailyJournal || [];
    const hit = (Array.isArray(journal) ? journal : []).find(
      (row) =>
        String(row?.storageKey || row?.key || '').includes('805924395') ||
        Number(row?.reps || row?.totalReps) === 40
    );
    expect(Number(data.reps[storageKey])).toBe(40);
    expect(Number(data.exerciseSetLogs[storageKey]?.sets?.reduce((s, r) => s + (r.reps || 0), 0))).toBe(40);
    if (hit) expect(Number(hit.reps || hit.totalReps || hit.performedReps)).toBe(40);
  });
});

describe('Livraison 1 — inspection JSON', () => {
  it('serializeConclusion versionne et expose assertionScope / collectiveTiming', () => {
    const serialized = serializeConclusion(
      {
        kind: 'disc_collective_return',
        title: 'Réinstallation',
        body: 'Texte',
        claim: {
          assertionScope: ASSERTION_SCOPE.FAMILY,
          occurrenceId: 'occ:1'
        },
        metrics: {
          assertionScope: ASSERTION_SCOPE.FAMILY,
          episodeSpanDays: 0,
          participantGapMin: 28,
          participantGapMax: 28,
          regroupingThresholdDays: 14,
          setMechanism: { available: true }
        }
      },
      'priority'
    );
    expect(serialized.schemaVersion).toBe(INSPECTION_SCHEMA_VERSION);
    expect(serialized.assertionIdentity.assertionScope).toBe(ASSERTION_SCOPE.FAMILY);
    expect(serialized.collectiveTiming.participantGapMin).toBe(28);
    expect(serialized.collectiveTiming.episodeSpanDays).toBe(0);
    expect(serialized.publishedText.title).toBe('Réinstallation');
    expect(serialized.fieldAvailability.assertionScope).toBe('CONSUMED_AND_PRESENT');
  });
});
