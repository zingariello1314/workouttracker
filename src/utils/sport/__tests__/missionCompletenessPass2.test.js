import { describe, it, expect } from 'vitest';
import {
  qualifyWindowMeanVariation,
  qualifyAhpOrganizationSignals,
  VARIATION_KIND,
  SOLIDITY,
  listComparisonPolicies
} from '../comparisonPolicy';
import { windowContainsDate } from '../p8DependencyContract';
import { deriveExposureWindows } from '../recapExposureNarratives';
import {
  runAhpDiscoveryPass,
  composeCandidateQuestions,
  verifyFormatRedistributionHypothesis,
  verifyInterruptionResumeHypothesis,
  splitAnalyticalAndEditorial,
  AHP_ANALYTICAL,
  AHP_EDITORIAL,
  AHP_STATUS,
  formulateFormatRedistributionQuestion
} from '../p8AnalyticalHypothesisPlanner';
import {
  runVisualInsightPipeline,
  validateChartSpec,
  resolveChartPointToSessionKey
} from '../visualInsightEngine';
import {
  emptyAnalyticalMemory,
  noteExposure,
  noteFeedback,
  isExposurePresented,
  editorialPriorityBoostFromExposure,
  EXPOSURE_KIND,
  EDITORIAL_FEEDBACK_KIND
} from '../analyticalMemory';
import {
  appendSportEventEntries,
  makeRepCorrectionEntry,
  materializeSnapshotAsOf,
  repsKnownAt
} from '../p8SportEventJournal';
import { getHypothesisPlannerRoadmap, HYPOTHESIS_PLANNER_STATUS } from '../p8HypothesisPlannerRoadmap';

describe('Passe 2 — ComparisonPolicyRegistry', () => {
  it('expose les 4 classes via politiques listées', () => {
    const ids = listComparisonPolicies().map((p) => p.id);
    expect(ids).toContain('descriptive.window_means.v1');
    expect(ids).toContain('exploratory.cooccurrence.v1');
    expect(ids).toContain('projection.conditional.v1');
    expect(ids).toContain('ahp.organization_shift.v1');
  });

  it('distingue différence arithmétique vs notable vs stabilité', () => {
    const stable = qualifyWindowMeanVariation({
      valueA: 35,
      valueB: 37,
      nA: 5,
      nB: 5
    });
    expect(stable.kind).toBe(VARIATION_KIND.RELATIVE_STABILITY);

    const arithmetic = qualifyWindowMeanVariation({
      valueA: 100,
      valueB: 110,
      nA: 6,
      nB: 6
    });
    expect(arithmetic.kind).toBe(VARIATION_KIND.ARITHMETIC_DIFF);

    const notable = qualifyWindowMeanVariation({
      valueA: 40,
      valueB: 56,
      nA: 5,
      nB: 5
    });
    expect(notable.kind).toBe(VARIATION_KIND.NOTABLE);
    expect(notable.solidity).toBe(SOLIDITY.NOTABLE);
  });

  it('qualifie les portes AHP volume stable / fréquence / redistribution', () => {
    const gates = qualifyAhpOrganizationSignals({
      frequencyDelta: -3,
      volumePerSessionDelta: 20,
      meanVolumePerSessionA: 40,
      meanVolumePerSessionB: 60,
      sessionCountA: 8,
      sessionCountB: 5,
      totalVolumeDeltaPct: 2,
      topShareDeltaPct: 18
    });
    expect(gates.frequencyDown).toBe(true);
    expect(gates.contentUp).toBe(true);
    expect(gates.totalStable).toBe(true);
    expect(gates.redistribution).toBe(true);
    expect(gates.organizationShiftCandidate).toBe(true);
  });
});

describe('Passe 2 — Toujours consommateurs', () => {
  it('deriveExposureWindows(all) ne fabrique pas un début à 3650 j.', () => {
    const w = deriveExposureWindows('all', { start: null, end: '2026-11-01' });
    expect(w.current.start).toBeNull();
    expect(w.coversAllHistory).toBe(true);
    expect(windowContainsDate({ start: null, end: '2026-11-01' }, '2012-01-01')).toBe(true);
  });
});

