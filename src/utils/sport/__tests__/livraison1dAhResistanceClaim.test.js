/**
 * Livraison 1D — métadonnées résistance AHP : charge en kg, pas delta reps / set_count.
 */
import { describe, expect, it } from 'vitest';
import { claimFromDiscovery, PROGRESSION_DIMENSION } from '../analyticalClaim';
import { verifyResistanceSameFormatHypothesis } from '../p8AnalyticalHypothesisPlanner';

describe('Livraison 1D — AHP resistance claim units', () => {
  it('sérialise delta kg, progression load, dates sources', () => {
    const verified = verifyResistanceSameFormatHypothesis({
      question: { id: 'ahp-v1-resistance-same-format:q1', text: 'q' },
      facts: {
        coverageOk: true,
        rises: [
          {
            exerciseId: '204',
            name: 'Curl marteau',
            fromDate: '2026-07-23',
            toDate: '2026-07-28',
            fromValue: 7,
            toValue: 8,
            unit: 'kg',
            mode: 'total',
            delta: 1,
            setCount: 3,
            reps: 36
          }
        ],
        sportKnowledgeRefs: [{ id: 'sk.load_increase_comparable_format', version: '1' }]
      }
    });
    expect(verified.decision).toBe('accepted');
    const discovery = {
      kind: verified.discovery.kind,
      title: verified.discovery.title,
      body: verified.discovery.summary,
      metrics: verified.discovery.metrics
    };
    const claim = claimFromDiscovery(discovery, {
      periodKey: '6m',
      window: { start: '2026-06-10', end: '2026-12-09' }
    });
    const assertion = claim.assertions?.[0];
    expect(assertion?.unit).toBe('kg');
    expect(assertion?.progressionDimension).toBe(PROGRESSION_DIMENSION.LOAD);
    const delta = (claim.proof?.observedValues || []).find((v) => v.id === 'delta');
    expect(delta?.value).toBe(1);
    expect(delta?.unit).toBe('kg');
    const loadBefore = (claim.proof?.observedValues || []).find((v) => v.id === 'loadBefore');
    const loadAfter = (claim.proof?.observedValues || []).find((v) => v.id === 'loadAfter');
    expect(loadBefore).toEqual({ id: 'loadBefore', value: 7, unit: 'kg' });
    expect(loadAfter).toEqual({ id: 'loadAfter', value: 8, unit: 'kg' });
    expect((claim.proof?.observedValues || []).some((v) => v.id === 'totalReps' && v.unit === 'reps')).toBe(
      false
    );
    expect(claim.proof?.progressionDimension).toBe(PROGRESSION_DIMENSION.LOAD);
    expect((claim.proof?.sourceEvents || []).map((e) => e.id).sort()).toEqual([
      '2026-07-23',
      '2026-07-28'
    ]);
  });
});
