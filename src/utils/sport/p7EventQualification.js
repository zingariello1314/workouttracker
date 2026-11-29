/**
 * P7 — Qualification d’événements calendaires avant interprétation comportementale.
 * Une journée sans enregistrement ≠ séance manquée sans preuve de plan.
 * Réutilise les contrats PLAN_PROVENANCE / DAY_STATUS / SESSION_STATUS.
 */

import {
  PLAN_PROVENANCE,
  DAY_STATUS,
  SESSION_STATUS
} from './plannedVsPerformedAssessment';

/** @typedef {keyof typeof EVENT_QUALIFICATION} EventQualification */

export const EVENT_QUALIFICATION = Object.freeze({
  PLANNED_REALIZED: 'planned_realized',
  PARTIALLY_REALIZED: 'partially_realized',
  POSTPONED_REALIZED: 'postponed_realized',
  POSTPONED_PENDING: 'postponed_pending',
  CONFIRMED_MISSED: 'confirmed_missed',
  ABSENCE_JUSTIFIED: 'absence_justified',
  PROGRAMMED_REST: 'programmed_rest',
  VOLUNTARY_REST: 'voluntary_rest',
  OFF_PROGRAM_SESSION: 'off_program_session',
  NO_RECORD: 'no_record',
  OPEN_DAY: 'open_day',
  UNKNOWN_COVERAGE: 'unknown_coverage',
  PLAN_NOT_RECONSTRUCTIBLE: 'plan_not_reconstructible'
});

/**
 * @param {object} input
 * @param {string} [input.date]
 * @param {string} [input.planProvenance] — PLAN_PROVENANCE.*
 * @param {boolean|null} [input.planned] — séance prévue ce jour (si connu)
 * @param {boolean} [input.recorded] — activité enregistrée
 * @param {boolean} [input.postponed]
 * @param {boolean} [input.postponedRealized]
 * @param {boolean} [input.partial]
 * @param {string|null} [input.justification] — maladie, douleur, motivation…
 * @param {boolean} [input.openDay]
 * @param {boolean} [input.restProgrammed]
 * @param {boolean} [input.voluntaryRestDocumented]
 * @param {string} [input.dayStatus]
 * @param {string} [input.sessionStatus]
 * @param {string} [input.programVersionId]
 */
