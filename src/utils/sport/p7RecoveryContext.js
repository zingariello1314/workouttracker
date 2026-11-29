/**
 * P7 — recovery_context (spec §11.3).
 * Contextualise les expositions musculaires (intervalles, reprise, changement de rythme).
 * Ne mesure PAS la récupération physiologique ; calendrier ≠ fatigue/récupération complète.
 */

import DateHelper from '../dateHelper';
import {
  extractDateStrFromWorkoutKey,
  extractExerciseIdFromWorkoutKey
} from '../exerciseKeyGenerator';
import { attributeAnatomyForExercise } from './recapMuscleLedgerP32a';
import { getSportingKnowledgeRule, isRuleCurrentlyValid } from './sportingKnowledgeRules';
import { CLAIM_TYPE } from './analyticalClaim';

export const RECOVERY_CONTEXT_KIND = Object.freeze({
  CLOSELY_REEXPOSED: 'closely_reexposed',
  SPACED_HABITUAL: 'spaced_habitual',
  RETURN_AFTER_UNUSUAL_GAP: 'return_after_unusual_gap',
  FREQUENCY_CHANGING: 'frequency_changing',
  INSUFFICIENT_DATA: 'insufficient_data'
});

const GROUP_LABEL = {
  chest: 'pectoraux',
  back: 'dos',
  shoulders: 'épaules',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'avant-bras',
  core: 'tronc',
  quads: 'quadriceps',
  hamstrings: 'ischio-jambiers',
  glutes: 'fessiers',
  calves: 'mollets',
  adductors: 'adducteurs',
  legs: 'jambes',
  neck: 'cou'
};

export function labelMuscleGroup(g) {
  const s = GROUP_LABEL[g] || g;
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : String(g || '');
}

function daysBetween(a, b) {
  if (!a || !b) return null;
  return DateHelper.daysBetween(a, b);
}