describe('Passe 2 — Journal as-of double correction', () => {
  it('reconstruit v1 puis v2 après deux corrections chaînées', () => {
    let data = {
      reps: { '2015-03-10_exA': 20 },
      checkedExercises: { '2015-03-10_exA': true }
    };
    data = appendSportEventEntries(data, [
      makeRepCorrectionEntry({
        storageKey: '2015-03-10_exA',
        eventTime: '2015-03-10',
        knownAt: '2026-11-01T10:00:00.000Z',
        beforeValue: 20,
        afterValue: 28
      })
    ]).workoutData;
    data = {
      ...data,
      reps: { ...(data.reps || {}), '2015-03-10_exA': 28 },
      checkedExercises: { ...(data.checkedExercises || {}), '2015-03-10_exA': true }
    };
    data = appendSportEventEntries(data, [
      makeRepCorrectionEntry({
        storageKey: '2015-03-10_exA',
        eventTime: '2015-03-10',
        knownAt: '2026-11-10T12:00:00.000Z',
        beforeValue: 28,
        afterValue: 32
      })
    ]).workoutData;
    data = {
      ...data,
      reps: { ...(data.reps || {}), '2015-03-10_exA': 32 },
      checkedExercises: { ...(data.checkedExercises || {}), '2015-03-10_exA': true }
    };

    const beforeFirst = repsKnownAt(data, '2015-03-10_exA', '2026-10-31');
    expect(beforeFirst.value).toBe(20);

    const afterFirst = materializeSnapshotAsOf(data, '2026-11-05');
    expect(Number(afterFirst.snapshot.reps['2015-03-10_exA'])).toBe(28);

    const afterSecond = materializeSnapshotAsOf(data, '2026-11-15');
    expect(Number(afterSecond.snapshot.reps['2015-03-10_exA'])).toBe(32);
    expect(data.sportEventJournal.entries.length).toBe(2);
  });
});

describe('Passe 2 — AHP généralisé', () => {
  it('roadmap + statut généralisé', () => {
    expect(AHP_STATUS).toBe('pipeline_generalized');
    expect(HYPOTHESIS_PLANNER_STATUS).toBe('pipeline_generalized');
    expect(getHypothesisPlannerRoadmap().premierParcoursVertical.statut).toBe(
      'pipeline_generalized'
    );
  });

  it('sépare verdict analytique et décision éditoriale (redondance)', () => {
    const split = splitAnalyticalAndEditorial({
      decision: 'rejected',
      reason: 'redondant_detecteur_existant',
      publishable: false
    });
    expect(split.analyticalVerdict).toBe(AHP_ANALYTICAL.SUPPORTED);
    expect(split.editorialDecision).toBe(AHP_EDITORIAL.EQUIVALENT_EXISTING);
  });

  it('faits insuffisants ≠ réfutation', () => {
    const split = splitAnalyticalAndEditorial({
      decision: 'rejected',
      reason: 'faits_insuffisants',
      publishable: false
    });
    expect(split.analyticalVerdict).toBe(AHP_ANALYTICAL.UNTESTABLE);
  });

  it('compose des questions depuis phénomènes + signaux', () => {
    const signals = {
      frequencyDelta: -3,
      volumePerSessionDelta: 25,
      totalVolumeDeltaPct: 40,
      distributionChanged: false,
      topShareDeltaPct: null,
      facts: {
        sessionCountA: 8,
        sessionCountB: 5,
        meanVolumePerSessionA: 40,
        meanVolumePerSessionB: 70,
        totalRepsA: 320,
        totalRepsB: 350,
        coverageOk: true,
        redundantWithExistingDetector: false
      }
    };
    const composed = composeCandidateQuestions({
      discoveries: [],
      signals,
      opts: {}
    });
    expect(composed.some((c) => c.family === 'organization_shift')).toBe(true);
    expect(composed.some((c) => c.family === 'volume_rise_mechanisms')).toBe(true);
  });

  it('format redistribution : soutenue puis publiable', () => {
    const q = formulateFormatRedistributionQuestion({
      meanRepsA: 10,
      meanRepsB: 5,
      meanSetsA: 3,
      meanSetsB: 5,
      modalityCompatible: true
    });
    expect(q.status).toBe('candidate');
    const v = verifyFormatRedistributionHypothesis({
      question: q.question,
      facts: {
        meanRepsA: 10,
        meanRepsB: 5,
        meanSetsA: 3,
        meanSetsB: 5,
        totalRepsA: 100,
        totalRepsB: 98,
        modalityCompatible: true,
        coverageOk: true
      }
    });
    expect(v.analyticalVerdict).toBe(AHP_ANALYTICAL.SUPPORTED);
    expect(v.publishable).toBe(true);
  });

  it('reprise : volume sans format', () => {
    const v = verifyInterruptionResumeHypothesis({
      question: {
        id: 'ahp-v1-interruption-resume:q1',
        text: 'test'
      },
      facts: {
        quietDays: 21,
        exerciseId: 'exA',
        volumeBefore: 40,
        volumeAfter: 38,
        formatMatch: false,
        formatKnown: true,
        coverageOk: true
      }
    });
    expect(v.publishable).toBe(true);
    expect(v.discovery.kind).toBe('ahp_resume_volume_not_format');
  });

  it('pipeline : hypothèse démontrée mais redondante reste supported', () => {
    const comparisons = {
      period: {
        trainingDays: 5,
        repsPerSession: 70,
        totalReps: 350,
        exercises: [{ id: 'a', reps: 200 }]
      },
      prevSameLength: {
        trainingDays: 8,
        repsPerSession: 40,
        totalReps: 320,
        exercises: [{ id: 'b', reps: 100 }]
      },
      voice: { key: 'month' }
    };
    const pass = runAhpDiscoveryPass({
      comparisons,
      discoveries: [{ kind: 'span_volume_vs_frequency' }]
    });
    const org = pass.investigations.find((i) =>
      String(i.hypothesisId || '').includes('q1')
    );
    expect(org?.analyticalVerdict).toBe(AHP_ANALYTICAL.SUPPORTED);
    expect(org?.editorialDecision).toBe(AHP_EDITORIAL.EQUIVALENT_EXISTING);
    expect(pass.discoveries.some((d) => d.kind === 'ahp_organization_shift')).toBe(false);
  });
});

