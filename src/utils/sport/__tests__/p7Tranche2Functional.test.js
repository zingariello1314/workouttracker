/**
 * P7 tranche 2 — recovery_context · scénario 1×/2× · arbitrage multi-conseils.
 */
import { describe, expect, it } from 'vitest';
import { ANALYSIS_EDITION_PARTS } from '../analysisEdition';
import {
  SPORTING_KNOWLEDGE_RULES,
  SPORTING_RULES_BACKLOG,
  getSportingKnowledgeRule
} from '../sportingKnowledgeRules';
import {
  classifyRecoveryContext,
  collectPrimaryExposureByGroup,
  buildRecoveryContexts,
  buildRecoveryImplicationFromContexts,
  RECOVERY_CONTEXT_KIND
} from '../p7RecoveryContext';
import { buildFamilyFrequencyScenario } from '../p7ProgramScenarios';
import {
  collectAdviceCandidates,
  arbitrateAdvice,
  applyAdviceArbitration
} from '../p7AdviceArbitration';
import { applyP7Layer } from '../p7SportingLayer';

function ymd(base, offset) {
  const d = new Date(`${base}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

/** Snapshot : un exercice back (~pull) à intervalles contrôlés. */
function snapshotWithBackExposures(dates, id = '101', name = 'Tractions pronation') {
  const checkedExercises = {};
  const reps = {};
  const exerciseDisplayNames = { [id]: name };
  dates.forEach((date) => {
    checkedExercises[`${date}_${id}`] = true;
    reps[`${date}_${id}`] = '40';
  });
  return { checkedExercises, reps, exerciseDisplayNames };
}

describe('P7 tranche 2 — édition & registre', () => {
  it('editorial = p7-open-v5', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toMatch(/^p[78]-open/);
    expect(ANALYSIS_EDITION_PARTS.p7).toMatch(/v5\.|human-language|closure|explanatory|product-integration|behavioral|recovery/);
  });

  it('règles recovery + scénario + backlog documenté', () => {
    expect(getSportingKnowledgeRule('sk.recovery_context_exposure')).toBeTruthy();
    expect(getSportingKnowledgeRule('sk.program_family_frequency_scenario')).toBeTruthy();
    expect(getSportingKnowledgeRule('sk.load_increase_comparable_format')).toBeTruthy();
    expect(SPORTING_KNOWLEDGE_RULES.length).toBeGreaterThanOrEqual(7);
    expect(SPORTING_RULES_BACKLOG.length).toBeGreaterThan(0);
    expect(
      getSportingKnowledgeRule('sk.recovery_context_exposure').prohibitedImplications
    ).toContain('fatigue_diagnosis');
  });
});

describe('P7 tranche 2 — A recovery_context', () => {
  it('détecte une réexposition rapprochée', () => {
    const dates = [
      ymd('2026-09-01', 0),
      ymd('2026-09-01', 7),
      ymd('2026-09-01', 14),
      ymd('2026-09-01', 21),
      ymd('2026-09-01', 23) // écart 2 j. après habitude ~7
    ];
    const snap = snapshotWithBackExposures(dates);
    const pack = collectPrimaryExposureByGroup({
      snapshot: snap,
      window: { start: dates[0], end: dates[dates.length - 1] },
      getExerciseNameById: () => 'Tractions pronation'
    });
    expect(pack.ok).toBe(true);
    const groups = Object.keys(pack.byGroup);
    expect(groups.length).toBeGreaterThan(0);
    const row = Object.values(pack.byGroup)[0];
    const ctx = classifyRecoveryContext(row);
    expect(ctx.kind).toBe(RECOVERY_CONTEXT_KIND.CLOSELY_REEXPOSED);
    expect(ctx.text).not.toMatch(/tu es fatigué|récupéré complètement/i);
  });

  it('détecte une reprise après gap inhabituel', () => {
    const dates = [
      ymd('2026-08-01', 0),
      ymd('2026-08-01', 7),
      ymd('2026-08-01', 14),
      ymd('2026-08-01', 21),
      ymd('2026-08-01', 50) // ~29 j. vs médiane 7
    ];
    const row = {
      group: 'back',
      label: 'Dos',
      exposureDates: dates
    };
    const ctx = classifyRecoveryContext(row);
    expect(ctx.kind).toBe(RECOVERY_CONTEXT_KIND.RETURN_AFTER_UNUSUAL_GAP);
  });

  it('s’abstient si données insuffisantes', () => {
    const ctx = classifyRecoveryContext({
      group: 'chest',
      label: 'Pectoraux',
      exposureDates: [ymd('2026-11-01', 0)]
    });
    expect(ctx.kind).toBe(RECOVERY_CONTEXT_KIND.INSUFFICIENT_DATA);
    const impl = buildRecoveryImplicationFromContexts({
      ok: true,
      contexts: [ctx],
      actionable: []
    });
    expect(impl.abstained).toBe(true);
  });

  it('homonymes : deux storageId restent séparés dans les lignes', () => {
    const d1 = ymd('2026-10-01', 0);
    const d2 = ymd('2026-10-01', 7);
    const snap = {
      checkedExercises: {
        [`${d1}_1979012181`]: true,
        [`${d1}_703294235`]: true,
        [`${d2}_1979012181`]: true,
        [`${d2}_703294235`]: true
      },
      reps: {
        [`${d1}_1979012181`]: '48',
        [`${d1}_703294235`]: '24',
        [`${d2}_1979012181`]: '48',
        [`${d2}_703294235`]: '24'
      },
      exerciseDisplayNames: {
        '1979012181': 'Hyperextension',
        '703294235': 'Hyperextension'
      }
    };
    const pack = collectPrimaryExposureByGroup({
      snapshot: snap,
      window: { start: d1, end: d2 },
      getExerciseNameById: () => 'Hyperextension'
    });
    const allLines = Object.values(pack.byGroup).flatMap((g) => g.lines);
    const ids = new Set(allLines.map((l) => l.storageId));
    expect(ids.has('1979012181')).toBe(true);
    expect(ids.has('703294235')).toBe(true);
  });
});

describe('P7 tranche 2 — B scénario 1× vs 2×', () => {
  it('produit un scénario organisationnel avec conditions', () => {
    // ~1× / semaine sur 8 semaines
    const dates = Array.from({ length: 8 }, (_, i) => ymd('2026-09-01', i * 7));
    const snap = snapshotWithBackExposures(dates);
    const scen = buildFamilyFrequencyScenario({
      snapshot: snap,
      window: { start: dates[0], end: dates[dates.length - 1] },
      getExerciseNameById: () => 'Tractions pronation',
      horizonWeeks: 6,
      programHistoricallyReconstructible: false
    });
    expect(scen.abstained).toBe(false);
    expect(scen.projection.scenarios).toHaveLength(2);
    expect(scen.projection.scenarios[0].expectedValue).toBe(6);
    expect(scen.projection.scenarios[1].expectedValue).toBe(12);
    expect(scen.implication.text).toMatch(/pas une garantie/i);
    expect(scen.implication.text).not.toMatch(/hypertrophie assurée|force garantie|tu as pris du muscle/i);
    expect(scen.layers.documentedProgram.source).toBe('not_reconstructible');
    expect(scen.layers.conditions.length).toBeGreaterThan(0);
  });

  it('s’abstient si observations insuffisantes', () => {
    const dates = [ymd('2026-11-01', 0), ymd('2026-11-01', 7)];
    const scen = buildFamilyFrequencyScenario({
      snapshot: snapshotWithBackExposures(dates),
      window: { start: dates[0], end: dates[1] },
      getExerciseNameById: () => 'Tractions pronation'
    });
    expect(scen.abstained).toBe(true);
  });

  it('sépare programme documenté et pratique observée', () => {
    const dates = Array.from({ length: 8 }, (_, i) => ymd('2026-09-01', i * 7));
    const snap = snapshotWithBackExposures(dates);
    const pack = collectPrimaryExposureByGroup({
      snapshot: snap,
      window: { start: dates[0], end: dates[dates.length - 1] },
      getExerciseNameById: () => 'Tractions pronation'
    });
    const group = Object.keys(pack.byGroup)[0];
    const scen = buildFamilyFrequencyScenario({
      snapshot: snap,
      window: { start: dates[0], end: dates[dates.length - 1] },
      getExerciseNameById: () => 'Tractions pronation',
      preferGroup: group,
      plannedFamilyWeekly: { group, occasionsPerWeek: 2 },
      programHistoricallyReconstructible: true
    });
    expect(scen.abstained).toBe(false);
    expect(scen.layers.documentedProgram.source).toBe('documented_program');
    expect(scen.layers.observedPractice.ratePerWeek).toBeGreaterThan(0);
  });
});

describe('P7 tranche 2 — C arbitrage multi-conseils', () => {
  it('relie les doublons et publie un seul conseil', () => {
    const discoveries = [
      {
        id: 'a',
        kind: 'disc_composed_volume_decomp',
        title: 'Vol',
        metrics: {
          p7: {
            advice: { type: 'progression', text: 'Comparer des formats comparables.' },
            implication: { code: 'vol' },
            sportKnowledgeRefs: [{ id: 'sk.volume_freq_not_capacity' }]
          }
        }
      },
      {
        id: 'b',
        kind: 'disc_composed_volume_decomp',
        title: 'Vol2',
        metrics: {
          p7: {
            advice: { type: 'progression', text: 'Comparer des formats comparables.' },
            implication: { code: 'vol' },
            sportKnowledgeRefs: [{ id: 'sk.volume_freq_not_capacity' }]
          }
        }
      }
    ];
    const cands = collectAdviceCandidates(discoveries);
    const verdict = arbitrateAdvice(cands);
    expect(verdict.abstained).toBe(false);
    expect(verdict.published.length).toBeLessThanOrEqual(1);
  });

  it('unifie progression vs recovery sur le même sujet', () => {
    const discoveries = [
      {
        id: '1',
        kind: 'x',
        phenomenonId: 'fam:back',
        metrics: {
          p7: {
            advice: {
              type: 'progression',
              text: 'Tu peux augmenter le volume du dos.',
              conditions: ['format stable']
            },
            focus: { group: 'back' },
            sportKnowledgeRefs: [{ id: 'r1' }],
            proofQuality: 'high'
          }
        }
      },
      {
        id: '2',
        kind: 'y',
        phenomenonId: 'fam:back',
        metrics: {
          p7: {
            advice: {
              type: 'recovery',
              text: 'Tiens compte des expositions rapprochées du dos.',
              conditions: ['même groupe']
            },
            focus: { group: 'back' },
            sportKnowledgeRefs: [{ id: 'r2' }],
            proofQuality: 'high'
          }
        }
      }
    ];
    const { discoveries: out, arbitration } = applyAdviceArbitration(discoveries);
    expect(arbitration.conflicts.some((c) => c.relation === 'tension_same_subject')).toBe(true);
    expect(arbitration.published.some((p) => p.code === 'arbitrated_tension' || p.type === 'balanced')).toBe(
      true
    );
    // Une des orientations sources peut être masquée
    const suppressed = out.filter((d) => d.metrics?.p7?.adviceSuppressedByArbitration);
    expect(suppressed.length + arbitration.published.length).toBeGreaterThan(0);
  });

  it('s’abstient sans candidats', () => {
    const v = arbitrateAdvice([]);
    expect(v.abstained).toBe(true);
    expect(v.abstainReason).toBe('no_advice_candidates');
  });

  it('n’invente pas d’objectif utilisateur', () => {
    const v = arbitrateAdvice(
      [
        {
          id: '1',
          type: 'progression',
          text: 'Formats comparables.',
          sportKnowledgeRefs: [{ id: 'x' }],
          proofQuality: 'medium'
        }
      ],
      { userObjective: null }
    );
    expect(v.objectiveKnown).toBe(false);
  });
});

describe('P7 tranche 2 — intégration applyP7Layer', () => {
  it('peut produire recovery et/ou scénario sans supprimer P6', () => {
    const dates = Array.from({ length: 9 }, (_, i) => ymd('2026-09-01', i * 7));
    // dernier écart court
    dates.push(ymd('2026-09-01', 8 * 7 + 2));
    const snap = snapshotWithBackExposures(dates);
    const base = [
      {
        id: 'vol',
        kind: 'disc_composed_volume_decomp',
        title: 'Plus de volume',
        body: 'freq',
        metrics: {
          visualKind: 'volume_freq_content',
          freqEffect: 2000,
          contentEffect: -400,
          netDelta: 1600
        }
      }
    ];
    const pack = applyP7Layer({
      discoveries: base,
      snapshot: snap,
      window: { start: dates[0], end: dates[dates.length - 1] },
      getExerciseNameById: () => 'Tractions pronation',
      voiceKey: 'month',
      programHistoricallyReconstructible: false
    });
    expect(pack.discoveries[0].title).toBe('Plus de volume');
    expect(pack.discoveries[0].metrics.p7?.visible).toBe(true);
    const kinds = pack.extras.map((e) => e.kind);
    // Au moins un des parcours tranche 2 ou v1
    expect(
      kinds.some((k) =>
        /disc_p7_recovery_context|disc_p7_program_frequency_scenario|disc_p7_practice_projection|disc_p7_adaptive_regularity/.test(
          k
        )
      ) || pack.meta.recoveryAbstention || pack.meta.scenarioAbstention
    ).toBe(true);
    expect(pack.arbitration).toBeTruthy();
  });
});
