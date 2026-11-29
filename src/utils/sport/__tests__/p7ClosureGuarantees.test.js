import { describe, it, expect } from 'vitest';
import { ANALYSIS_EDITION_PARTS } from '../analysisEdition';
import {
  buildOutlierImplication,
  resolveOutlierDirection
} from '../p7SportingLayer';
import { buildVisualInsightSpec } from '../analysisVisualInsight';
import { reconcileRoundedPair } from '../p7ExplanatoryPresentation';
import {
  assembleP7EightPeriodDossier,
  buildP7PeriodSlice,
  P7_DOSSIER_SCHEMA
} from '../p7EightPeriodDossier';
import { CLAIM_TYPE } from '../analyticalClaim';

describe('P7 v5.1 — garanties de clôture', () => {
  it('édition p7-open-v5.x (clôture garanties)', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toMatch(/^p[78]-open/);
    expect(ANALYSIS_EDITION_PARTS.p7).toMatch(/v5\./);
  });

  it('Laspeyres brut : freqRaw + contentRaw === volumeDelta avant arrondi', () => {
    const previousDays = 5;
    const recentDays = 8;
    const previousMean = 380;
    const recentMean = 400;
    const previousVolume = previousDays * previousMean;
    const recentVolume = recentDays * recentMean;
    const volumeDelta = recentVolume - previousVolume;
    const freqRaw = (recentDays - previousDays) * previousMean;
    const contentRaw = recentDays * (recentMean - previousMean);
    expect(freqRaw + contentRaw).toBe(volumeDelta);
    const display = reconcileRoundedPair(freqRaw, contentRaw, volumeDelta);
    expect(display.reconciles).toBe(true);
    expect(display.freqDisplay + display.contentDisplay).toBe(volumeDelta);
  });

  it('outlier hausse → pas de texte « recul »', () => {
    const disc = {
      kind: 'disc_comparable',
      title: 'Pompes diamant lentes : une séance atypique, pas encore une tendance',
      body: 'l’écart sur Pompes diamant lentes (≈30,3 → ≈41,3 répétitions par séance) est surtout tiré par une séance hors norme',
      metrics: {
        trajectoryPrimaryStory: 'outlier_driven',
        meanPerSession: 41.3,
        prevMeanPerSession: 30.3
      }
    };
    expect(resolveOutlierDirection(disc)).toBe('up');
    const p7 = buildOutlierImplication(disc);
    expect(p7.abstained).toBe(false);
    expect(p7.outlierDirection).toBe('up');
    expect(p7.implication.text).toMatch(/hausse|progression/i);
    expect(p7.implication.text).not.toMatch(/recul installé/);
    expect(p7.claimType).toBe(CLAIM_TYPE.SPORTING_IMPLICATION);
  });

  it('outlier baisse → texte de recul', () => {
    const p7 = buildOutlierImplication({
      kind: 'disc_emergence',
      title: 'Variante : séance atypique',
      body: 'moyenne récente en baisse',
      metrics: {
        trajectoryPrimaryStory: 'isolated_outlier',
        volumeDirection: 'down',
        netDelta: -40
      }
    });
    expect(p7.outlierDirection).toBe('down');
    expect(p7.implication.text).toMatch(/recul|baisse/i);
  });

  it('carte structurelle satellite : pas d’implication outlier autonome', () => {
    const p7 = buildOutlierImplication({
      kind: 'disc_structural_memory',
      title: 'Hyperextension : 4 séances',
      metrics: { trajectoryPrimaryStory: 'outlier_driven', netDelta: 10 }
    });
    expect(p7.abstained).toBe(true);
    expect(p7.abstainReason).toMatch(/primary_trajectory/);
  });

  it('graphique volume : pas d’unités mixtes sur l’axe contributions', () => {
    const spec = buildVisualInsightSpec({
      kind: 'disc_composed_volume_decomp',
      metrics: {
        visualKind: 'volume_freq_content',
        prevReps: 4455,
        curReps: 6095,
        freqEffect: 2130,
        contentEffect: -490,
        netDelta: 1640,
        strengthDaysBefore: 12,
        strengthDaysAfter: 18
      }
    });
    expect(spec.forbidMixedUnitsOnAxis).toBe(true);
    expect(spec.axisUnit).toBe('reps');
    const axisSeries = (spec.series || []).filter(
      (s) => s.role === 'contribution' || s.role === 'net'
    );
    expect(axisSeries.every((s) => s.unit === 'reps')).toBe(true);
    expect(axisSeries.some((s) => s.unit === 'days')).toBe(false);
    expect(spec.contextComparisons.days.label).toMatch(/12 → 18/);
    expect(spec.contextComparisons.perDay.label).toMatch(/reps\/journée/);
  });

  it('dossier : couche P7 propagée, runId, passGate PARTIAL si couche absente', () => {
    const withLayer = {
      provenance: 'computed_not_rendered',
      domVerified: false,
      window: { start: '2026-10-01', end: '2026-10-30' },
      conclusions: {
        priority: [
          {
            id: 'r1',
            kind: 'disc_p7_adaptive_regularity',
            title: 'Régularité',
            body: 'Creux cohérent',
            metrics: {
              p7: {
                abstained: false,
                implication: { code: 'gap_consistent_with_personal_variability', text: 'Variabilité personnelle.' },
                sportKnowledgeRefs: [{ id: 'sk.adaptive_regularity_tolerance', version: '1' }]
              }
            }
          }
        ],
        reserve: []
      },
      p7: {
        schema: 'momentum.p7PeriodLayer.v1',
        identity: {
          ready: true,
          meanPerWeek: 3.7,
          stdPerWeek: 1.5,
          currentPerWeek: 4.3,
          zScore: 0.4,
          sampleTrainingDays: 40,
          sampleWeeks: 12
        },
        footprint: {
          ready: true,
          structure: { trainingDaysObserved: 40, weeksObserved: 12, meanPerWeek: 3.7, stdPerWeek: 1.5 },
          dynamics: { recentRate: 4.3, historicalMean: 3.7, trajectory: { label: 'stable' } },
          interruptions: { openQuiet: false, openConfirmed: false, closedQuietCount: 2 }
        },
        qualification: {
          status: 'computed',
          studiedDays: 30,
          historicalPlansReliable: 0,
          compareEligiblePlans: 0,
          confirmedAbsences: 0,
          unknownDays: 12,
          reconstructible: false,
          abstainClass: 'plan_historique_absent',
          note: 'Aucun plan historique compare-eligible.'
        },
        objective: { known: false },
        nutrition: { status: 'abstention_justified', abstainReason: 'nutrition_sources_absent' },
        episodeMemory: null,
        arbitration: { abstained: false, published: [], suppressed: [] }
      },
      memorySnapshot: { revision: 1 }
    };

    const slice = buildP7PeriodSlice({
      period: '30d',
      periodDossier: withLayer,
      analysisRunId: 'run-x',
      fingerprint: { digest: 'abc' }
    });
    expect(slice.qualification.status).toBe('computed');
    expect(slice.qualification.compareEligiblePlans).toBe(0);
    expect(slice.identity.ready).toBe(true);
    expect(slice.identity.meanPerWeek).toBe(3.7);
    expect(slice.footprint.ready).toBe(true);
    expect(slice.memory.episodeAbsenceReason).toBe('no_admissible_behavioral_episode');
    expect(slice.analysisRunId).toBe('run-x');
    expect(slice.domVerified).toBe(false);

    const dossier = assembleP7EightPeriodDossier({
      eightPeriodExport: {
        analysisRunId: 'run-x',
        fingerprint: { digest: 'abc' },
        periods: {
          today: withLayer,
          '7d': withLayer,
          '30d': withLayer,
          '3m': withLayer,
          '6m': withLayer,
          '1y': withLayer,
          '2y': withLayer,
          all: withLayer
        }
      },
      periodsOrder: ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'],
      analysisRunId: 'run-x',
      fingerprint: { digest: 'abc' },
      download: false
    });
    expect(dossier.schema).toBe(P7_DOSSIER_SCHEMA);
    expect(dossier.passGate.status).toMatch(/READY_FOR_CLOSURE_REVIEW|PARTIAL/);
    expect(dossier.passGate.guarantees.outputsAvailable).toBe(true);
    expect(dossier.passGate.guarantees.qualificationDocumented).toBe(true);
    expect(dossier.periods['30d'].outputs[0].crossHorizon).toBeTruthy();
    expect(dossier.summary.crossHorizonRepeatedCodes.length).toBeGreaterThan(0);
  });

  it('passGate PARTIAL si couche P7 absente malgré des sorties', () => {
    const bare = {
      provenance: 'published_pack',
      conclusions: {
        priority: [
          {
            kind: 'disc_comparable',
            title: 'X',
            body: 'y',
            metrics: {
              p7: {
                implication: { code: 'await_next_observations_before_trend', text: 'Attendre.' },
                sportKnowledgeRefs: [{ id: 'sk.outlier_session_not_trend' }]
              }
            }
          }
        ]
      }
    };
    const dossier = assembleP7EightPeriodDossier({
      eightPeriodExport: {
        analysisRunId: 'r',
        fingerprint: { digest: 'd' },
        periods: Object.fromEntries(
          ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'].map((p) => [p, bare])
        )
      },
      periodsOrder: ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'],
      analysisRunId: 'r',
      fingerprint: { digest: 'd' },
      download: false
    });
    expect(dossier.summary.totalP7Outputs).toBeGreaterThan(0);
    expect(dossier.passGate.status).toBe('PARTIAL');
    expect(dossier.passGate.failed).toContain('qualificationDocumented');
  });

  it('absence légitime de plan historique documentée (pas null silencieux)', () => {
    const slice = buildP7PeriodSlice({
      period: '7d',
      periodDossier: {
        provenance: 'computed_not_rendered',
        conclusions: { priority: [], reserve: [] },
        p7: {
          qualification: {
            status: 'abstention_justified',
            abstainClass: 'plan_historique_absent',
            abstainReason: 'plan_historique_absent',
            note: 'Aucun plan historique compare-eligible.'
          },
          identity: { ready: false, reason: 'insufficient_history', status: 'not_ready' },
          footprint: { ready: false, reason: 'insufficient_history', status: 'not_ready' }
        }
      }
    });
    expect(slice.qualification.status).toBe('abstention_justified');
    expect(slice.qualification.note).toMatch(/plan historique|Absence de couverture/i);
    expect(slice.qualification.studiedDays).toBeNull();
  });
});
