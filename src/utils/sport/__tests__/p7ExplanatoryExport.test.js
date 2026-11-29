import { describe, it, expect } from 'vitest';
import {
  reconcileRoundedPair,
  editorialFamilyLabel,
  buildVolumeDecompReadingLevels,
  buildFamilyCompositionReadingLevels,
  relateVolumeTotalAndClassic,
  assessP7ImplicationAddedValue,
  runExplanatoryPublicationChecks
} from '../p7ExplanatoryPresentation';
import { composeVolumeFrequencyContentReading } from '../phenomenonComposition';
import { applyP7DiscoveryRelations } from '../p7DiscoveryRelations';
import {
  assembleP7EightPeriodDossier,
  exampleP7DossierStructure,
  buildP7PeriodSlice,
  P7_DOSSIER_SCHEMA
} from '../p7EightPeriodDossier';
import { ANALYSIS_EDITION_PARTS } from '../analysisEdition';
import { buildVolumeFreqImplication } from '../p7SportingLayer';

describe('P7 v5 — restitution explicative & export', () => {
  it('édition editorial = p7-open-v5', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toMatch(/^p[78]-open/);
    expect(ANALYSIS_EDITION_PARTS.p7).toMatch(/v5\./);
  });

  // A — Décomposition cohérente
  it('A — contributions réconciliées avec le Δ (politique d’arrondi)', () => {
    const recon = reconcileRoundedPair(947.6, 197.4, 1145);
    expect(recon.reconciles).toBe(true);
    expect(recon.freqDisplay + recon.contentDisplay).toBe(1145);
  });

  // B — Décomposition avec écart explicite
  it('B — écart d’arrondi indépendant détecté puis réconcilié', () => {
    const rawFreq = 947.6;
    const rawContent = 200.2;
    const volumeDelta = 1145;
    const naive = Math.round(rawFreq) + Math.round(rawContent);
    expect(naive).not.toBe(volumeDelta);
    const recon = reconcileRoundedPair(rawFreq, rawContent, volumeDelta);
    expect(recon.reconciles).toBe(true);
  });

  // C — Fréquence↑ contenu↓
  it('C — L1 explique hausse totale malgré contenu moyen en baisse', () => {
    const levels = buildVolumeDecompReadingLevels({
      repsBefore: 4455,
      repsAfter: 6095,
      daysBefore: 12,
      daysAfter: 18,
      freqEffect: 2130,
      contentEffect: -490
    });
    expect(levels.ok).toBe(true);
    expect(levels.levels.L1_immediate).toMatch(/davantage de répétitions/);
    expect(levels.levels.L1_immediate).toMatch(/12 → 18/);
    expect(levels.levels.L1_immediate).toMatch(/diminué/);
    expect(levels.levels.L2_mechanism).toMatch(/journées actives/);
    expect(levels.levels.L2_mechanism).toMatch(/volume moyen par journée/);
    expect(levels.levels.L2_mechanism).not.toMatch(/Δ|décomposition mathématique/);
  });

  it('C — composeVolumeFrequencyContentReading place la thèse avant la décomp', () => {
    const reading = composeVolumeFrequencyContentReading({
      repsBefore: 4455,
      repsAfter: 6095,
      daysBefore: 12,
      daysAfter: 18,
      labelBefore: '30 j. précédents',
      labelAfter: 'ces 30 j.'
    });
    expect(reading.coverage).toBe('concluded');
    expect(reading.readingLevels.L1_immediate.length).toBeGreaterThan(40);
    expect(reading.conclusion.indexOf(reading.readingLevels.L1_immediate)).toBe(0);
  });

  // D/E — familles
  it('D/E — label éditorial + famille plus fréquente mais moins volumineuse', () => {
    const label = editorialFamilyLabel(
      'Street Workout + Endurance fondamentale / Street Workout + Cardio'
    );
    expect(label.short).not.toContain('/');
    expect(label.parts.length).toBeGreaterThan(1);

    const reading = buildFamilyCompositionReadingLevels({
      ok: true,
      direction: 'up',
      previous: { volume: 3855 },
      recent: { volume: 5595, unattributedVolume: 51 },
      proseRemainder: -37,
      drivers: [
        {
          familyId: 'a',
          familyName: 'Street Workout + Endurance / Street Workout + Cardio',
          previousDays: 5,
          recentDays: 8,
          volumeDelta: 1145,
          freqEffect: 948,
          contentEffect: 197
        },
        {
          familyId: 'b',
          familyName: 'Pectoraux / Triceps / Épaules',
          previousDays: 2,
          recentDays: 4,
          volumeDelta: 844,
          freqEffect: 850,
          contentEffect: -6
        },
        {
          familyId: 'c',
          familyName: 'Biceps / Pectoraux / Jambes',
          previousDays: 4,
          recentDays: 5,
          volumeDelta: -212,
          freqEffect: 334,
          contentEffect: -546
        }
      ]
    });
    expect(reading.ok).toBe(true);
    expect(reading.levels.L1_immediate).toMatch(/volume classique augmente/);
    expect(reading.levels.L2_mechanism).toMatch(/totalise moins/);
    expect(reading.levels.L3_proofs.distinction).toMatch(/proseRemainder/);
    expect(reading.levels.L3_proofs.unattributedStock).toBe(51);
    expect(reading.driversEditorial.every((d) => d.recon.reconciles)).toBe(true);
  });

  // G — stock ≠ Δ
  it('G — volume non classé distinct du résidu de variation', () => {
    const reading = buildFamilyCompositionReadingLevels({
      ok: true,
      direction: 'up',
      previous: { volume: 100 },
      recent: { volume: 200, unattributedVolume: 51 },
      proseRemainder: -37,
      drivers: [
        {
          familyId: 'x',
          familyName: 'A / B',
          previousDays: 1,
          recentDays: 2,
          volumeDelta: 100,
          freqEffect: 80,
          contentEffect: 20
        }
      ]
    });
    expect(reading.levels.L3_proofs.proseRemainder).toBe(-37);
    expect(reading.levels.L3_proofs.unattributedStock).toBe(51);
    expect(reading.levels.L3_proofs.proseRemainder).not.toBe(
      reading.levels.L3_proofs.unattributedStock
    );
  });

  // F — relations inter-cartes
  it('F — volume total et classique reliés via populations', () => {
    const rel = relateVolumeTotalAndClassic({
      totalBefore: 4455,
      totalAfter: 6095,
      classicBefore: 3855,
      classicAfter: 5595
    });
    expect(rel.ok).toBe(true);
    expect(rel.compatible).toBe(true);
    expect(rel.deltas.total).toBe(1640);
    expect(rel.deltas.classic).toBe(1740);
    expect(rel.deltas.complement).toBe(-100);
    expect(rel.editorialFromTotal).toMatch(/renforcement classique/);
    expect(rel.editorialFromClassic).toMatch(/familles de séances/);
    expect(rel.editorialFromTotal).not.toBe(rel.editorialFromClassic);
    expect(rel.directionWord).toBe('hausse');

    const linked = applyP7DiscoveryRelations([
      {
        id: 't1',
        kind: 'disc_composed_volume_decomp',
        body: 'volume total',
        metrics: {
          prevReps: 4455,
          curReps: 6095,
          window: { start: '2026-10-01', end: '2026-10-30' }
        }
      },
      {
        id: 'c1',
        kind: 'disc_program_family_volume_decomposition',
        body: 'volume classique',
        metrics: {
          populationId: 'classic_session_catalog',
          decomposition: {
            previous: { volume: 3855 },
            recent: { volume: 5595 },
            window: { start: '2026-10-01', end: '2026-10-30' }
          },
          window: { start: '2026-10-01', end: '2026-10-30' }
        }
      }
    ]);
    expect(linked.relations.length).toBeGreaterThanOrEqual(1);
    expect(linked.discoveries[0].metrics.discoveryRelations?.[0]?.type).toBe(
      'complementary_populations'
    );
  });

  // H — implication redondante
  it('H — implication qui répète le constat est rejetée', () => {
    const v = assessP7ImplicationAddedValue(
      'La hausse vient surtout de journées actives supplémentaires.',
      'La hausse de volume enregistré vient surtout de journées actives supplémentaires.'
    );
    expect(v.useful).toBe(false);
    expect(v.reason).toBe('redundant_with_observation');
  });

  // I — implication utile
  it('I — implication limite d’interprétation acceptée', () => {
    const v = assessP7ImplicationAddedValue(
      'Plus de volume total avec davantage de journées actives.',
      'Cette hausse ne démontre pas à elle seule une amélioration de capacité par séance.'
    );
    expect(v.useful).toBe(true);
    const checks = runExplanatoryPublicationChecks({
      thesis: 'Plus de volume total, mais moins de reps par journée active',
      body: 'Plus de volume total avec davantage de journées actives.',
      implication: {
        text: 'Cette hausse ne démontre pas à elle seule une amélioration de capacité par séance.'
      },
      reconciliationOk: true,
      relatedCompatible: true
    });
    expect(checks.ok).toBe(true);
  });

  it('buildVolumeFreqImplication n’ouvre plus sur la reformulation du mécanisme', () => {
    const p7 = buildVolumeFreqImplication({
      kind: 'disc_composed_volume_decomp',
      metrics: { freqEffect: 2130, contentEffect: -490, netDelta: 1640, visualKind: 'volume_freq_content' }
    });
    expect(p7.abstained).toBe(false);
    expect(p7.implication.text).toMatch(/ne démontre pas/);
    expect(p7.implication.text.toLowerCase().startsWith('la hausse de volume enregistré vient')).toBe(
      false
    );
  });

  // contributionMath réconciliation (Laspeyres + politique d’affichage)
  it('contributionMath : freqDisplay + contentDisplay === volumeDelta', () => {
    const r = { days: 8, meanContent: 400, volume: 3200 };
    const p = { days: 5, meanContent: 380, volume: 1900 };
    const freqRaw = (r.days - p.days) * p.meanContent;
    const contentRaw = r.days * (r.meanContent - p.meanContent);
    const volumeDelta = r.volume - p.volume;
    const recon = reconcileRoundedPair(freqRaw, contentRaw, volumeDelta);
    expect(recon.reconciles).toBe(true);
    expect(recon.freqDisplay + recon.contentDisplay).toBe(volumeDelta);
  });

  // Export dossier
  it('export P7 : schéma, 8 périodes, mémoire non mutée, exemple structurel', () => {
    const example = exampleP7DossierStructure();
    expect(example.schema).toBe(P7_DOSSIER_SCHEMA);

    const fakeEight = {
      schema: 'momentum.analysisEightPeriodExport.v1',
      capturedAt: '2026-11-28T12:00:00.000Z',
      analysisRunId: 'run-test',
      fingerprint: 'fp-test',
      analyticalMemorySnapshot: { revision: 1, phenomena: {} },
      periods: {
        today: { provenance: 'published_pack', conclusions: { priority: [], reserve: [] } },
        '7d': { provenance: 'computed_not_rendered', conclusions: { priority: [], reserve: [] } },
        '30d': {
          provenance: 'published_pack',
          conclusions: {
            priority: [
              {
                id: 'd1',
                kind: 'disc_composed_volume_decomp',
                title: 'Plus de volume total',
                body: 'Hausse portée par les journées.',
                metrics: {
                  p7: {
                    abstained: false,
                    implication: {
                      code: 'volume_rise_driven_by_more_active_days',
                      text: 'Ne démontre pas une amélioration de capacité par séance.'
                    },
                    sportKnowledgeRefs: [{ id: 'sk.volume_freq_not_capacity', version: '1' }]
                  }
                }
              }
            ],
            reserve: []
          }
        },
        '3m': null,
        '6m': { provenance: 'published_pack', conclusions: { priority: [], reserve: [] } },
        '1y': { provenance: 'published_pack', conclusions: { priority: [], reserve: [] } },
        '2y': { provenance: 'published_pack', conclusions: { priority: [], reserve: [] } },
        all: { provenance: 'published_pack', conclusions: { priority: [], reserve: [] } }
      }
    };

    const dossier = assembleP7EightPeriodDossier({
      eightPeriodExport: fakeEight,
      periodsOrder: ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'],
      download: false
    });
    expect(dossier.schema).toBe(P7_DOSSIER_SCHEMA);
    expect(dossier.periodOrder).toHaveLength(8);
    expect(dossier.periods['30d'].outputs.length).toBe(1);
    expect(dossier.periods['30d'].outputs[0].publication.claimLayers.implication).toBe(true);
    expect(dossier.periods['7d'].note).toMatch(/non rendu/);
    expect(dossier.periods['3m'].unavailableReason).toBeTruthy();
    expect(dossier.memory.exportDidNotMutate).toBe(true);
    expect(dossier.intentionallyExcluded).toContain('raw_garmin');
    expect(dossier.summary.totalP7Outputs).toBeGreaterThanOrEqual(1);
    expect(['PARTIAL', 'READY_FOR_CLOSURE_REVIEW', 'INCOMPLETE']).toContain(dossier.passGate.status);
    expect(dossier.passGate.guarantees.outputsAvailable).toBe(true);

    const empty = assembleP7EightPeriodDossier({
      eightPeriodExport: { periods: {} },
      periodsOrder: ['today'],
      download: false
    });
    expect(empty.passGate.status).toBe('INCOMPLETE');
  });

  it('buildP7PeriodSlice distingue abstention et non calculé', () => {
    const slice = buildP7PeriodSlice({
      period: '30d',
      periodDossier: {
        provenance: 'published_pack',
        conclusions: {
          priority: [
            {
              kind: 'disc_p7_adaptive_regularity',
              title: 'Régularité',
              body: 'Creux cohérent',
              metrics: {
                p7: { abstained: true, abstainReason: 'insufficient_history', implication: null }
              }
            }
          ]
        }
      }
    });
    expect(slice.outputs[0].publication.outcome).toBe('abstained');
    expect(slice.publicationCounts.abstained).toBe(1);
  });
});
