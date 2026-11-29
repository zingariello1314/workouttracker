import { describe, it, expect, beforeEach } from 'vitest';
import { ANALYSIS_EDITION_PARTS, analysisMissionLabel } from '../analysisEdition';
import {
  MUTATION_KIND,
  IMPACT_DECISION,
  describeSessionCorrectionMutation,
  buildDependencyImpactReport,
  assessDiscoveryImpact,
  parseSportStorageKey
} from '../p8DependencyContract';
import {
  nextAnalysisGeneration,
  acceptComputeResult,
  resetAnalysisGenerationForTests,
  pickFreshestResult
} from '../p8ConcurrencyGate';
import {
  runHistoricalSessionCorrectionPass,
  classifyDiscoveryRevision,
  applySessionRepCorrection,
  resolveOutOfOrderCompletions,
  DISCOVERY_REVISION_STATE,
  reconcileMemoryAfterCorrection
} from '../p8RevisionPipeline';
import { emptyAnalyticalMemory } from '../analyticalMemory';

function snapWith(entries) {
  const reps = {};
  const checkedExercises = {};
  for (const [key, v] of Object.entries(entries)) {
    reps[key] = v;
    checkedExercises[key] = true;
  }
  return { reps, checkedExercises };
}

function disc({ id, kind, title, body, exerciseId, window, p7Code, p7Text, dependsOnObjective }) {
  return {
    id,
    kind,
    title,
    body,
    metrics: {
      exerciseId: exerciseId || null,
      window: window || null,
      dependsOnObjective: Boolean(dependsOnObjective),
      p7: p7Code
        ? {
            implication: { code: p7Code, text: p7Text || 'Implication.' },
            abstained: false
          }
        : null,
      phenomenonId: `phen-${id}`
    },
    phenomenonId: `phen-${id}`
  };
}

