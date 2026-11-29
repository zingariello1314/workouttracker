/**
 * P7 ouverture — vertical implications / régularité / projection.
 */
import { describe, expect, it } from 'vitest';
import { ANALYSIS_EDITION_PARTS, analysisMissionLabel } from '../analysisEdition';
import {
  SPORTING_KNOWLEDGE_RULES,
  getSportingKnowledgeRule,
  isRuleCurrentlyValid
} from '../sportingKnowledgeRules';
import {
  buildVolumeFreqImplication,
  assessAdaptiveRegularity,
  buildPracticeContinuityProjection,
  buildOutlierImplication,
  applyP7Layer,
  buildP7ActionabilityFromDiscoveries
} from '../p7SportingLayer';
import { CLAIM_TYPE } from '../analyticalClaim';
import { polishDiscoveryProse } from '../recapEditorialPolish';

function fakeIdentity({
  ready = true,
  mean = 3.5,
  std = 0.4,
  current = 3.4,
  z = -0.2,
  status = 'inside',
  weeks = 12,
  confidence = 0.85
} = {}) {
  return {
    ready,
    reason: ready ? null : 'too_few_weeks',
    confidence,
    weeksUsed: weeks,
    frequency: {
      meanPerWeek: mean,
      stdPerWeek: std,
      medianPerWeek: mean,
      bandLow: mean - Math.max(std, 0.35),
      bandHigh: mean + Math.max(std, 0.35),
      currentPerWeek: current,
      current7PerWeek: Math.round(current),
      zScore: z,
      status
    }
  };
}

describe('P7 — édition', () => {
  it('editorial = p7-open-v5 et partie p7 présente', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toMatch(/^p[78]-open/);
    expect(ANALYSIS_EDITION_PARTS.p7).toMatch(/v5\.|human-language|closure|explanatory|product-integration|behavioral|recovery|implications/);
    expect(ANALYSIS_EDITION_PARTS.p7).toBeTruthy();
    expect(analysisMissionLabel()).toMatch(/P[78]/i);
  });
});

describe('P7 — registre de connaissances', () => {
  it('règles versionnées avec permissions / interdits', () => {
    expect(SPORTING_KNOWLEDGE_RULES.length).toBeGreaterThanOrEqual(3);
    const vol = getSportingKnowledgeRule('sk.volume_freq_not_capacity');
    expect(vol.prohibitedImplications).toContain('strength_gain');
    expect(isRuleCurrentlyValid(vol, '2026-11-28')).toBe(true);
  });
});

describe('P7 — A implication volume fréquence/contenu', () => {
  it('attache une implication quand la fréquence porte la hausse', () => {
    const p7 = buildVolumeFreqImplication({
      kind: 'disc_composed_volume_decomp',
      metrics: {
        visualKind: 'volume_freq_content',
        freqEffect: 2130,
        contentEffect: -490,
        netDelta: 1640,
        prevReps: 4455,
        curReps: 6095
      }
    });
    expect(p7.abstained).toBe(false);
    expect(p7.claimType).toBe(CLAIM_TYPE.SPORTING_IMPLICATION);
    expect(p7.implication.text).toMatch(/ne démontre pas|capacité par séance|formats?/i);
    expect(p7.implication.text).not.toMatch(/hypertrophie|force gagnée|fatigué/i);
    expect(p7.advice?.text).toMatch(/format comparable/i);
    expect(p7.sportKnowledgeRefs[0].id).toBe('sk.volume_freq_not_capacity');
  });

  it('s’abstient si la décomposition n’est pas informative', () => {
    const p7 = buildVolumeFreqImplication({
      kind: 'disc_composed_volume_decomp',
      metrics: { freqEffect: 10, contentEffect: 12, netDelta: 22 }
    });
    expect(p7.abstained).toBe(true);
  });
});

describe('P7 — B régularité adaptative', () => {
  it('Cas A — écart dans la tolérance personnelle', () => {
    const reg = assessAdaptiveRegularity(fakeIdentity({ current: 3.3, z: -0.4, status: 'inside' }));
    expect(reg.case).toBe('A');
    expect(reg.implication.code).toBe('isolated_gap_within_personal_tolerance');
    expect(reg.advice).toBeNull();
  });

  it('Cas B — dérive vs routine stable', () => {
    const reg = assessAdaptiveRegularity(
      fakeIdentity({
        mean: 4,
        std: 0.3,
        current: 1.5,
        z: -2.2,
        status: 'low',
        confidence: 0.9,
        weeks: 14
      })
    );
    expect(reg.case).toBe('B');
    expect(reg.implication.text).toMatch(/inhabituellement|référence personnelle/i);
    expect(reg.advice?.type).toBe('continuity');
    expect(reg.implication.text).not.toMatch(/flemme|discipline|motivation/i);
  });

  it('Cas C — variabilité personnelle élevée', () => {
    const reg = assessAdaptiveRegularity(
      fakeIdentity({ mean: 3, std: 1.4, current: 2, z: -0.7, status: 'inside' })
    );
    expect(reg.case).toBe('C');
    expect(reg.advice).toBeNull();
  });

  it('Cas D — changement de programme', () => {
    const reg = assessAdaptiveRegularity(fakeIdentity(), { programChanged: true });
    expect(reg.case).toBe('D');
    expect(reg.implication.code).toBe('program_structure_changed');
  });

  it('Cas E — historique insuffisant → abstention', () => {
    const reg = assessAdaptiveRegularity(fakeIdentity({ ready: false }));
    expect(reg.case).toBe('E');
    expect(reg.abstained).toBe(true);
  });

  it('Cas E — pas de séance manquée sans preuve de plan', () => {
    const reg = assessAdaptiveRegularity(fakeIdentity({ current: 1, z: -2, status: 'low' }), {
      plannedMissEvidence: false
    });
    expect(reg.abstained).toBe(true);
    expect(reg.abstainReason).toBe('no_planned_session_proof');
  });
});

