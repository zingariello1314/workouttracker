/**
 * MAFE AF3.1 — personnalisation bornée branchée sur les hooks AF2.
 * AF2 reste utilisable sans mémoire (hooks no-op).
 */

import {
  ADAPTIVE_STATES,
  AF3_STATE_POLICY,
  PREFERENCE_KINDS,
  effectiveAdaptiveState,
  rebuildProjections,
  sessionFeedbackMemoryFromStored
} from './sessionFeedbackMemory.js';
import { DECISION_REASONS as R } from './sessionFeedbackSelectionConfig.js';

export const AF3_RELEVANCE_BOUNDS = Object.freeze({
  MAX_BOOST: 12,
  MAX_PENALTY: 28
});

function daysBetween(isoA, isoB) {
  if (!isoA || !isoB) return null;
  const a = Date.parse(isoA);
  const b = Date.parse(isoB);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.abs(b - a) / (86400 * 1000);
}

/**
 * Clé de contexte minimale — uniquement à partir de données présentes.
 * Ne pas inférer matériel / nouvel exercice sans signal explicite.
 */
export function buildFeedbackContextKey(ctx = {}) {
  const answers = ctx.answers || {};
  const sport = ctx.sport || ctx.sportContext || {};
  const val = (id) => {
    const c = answers[id];
    if (!c || c.state !== 'answered') return undefined;
    return c.value;
  };

  if (val('equipment_changed') === 'yes') return 'equipment_changed';
  if (sport?.hasNewExercise === true) return 'new_exercise';
  if (typeof sport?.knownExercise === 'boolean' && sport.knownExercise === false) {
    return 'new_exercise';
  }

  const exec = val('execution_quality');
  if (typeof exec === 'number' && exec <= 4) return 'tech_need';

  const effort = val('effort');
  if (typeof effort === 'number' && effort >= 8) return 'effort_need';

  if (typeof sport?.sessionKind === 'string' && sport.sessionKind) {
    return `session:${sport.sessionKind}`;
  }
  return 'habitual';
}

/**
 * Signal simple d’écart individuel (préparé) — non bloquant si preuves insuffisantes.
 */
export function computeProfileRelativeSignal(questionId, answers = {}, projection = null) {
  const cell = answers[questionId] || answers.effort || null;
  const value = cell?.state === 'answered' ? cell.value : null;
  if (typeof value !== 'number' || !projection?.valueCounts) {
    return {
      implemented: false,
      reason: 'insufficient_baseline',
      absolute: value,
      habitual: null,
      delta: null,
      observations: 0,
      confidence: 'none'
    };
  }
  const counts = projection.valueCounts;
  let sum = 0;
  let n = 0;
  for (const [k, c] of Object.entries(counts)) {
    const num = Number(k);
    if (!Number.isFinite(num)) continue;
    sum += num * c;
    n += c;
  }
  if (n < AF3_STATE_POLICY.MIN_OBS_FOR_CONFIDENCE) {
    return {
      implemented: false,
      reason: 'insufficient_observations',
      absolute: value,
      habitual: n > 0 ? sum / n : null,
      delta: null,
      observations: n,
      confidence: 'low'
    };
  }
  const habitual = sum / n;
  const delta = value - habitual;
  return {
    implemented: true,
    reason: 'baseline_available',
    absolute: value,
    habitual,
    delta,
    variability: null,
    observations: n,
    confidence: n >= 8 ? 'moderate' : 'low',
    unusual: Math.abs(delta) >= 2
  };
}

/**
 * Construit les hooks AF3 à partir de la mémoire.
 * @param {object} memory
 * @param {{ referenceDate?: string, now?: string, decisionAt?: string, asOf?: string }} [opts]
 */