describe('P8 — ouverture · dépendances et révision', () => {
  beforeEach(() => {
    resetAnalysisGenerationForTests();
  });

  it('édition p8-open-v*', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toMatch(/^p8-open-v/);
    expect(ANALYSIS_EDITION_PARTS.p8).toMatch(/v[123]|dependency|product|recap/);
    expect(ANALYSIS_EDITION_PARTS.p7).toMatch(/v5\.2/);
    expect(analysisMissionLabel()).toMatch(/P8/);
  });

  it('parse clé sportive date_exerciseId', () => {
    const p = parseSportStorageKey('2026-08-12_exA');
    expect(p.ok).toBe(true);
    expect(p.date).toBe('2026-08-12');
    expect(p.exerciseId).toBe('exA');
  });

  // A — correction ancienne qui change une tendance
  it('A — correction historique impacte découverte du même exercice', () => {
    const mutation = describeSessionCorrectionMutation({
      storageKey: '2026-08-12_exA',
      beforeValue: 40,
      afterValue: 10
    });
    expect(mutation.kind).toBe(MUTATION_KIND.HISTORICAL_SESSION_CORRECTION);
    expect(mutation.provenance.notSportEvolution).toBe(true);

    const d = disc({
      id: 'a1',
      kind: 'disc_trajectory',
      title: 'exA en hausse',
      body: 'tendance haute',
      exerciseId: 'exA',
      window: { start: '2026-08-01', end: '2026-08-30' },
      p7Code: 'await_next_observations_before_uptrend',
      p7Text: 'Attendre avant de parler de tendance.'
    });
    const impact = assessDiscoveryImpact(mutation, d);
    expect(impact.decision).toBe(IMPACT_DECISION.MUST_RECOMPUTE);
    expect(impact.reasons.some((r) => r.layer === 'identity')).toBe(true);
  });

  // B — correction sans effet sur une conclusion indépendante
  it('B — correction sans effet sur un autre sujet', () => {
    const mutation = describeSessionCorrectionMutation({
      storageKey: '2026-08-12_exA',
      beforeValue: 40,
      afterValue: 38
    });
    const other = disc({
      id: 'b1',
      kind: 'disc_sleep',
      title: 'Sommeil stable',
      body: 'nuits régulières',
      exerciseId: 'exSleep',
      window: { start: '2026-09-01', end: '2026-09-30' }
    });
    const impact = assessDiscoveryImpact(mutation, other);
    expect(impact.decision).toBe(IMPACT_DECISION.INDEPENDENT);
  });

  // C — homonymes IDs distincts
  it('C — homonyme autre ID non impacté', () => {
    const mutation = describeSessionCorrectionMutation({
      storageKey: '2026-08-12_1979',
      beforeValue: 100,
      afterValue: 50
    });
    const twin = disc({
      id: 'c1',
      kind: 'disc_trajectory',
      title: 'Pompes (autre id)',
      body: 'inchangé',
      exerciseId: '7032',
      window: { start: '2026-08-01', end: '2026-08-30' }
    });
    expect(assessDiscoveryImpact(mutation, twin).decision).toBe(IMPACT_DECISION.INDEPENDENT);
  });

  // D — implication P7 rendue obsolète
  it('D — correction retire implication P7 devenue injustifiée', () => {
    const before = [
      disc({
        id: 'd1',
        kind: 'disc_trajectory',
        title: 'exA : progression nette',
        body: '40 → 80',
        exerciseId: 'exA',
        window: { start: '2026-08-01', end: '2026-08-30' },
        p7Code: 'await_next_observations_before_uptrend',
        p7Text: 'Hausse encore fragile.'
      })
    ];
    const snapshot = snapWith({
      '2026-08-12_exA': 80,
      '2026-08-20_exA': 80
    });
    const result = runHistoricalSessionCorrectionPass({
      snapshotBefore: snapshot,
      storageKey: '2026-08-12_exA',
      afterValue: 10,
      discoveriesBefore: before,
      periodWindows: {
        '30d': { start: '2026-08-01', end: '2026-08-30' },
        '7d': { start: '2026-08-24', end: '2026-08-30' }
      },
      recomputeDiscoveries: () => [
        disc({
          id: 'd1',
          kind: 'disc_trajectory',
          title: 'exA : plus de progression nette',
          body: 'après correction, la hausse disparaît',
          exerciseId: 'exA',
          window: { start: '2026-08-01', end: '2026-08-30' }
          // plus de P7
        })
      ]
    });
    expect(result.ok).toBe(true);
    expect(result.summary.p7Obsolete).toBe(true);
    expect(
      result.revisions.some(
        (r) =>
          r.state === DISCOVERY_REVISION_STATE.MODIFIED ||
          r.state === DISCOVERY_REVISION_STATE.CONTEXT_CHANGED
      )
    ).toBe(true);
    expect(result.memory.fabricatedSportEpisode).toBe(false);
  });

  // E — objectif affecte conseil, pas faits
  it('E — changement d’objectif : conseils oui, faits sportifs non', () => {
    const mutation = {
      kind: MUTATION_KIND.OBJECTIVE_CHANGE,
      date: null,
      exerciseId: null,
      isCorrection: false
    };
    const fact = disc({
      id: 'e1',
      kind: 'disc_composed_volume_decomp',
      title: 'Volume en hausse',
      body: 'faits',
      window: { start: '2026-10-01', end: '2026-10-30' }
    });
    const advice = disc({
      id: 'e2',
      kind: 'disc_p7_objective_advice',
      title: 'Conseil lié à l’objectif',
      body: 'vise X',
      dependsOnObjective: true,
      p7Code: 'align_with_objective',
      p7Text: 'Aligne ta pratique.'
    });
    expect(assessDiscoveryImpact(mutation, fact).decision).toBe(IMPACT_DECISION.INDEPENDENT);
    expect(assessDiscoveryImpact(mutation, advice).decision).toBe(IMPACT_DECISION.MUST_RECOMPUTE);
  });

  // F — deux résultats hors ordre
  it('F — résultat plus ancien rejeté au profit du plus récent', () => {
    const g1 = nextAnalysisGeneration({ dataRevision: 'r1' });
    const g2 = nextAnalysisGeneration({ dataRevision: 'r2' });
    const older = { ...g1, completedAt: '2026-11-28T10:00:00.000Z', payload: 'old' };
    const newer = { ...g2, completedAt: '2026-11-28T10:00:01.000Z', payload: 'new' };
    // Arrive dans le désordre : newer puis older
    const resolved = resolveOutOfOrderCompletions([newer, older]);
    expect(resolved.accepted.payload).toBe('new');
    expect(resolved.rejected.length).toBe(1);
    const stale = acceptComputeResult({
      expectedGenerationId: g2.generationId,
      resultGenerationId: g1.generationId,
      expectedDataRevision: 'r2',
      resultDataRevision: 'r1'
    });
    expect(stale.accept).toBe(false);
    expect(stale.reason).toBe('generation_superseded');
  });

  // G — plusieurs horizons touchés
  it('G — une date touche plusieurs horizons, en épargne d’autres', () => {
    const mutation = describeSessionCorrectionMutation({
      storageKey: '2026-08-12_exA',
      beforeValue: 40,
      afterValue: 20
    });
    const report = buildDependencyImpactReport({
      mutation,
      discoveries: [],
      periodsOrder: ['today', '7d', '30d', '3m', '1y'],
      periodWindows: {
        today: { start: '2026-11-28', end: '2026-11-28' },
        '7d': { start: '2026-11-22', end: '2026-11-28' },
        '30d': { start: '2026-10-30', end: '2026-11-28' },
        '3m': { start: '2026-08-01', end: '2026-11-28' },
        '1y': { start: '2025-11-28', end: '2026-11-28' }
      }
    });
    expect(report.periods).toContain('3m');
    expect(report.periods).toContain('1y');
    expect(report.periods).not.toContain('today');
    expect(report.periods).not.toContain('7d');
    expect(report.whyNot || report.periodsSkipped).toBeTruthy();
  });

  // H — sous-ensemble des analyses
  it('H — seule une partie des analyses est recalculée', () => {
    const mutation = describeSessionCorrectionMutation({
      storageKey: '2026-08-12_exA',
      beforeValue: 40,
      afterValue: 20
    });
    const report = buildDependencyImpactReport({
      mutation,
      discoveries: [
        disc({
          id: 'h1',
          kind: 'disc_trajectory',
          title: 'exA',
          body: 'x',
          exerciseId: 'exA',
          window: { start: '2026-08-01', end: '2026-08-30' }
        }),
        disc({
          id: 'h2',
          kind: 'disc_sleep',
          title: 'Sommeil',
          body: 'y',
          exerciseId: 'sleep',
          window: { start: '2026-09-01', end: '2026-09-30' }
        })
      ],
      periodsOrder: ['30d'],
      periodWindows: { '30d': { start: '2026-08-01', end: '2026-08-30' } }
    });
    expect(report.recomputeDiscoveries.map((d) => d.id)).toContain('h1');
    expect(report.independentDiscoveries.map((d) => d.id)).toContain('h2');
    expect(report.whyRecompute[0].reasons.length).toBeGreaterThan(0);
    expect(report.whyNot[0].reasons.length).toBeGreaterThan(0);
  });

  // I — incrémental ≡ recalcul complet (sur le sous-ensemble reconstruit)
  it('I — résultat incrémental équivalent au recalcul de référence', () => {
    const snapshot = snapWith({
      '2026-08-12_exA': 40,
      '2026-08-20_exA': 50,
      '2026-08-12_exB': 30
    });
    const recompute = (snap) => {
      const a = Number(snap.reps['2026-08-12_exA'] || 0);
      const list = [
        disc({
          id: 'iA',
          kind: 'disc_trajectory',
          title: a >= 40 ? 'exA fort' : 'exA corrigé',
          body: `reps=${a}`,
          exerciseId: 'exA',
          window: { start: '2026-08-01', end: '2026-08-30' }
        }),
        disc({
          id: 'iB',
          kind: 'disc_trajectory',
          title: 'exB stable',
          body: 'reps=30',
          exerciseId: 'exB',
          window: { start: '2026-08-01', end: '2026-08-30' }
        })
      ];
      return list;
    };
    const result = runHistoricalSessionCorrectionPass({
      snapshotBefore: snapshot,
      storageKey: '2026-08-12_exA',
      afterValue: 15,
      discoveriesBefore: recompute(snapshot),
      recomputeDiscoveries: recompute,
      periodWindows: { '30d': { start: '2026-08-01', end: '2026-08-30' } }
    });
    const full = recompute(result.fingerprints.after && applySessionRepCorrection(snapshot, {
      storageKey: '2026-08-12_exA',
      afterValue: 15
    }).snapshot);
    // compare via helper du pipeline
    const applied = applySessionRepCorrection(snapshot, {
      storageKey: '2026-08-12_exA',
      afterValue: 15
    });
    const fullDiscoveries = recompute(applied.snapshot);
    const cmp = result.compareToFullRecompute(fullDiscoveries);
    expect(cmp.equivalent).toBe(true);
  });

  // J — pas de mutation destructive de la source
  it('J — snapshot d’entrée non muté ; clone corrigé', () => {
    const snapshot = snapWith({ '2026-08-12_exA': 40 });
    const original = snapshot.reps['2026-08-12_exA'];
    const applied = applySessionRepCorrection(snapshot, {
      storageKey: '2026-08-12_exA',
      afterValue: 12
    });
    expect(snapshot.reps['2026-08-12_exA']).toBe(original);
    expect(applied.snapshot.reps['2026-08-12_exA']).toBe(12);
    expect(applied.sourceMutatedInPlace).toBe(false);
  });

  it('mémoire : correction ≠ nouvel épisode sportif', () => {
    const pack = reconcileMemoryAfterCorrection({
      priorMemory: emptyAnalyticalMemory(),
      mutation: describeSessionCorrectionMutation({
        storageKey: '2026-08-12_exA',
        beforeValue: 40,
        afterValue: 10
      }),
      revisions: [
        {
          key: 'k1',
          phenomenonId: 'phen-1',
          kind: 'disc_trajectory',
          state: DISCOVERY_REVISION_STATE.WITHDRAWN_BY_CORRECTION,
          beforeTitle: 'Hausse',
          afterTitle: null
        }
      ]
    });
    expect(pack.fabricatedSportEpisode).toBe(false);
    expect(pack.memory.corrections.length).toBe(1);
    expect(pack.memory.phenomena['phen-1'].transition).toBe('data_correction');
  });

  it('classifyDiscoveryRevision : confirmed / withdrawn', () => {
    expect(
      classifyDiscoveryRevision(
        { title: 'A', body: 'x' },
        { title: 'A', body: 'x' }
      ).state
    ).toBe(DISCOVERY_REVISION_STATE.UNCHANGED);
    expect(
      classifyDiscoveryRevision(
        { title: 'A', body: 'x' },
        null,
        { mutation: { isCorrection: true, provenance: { notSportEvolution: true } } }
      ).state
    ).toBe(DISCOVERY_REVISION_STATE.WITHDRAWN_BY_CORRECTION);
  });

  it('pickFreshestResult préfère la génération supérieure', () => {
    expect(pickFreshestResult({ generationId: 1 }, { generationId: 3 }).generationId).toBe(3);
  });
});