function median(nums) {
  const v = (nums || []).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

function mean(nums) {
  const v = (nums || []).filter((n) => Number.isFinite(n));
  if (!v.length) return null;
  return v.reduce((s, n) => s + n, 0) / v.length;
}

/**
 * Collecte les dates d’exposition primaire par groupe musculaire (hors GTG exclusif).
 * Identités = storageId ; homonymes restent séparés dans les lignes sources.
 */
export function collectPrimaryExposureByGroup({
  snapshot = null,
  window = null,
  lookbackDays = 90,
  getExerciseNameById = null
} = {}) {
  const end = window?.end;
  if (!snapshot || !end) {
    return { ok: false, reason: 'no_window', byGroup: {} };
  }
  const start = DateHelper.addDays(end, -(lookbackDays - 1));
  const checked = snapshot.checkedExercises || {};
  const reps = snapshot.reps || {};
  const keys = new Set([...Object.keys(checked), ...Object.keys(reps)]);
  /** @type {Record<string, { dates: Set<string>, lines: object[] }>} */
  const bag = {};

  keys.forEach((key) => {
    const date = extractDateStrFromWorkoutKey(key);
    const id = extractExerciseIdFromWorkoutKey(key);
    if (!date || !id || date < start || date > end) return;
    const n = parseInt(String(reps[key]), 10) || 0;
    const done = checked[key] === true || n > 0;
    if (!done) return;
    // Complementary / GTG-only keys : on garde classic storage ids numériques ou hash stables
    if (String(id).startsWith('complementary_') || String(id).startsWith('gtg_')) return;

    const name =
      (typeof getExerciseNameById === 'function' ? getExerciseNameById(id) : '') ||
      snapshot.exerciseDisplayNames?.[String(id)] ||
      '';
    const attr = attributeAnatomyForExercise({ storageId: String(id), name });
    if (!attr.metricAdmissible?.exposurePrimary || !(attr.primaryGroups || []).length) return;

    (attr.primaryGroups || []).forEach((g) => {
      if (!bag[g]) bag[g] = { dates: new Set(), lines: [] };
      bag[g].dates.add(date);
      bag[g].lines.push({
        date,
        storageId: String(id),
        name: attr.resolvedName || name,
        anatomyLinkConfidence: attr.anatomyLinkConfidence,
        mappingQuality: attr.mappingQuality
      });
    });
  });

  const byGroup = {};
  Object.entries(bag).forEach(([g, row]) => {
    const dates = [...row.dates].sort();
    byGroup[g] = {
      group: g,
      label: labelMuscleGroup(g),
      exposureDates: dates,
      exposureCount: dates.length,
      lines: row.lines
    };
  });

  return { ok: true, start, end, lookbackDays, byGroup };
}

/**
 * Classifie le contexte d’exposition d’un groupe (pas un diagnostic de récupération).
 */
export function classifyRecoveryContext(groupRow, { asOf = null } = {}) {
  const dates = groupRow?.exposureDates || [];
  const label = groupRow?.label || labelMuscleGroup(groupRow?.group);
  if (dates.length < 2) {
    return {
      kind: RECOVERY_CONTEXT_KIND.INSUFFICIENT_DATA,
      group: groupRow?.group,
      label,
      gapDays: null,
      habitGapDays: null,
      recentGapDays: null,
      exposureCount: dates.length,
      lastExposureDate: dates[dates.length - 1] || null,
      text: `Données insuffisantes pour contextualiser les expositions de ${label}.`,
      limits: [
        'Le calendrier ne mesure pas la récupération physiologique.',
        'Moins de deux expositions primaires documentées.'
      ]
    };
  }

  const gaps = [];
  for (let i = 1; i < dates.length; i += 1) {
    gaps.push(daysBetween(dates[i - 1], dates[i]));
  }
  const validGaps = gaps.filter((g) => g != null && g >= 0);
  const habitGap = median(validGaps.slice(0, -1).length >= 2 ? validGaps.slice(0, -1) : validGaps);
  const recentGap = validGaps[validGaps.length - 1];
  const last = dates[dates.length - 1];
  const prev = dates[dates.length - 2];

  // Fenêtre récente vs antérieure : rythme d’exposition
  const mid = dates[Math.floor(dates.length / 2)];
  const early = dates.filter((d) => d < mid);
  const late = dates.filter((d) => d >= mid);
  const spanEarly = early.length >= 2 ? daysBetween(early[0], early[early.length - 1]) : null;
  const spanLate = late.length >= 2 ? daysBetween(late[0], late[late.length - 1]) : null;
  const rateEarly =
    spanEarly != null && spanEarly > 0 ? (early.length / spanEarly) * 7 : null;
  const rateLate = spanLate != null && spanLate > 0 ? (late.length / spanLate) * 7 : null;
  const freqChanging =
    rateEarly != null &&
    rateLate != null &&
    rateEarly >= 0.5 &&
    (rateLate >= rateEarly * 1.45 || rateLate <= rateEarly * 0.65);

  let kind = RECOVERY_CONTEXT_KIND.SPACED_HABITUAL;
  let text = '';

  // Priorité : reprise après coupure inhabituelle > réexposition courte >
  // changement de rythme > espacement habituel.
  if (
    habitGap != null &&
    recentGap != null &&
    habitGap >= 4 &&
    recentGap >= habitGap * 2.2 &&
    recentGap >= 14
  ) {
    kind = RECOVERY_CONTEXT_KIND.RETURN_AFTER_UNUSUAL_GAP;
    text = `${label} : reprise d’exposition après un intervalle inhabituel (${recentGap} j. vs médiane antérieure ≈${Math.round(habitGap)} j.). Une baisse de volume à la reprise n’est pas forcément négative ; on lit les données enregistrées, pas un état de récupération.`;
  } else if (recentGap != null && recentGap <= 2 && (habitGap == null || recentGap + 1 < habitGap)) {
    kind = RECOVERY_CONTEXT_KIND.CLOSELY_REEXPOSED;
    text = `${label} a été réexposé après un intervalle relativement court (${recentGap} j. entre ${prev} et ${last}${
      habitGap != null ? `, habitude ≈${Math.round(habitGap)} j.` : ''
    }). Quatre journées consécutives sur des groupes distincts ne sont pas équivalentes ; ici le même groupe revient rapidement — à prendre en compte avant d’augmenter encore son volume, sans diagnostiquer de fatigue.`;
  } else if (freqChanging && dates.length >= 4) {
    kind = RECOVERY_CONTEXT_KIND.FREQUENCY_CHANGING;
    text = `La fréquence d’exposition primaire de ${label} change entre le début et la fin de la fenêtre d’observation (≈${rateEarly.toFixed(1)} → ≈${rateLate.toFixed(1)} expositions/semaine calendaire). Ce n’est pas une mesure de récupération physiologique.`;
  } else {
    kind = RECOVERY_CONTEXT_KIND.SPACED_HABITUAL;
    text = `${label} : expositions espacées de façon cohérente avec l’habitude observée${
      habitGap != null && recentGap != null
        ? ` (dernier écart ${recentGap} j., médiane ≈${Math.round(habitGap)} j.)`
        : ''
    }. Le calendrier contextualise l’organisation, il ne prouve ni récupération complète ni insuffisance.`;
  }

  return {
    kind,
    group: groupRow?.group,
    label,
    gapDays: recentGap,
    habitGapDays: habitGap,
    recentGapDays: recentGap,
    exposureCount: dates.length,
    lastExposureDate: last,
    previousExposureDate: prev,
    rateEarly,
    rateLate,
    asOf: asOf || last,
    text,
    limits: [
      'Intervalle calendaire ≠ récupération physiologique mesurée.',
      'Pas de conclusion « muscle récupéré » ou « non récupéré » à partir du seul délai.',
      'Homonymes : chaque storageId reste distinct dans les lignes sources.'
    ]
  };
}

/**
 * Construit les recovery_context pour les groupes les plus exposés.
 */
export function buildRecoveryContexts({
  snapshot = null,
  window = null,
  getExerciseNameById = null,
  maxGroups = 4,
  lookbackDays = 90
} = {}) {
  const pack = collectPrimaryExposureByGroup({
    snapshot,
    window,
    lookbackDays,
    getExerciseNameById
  });
  if (!pack.ok) {
    return {
      ok: false,
      reason: pack.reason,
      contexts: [],
      abstainReason: 'insufficient_muscle_exposure_data'
    };
  }

  const ranked = Object.values(pack.byGroup).sort(
    (a, b) => b.exposureCount - a.exposureCount || String(a.group).localeCompare(String(b.group))
  );
  const contexts = ranked.slice(0, maxGroups).map((row) =>
    classifyRecoveryContext(row, { asOf: window?.end })
  );

  const actionable = contexts.filter(
    (c) =>
      c.kind === RECOVERY_CONTEXT_KIND.CLOSELY_REEXPOSED ||
      c.kind === RECOVERY_CONTEXT_KIND.RETURN_AFTER_UNUSUAL_GAP ||
      c.kind === RECOVERY_CONTEXT_KIND.FREQUENCY_CHANGING
  );

  return {
    ok: true,
    contexts,
    actionable,
    packMeta: { start: pack.start, end: pack.end, groupCount: ranked.length }
  };
}

function ruleRef(id) {
  const r = getSportingKnowledgeRule(id);
  if (!r || !isRuleCurrentlyValid(r)) return null;
  return {
    id: r.id,
    version: r.version,
    domain: r.domain,
    permitted: r.permittedImplications,
    prohibited: r.prohibitedImplications,
    limitations: r.limitations
  };
}

/**
 * Transforme le contexte le plus informatif en implication P7 (+ conseil rare).
 */
export function buildRecoveryImplicationFromContexts(recoveryPack) {
  const rule = ruleRef('sk.recovery_context_exposure');
  if (!rule) {
    return {
      schema: 'momentum.p7Actionability.v1',
      abstained: true,
      abstainReason: 'rule_unavailable',
      layer: 'p7'
    };
  }
  if (!recoveryPack?.ok) {
    return {
      schema: 'momentum.p7Actionability.v1',
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      abstained: true,
      abstainReason: recoveryPack?.abstainReason || 'insufficient_data',
      sportKnowledgeRefs: [rule],
      limits: rule.limitations,
      layer: 'p7',
      recoveryContexts: []
    };
  }

  const pick =
    recoveryPack.actionable.find((c) => c.kind === RECOVERY_CONTEXT_KIND.CLOSELY_REEXPOSED) ||
    recoveryPack.actionable.find((c) => c.kind === RECOVERY_CONTEXT_KIND.RETURN_AFTER_UNUSUAL_GAP) ||
    recoveryPack.actionable.find((c) => c.kind === RECOVERY_CONTEXT_KIND.FREQUENCY_CHANGING) ||
    null;

  if (!pick) {
    return {
      schema: 'momentum.p7Actionability.v1',
      claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
      abstained: true,
      abstainReason: 'no_informative_recovery_context',
      sportKnowledgeRefs: [rule],
      implication: null,
      advice: null,
      recoveryContexts: recoveryPack.contexts,
      limits: rule.limitations,
      layer: 'p7'
    };
  }

  const advice =
    pick.kind === RECOVERY_CONTEXT_KIND.CLOSELY_REEXPOSED
      ? {
          type: 'recovery',
          text: `Avant d’augmenter encore le volume direct de ${pick.label}, il est pertinent de tenir compte de ces expositions rapprochées — sans affirmer que tu es fatigué.`,
          conditions: ['même groupe primaire', 'expositions documentées', 'pas de diagnostic de fatigue']
        }
      : pick.kind === RECOVERY_CONTEXT_KIND.RETURN_AFTER_UNUSUAL_GAP
        ? {
            type: 'continuity',
            text: `Pour ${pick.label}, comparer la reprise au dernier format avant la coupure plutôt qu’à un total de période seul.`,
            conditions: ['reprise documentée', 'format comparable si disponible']
          }
        : null;

  return {
    schema: 'momentum.p7Actionability.v1',
    claimType: CLAIM_TYPE.SPORTING_IMPLICATION,
    abstained: false,
    abstainReason: null,
    recoveryKind: pick.kind,
    implication: {
      code: `recovery_${pick.kind}`,
      text: pick.text
    },
    advice,
    projection: null,
    sportKnowledgeRefs: [rule],
    followUpIndicators: ['same_group_next_exposure_interval'],
    limits: [...(rule.limitations || []), ...(pick.limits || [])],
    recoveryContexts: recoveryPack.contexts,
    focus: pick,
    layer: 'p7',
    visible: true
  };
}
