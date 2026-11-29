/**
 * P8 tranche 3 — Invalidation ciblée du récap après mutation produit.
 * Niveau atteint : **1** (horizons invalidés puis reconstruits) avec réutilisation
 * naturelle des caches non touchés (amorce de niveau 2). Pas encore niveau 3
 * (recalcul factuel ultra-fin à l’intérieur d’un horizon).
 */

import DateHelper from '../dateHelper';
import {
  MUTATION_KIND,
  buildDependencyImpactReport,
  IMPACT_DECISION
} from './p8DependencyContract';
import { deriveExposureWindows } from './recapExposureNarratives';

export const P8_CALC_LEVEL = Object.freeze({
  /** Horizons affectés recalculés en entier. */
  L1_PERIOD_INVALIDATION: 1,
  /** Profils / faits indépendants réutilisables (partiel via cache inchangé). */
  L2_REUSE_INDEPENDENT: 2,
  /** Recalcul factuel fin à l’intérieur d’un horizon — non atteint. */
  L3_FINE_DEPENDENCY: 3
});

/** Niveau réellement livré par cette tranche. */
export const P8_ACHIEVED_CALC_LEVEL = P8_CALC_LEVEL.L1_PERIOD_INVALIDATION;

export const EIGHT_PERIODS = Object.freeze([
  'today',
  '7d',
  '30d',
  '3m',
  '6m',
  '1y',
  '2y',
  'all'
]);

function spanDaysForPeriod(period) {
  switch (period) {
    case 'today':
      return 1;
    case '7d':
      return 7;
    case '30d':
      return 30;
    case '3m':
      return 92;
    case '6m':
      return 183;
    case '1y':
      return 365;
    case '2y':
      return 730;
    case 'all':
      // Repère technique uniquement — « Toujours » n’utilise plus ce plafond
      // comme borne d’exclusion (voir buildEightPeriodWindows).
      return null;
    default:
      return 30;
  }
}

/**
 * Fenêtres des 8 horizons + comparateurs (previous / habit) pour une date de fin.
 * « all » = start null → toute observation connue jusqu’à end (spec §11.2).
 */
export function buildEightPeriodWindows(endYmd) {
  const end = endYmd || new Date().toISOString().slice(0, 10);
  const out = {};
  for (const period of EIGHT_PERIODS) {
    if (period === 'all') {
      const current = { start: null, end, coversAllHistory: true };
      out[period] = {
        start: null,
        end,
        coversAllHistory: true,
        previous: null,
        habit: null,
        baseline: null,
        comparisons: []
      };
      continue;
    }
    const span = spanDaysForPeriod(period);
    const start = DateHelper.addDays(end, -(span - 1));
    const current = { start, end };
    const derived = deriveExposureWindows(period, current) || {};
    const previous =
      period === 'today'
        ? { start: DateHelper.addDays(end, -1), end: DateHelper.addDays(end, -1) }
        : {
            start: DateHelper.addDays(start, -span),
            end: DateHelper.addDays(start, -1)
          };
    // Comparateurs d’invalidation : previous + habit uniquement.
    // Ne pas brancher longTerm (90 j.) sur chaque horizon court — sinon toute
    // correction récente invalide today/7d via un « longTerm » trop large.
    out[period] = {
      start: current.start,
      end: current.end,
      previous,
      habit: derived.habit || previous,
      baseline: derived.longTerm || null,
      comparisons: [previous, derived.habit || previous].filter(Boolean)
    };
  }
  return out;
}

/**
 * Résout l’invalidation à partir des mutations confirmées (post-save).
 */
export function resolveP8RecapInvalidation({
  mutations = [],
  endYmd = null,
  periodsOrder = EIGHT_PERIODS,
  discoveries = []
} = {}) {
  const windows = buildEightPeriodWindows(endYmd);
  const periodSet = new Set();
  const reports = [];
  let conservative = false;
  let reason = 'no_mutations';

  if (!mutations.length) {
    return {
      invalidate: false,
      periods: [],
      skipped: [...periodsOrder],
      conservative: false,
      reason,
      calcLevel: P8_ACHIEVED_CALC_LEVEL,
      reports: [],
      periodWindows: windows
    };
  }

  for (const mutation of mutations) {
    if (mutation?.kind === MUTATION_KIND.FEEDBACK) continue;
    if (mutation?.kind === MUTATION_KIND.OBJECTIVE_CHANGE) {
      // Objectif : invalider horizons courants (conseils) — faits inchangés mais pack P7 à revoir.
      for (const p of periodsOrder) periodSet.add(p);
      reports.push({
        mutation,
        decision: IMPACT_DECISION.MUST_RECOMPUTE,
        reason: 'objective_change — implications / conseils sur tous horizons visibles'
      });
      reason = 'objective_change';
      continue;
    }
    if (!mutation?.date) {
      conservative = true;
      for (const p of periodsOrder) periodSet.add(p);
      reason = 'missing_date_safety_broaden';
      reports.push({
        mutation,
        decision: IMPACT_DECISION.SAFETY_BROADEN,
        reason
      });
      continue;
    }
    const report = buildDependencyImpactReport({
      mutation,
      discoveries,
      periodsOrder,
      periodWindows: windows
    });
    reports.push(report);
    for (const p of report.periods || []) periodSet.add(p);
    if (report.decision === IMPACT_DECISION.SAFETY_BROADEN) {
      conservative = true;
      reason = report.reason;
    } else {
      reason = report.reason || reason;
    }
  }

  const periods = periodsOrder.filter((p) => periodSet.has(p));
  const skipped = periodsOrder.filter((p) => !periodSet.has(p));

  return {
    invalidate: periods.length > 0,
    periods,
    skipped,
    conservative,
    reason,
    calcLevel: P8_ACHIEVED_CALC_LEVEL,
    calcLevelNote:
      'Niveau 1 : horizons invalidés puis reconstruits. Caches d’horizons non listés réutilisables (amorce niveau 2). Niveau 3 non atteint.',
    reports,
    periodWindows: windows
  };
}
