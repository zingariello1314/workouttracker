import { describe, expect, it } from 'vitest';
import {
  runSemanticSportingChecksOnCard,
  summarizeSemanticCoverage
} from '../evaluation/semanticSportingChecks.js';

describe('semanticSportingChecks — tests discriminants', () => {
  it('détecte format stable vs more_sets et laisse passer le cas conforme', () => {
    const bad = runSemanticSportingChecksOnCard({
      title: 'Face pull: format reste identique',
      body: 'Le format reste identique (3 × 15).',
      metrics: { trajectorySetMechanism: 'more_sets_same_reps' }
    });
    expect(bad.find((r) => r.id === 'format_stable_vs_more_sets')?.status).toBe('fail');

    const good = runSemanticSportingChecksOnCard({
      title: 'Face pull: volume compatible avec une série supplémentaire',
      body: 'Structures 3 × 15 puis 4 × 15.',
      metrics: { trajectorySetMechanism: 'more_sets_same_reps', setMechanism: { authority: 'mixed' } }
    });
    expect(good.find((r) => r.id === 'format_stable_vs_more_sets')?.status).toBe('pass');
  });

  it('détecte prescription présentée comme manuelle', () => {
    const bad = runSemanticSportingChecksOnCard({
      title: 'Élévations',
      body: 'Format manuellement confirmé en 4 × 15.',
      metrics: { setMechanism: { authority: 'documented_reconstructed', kind: 'more_sets_same_reps' } }
    });
    expect(bad.find((r) => r.id === 'reconstructed_presented_as_manual')?.status).toBe('fail');

    const good = runSemanticSportingChecksOnCard({
      title: 'Élévations',
      body: 'Structures documentées 4 × 15, sans prouver une saisie manuelle.',
      metrics: { setMechanism: { authority: 'documented_reconstructed', kind: 'more_sets_same_reps' } }
    });
    expect(good.find((r) => r.id === 'reconstructed_presented_as_manual')?.status).toBe(
      'not_applicable'
    );
  });

  it('détecte weightModes incompatibles et retour sans événement', () => {
    const badW = runSemanticSportingChecksOnCard({
      title: 'Charge en hausse',
      body: 'Tu soulèves plus lourd qu’avant.',
      metrics: { weightModes: ['total', 'perHand'] }
    });
    expect(badW.find((r) => r.id === 'incompatible_weight_modes')?.status).toBe('fail');

    const badR = runSemanticSportingChecksOnCard({
      title: 'Pompes reviennent après une interruption',
      body: '0 répétitions.',
      metrics: { windowTotalReps: 0 }
    });
    expect(badR.find((r) => r.id === 'return_title_without_window_event')?.status).toBe('fail');
  });

  it('détecte exceptions vendues comme tendance durable', () => {
    const bad = runSemanticSportingChecksOnCard({
      title: 'Hyperextension : plusieurs séances récentes sous le niveau habituel',
      body: 'Recul confirmé et nouveau niveau plus bas installé.',
      metrics: { trajectoryPrimaryStory: 'repeated_recent_exceptions' }
    });
    expect(bad.find((r) => r.id === 'exceptions_as_durable_trend')?.status).toBe('fail');

    const good = runSemanticSportingChecksOnCard({
      title: 'Hyperextension : plusieurs séances récentes sous le niveau habituel',
      body: 'Niveau habituel ≈48. Exceptions récentes sans conclure à un palier installé.',
      metrics: { trajectoryPrimaryStory: 'repeated_recent_exceptions' }
    });
    expect(good.find((r) => r.id === 'exceptions_as_durable_trend')?.status).toBe('pass');
  });

  it('mean×n et coverage : distingue not_applicable / missing_fields / pass', () => {
    const doc = runSemanticSportingChecksOnCard({
      title: 'Suivi de plan indisponible',
      body: 'Aucun jour de plan figé.',
      metrics: {}
    });
    expect(doc.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('not_applicable');

    const miss = runSemanticSportingChecksOnCard({
      title: 'Volume de la semaine',
      body: '180 répétitions sur la moyenne des séances.',
      metrics: { meanPerSession: 60 }
    });
    expect(miss.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('missing_fields');

    const nestedOk = runSemanticSportingChecksOnCard({
      title: 'Volume',
      body: '180 répétitions sur 3 séances.',
      metrics: {
        volume: { meanPerSession: 60, windowSessionCount: 3, windowTotal: 180 },
        metricFacts: {
          windowMeanPerSession: { value: 60 },
          windowTotalReps: { value: 180 }
        }
      }
    });
    expect(nestedOk.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('pass');

    const ok = runSemanticSportingChecksOnCard({
      title: 'Volume',
      body: '180 répétitions sur 3 séances.',
      metrics: { meanPerSession: 60, sessionCount: 3, windowTotalReps: 180 }
    });
    expect(ok.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('pass');

    const cov = summarizeSemanticCoverage([...doc, ...miss, ...ok]);
    expect(cov.mean_times_n_vs_total.not_applicable).toBeGreaterThanOrEqual(1);
    expect(cov.mean_times_n_vs_total.missing_fields).toBeGreaterThanOrEqual(1);
    expect(cov.mean_times_n_vs_total.pass).toBeGreaterThanOrEqual(1);
  });

  it('mean×n : inconnu≠0, zéro réel, populations incomparables', () => {
    // Absente → missing_fields (pas fail 0×4≠192)
    const absent = runSemanticSportingChecksOnCard({
      title: 'Hyperextension',
      body: '192 répétitions sur 4 séances.',
      metrics: { sessionCount: 4, windowTotalReps: 192 }
    });
    expect(absent.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('missing_fields');

    // 48×4=192 PASS
    const pass = runSemanticSportingChecksOnCard({
      title: 'Hyperextension',
      body: '192 répétitions sur 4 séances.',
      metrics: { meanPerSession: 48, sessionCount: 4, windowTotalReps: 192 }
    });
    expect(pass.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('pass');

    // 0 réel × 4 = 0 PASS
    const zeroOk = runSemanticSportingChecksOnCard({
      title: 'Repos',
      body: '0 répétitions sur 4 séances.',
      metrics: { meanPerSession: 0, sessionCount: 4, windowTotalReps: 0 }
    });
    expect(zeroOk.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('pass');

    // 0 réel × 4 ≠ 192 FAIL
    const zeroFail = runSemanticSportingChecksOnCard({
      title: 'Erreur',
      body: '192 répétitions sur 4 séances.',
      metrics: { meanPerSession: 0, sessionCount: 4, windowTotalReps: 192 }
    });
    expect(zeroFail.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('fail');

    // 48×4≠160 FAIL (écart > tolérance 8 %)
    const diverge = runSemanticSportingChecksOnCard({
      title: 'Volume',
      body: '160 répétitions sur 4 séances.',
      metrics: { meanPerSession: 48, sessionCount: 4, windowTotalReps: 160 }
    });
    expect(diverge.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('fail');

    // Populations différentes → incomparable
    const inco = runSemanticSportingChecksOnCard({
      title: 'Volume',
      body: '192 répétitions sur 4 séances.',
      metrics: {
        meanPerSession: 48,
        sessionCount: 4,
        windowTotalReps: 192,
        populationComparable: false
      }
    });
    expect(inco.find((r) => r.id === 'mean_times_n_vs_total')?.status).toBe('incomparable');
  });
});