describe('P7 — C projection conditionnelle', () => {
  it('scénario arithmétique avec hypothèses', () => {
    const proj = buildPracticeContinuityProjection(fakeIdentity({ mean: 3.5, std: 0.4 }), {
      horizonDays: 28
    });
    expect(proj.abstained).toBe(false);
    expect(proj.claimType).toBe(CLAIM_TYPE.CONDITIONAL_PROJECTION);
    expect(proj.projection.uncertaintyStatus).toBe('deterministic_scenario');
    expect(proj.projection.expectedValue).toBeCloseTo(14, 0);
    expect(proj.projection.assumptions.some((a) => a.operation === 'hold')).toBe(true);
    expect(proj.implication.text).not.toMatch(/muscle|kg|blessure|force garantie/i);
  });

  it('s’abstient si variabilité trop haute', () => {
    const proj = buildPracticeContinuityProjection(fakeIdentity({ mean: 3, std: 2.2 }));
    expect(proj.abstained).toBe(true);
  });

  it('s’abstient si identité non prête', () => {
    const proj = buildPracticeContinuityProjection(fakeIdentity({ ready: false }));
    expect(proj.abstained).toBe(true);
    expect(proj.projection.uncertaintyStatus).toBe('insufficient_data');
  });
});

describe('P7 — outlier sans diagnostic', () => {
  it('pointe vers les prochaines observations', () => {
    const p7 = buildOutlierImplication({
      kind: 'disc_exercise_progress',
      metrics: { trajectoryPrimaryStory: 'outlier_driven' }
    });
    expect(p7.implication.text).toMatch(/atypique|prochaines observations/i);
    expect(p7.implication.text).toMatch(/sans inventer/i);
    expect(p7.implication.text).not.toMatch(/tu es blessé|tu es fatigué|diagnostic/i);
  });
});

describe('P7 — applyP7Layer intégration', () => {
  it('enrichit volume + peut ajouter régularité/projection sans supprimer P6', () => {
    const base = [
      {
        id: 'vol1',
        kind: 'disc_composed_volume_decomp',
        title: 'Plus de volume total',
        body: 'freq',
        metrics: {
          visualKind: 'volume_freq_content',
          freqEffect: 2000,
          contentEffect: -400,
          netDelta: 1600
        }
      },
      {
        id: 'other',
        kind: 'disc_volume_shape',
        title: 'Peu de journées',
        body: 'shape',
        metrics: {}
      }
    ];
    // Snapshot synthétique : ~12 semaines à ~4 séances/sem puis creux
    const checked = {};
    const reps = {};
    const end = '2026-11-28';
    for (let w = 0; w < 14; w += 1) {
      for (let d = 0; d < 4; d += 1) {
        const dt = new Date('2026-08-20T12:00:00Z');
        dt.setDate(dt.getDate() + w * 7 + d);
        const ymd = dt.toISOString().slice(0, 10);
        if (ymd > end) continue;
        // 2 dernières semaines : seulement 1 séance
        if (w >= 12 && d > 0) continue;
        checked[`${ymd}_ex1`] = true;
        reps[`${ymd}_ex1`] = '40';
      }
    }
    const pack = applyP7Layer({
      discoveries: base,
      snapshot: { checkedExercises: checked, reps },
      window: { start: '2026-10-30', end },
      voiceKey: 'month',
      openEnd: true
    });
    expect(pack.discoveries).toHaveLength(2);
    expect(pack.discoveries[0].metrics.p7?.visible).toBe(true);
    expect(pack.discoveries[0].title).toBe('Plus de volume total');
    const kinds = pack.extras.map((e) => e.kind);
    expect(kinds.some((k) => k === 'disc_p7_adaptive_regularity' || k === 'disc_p7_practice_projection')).toBe(
      true
    );
  });

  it('buildP7ActionabilityFromDiscoveries alimente p7Prep', () => {
    const prep = buildP7ActionabilityFromDiscoveries([
      {
        metrics: {
          p7: {
            implication: { text: 'x', code: 'y' },
            advice: { type: 'continuity', text: 'z' },
            sportKnowledgeRefs: [{ id: 'sk.volume_freq_not_capacity', prohibited: ['strength_gain'] }],
            followUpIndicators: ['a']
          }
        }
      }
    ]);
    expect(prep.descriptiveConsequences).toHaveLength(1);
    expect(prep.interventionOptions).toHaveLength(1);
    expect(prep.contraindications).toContain('strength_gain');
  });
});

describe('P7 — polish conserve metrics.p7', () => {
  it('polishDiscoveryProse ne retire pas p7', () => {
    const card = {
      kind: 'disc_composed_volume_decomp',
      title: 'Test',
      body: 'Corps',
      metrics: {
        visualKind: 'volume_freq_content',
        freqEffect: 100,
        contentEffect: -20,
        netDelta: 80,
        p7: {
          visible: true,
          claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
          implication: { text: 'Implication test' }
        }
      }
    };
    const polished = polishDiscoveryProse(card);
    expect(polished.metrics.p7.visible).toBe(true);
    expect(polished.metrics.p7.implication.text).toMatch(/Implication/);
  });
});
