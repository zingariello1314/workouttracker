import { describe, it, expect } from 'vitest';
import {
  formulateOrganizationShiftQuestion,
  verifyOrganizationShiftHypothesis,
  runOrganizationShiftVertical,
  AHP_PATH_ID
} from '../p8AnalyticalHypothesisPlanner';
import {
  getHypothesisPlannerRoadmap,
  HYPOTHESIS_PLANNER_STATUS
} from '../p8HypothesisPlannerRoadmap';

describe('AnalyticalHypothesisPlanner ahp-v1-organization-shift', () => {
  it('roadmap pointe vers vertical prêt', () => {
    const road = getHypothesisPlannerRoadmap();
    expect(HYPOTHESIS_PLANNER_STATUS).toBe('vertical_v1_ready');
    expect(road.premierParcoursVertical.id).toBe(AHP_PATH_ID);
    expect(road.premierParcoursVertical.statut).toBe('vertical_v1_ready');
  });

  it('ne formule pas sans co-occurrence', () => {
    const q = formulateOrganizationShiftQuestion({
      frequencyDelta: -2,
      volumePerSessionDelta: -10
    });
    expect(q.status).toBe('no_candidate');
    expect(q.publishable).toBe(false);
  });

  it('rejette sans couverture / faits', () => {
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

  it('accepte uniquement une relation vérifiée sur faits', () => {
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
  });
});
