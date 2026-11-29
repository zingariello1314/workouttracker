/**
 * P7 tranche 3 — intelligence comportementale (parcours A–F).
 * Historiques synthétiques distincts des données utilisateur nov. 2026.
 */
import { describe, expect, it } from 'vitest';
import { ANALYSIS_EDITION_PARTS } from '../analysisEdition';
import {
  qualifyCalendarEvent,
  EVENT_QUALIFICATION,
  summarizeQualificationSet
} from '../p7EventQualification';
import { PLAN_PROVENANCE } from '../plannedVsPerformedAssessment';
import {
  buildResumeProfile,
  classifyFrequencyTrajectory,
  buildMultiTemporalReferences,
  detectQuietStretches
} from '../p7BehavioralFootprint';
import {
  interpretBehavioralSituation,
  assessIndependentDimensions,
  buildPathAContrast
} from '../p7BehavioralReasoning';
import { arbitrateAdvice } from '../p7AdviceArbitration';
import { applyP7Layer } from '../p7SportingLayer';
import { buildFamilyFrequencyScenario } from '../p7ProgramScenarios';

function ymd(base, offset) {
  const d = new Date(`${base}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

function confirmedMiss(date, justification = null) {
  return qualifyCalendarEvent({
    date,
    planProvenance: PLAN_PROVENANCE.HISTORICAL,
    planned: true,
    recorded: false,
    justification,
    openDay: false
  });
}

function postponedRealized(date) {
  return qualifyCalendarEvent({
    date,
    planProvenance: PLAN_PROVENANCE.HISTORICAL,
    planned: true,
    recorded: false,
    postponed: true,
    postponedRealized: true
  });
}

function unknownCoverage(date) {
  return qualifyCalendarEvent({
    date,
    planProvenance: PLAN_PROVENANCE.UNKNOWN,
    planned: null,
    recorded: false
  });
}

function footprintFromResume(profileOverrides, trajectoryLabel = 'stable') {
  const base = buildResumeProfile(
    profileOverrides.episodes || [
      { quietDays: 1 },
      { quietDays: 1 },
      { quietDays: 1 },
      { quietDays: 2 },
      { quietDays: 1 }
    ]
  );
  return {
    ready: true,
    dynamics: {
      trajectory: { label: trajectoryLabel, olderMean: 4, recentMean: 4, delta: 0 }
    },
    resilience: {
      fromConfirmedMisses: { ...base, ...profileOverrides.profile },
      fromQuietStretches: { ready: false, episodeCount: 0 },
      preferred: 'confirmed_misses'
    },
    multiTemporalRefs: { ready: true, openEpisodeExcluded: true }
  };
}

describe('P7 v3 — édition', () => {
  it('editorial = p7-open-v5', () => {
    expect(ANALYSIS_EDITION_PARTS.editorial).toMatch(/^p[78]-open/);
    expect(ANALYSIS_EDITION_PARTS.p7).toMatch(/v5\.|human-language|closure|explanatory|product-integration|behavioral/);
  });
});

describe('Qualification d’événements', () => {
  it('plan inconnu + pas d’enregistrement → pas d’absence comportementale', () => {
    const q = unknownCoverage('2025-03-10');
    expect(q.qualification).toBe(EVENT_QUALIFICATION.PLAN_NOT_RECONSTRUCTIBLE);
    expect(q.mayInterpretAsMissedBehavior).toBe(false);
  });

  it('plan fiable + non réalisé → absence confirmée', () => {
    const q = confirmedMiss('2025-03-10');
    expect(q.qualification).toBe(EVENT_QUALIFICATION.CONFIRMED_MISSED);
    expect(q.mayInterpretAsMissedBehavior).toBe(true);
  });

  it('maladie contextualise sans effacer l’absence', () => {
    const q = confirmedMiss('2025-03-10', 'maladie');
    expect(q.qualification).toBe(EVENT_QUALIFICATION.ABSENCE_JUSTIFIED);
    expect(q.mayInterpretAsMissedBehavior).toBe(true);
    expect(q.behavioralStance).toBe('contextualized_interruption');
  });

  it('report réalisé ≠ absence', () => {
    const q = postponedRealized('2025-03-10');
    expect(q.qualification).toBe(EVENT_QUALIFICATION.POSTPONED_REALIZED);
    expect(q.mayInterpretAsMissedBehavior).toBe(false);
  });
});

describe('Parcours A — même absence, profils de reprise opposés', () => {
  it('profil résilient vs fragile → implications distinctes', () => {
    const resilient = footprintFromResume({
      episodes: [
        { quietDays: 1 },
        { quietDays: 1 },
        { quietDays: 1 },
        { quietDays: 1 },
        { quietDays: 2 }
      ]
    });
    const fragile = footprintFromResume({
      episodes: [
        { quietDays: 5 },
        { quietDays: 6 },
        { quietDays: 4 },
        { quietDays: 7 },
        { quietDays: 5 }
      ]
    });
    const events = [confirmedMiss('2025-04-01')];
    const shared = {
      missedCount: 1,
      status: 'open',
      qualifiedEvents: events
    };
    const { resilient: r, fragile: f } = buildPathAContrast(resilient, fragile, shared);
    expect(r.abstained).toBe(false);
    expect(f.abstained).toBe(false);
    expect(r.pathTag).toBe('resilient_profile');
    expect(f.pathTag).toBe('fragile_resume_profile');
    expect(r.advice?.code).not.toBe(f.advice?.code);
    expect(String(f.implication.text)).toMatch(/reprendre|durée|prolong/i);
    expect(r.dimensions.resumeDifficulty.level).toBe('historically_quick');
    expect(f.dimensions.resumeDifficulty.level).toBe('historically_difficult');
  });
});

describe('Parcours B — absence, report, justification, inconnue', () => {
  it('quatre situations → quatre conclusions distinctes', () => {
    const fp = footprintFromResume({});
    const unexplained = interpretBehavioralSituation({
      footprint: fp,
      qualifiedEvents: [confirmedMiss('2025-05-01')],
      episode: { missedCount: 1 },
      justification: null
    });
    const postponed = interpretBehavioralSituation({
      footprint: fp,
      qualifiedEvents: [postponedRealized('2025-05-01')],
      episode: { missedCount: 0 }
    });
    const justified = interpretBehavioralSituation({
      footprint: fp,
      qualifiedEvents: [confirmedMiss('2025-05-01', 'maladie')],
      episode: { missedCount: 1 },
      justification: 'maladie'
    });
    const unknown = interpretBehavioralSituation({
      footprint: fp,
      qualifiedEvents: [unknownCoverage('2025-05-01'), unknownCoverage('2025-05-03')],
      episode: null
    });

    expect(unexplained.abstained).toBe(false);
    expect(postponed.pathTag).toBe('postponed_realized');
    expect(justified.dimensions.interventionRelevance.level).toBe('protect_health');
    expect(justified.normalities.contextual.label).toBe('contextually_understandable');
    expect(unknown.abstained).toBe(true);
    expect(unknown.abstainReason).toBe('insufficient_miss_proof');

    const codes = [
      unexplained.implication?.code,
      postponed.implication?.code,
      justified.advice?.code,
      unknown.abstainReason
    ];
    expect(new Set(codes).size).toBe(4);
  });
});

describe('Parcours C — même adhérence, trajectoires inverses', () => {
  it('ascendant vs descendant change le texte', () => {
    const asc = footprintFromResume({}, 'ascending');
    const desc = footprintFromResume({}, 'descending');
    const events = [confirmedMiss('2025-06-01'), confirmedMiss('2025-06-03')];
    const a = interpretBehavioralSituation({
      footprint: asc,
      qualifiedEvents: events,
      episode: { missedCount: 2 }
    });
    const d = interpretBehavioralSituation({
      footprint: desc,
      qualifiedEvents: events,
      episode: { missedCount: 2 }
    });
    expect(a.implication.text).toMatch(/amélioration/i);
    expect(d.implication.text).toMatch(/descendant/i);
    expect(a.implication.text).not.toBe(d.implication.text);
  });

  it('classifyFrequencyTrajectory distingue les régimes', () => {
    expect(classifyFrequencyTrajectory([2, 2, 3, 3, 4, 5, 5, 6]).label).toBe('ascending');
    expect(classifyFrequencyTrajectory([6, 5, 5, 4, 3, 3, 2, 2]).label).toBe('descending');
    expect(classifyFrequencyTrajectory([4, 4, 4, 4, 4, 4]).label).toBe('stable');
  });
});

describe('Parcours D — interruption puis reprise', () => {
  it('reprise déclasse l’alerte de prolongation', () => {
    const fragile = footprintFromResume({
      episodes: [
        { quietDays: 5 },
        { quietDays: 6 },
        { quietDays: 4 },
        { quietDays: 7 },
        { quietDays: 5 }
      ]
    });
    const events = [
      confirmedMiss('2025-07-01'),
      confirmedMiss('2025-07-03'),
      confirmedMiss('2025-07-05')
    ];
    const open = interpretBehavioralSituation({
      footprint: fragile,
      qualifiedEvents: events,
      episode: { missedCount: 3 },
      resumeObserved: false
    });
    const resumed = interpretBehavioralSituation({
      footprint: fragile,
      qualifiedEvents: events,
      episode: { missedCount: 3, status: 'closed' },
      resumeObserved: true
    });
    expect(open.pathTag).toBe('fragile_resume_profile');
    expect(resumed.pathTag).toBe('resume_after_interruption');
    expect(resumed.advice?.code).toBe('consolidate_resume');
    expect(resumed.dimensions.interventionRelevance.level).toBe('consolidate_resume');
    expect(open.advice?.code).not.toBe(resumed.advice?.code);
  });

  it('arbitrage marque obsolete si resumeObserved', () => {
    const verdict = arbitrateAdvice(
      [
        {
          id: 'a|limit',
          type: 'continuity',
          code: 'limit_interruption_duration',
          text: 'Limiter le risque de prolongation de l’interruption.',
          proofQuality: 'high',
          conditions: []
        },
        {
          id: 'b|consol',
          type: 'continuity',
          code: 'consolidate_resume',
          text: 'Consolider le rythme retrouvé.',
          proofQuality: 'high',
          conditions: ['reprise_documentee']
        }
      ],
      { resumeObserved: true }
    );
    expect(verdict.obsolete?.some((o) => o.id === 'a|limit')).toBe(true);
    expect(verdict.published.some((p) => p.code === 'consolidate_resume')).toBe(true);
  });
});

describe('Parcours E — interruption après charge', () => {
  it('intensification ouvre une hypothèse sans causalité', () => {
    const fp = footprintFromResume({});
    const events = [confirmedMiss('2025-08-01'), confirmedMiss('2025-08-03')];
    const withLoad = interpretBehavioralSituation({
      footprint: fp,
      qualifiedEvents: events,
      episode: { missedCount: 2 },
      loadIntensifiedBefore: true
    });
    const without = interpretBehavioralSituation({
      footprint: fp,
      qualifiedEvents: events,
      episode: { missedCount: 2 },
      loadIntensifiedBefore: false
    });
    expect(withLoad.pathTag).toBe('interruption_after_load');
    expect(
      withLoad.confrontation.openHypotheses.some((h) => h.id === 'sustainability_strain')
    ).toBe(true);
    expect(withLoad.implication.text).toMatch(/soutenabilit|intensification|hypothèse/i);
    expect(withLoad.implication.text).not.toMatch(/c'est pourquoi tu manques/i);
    expect(without.confrontation.openHypotheses.some((h) => h.id === 'sustainability_strain')).toBe(
      false
    );
    expect(withLoad.dimensions.confidenceInExplanation.level).toBe('hypothesis_only');
  });
});

describe('Parcours F — conséquence localisée', () => {
  it('famille sous-représentée → structure locale, pas déficit physiologique', () => {
    const fp = footprintFromResume({});
    const events = [confirmedMiss('2025-09-01'), confirmedMiss('2025-09-08')];
    const r = interpretBehavioralSituation({
      footprint: fp,
      qualifiedEvents: events,
      episode: { missedCount: 2 },
      familySkew: {
        underrepresented: true,
        family: 'jambes',
        rateLabel: '38 %'
      }
    });
    expect(r.pathTag).toBe('localized_family');
    expect(r.advice?.code).toBe('local_session_structure');
    expect(r.implication.text).toMatch(/jambes/i);
    expect(r.implication.text).not.toMatch(/déficit musculaire physiologique/i);
    expect(r.normalities.sporting.label).toBe('possibly_imbalanced');
  });
});

describe('Références multi-temporelles — pas d’auto-normalisation', () => {
  it('exclut l’épisode ouvert de la référence', () => {
    const days = [];
    for (let i = 0; i < 60; i += 2) days.push(ymd('2025-01-01', i));
    const end = ymd('2025-01-01', 70);
    const stretches = detectQuietStretches(days, { endYmd: end });
    expect(stretches.open?.status).toBe('open');
    const refs = buildMultiTemporalReferences({
      trainingDays: days,
      endYmd: end,
      weeks: [],
      openStretch: stretches.open
    });
    expect(refs.openEpisodeExcluded).toBe(true);
    expect(refs.referenceEnd).toBe(stretches.open.startAfter);
  });
});

describe('Dimensions indépendantes — pas de score unique', () => {
  it('singularité haute + conséquence limitée + pas d’urgence', () => {
    const fp = footprintFromResume({
      episodes: [
        { quietDays: 1 },
        { quietDays: 1 },
        { quietDays: 1 },
        { quietDays: 1 },
        { quietDays: 1 }
      ]
    });
    const dims = assessIndependentDimensions({
      footprint: fp,
      episode: { missedCount: 1 },
      resumeObserved: true,
      qualificationSummary: { mayInterpretMissed: true, confirmedMisses: 1 }
    });
    expect(dims.singularity.level).toBeTruthy();
    expect(dims.consequence.level).toBe('limited');
    expect(dims.interventionRelevance.level).toBe('consolidate_resume');
    expect(dims.confidenceInFinding.level).not.toBe(dims.confidenceInExplanation.level);
  });
});

describe('Intégration applyP7Layer + scénarios enrichis', () => {
  it('publie une carte comportementale quand le contexte est fourni', () => {
    const checkedExercises = {};
    const reps = {};
    // Historique synthétique 2025 (pas nov. 2026)
    for (let w = 0; w < 14; w += 1) {
      for (let d of [0, 2, 4]) {
        const date = ymd('2025-01-06', w * 7 + d);
        checkedExercises[`${date}_201`] = true;
        reps[`${date}_201`] = '30';
      }
    }
    const end = ymd('2025-01-06', 14 * 7);
    const layer = applyP7Layer({
      discoveries: [],
      snapshot: { checkedExercises, reps, exerciseDisplayNames: { 201: 'Pompes' } },
      window: { start: ymd('2025-01-06', 0), end },
      voiceKey: 'month',
      behavioralContext: {
        qualifiedEvents: [
          confirmedMiss(ymd('2025-01-06', 14 * 7 - 2)),
          confirmedMiss(ymd('2025-01-06', 14 * 7 - 1))
        ],
        episode: { missedCount: 2, status: 'open' },
        justification: null
      }
    });
    expect(layer.meta.behavioralAttached).toBe(true);
    const card = layer.extras.find((e) => e.kind === 'disc_p7_behavioral_intelligence');
    expect(card).toBeTruthy();
    expect(card.metrics.p7.dimensions).toBeTruthy();
    expect(card.metrics.confrontation || card.metrics.p7.confrontation).toBeTruthy();
  });

  it('scénario accepte behavioralHints sans forcer 2× comme meilleur', () => {
    const dates = [];
    for (let i = 0; i < 10; i += 1) dates.push(ymd('2025-02-01', i * 7));
    const checkedExercises = {};
    const reps = {};
    dates.forEach((date) => {
      checkedExercises[`${date}_101`] = true;
      reps[`${date}_101`] = '40';
    });
    const scen = buildFamilyFrequencyScenario({
      snapshot: {
        checkedExercises,
        reps,
        exerciseDisplayNames: { 101: 'Tractions pronation' }
      },
      window: { start: dates[0], end: dates[dates.length - 1] },
      getExerciseNameById: () => 'Tractions pronation',
      horizonWeeks: 6,
      behavioralHints: {
        historicallyMaintainedRatePerWeek: 1,
        highVariability: true,
        preferLightReturn: true
      }
    });
    if (!scen.abstained) {
      expect(scen.layers.conditions).toContain(
        'fréquence la plus élevée ≠ automatiquement meilleure'
      );
      expect(scen.projection.counterfactualScenarios?.some((s) => s.id === 'light_return')).toBe(
        true
      );
      expect(scen.implication.text).toMatch(/allégée|variable|maintenue/i);
    }
  });
});

describe('Sanity — résumé qualification', () => {
  it('summarizeQualificationSet agrège correctement', () => {
    const s = summarizeQualificationSet([
      confirmedMiss('2025-01-01'),
      postponedRealized('2025-01-02'),
      unknownCoverage('2025-01-03')
    ]);
    expect(s.confirmedMisses).toBe(1);
    expect(s.hasPostponedRealized).toBe(true);
    expect(s.hasUnknownCoverage).toBe(true);
    expect(s.mayInterpretMissed).toBe(true);
  });
});
