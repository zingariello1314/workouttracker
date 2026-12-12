/**
 * Q06 — sélection éditoriale des progressions dimensionnelles de charge (Q05).
 */
import { describe, expect, it } from 'vitest';
import { editorialValueAdjustments } from '../recapEditorialSelection';
import { buildPeriodDiscoveryBundle } from '../recapPeriodDiscoveries';

function card(partial) {
  return {
    nature: 'trajectory',
    family: 'exercise_progress',
    kind: 'disc_exercise_progress',
    score: 70,
    title: partial.title || 'titre',
    body: partial.body || 'corps',
    ...partial,
    metrics: { ...(partial.metrics || {}) }
  };
}

describe('Q06 — editorial load dimensional', () => {
  it('booste une hausse de charge dans la fenêtre, sans score universel hors fenêtre', () => {
    const inWin = card({
      title: 'Oiseaux : charge en hausse à répétitions stables',
      body: 'Charge en hausse (3.5 → 4 kg) à volume de répétitions stable.',
      metrics: {
        exerciseId: '305',
        sessionCount: 4,
        q06LoadDimensional: true,
        loadSeriesReps: {
          primaryReading: 'load_up_reps_stable',
          mayClaimGlobalProgress: true,
          proseHint: 'Charge en hausse (3.5 → 4 kg)…'
        }
      }
    });
    const masked = card({
      title: 'Oiseaux : volume par séance stable',
      metrics: {
        exerciseId: '305',
        sessionCount: 4,
        loadSeriesReps: {
          primaryReading: 'load_up_reps_stable',
          mayClaimGlobalProgress: true
        }
      }
    });
    const outWin = card({
      title: 'Oiseaux : charge en hausse à répétitions stables',
      metrics: {
        exerciseId: '305',
        sessionCount: 0,
        windowSessionCount: 0,
        q06LoadDimensional: true,
        loadSeriesReps: {
          primaryReading: 'load_up_reps_stable',
          mayClaimGlobalProgress: true
        }
      }
    });
    const inAdj = editorialValueAdjustments(inWin, 'long');
    const maskAdj = editorialValueAdjustments(masked, 'long');
    const outAdj = editorialValueAdjustments(outWin, 'long');
    expect(inAdj.factors.some((f) => f.id === 'dimensional_load_progress_in_window')).toBe(true);
    expect(inAdj.delta).toBeGreaterThanOrEqual(7);
    expect(maskAdj.factors.some((f) => f.id === 'volume_flat_masks_dimensional_load')).toBe(true);
    expect(outAdj.factors.some((f) => f.id === 'dimensional_load_progress_in_window')).toBe(false);
  });

  it('freine une lecture non comparable présentée comme progression globale', () => {
    const d = card({
      title: 'Curl Zottman a progressé de 20%',
      body: 'progression globale trompeuse',
      metrics: {
        loadSeriesReps: { primaryReading: 'not_comparable', mayClaimGlobalProgress: false }
      }
    });
    const adj = editorialValueAdjustments(d, 'long');
    expect(adj.factors.some((f) => f.id === 'load_incomparable_or_indeterminate_as_progress')).toBe(
      true
    );
    expect(adj.delta).toBeLessThanOrEqual(-10);
  });

  it('émet une carte disc_exercise_progress pour load_up_reps_stable dans la fenêtre', () => {
    const mkSets = (reps) => ({
      sets: reps.map((n) => ({ reps: n })),
      inference: { method: 'manual' }
    });
    const snapshot = {
      checkedExercises: {
        '2026-10-01_601': true,
        '2026-10-08_601': true,
        '2026-10-15_601': true,
        '2026-10-22_601': true
      },
      reps: {
        '2026-10-01_601': 45,
        '2026-10-08_601': 45,
        '2026-10-15_601': 45,
        '2026-10-22_601': 45
      },
      exerciseWeights: {
        '2026-10-01_601': '3.5',
        '2026-10-08_601': '3.5',
        '2026-10-15_601': '4',
        '2026-10-22_601': '4'
      },
      exerciseSetLogs: {
        '2026-10-01_601': mkSets([15, 15, 15]),
        '2026-10-08_601': mkSets([15, 15, 15]),
        '2026-10-15_601': mkSets([15, 15, 15]),
        '2026-10-22_601': mkSets([15, 15, 15])
      },
      exerciseDisplayNames: { '601': 'Oiseaux synthétiques' },
      nameMap: { '601': 'Oiseaux synthétiques' }
    };
    const bundle = buildPeriodDiscoveryBundle({
      snapshot,
      period: '6m',
      window: { start: '2026-10-01', end: '2026-10-22' },
      getExerciseNameById: (id) => (id === '601' ? 'Oiseaux synthétiques' : String(id))
    });
    const rows = [...(bundle?.all || []), ...(bundle?.selected || [])];
    const hit = rows.find(
      (d) =>
        d.kind === 'disc_exercise_progress' &&
        (d.metrics?.q06LoadDimensional === true || /charge en hausse/i.test(d.title || '')) &&
        String(d.metrics?.exerciseId || '') === '601'
    );
    expect(hit).toBeTruthy();
    expect(hit.title).toMatch(/charge en hausse/i);
    expect(hit.body).toMatch(/Lecture dimensionnelle|Charge en hausse/i);
    expect(hit.metrics?.loadSeriesReps?.primaryReading).toBe('load_up_reps_stable');
  });
});
