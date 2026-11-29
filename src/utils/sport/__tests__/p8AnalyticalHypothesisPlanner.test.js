import { describe, it, expect } from 'vitest';
import {
  formulateOrganizationShiftQuestion,
  formulateStableTotalRedistributionQuestion,
  verifyOrganizationShiftHypothesis,
  runOrganizationShiftVertical,
  runAhpDiscoveryPass,
  extractOrganizationShiftSignals,
  AHP_PATH_ID,
  AHP_STATUS
} from '../p8AnalyticalHypothesisPlanner';
import {
  getHypothesisPlannerRoadmap,
  HYPOTHESIS_PLANNER_STATUS
} from '../p8HypothesisPlannerRoadmap';

function makeComparisons({
  sessionsNow = 5,
  sessionsThen = 8,
  perNow = 70,
  perThen = 40,
  totalNow = 350,
  totalThen = 320,
  topShareNow = 55,
  topShareThen = 30,
  topIdNow = 'ex-a',
  topIdThen = 'ex-b'
} = {}) {
  return {
    period: {
      trainingDays: sessionsNow,
      repsPerSession: perNow,
      totalReps: totalNow,
      exercises: [{ id: topIdNow, reps: Math.round((topShareNow / 100) * totalNow) }]
    },
    prevSameLength: {
      trainingDays: sessionsThen,
      repsPerSession: perThen,
      totalReps: totalThen,
      exercises: [{ id: topIdThen, reps: Math.round((topShareThen / 100) * totalThen) }]
    },
    voice: { key: 'month' }
  };
}

describe('AnalyticalHypothesisPlanner ahp-v1-organization-shift', () => {
  it('roadmap pointe vers pipeline généralisé', () => {
    const road = getHypothesisPlannerRoadmap();
    expect(HYPOTHESIS_PLANNER_STATUS).toBe('pipeline_generalized');
    expect(AHP_STATUS).toBe('pipeline_generalized');
    expect(road.premierParcoursVertical.id).toBe(AHP_PATH_ID);
    expect(road.premierParcoursVertical.statut).toBe('pipeline_generalized');
  });

  it('ne formule pas sans co-occurrence', () => {
    const q = formulateOrganizationShiftQuestion({
      frequencyDelta: -2,
      volumePerSessionDelta: -10
    });
    expect(q.status).toBe('no_candidate');
    expect(q.publishable).toBe(false);
  });

  it('rejette sans couverture / faits (cas insuffisant)', () => {
    const formulated = formulateOrganizationShiftQuestion({
      frequencyDelta: -3,
      volumePerSessionDelta: 12,
      distributionChanged: true
    });
    const verified = verifyOrganizationShiftHypothesis({
      question: formulated.question,
      facts: { coverageOk: false }
    });
    expect(verified.decision).toBe('rejected');
    expect(verified.publishable).toBe(false);
    expect(verified.discovery).toBeNull();
  });

  it('accepte uniquement une relation vérifiée sur faits (cas confirmé)', () => {
    const result = runOrganizationShiftVertical(
      {
        frequencyDelta: -2,
        volumePerSessionDelta: 15,
        programChanged: true
      },
      {
        sessionCountA: 8,
        sessionCountB: 5,
        meanVolumePerSessionA: 40,
        meanVolumePerSessionB: 70,
        coverageOk: true,
        redundantWithExistingDetector: false,
        programChanged: true
      }
    );
    expect(result.decision).toBe('accepted');
    expect(result.publishable).toBe(true);
    expect(result.discovery?.verified).toBe(true);
    expect(result.discovery?.kind).toBe('ahp_organization_shift');
  });

  it('ne publie pas si redondant avec détecteur existant', () => {
    const result = runOrganizationShiftVertical(
      { frequencyDelta: -1, volumePerSessionDelta: 8 },
      {
        sessionCountA: 6,
        sessionCountB: 4,
        meanVolumePerSessionA: 30,
        meanVolumePerSessionB: 50,
        coverageOk: true,
        redundantWithExistingDetector: true
      }
    );
    expect(result.publishable).toBe(false);
    expect(result.decision).toBe('rejected');
    expect(result.reason).toBe('redondant_detecteur_existant');
  });

  it('classe indéterminée si interprétations concurrentes sans programme documenté', () => {
    const formulated = formulateOrganizationShiftQuestion({
      frequencyDelta: -3,
      volumePerSessionDelta: 20
    });
    const verified = verifyOrganizationShiftHypothesis({
      question: formulated.question,
      facts: {
        sessionCountA: 9,
        sessionCountB: 5,
        meanVolumePerSessionA: 35,
        meanVolumePerSessionB: 60,
        coverageOk: true,
        redundantWithExistingDetector: false,
        concurrentInterpretations: true,
        programChanged: false
      }
    });
    expect(verified.decision).toBe('indeterminate');
    expect(verified.publishable).toBe(false);
    expect(verified.alternatives?.length).toBeGreaterThan(0);
  });

  it('accepte redistribution derrière volume total stable (nouveauté hors décomp. freq×vol)', () => {
    const q = formulateStableTotalRedistributionQuestion({
      totalVolumeDeltaPct: 3,
      distributionChanged: true,
      topShareDeltaPct: 20
    });
    expect(q.status).toBe('candidate');
    const verified = verifyOrganizationShiftHypothesis({
      question: q.question,
      facts: {
        totalRepsA: 400,
        totalRepsB: 410,
        topShareDeltaPct: 22,
        coverageOk: true,
        redundantWithExistingDetector: false
      }
    });
    expect(verified.decision).toBe('accepted');
    expect(verified.discovery?.kind).toBe('ahp_stable_total_redistribution');
  });

  it('runAhpDiscoveryPass produit une carte et un registre (pipeline)', () => {
    const comparisons = makeComparisons();
    const pass = runAhpDiscoveryPass({
      comparisons,
      discoveries: [],
      programChanged: true
    });
    expect(pass.meta.ran).toBe(true);
    expect(pass.investigations.length).toBeGreaterThanOrEqual(1);
    expect(pass.discoveries.some((d) => d.kind === 'ahp_organization_shift')).toBe(true);
    const inv = pass.investigations.find((i) => i.testResult === 'accepted');
    expect(inv?.question).toBeTruthy();
    expect(inv?.solidity).toBe('exploratory_association');
  });

  it('runAhpDiscoveryPass n’ajoute pas de carte si détecteur volume déjà présent', () => {
    const comparisons = makeComparisons();
    const pass = runAhpDiscoveryPass({
      comparisons,
      discoveries: [{ kind: 'span_volume_vs_frequency', metrics: {} }]
    });
    expect(pass.discoveries.some((d) => d.kind === 'ahp_organization_shift')).toBe(false);
    const rejected = pass.investigations.find(
      (i) => i.rejectReason === 'redondant_detecteur_existant'
    );
    expect(rejected).toBeTruthy();
  });

  it('extractOrganizationShiftSignals lit les mesures de période', () => {
    const signals = extractOrganizationShiftSignals(makeComparisons(), []);
    expect(signals.frequencyDelta).toBe(-3);
    expect(signals.volumePerSessionDelta).toBe(30);
    expect(signals.facts.coverageOk).toBe(true);
  });
});