export function buildAf3HooksFromMemory(memory, opts = {}) {
  const mem = sessionFeedbackMemoryFromStored(memory);
  const now = opts.now || new Date().toISOString();
  /**
   * `asOf` = relecture historique uniquement.
   * La séance live utilise les projections courantes (events déjà append).
   */
  const asOf = opts.asOf || null;
  const decisionClock = asOf || opts.decisionAt || now;
  const refDay = opts.referenceDate || String(decisionClock).slice(0, 10);

  const projections = asOf
    ? rebuildProjections(mem.events, mem.preferences, { asOf })
    : mem.projections;

  return {
    /**
     * @returns {'allow'|'soft_reduce'|'hard_block'|'dormant_block'}
     */
    resolvePreference(questionId, ctx = {}) {
      const pref = mem.preferences?.[questionId];
      if (pref?.kind === PREFERENCE_KINDS.AUTO_ENABLE) {
        return 'allow';
      }
      if (pref?.kind === PREFERENCE_KINDS.AUTO_DISABLE && pref.enabled !== false) {
        return 'hard_block';
      }

      const proj = projections?.[questionId];
      if (!proj) return 'allow';

      const contextKey = ctx.memoryContextKey || buildFeedbackContextKey(ctx);
      const state = effectiveAdaptiveState(proj, contextKey);

      if (state === ADAPTIVE_STATES.DORMANT) {
        const reactivation = evaluateReactivation(
          questionId,
          { ...proj, preference: pref },
          { ...ctx, memoryContextKey: contextKey },
          { now: decisionClock, refDay }
        );
        if (reactivation.reactivate) {
          return 'allow';
        }
        // Sommeil = pas de publication ordinaire (pas seulement une pénalité).
        return 'dormant_block';
      }

      if (state === ADAPTIVE_STATES.SPACED) {
        return 'soft_reduce';
      }

      return 'allow';
    },

    relevanceAdjust(questionId, ctx = {}) {
      const proj = projections?.[questionId];
      if (!proj) return 0;
      let delta = 0;
      const pol = AF3_STATE_POLICY;
      const contextKey = ctx.memoryContextKey || buildFeedbackContextKey(ctx);
      const state = effectiveAdaptiveState(proj, contextKey);

      if (proj.votesUseful > proj.votesUseless) delta += 4;
      if (proj.votesUseless > 0) delta -= 6 * Math.min(proj.votesUseless, 3);
      if (proj.votesRepetitive > 0) delta -= 8 * Math.min(proj.votesRepetitive, 2);

      if (state === ADAPTIVE_STATES.SPACED) {
        const d = daysBetween(proj.lastExposureAt, decisionClock);
        if (d != null && d < pol.SPACING_DAYS) delta -= 20;
        else delta -= 6;
      }

      if (state === ADAPTIVE_STATES.DORMANT) {
        const reactivation = evaluateReactivation(
          questionId,
          proj,
          { ...ctx, memoryContextKey: contextKey },
          { now: decisionClock, refDay }
        );
        if (reactivation.reactivate) {
          delta += 10;
        } else {
          // Filet : ne devrait plus atteindre la sélection (dormant_block).
          delta -= AF3_RELEVANCE_BOUNDS.MAX_PENALTY;
        }
      }

      if (proj.negativeNone >= pol.NEGATIVE_NONE_FOR_SPACING && proj.informative === 0) {
        delta -= 10;
      }

      if (questionId === 'pain_presence' || String(questionId).startsWith('pain_')) {
        delta = Math.max(delta, -4);
      }

      // Écart individuel simple (si baseline disponible) — borné, non exclusif.
      const profile = computeProfileRelativeSignal(
        questionId === 'effort_demand_reason' ? 'effort' : questionId,
        ctx.answers || {},
        proj
      );
      if (profile.implemented && profile.unusual && profile.delta != null) {
        if (profile.delta <= -2) delta += 4;
        if (Math.abs(profile.delta) < 0.5 && typeof profile.absolute === 'number' && profile.absolute >= 8) {
          delta -= 3;
        }
      }

      const obs = proj.exposures + proj.answers + proj.votesUseful + proj.votesUseless;
      if (obs < pol.MIN_OBS_FOR_CONFIDENCE) {
        delta = Math.round(delta * 0.35);
      }

      return clamp(
        delta,
        -AF3_RELEVANCE_BOUNDS.MAX_PENALTY,
        AF3_RELEVANCE_BOUNDS.MAX_BOOST
      );
    },

    presentationMemory(questionId) {
      return projections?.[questionId] || null;
    },

    /** Métadonnées de décision temporelle (diagnostics). */
    _meta: {
      asOf,
      decisionAt: decisionClock,
      referenceDate: refDay,
      policyVersion: mem.policyVersion
    }
  };
}

/**
 * Réactivation contextuelle — raisons structurées, pas de contournement hard_block.
 */