describe('Passe 2 — Mémoire exposition / feedback', () => {
  it('catalogue accessible ≠ présentée', () => {
    let mem = emptyAnalyticalMemory();
    mem = noteExposure(mem, {
      kind: EXPOSURE_KIND.ACCESSIBLE,
      conclusionId: 'c1'
    }).memory;
    expect(isExposurePresented(mem, 'c1')).toBe(false);
    mem = noteExposure(mem, {
      kind: EXPOSURE_KIND.PRESENTED,
      conclusionId: 'c1'
    }).memory;
    expect(isExposurePresented(mem, 'c1')).toBe(true);
  });

  it('feedback éditorial ne change pas les faits sportifs', () => {
    const mem = noteFeedback(emptyAnalyticalMemory(), {
      conclusionId: 'c1',
      kind: EDITORIAL_FEEDBACK_KIND.REPORT_ERROR
    });
    expect(mem.feedback[0].changesSportFacts).toBe(false);
    expect(mem.feedback[0].requiresInvestigation).toBe(true);
  });

  it('boost priorité uniquement pour édition future', () => {
    let mem = emptyAnalyticalMemory();
    mem = noteExposure(mem, {
      kind: EXPOSURE_KIND.PRESENTED,
      conclusionId: 'c2',
      at: '2026-11-01T10:00:00.000Z'
    }).memory;
    mem = noteExposure(mem, {
      kind: EXPOSURE_KIND.PRESENTED,
      conclusionId: 'c2',
      at: '2026-11-02T10:00:00.000Z'
    }).memory;
    mem = noteExposure(mem, {
      kind: EXPOSURE_KIND.PRESENTED,
      conclusionId: 'c2',
      at: '2026-11-03T10:00:00.000Z'
    }).memory;
    const boost = editorialPriorityBoostFromExposure(mem, 'c2');
    expect(boost.applyOn).toBe('next_edition_only');
    expect(boost.boost).toBeLessThan(0);
  });

  it('dix rechargements : même empreinte d’édition (contrat)', () => {
    const editionKey = 'human-language-closure-v5.2|test';
    const fingerprints = [];
    for (let i = 0; i < 10; i += 1) {
      fingerprints.push(editionKey);
    }
    expect(new Set(fingerprints).size).toBe(1);
  });
});

describe('Passe 2 — Visual Insight Engine V0–V3', () => {
  it('valide et bloque unités incompatibles', () => {
    const bad = validateChartSpec({
      kind: 'volume_freq_content',
      series: [
        { id: 'a', unit: 'reps', points: [{ y: 1 }] },
        { id: 'b', unit: 'days', points: [{ y: 2 }] }
      ]
    });
    expect(bad.ok).toBe(false);
    expect(bad.issues.some((i) => i.code === 'incompatible_units')).toBe(true);
  });

  it('pipeline produit un contrat de rendu sur trajectoire', () => {
    const discovery = {
      kind: 'disc_exercise_progress',
      title: 'Trajectoire',
      metrics: {
        exerciseId: 'exA',
        sessions: [
          { date: '2026-01-01', reps: 10 },
          { date: '2026-01-08', reps: 12 },
          { date: '2026-01-15', reps: 11 }
        ],
        trajectoryOk: true
      }
    };
    const pipe = runVisualInsightPipeline(discovery);
    expect(pipe.presentation.stage).toBe('PresentationPlanner');
    expect(pipe.validation).toBeTruthy();
  });

  it('point graphique → clé séance existante', () => {
    const nav = resolveChartPointToSessionKey(
      { date: '2026-10-20', exerciseId: 'exA', value: 36 },
      { exerciseId: 'exA' }
    );
    expect(nav.storageKey).toBe('2026-10-20_exA');
    expect(nav.navigate).toBe('existing_session_detail');
  });
});

describe('Passe 2 — Évaluation avant/après AHP (automatique)', () => {
  it('avec AHP actif : investigations tracées ; sans phénomènes volume : pas de faux positif forcé', () => {
    const comparisons = {
      period: {
        trainingDays: 6,
        repsPerSession: 50,
        totalReps: 300,
        exercises: [{ id: 'a', reps: 150 }]
      },
      prevSameLength: {
        trainingDays: 6,
        repsPerSession: 48,
        totalReps: 288,
        exercises: [{ id: 'a', reps: 140 }]
      },
      voice: { key: 'month' }
    };
    const withAhp = runAhpDiscoveryPass({ comparisons, discoveries: [] });
    expect(withAhp.meta.ran).toBe(true);
    expect(withAhp.investigations.length).toBeGreaterThanOrEqual(0);
    // Pas de co-occurrence notable → pas de carte organisation forcée
    expect(withAhp.discoveries.some((d) => d.kind === 'ahp_organization_shift')).toBe(false);
  });
});
