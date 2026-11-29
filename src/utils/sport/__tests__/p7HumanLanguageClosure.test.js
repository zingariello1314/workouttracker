import { describe, it, expect } from 'vitest';
import { ANALYSIS_EDITION_PARTS } from '../analysisEdition';
import {
  relateVolumeTotalAndClassic,
  formatHabitualFrequencyFr,
  editorialFamilyLabel
} from '../p7ExplanatoryPresentation';
import { applyP7DiscoveryRelations } from '../p7DiscoveryRelations';
import { assessAdaptiveRegularity } from '../p7SportingLayer';
import { assembleP7EightPeriodDossier } from '../p7EightPeriodDossier';
import { discoveryFromMonthlyComposition } from '../monthlyProgramComposition';

describe('P7 v5.2 — langage humain et clôture', () => {
  it('édition p7-open-v5.2', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toMatch(/^p[78]-open/);
  });

  it('relation total↔classique : textes orientés et sens tranché', () => {
    const rel = relateVolumeTotalAndClassic({
      totalBefore: 4455,
      totalAfter: 6095,
      classicBefore: 3855,
      classicAfter: 5595
    });
    expect(rel.compatible).toBe(true);
    expect(rel.directionWord).toBe('hausse');
    expect(rel.editorialFromTotal).toMatch(/renforcement classique/);
    expect(rel.editorialFromTotal).toMatch(/hausse/);
    expect(rel.editorialFromTotal).not.toMatch(/hausse \(ou baisse\)/);
    expect(rel.editorialFromTotal).not.toMatch(/Δ/);
    expect(rel.editorialFromClassic).toMatch(/familles de séances/);
    expect(rel.editorialFromClassic).not.toBe(rel.editorialFromTotal);

    const linked = applyP7DiscoveryRelations([
      {
        id: 't1',
        kind: 'disc_composed_volume_decomp',
        body: 'Volume total en hausse.',
        metrics: {
          prevReps: 4455,
          curReps: 6095,
          window: { start: '2026-10-01', end: '2026-10-30' }
        }
      },
      {
        id: 'c1',
        kind: 'disc_program_family_volume_decomposition',
        body: 'Volume classique en hausse.',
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
    const totalNote = linked.discoveries[0].metrics.discoveryRelations[0].editorial;
    const classicNote = linked.discoveries[1].metrics.discoveryRelations[0].editorial;
    expect(totalNote).not.toBe(classicNote);
    expect(totalNote).toMatch(/autre analyse/);
    expect(classicNote).toMatch(/familles de séances/);
  });

  it('fréquence habituelle sans ± en première lecture', () => {
    const fr = formatHabitualFrequencyFr(3.7, 1.5);
    expect(fr).toMatch(/entre/);
    expect(fr).not.toMatch(/±/);
  });

  it('libellé famille lisible sans (+n) opaque', () => {
    const label = editorialFamilyLabel(
      'Street Workout + Endurance / Street Workout + Cardio / Autre'
    );
    expect(label.short).toMatch(/et \d+ autre/);
    expect(label.short).not.toMatch(/\(\+\d+\)/);
  });

  it('cas C sans creux observé : pas de titre affirmatif « creux »', () => {
    const reg = assessAdaptiveRegularity({
      ready: true,
      frequency: {
        meanPerWeek: 3.7,
        stdPerWeek: 1.5,
        currentPerWeek: 4.2,
        zScore: 0.3,
        status: 'inside',
        bandLow: 2.2,
        bandHigh: 5.2
      }
    });
    expect(reg.case).toBe('C');
    expect(reg.observedTrough).toBe(false);
    expect(reg.implication.code).toBe('rhythm_within_personal_variability');
    expect(reg.implication.text).not.toMatch(/Un creux récent/);
    expect(reg.implication.text).not.toMatch(/±/);
  });

  it('cas C avec creux léger : titre/texte de creux justifié', () => {
    const reg = assessAdaptiveRegularity({
      ready: true,
      frequency: {
        meanPerWeek: 3.7,
        stdPerWeek: 1.5,
        currentPerWeek: 2.8,
        zScore: -0.6,
        status: 'inside',
        bandLow: 2.2,
        bandHigh: 5.2
      }
    });
    expect(reg.case).toBe('C');
    expect(reg.observedTrough).toBe(true);
    expect(reg.implication.code).toBe('gap_consistent_with_personal_variability');
    expect(reg.implication.text).toMatch(/un peu plus bas|cohérent/i);
  });

  it('evidence familles : lignes distinctes Principales contributions', () => {
    const disc = discoveryFromMonthlyComposition({
      ok: true,
      direction: 'up',
      conclusion: 'Le volume classique augmente.',
      readingLevels: { levels: { L1_immediate: 'Le volume classique augmente.' } },
      previous: { volume: 100, trainingDays: 2, unattributedVolume: 0 },
      recent: { volume: 200, trainingDays: 4, unattributedVolume: 0 },
      deltaVolume: 100,
      drivers: [
        {
          familyId: 'a',
          familyName: 'Street Workout / Cardio',
          editorialLabel: 'Street Workout et Cardio',
          volumeDelta: 80,
          previousDays: 1,
          recentDays: 2
        },
        {
          familyId: 'b',
          familyName: 'Pectoraux / Triceps',
          editorialLabel: 'Pectoraux et Triceps',
          volumeDelta: -20,
          previousDays: 2,
          recentDays: 1
        }
      ],
      populationId: 'classic_session_catalog',
      populationLabel: 'classique',
      attribution: {},
      window: { start: 'a', end: 'b' }
    });
    expect(disc.evidence).toMatch(/^Principales contributions\n/);
    expect(disc.evidence.split('\n').length).toBeGreaterThanOrEqual(3);
    expect(disc.evidence).toMatch(/−20 reps|−20/);
  });

  it('crossHorizon.periods sont uniques et liés au phénomène', () => {
    const mk = (id, code) => ({
      provenance: 'computed_not_rendered',
      conclusions: {
        priority: [
          {
            id,
            kind: 'disc_comparable',
            title: 'X',
            body: 'y',
            phenomenonId: `phen-${id}`,
            metrics: {
              p7: {
                implication: { code, text: 'Texte.' },
                sportKnowledgeRefs: [{ id: 'sk.outlier_session_not_trend' }]
              }
            }
          }
        ]
      },
      p7: {
        qualification: { status: 'computed', studiedDays: 7 },
        identity: { ready: true, meanPerWeek: 3, stdPerWeek: 1 },
        footprint: { ready: true, structure: { trainingDaysObserved: 10, weeksObserved: 4 } }
      }
    });
    const dossier = assembleP7EightPeriodDossier({
      eightPeriodExport: {
        analysisRunId: 'r',
        fingerprint: { digest: 'd' },
        periods: {
          today: mk('a', 'await_next_observations_before_uptrend'),
          '7d': mk('a', 'await_next_observations_before_uptrend'),
          '30d': mk('a', 'await_next_observations_before_uptrend'),
          '3m': mk('b', 'await_next_observations_before_uptrend'),
          '6m': mk('b', 'await_next_observations_before_uptrend'),
          '1y': mk('b', 'await_next_observations_before_uptrend'),
          '2y': mk('b', 'await_next_observations_before_uptrend'),
          all: mk('b', 'await_next_observations_before_uptrend')
        }
      },
      periodsOrder: ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'],
      analysisRunId: 'r',
      fingerprint: { digest: 'd' },
      download: false
    });
    const ch = dossier.periods['1y'].outputs[0].crossHorizon;
    expect(ch.periods).toEqual([...new Set(ch.periods)]);
    expect(ch.phenomenonKey).toMatch(/phen-b|b/);
    // Même code générique mais phénomènes distincts a vs b
    expect(dossier.periods.today.outputs[0].crossHorizon.periods).not.toContain('1y');
  });
});
