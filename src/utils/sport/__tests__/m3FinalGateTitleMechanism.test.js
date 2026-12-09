/**
 * FINAL GATE — alignement titre / mécanisme / corps (Cas A–D).
 */
import { describe, expect, it } from 'vitest';
import {
  titleFromComposedEvidence,
  narrateFromComposedEvidence,
  assertNarrationConsistency
} from '../recapComposedNarration.js';

function composed(over = {}) {
  return {
    ok: true,
    composed: true,
    primaryPhenomenon: {
      name: 'Face pull',
      primaryStory: 'net_rise',
      earlyMean: 60,
      lateMean: 60,
      deltaPct: 0,
      ...(over.primaryPhenomenon || {})
    },
    continuity: over.continuity || { kind: 'directional_change' },
    volumeAttribution: over.volumeAttribution ?? null,
    decomposition: over.decomposition ?? null,
    lexicon: { maySayPerformance: false },
    ...over
  };
}

describe('M3 final gate — titre/mécanisme/corps', () => {
  it('Cas A : fréquence ↑, moyenne stable → titre fréquence (pas série supplémentaire)', () => {
    const c = composed({
      continuity: { kind: 'consolidated_format' },
      decomposition: {
        kind: 'more_sets_same_reps',
        maintained: true,
        authority: 'documented_reconstructed',
        before: { setCount: 3, perSet: 15 },
        after: { setCount: 4, perSet: 15 }
      },
      volumeAttribution: {
        kind: 'frequency_driven_total_rise',
        metrics: {
          prevSessionCount: 1,
          windowSessionCount: 3,
          meanPerSession: 60,
          prevMeanPerSession: 60,
          perSessionPct: 0,
          sessionDelta: 2,
          totalPct: 200
        }
      }
    });
    const title = titleFromComposedEvidence(c, { name: 'Face pull' });
    expect(title).toMatch(/plus souvent/i);
    expect(title).not.toMatch(/série supplémentaire/i);
    const narr = narrateFromComposedEvidence(c, {});
    expect(narr.title).toMatch(/plus souvent/i);
    expect(narr.body).toMatch(/nombre de séances|1.*3/i);
    const check = assertNarrationConsistency({
      title: narr.title,
      body: narr.body,
      composed: c
    });
    expect(check.hardIssues || []).not.toContain('format_title_vs_frequency_body');
    expect(check.ok).toBe(true);
  });

  it('Cas B : moyenne ↑, fréquence stable → titre format / série admissible', () => {
    const c = composed({
      primaryPhenomenon: {
        name: 'Face pull',
        primaryStory: 'net_rise',
        earlyMean: 45,
        lateMean: 60,
        deltaPct: 33
      },
      continuity: { kind: 'consolidated_format' },
      decomposition: {
        kind: 'more_sets_same_reps',
        maintained: true,
        authority: 'documented_reconstructed',
        before: { setCount: 3, perSet: 15 },
        after: { setCount: 4, perSet: 15 }
      },
      volumeAttribution: {
        kind: 'per_session_driven_rise',
        metrics: {
          prevSessionCount: 3,
          windowSessionCount: 3,
          meanPerSession: 60,
          prevMeanPerSession: 45,
          perSessionPct: 33,
          sessionDelta: 0
        }
      }
    });
    const title = titleFromComposedEvidence(c, { name: 'Face pull' });
    expect(title).toMatch(/série supplémentaire|format plus volumineux/i);
  });

  it('Cas C : combined sans format consolidé → titre combiné', () => {
    const c = composed({
      continuity: { kind: 'directional_change' },
      volumeAttribution: {
        kind: 'combined_frequency_and_density_rise',
        metrics: {
          prevSessionCount: 2,
          windowSessionCount: 4,
          meanPerSession: 60,
          prevMeanPerSession: 45,
          perSessionPct: 33,
          sessionDelta: 2,
          totalPct: 160
        }
      },
      decomposition: { available: false }
    });
    const title = titleFromComposedEvidence(c, { name: 'Face pull' });
    expect(title).toMatch(/fréquence et volume/i);
  });

  it('Cas B prioritaire sur combined : more_sets maintenu → série supplémentaire', () => {
    const c = composed({
      continuity: { kind: 'consolidated_format' },
      volumeAttribution: {
        kind: 'combined_frequency_and_density_rise',
        metrics: {
          prevSessionCount: 2,
          windowSessionCount: 4,
          meanPerSession: 60,
          prevMeanPerSession: 45,
          perSessionPct: 33,
          sessionDelta: 2
        }
      },
      decomposition: {
        kind: 'more_sets_same_reps',
        maintained: true,
        authority: 'documented_reconstructed',
        before: { setCount: 3, perSet: 15 },
        after: { setCount: 4, perSet: 15 }
      }
    });
    const title = titleFromComposedEvidence(c, { name: 'Face pull' });
    expect(title).toMatch(/série supplémentaire/i);
  });

  it('Cas D : volume change sans structure admissible → pas de titre format', () => {
    const c = composed({
      continuity: { kind: 'directional_change' },
      decomposition: { available: false, kind: null },
      volumeAttribution: {
        kind: 'per_session_driven_rise',
        metrics: {
          prevSessionCount: 2,
          windowSessionCount: 2,
          meanPerSession: 60,
          prevMeanPerSession: 40,
          perSessionPct: 50,
          sessionDelta: 0
        }
      }
    });
    const title = titleFromComposedEvidence(c, { name: 'Face pull' });
    expect(title).not.toMatch(/série supplémentaire/i);
    expect(title).toMatch(/davantage de répétitions|volume par séance/i);
  });

  it('détecte hard format_title_vs_frequency_body', () => {
    const check = assertNarrationConsistency({
      title: 'Face pull : volume compatible avec une série supplémentaire',
      body:
        'Sur la période, tu es passé de 1 à 3 séances, pour un volume moyen par séance qui reste proche (≈60 → ≈60). La variation du total vient surtout du nombre de séances.',
      composed: composed({
        volumeAttribution: {
          kind: 'frequency_driven_total_rise',
          metrics: { prevSessionCount: 1, windowSessionCount: 3 }
        }
      })
    });
    expect(check.hardIssues).toContain('format_title_vs_frequency_body');
    expect(check.ok).toBe(false);
  });
});