export function qualifyCalendarEvent(input = {}) {
  const provenance = input.planProvenance || PLAN_PROVENANCE.UNKNOWN;
  const openDay =
    Boolean(input.openDay) ||
    input.dayStatus === DAY_STATUS.OPEN ||
    input.sessionStatus === SESSION_STATUS.IN_PROGRESS;

  const base = {
    date: input.date || null,
    planProvenance: provenance,
    programVersionId: input.programVersionId || null,
    justification: input.justification || null,
    sources: {
      planned: input.planned ?? null,
      recorded: Boolean(input.recorded),
      postponed: Boolean(input.postponed),
      partial: Boolean(input.partial)
    },
    proofLevel: 'unknown',
    mayInterpretAsMissedBehavior: false,
    mayAnalyzeFrequencyOnly: true
  };

  if (openDay) {
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.OPEN_DAY,
      proofLevel: 'provisional',
      mayInterpretAsMissedBehavior: false,
      note: 'Journée en cours : ne pas conclure prématurément.'
    };
  }

  if (
    provenance === PLAN_PROVENANCE.UNKNOWN ||
    provenance === PLAN_PROVENANCE.CURRENT_ONLY
  ) {
    if (input.recorded) {
      return {
        ...base,
        qualification: EVENT_QUALIFICATION.OFF_PROGRAM_SESSION,
        proofLevel: 'recorded_only',
        mayInterpretAsMissedBehavior: false,
        note:
          provenance === PLAN_PROVENANCE.CURRENT_ONLY
            ? 'Programme actuel non appliqué rétroactivement ; séance enregistrée hors plan historique fiable.'
            : 'Plan non reconstructible ; séance enregistrée sans comparaison prévu/réalisé.'
      };
    }
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.PLAN_NOT_RECONSTRUCTIBLE,
      proofLevel: 'insufficient',
      mayInterpretAsMissedBehavior: false,
      mayAnalyzeFrequencyOnly: true,
      note:
        'Sans plan historique fiable, absence d’enregistrement ≠ séance manquée confirmée. Analyse éventuelle limitée à la fréquence enregistrée.'
    };
  }

  if (input.restProgrammed) {
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.PROGRAMMED_REST,
      proofLevel: 'plan',
      mayInterpretAsMissedBehavior: false,
      note: 'Repos programmé : aucune absence sportive.'
    };
  }

  if (input.voluntaryRestDocumented && !input.recorded) {
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.VOLUNTARY_REST,
      proofLevel: 'documented',
      mayInterpretAsMissedBehavior: false,
      note: 'Repos volontaire documenté : contextualise l’absence d’entraînement.'
    };
  }

  if (input.postponed && input.postponedRealized) {
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.POSTPONED_REALIZED,
      proofLevel: 'plan+record',
      mayInterpretAsMissedBehavior: false,
      note: 'Report réalisé : problème de calendrier, pas d’absence sportive nette.'
    };
  }

  if (input.postponed && !input.postponedRealized) {
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.POSTPONED_PENDING,
      proofLevel: 'provisional',
      mayInterpretAsMissedBehavior: false,
      note: 'Report encore en attente : ne pas compter comme absence confirmée.'
    };
  }

  if (input.planned === true && input.recorded && input.partial) {
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.PARTIALLY_REALIZED,
      proofLevel: 'plan+record',
      mayInterpretAsMissedBehavior: false,
      note: 'Réalisation partielle ≠ séance totalement manquée.'
    };
  }

  if (input.planned === true && input.recorded) {
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.PLANNED_REALIZED,
      proofLevel: 'plan+record',
      mayInterpretAsMissedBehavior: false,
      note: 'Séance prévue et réalisée.'
    };
  }

  if (input.planned === true && !input.recorded) {
    if (input.justification) {
      return {
        ...base,
        qualification: EVENT_QUALIFICATION.ABSENCE_JUSTIFIED,
        proofLevel: 'plan+justification',
        mayInterpretAsMissedBehavior: true,
        behavioralStance: 'contextualized_interruption',
        note:
          'Absence confirmée avec motif renseigné : conséquence quantitative possible, pas jugement de discipline.'
      };
    }
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.CONFIRMED_MISSED,
      proofLevel: 'plan_closed_no_record',
      mayInterpretAsMissedBehavior: true,
      behavioralStance: 'unexplained_interruption',
      note:
        'Absence confirmée (plan fiable, journée clôturée, aucun enregistrement). Motif inconnu ≠ manque de motivation.'
    };
  }

  if (input.planned === false && input.recorded) {
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.OFF_PROGRAM_SESSION,
      proofLevel: 'record',
      mayInterpretAsMissedBehavior: false,
      note: 'Séance hors programme enregistrée.'
    };
  }

  if (!input.recorded && input.planned == null) {
    return {
      ...base,
      qualification: EVENT_QUALIFICATION.NO_RECORD,
      proofLevel: 'insufficient',
      mayInterpretAsMissedBehavior: false,
      note: 'Journée sans enregistrement et sans preuve de séance prévue.'
    };
  }

  return {
    ...base,
    qualification: EVENT_QUALIFICATION.UNKNOWN_COVERAGE,
    proofLevel: 'insufficient',
    mayInterpretAsMissedBehavior: false,
    note: 'Couverture insuffisante pour qualifier l’événement.'
  };
}

/**
 * Une interprétation comportementale d’« absence » n’est autorisée que si mayInterpretAsMissedBehavior.
 */
export function canInterpretMissedBehavior(qualifiedEvents = []) {
  return (qualifiedEvents || []).some((e) => e?.mayInterpretAsMissedBehavior === true);
}

/**
 * Compte les absences confirmées (justifiées ou non) dans une séquence.
 */
export function countConfirmedMisses(qualifiedEvents = []) {
  return (qualifiedEvents || []).filter((e) =>
    [
      EVENT_QUALIFICATION.CONFIRMED_MISSED,
      EVENT_QUALIFICATION.ABSENCE_JUSTIFIED
    ].includes(e?.qualification)
  ).length;
}

export function summarizeQualificationSet(qualifiedEvents = []) {
  const by = {};
  (qualifiedEvents || []).forEach((e) => {
    const k = e?.qualification || 'unknown';
    by[k] = (by[k] || 0) + 1;
  });
  return {
    counts: by,
    mayInterpretMissed: canInterpretMissedBehavior(qualifiedEvents),
    confirmedMisses: countConfirmedMisses(qualifiedEvents),
    hasJustified: Boolean(by[EVENT_QUALIFICATION.ABSENCE_JUSTIFIED]),
    hasPostponedRealized: Boolean(by[EVENT_QUALIFICATION.POSTPONED_REALIZED]),
    hasUnknownCoverage: Boolean(
      by[EVENT_QUALIFICATION.NO_RECORD] ||
        by[EVENT_QUALIFICATION.UNKNOWN_COVERAGE] ||
        by[EVENT_QUALIFICATION.PLAN_NOT_RECONSTRUCTIBLE]
    )
  };
}