export function evaluateReactivation(questionId, projection, ctx = {}, opts = {}) {
  const pref = projection?.preference;
  if (pref?.kind === PREFERENCE_KINDS.AUTO_DISABLE && pref.enabled !== false) {
    return {
      reactivate: false,
      reason: 'explicit_preference_blocks',
      signals: []
    };
  }

  const answers = ctx.answers || {};
  const tags = ctx.coverage?.tags;
  const signals = [];
  const contextKey = ctx.memoryContextKey || buildFeedbackContextKey(ctx);

  const exec = answers.execution_quality?.value;
  const energy = answers.energy_before?.value;
  const effort = answers.effort?.value;
  const conc = answers.concentration_quality?.value;

  if (
    (questionId === 'focus_disruptors' || questionId === 'concentration_maintained') &&
    typeof exec === 'number' &&
    exec <= 4 &&
    typeof energy === 'number' &&
    energy >= 7 &&
    (typeof effort !== 'number' || effort <= 6)
  ) {
    signals.push({
      id: 'unusual_low_execution_high_energy',
      note: 'Exécution basse malgré énergie favorable — concentration complémentaire possible'
    });
  }

  if (
    questionId === 'technique_limiter' &&
    typeof exec === 'number' &&
    exec <= 4 &&
    effectiveAdaptiveState(projection, contextKey) === ADAPTIVE_STATES.DORMANT
  ) {
    signals.push({ id: 'new_low_execution', note: 'Nouvelle exécution faible' });
  }

  if (tags?.has?.('execution_localized') && String(questionId).includes('technique')) {
    signals.push({ id: 'localized_exercise_signal', note: 'Signal localisé exercice' });
  }

  // Changement de matériel déclaré explicitement — réactivation possible pour questions matériel.
  if (
    (questionId === 'equipment_changed' || questionId === 'equipment_note') &&
    answers.equipment_changed?.value === 'yes'
  ) {
    signals.push({
      id: 'declared_equipment_change',
      note: 'Changement de matériel déclaré'
    });
  }

  // Nouveau contexte déclaré (séance / exercice) pour questions effort dormantes.
  if (
    questionId === 'effort_demand_reason' &&
    (contextKey === 'new_exercise' || contextKey === 'equipment_changed')
  ) {
    signals.push({
      id: 'new_context_for_effort',
      note: 'Contexte nouveau pertinent pour la demande d’effort'
    });
  }

  void conc;

  const pol = AF3_STATE_POLICY;
  const dormantDays = daysBetween(
    projection?.lastUtilityAt || projection?.lastExposureAt,
    opts.now
  );
  if (dormantDays != null && dormantDays >= pol.DORMANT_DAYS && signals.length === 0) {
    return { reactivate: false, reason: 'dormant_without_new_signal', signals: [] };
  }

  if (signals.length > 0) {
    return {
      reactivate: true,
      reason: 'contextual_signal',
      signals,
      contextKey,
      limits: ['Ne pas conclure de causalité automatique.', 'Ne contourne pas éligibilité/couverture/hard_block.']
    };
  }
  return { reactivate: false, reason: 'no_reactivation_signal', signals: [], contextKey };
}

/**
 * Enrichit le résultat AF2 avec traces de personnalisation (sans second moteur).
 */
export function annotatePersonalization(af2Result, memory, ctx = {}) {
  const mem = sessionFeedbackMemoryFromStored(memory);
  /** asOf uniquement en relecture ; sinon projections courantes. */
  const asOf = ctx.asOf || null;
  const projections = asOf
    ? rebuildProjections(mem.events, mem.preferences, { asOf })
    : mem.projections;
  const contextKey = ctx.memoryContextKey || buildFeedbackContextKey(ctx);
  const decisionClock = asOf || ctx.decisionAt || new Date().toISOString();

  const enrich = (s) => {
    const proj = projections?.[s.id];
    const pref = mem.preferences?.[s.id];
    const state = effectiveAdaptiveState(proj, contextKey);
    const reactivation = proj
      ? evaluateReactivation(s.id, { ...proj, preference: pref }, { ...ctx, memoryContextKey: contextKey }, {
          now: decisionClock
        })
      : null;
    return {
      ...s,
      personalization: {
        adaptiveState: state || ADAPTIVE_STATES.NEW,
        adaptiveStateGlobal: proj?.adaptiveState || ADAPTIVE_STATES.NEW,
        contextKey,
        observations:
          (proj?.exposures || 0) + (proj?.answers || 0) + (proj?.votesUseful || 0),
        preference: pref || null,
        af2Relevance: s.relevance,
        af3Adjustment: null,
        reactivation: reactivation?.reactivate
          ? reactivation
          : state === ADAPTIVE_STATES.DORMANT
            ? reactivation
            : null
      }
    };
  };

  const selected = (af2Result.selected || []).map(enrich);
  const excluded = (af2Result.excluded || af2Result.ineligible || [])
    .filter(
      (t) =>
        t.decision === R.EXPLICITLY_DISABLED ||
        t.decision === R.DORMANT_NO_PUBLICATION
    )
    .map(enrich);

  const excludedByPref = (af2Result.ineligible || [])
    .filter((t) => t.decision === R.EXPLICITLY_DISABLED)
    .map((t) => ({
      id: t.id,
      decision: t.decision,
      details: t.eligibility?.details || t.details || []
    }));

  const excludedDormant = (af2Result.ineligible || [])
    .filter((t) => t.decision === R.DORMANT_NO_PUBLICATION)
    .map((t) => ({
      id: t.id,
      decision: t.decision,
      details: t.eligibility?.details || []
    }));

  return {
    ...af2Result,
    selected,
    excluded,
    personalizationMeta: {
      memoryPresent: (mem.events?.length || 0) > 0 || Object.keys(mem.preferences || {}).length > 0,
      policyVersion: mem.policyVersion,
      contextKey,
      decisionAt: decisionClock,
      asOf,
      explicitlyDisabled: excludedByPref,
      dormantBlocked: excludedDormant
    }
  };
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
