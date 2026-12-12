/**
 * Épisodes historiques de formats (§13.3 émergence/consolidation/stratégies)
 * indépendants des propositions et décisions APE.
 */

import { APE_FACT_FAMILIES, buildAdaptationFactPacket } from './apeAnalyticalFacts.js';
import { structureFingerprint, formatsConcordant } from './apeFormatSignature.js';
import { hardExcludeEvidence } from './apeComparability.js';

/**
 * Classe chaque réalisation éligible en épisode de format chronologique.
 * @returns {{ episodes: object[], timeline: object[] }}
 */
export function buildFormatEpisodeTimeline(evidenceRows = [], { prescription = null } = {}) {
  const eligible = [];
  for (const row of [...(evidenceRows || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)))) {
    const hard = hardExcludeEvidence(row);
    if (hard.excluded) continue;
    const fp = structureFingerprint(row.signature) || row.signature?.kind || 'unknown';
    eligible.push({
      date: row.date,
      fingerprint: fp,
      signature: row.signature,
      load: row.load || null,
      concordantToPlan:
        prescription != null
          ? formatsConcordant(row.signature, row.load, prescription, row.load)
          : null
    });
  }

  const episodes = [];
  let current = null;
  for (const point of eligible) {
    if (!current || current.fingerprint !== point.fingerprint) {
      if (current) episodes.push(finalizeEpisode(current, episodes.length));
      current = {
        fingerprint: point.fingerprint,
        signature: point.signature,
        startDate: point.date,
        endDate: point.date,
        count: 1,
        points: [point]
      };
    } else {
      current.endDate = point.date;
      current.count += 1;
      current.points.push(point);
    }
  }
  if (current) episodes.push(finalizeEpisode(current, episodes.length));

  return { episodes, timeline: eligible };
}

function finalizeEpisode(ep, index) {
  const n = ep.count;
  let maturity = 'isolated';
  if (n === 1) maturity = 'isolated';
  else if (n === 2) maturity = 'emerging';
  else if (n >= 3 && n < 5) maturity = 'repeated';
  else maturity = 'consolidated';

  return {
    index,
    fingerprint: ep.fingerprint,
    signature: ep.signature,
    startDate: ep.startDate,
    endDate: ep.endDate,
    count: n,
    maturity,
    abandoned: false
  };
}

/**
 * Marque abandon / retour / alternance entre épisodes.
 */
export function annotateEpisodeLifecycle(episodes = []) {
  const out = episodes.map((e) => ({ ...e }));
  for (let i = 0; i < out.length; i += 1) {
    const next = out[i + 1];
    if (next) out[i].abandoned = true;
    if (i >= 2) {
      const prev = out[i - 2];
      if (prev && prev.fingerprint === out[i].fingerprint && out[i - 1].fingerprint !== out[i].fingerprint) {
        out[i].returnToPrior = true;
      }
    }
  }
  const fps = out.map((e) => e.fingerprint);
  const unique = new Set(fps);
  const alternating =
    out.length >= 4 &&
    unique.size === 2 &&
    fps.filter((f) => f === fps[0]).length >= 2 &&
    fps.filter((f) => f !== fps[0]).length >= 2;
  return { episodes: out, alternating: Boolean(alternating) };
}

/**
 * Faits d'émergence / consolidation depuis l'historique seul.
 */
export function buildEmergenceConsolidationFacts({
  evidenceRows,
  prescription = null,
  occurrenceId = null,
  window = null,
  phenomenonBase = 'x'
} = {}) {
  const { episodes } = annotateEpisodeLifecycle(
    buildFormatEpisodeTimeline(evidenceRows, { prescription }).episodes
  );
  const facts = [];
  for (const ep of episodes) {
    if (ep.maturity === 'isolated') continue;
    facts.push(
      buildAdaptationFactPacket({
        phenomenonId: `silent:episode:${phenomenonBase}:${ep.fingerprint}:${ep.startDate}`,
        family: APE_FACT_FAMILIES.FORMAT_EMERGENCE,
        occurrenceIds: occurrenceId ? [occurrenceId] : [],
        window,
        afterSignature: ep.signature,
        beforeSignature: prescription,
        counts: {
          episodeCount: ep.count,
          maturity: ep.maturity,
          abandoned: ep.abandoned ? 1 : 0,
          returnToPrior: ep.returnToPrior ? 1 : 0
        },
        measures: {
          maturity: ep.maturity,
          startDate: ep.startDate,
          endDate: ep.endDate,
          fingerprint: ep.fingerprint
        },
        limitations: ['silent_observation', 'history_only']
      })
    );
  }
  return facts.map((f) => ({
    ...f,
    epistemic: { ...(f.epistemic || {}), isRecommendation: false, isSilentObservation: true }
  }));
}

/**
 * Stratégies de progression observées (pas des préférences).
 */
export function detectObservedProgressionStrategies({
  evidenceRows = [],
  prescription = null,
  occurrenceId = null,
  window = null,
  phenomenonBase = 'x'
} = {}) {
  const sorted = [...evidenceRows]
    .filter((r) => !hardExcludeEvidence(r).excluded)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (sorted.length < 3) return [];

  const dims = { reps: 0, sets: 0, resistance: 0, duration: 0 };
  for (let i = 1; i < sorted.length; i += 1) {
    const a = sorted[i - 1].signature || {};
    const b = sorted[i].signature || {};
    const loadA = sorted[i - 1].load;
    const loadB = sorted[i].load;
    if (Number.isFinite(a.total) && Number.isFinite(b.total) && b.total > a.total) dims.reps += 1;
    if (Number.isFinite(a.sets) && Number.isFinite(b.sets) && b.sets > a.sets) dims.sets += 1;
    if (
      Number.isFinite(a.repsPerSet) &&
      Number.isFinite(b.repsPerSet) &&
      b.repsPerSet > a.repsPerSet &&
      a.sets === b.sets
    ) {
      dims.reps += 1;
    }
    const wa = loadWeight(loadA);
    const wb = loadWeight(loadB);
    if (wa != null && wb != null && wb > wa) dims.resistance += 1;
    if (a.volumeMode && a.volumeMode !== 'reps' && b.total > a.total) dims.duration += 1;
  }

  const totalSteps = sorted.length - 1;
  const strategies = Object.entries(dims)
    .filter(([, n]) => n > 0)
    .map(([dimension, n]) => ({
      dimension,
      steps: n,
      proportion: n / totalSteps,
      kind: 'observed_behavior'
    }));

  if (!strategies.length) return [];

  return [
    buildAdaptationFactPacket({
      phenomenonId: `silent:strategies:${phenomenonBase}`,
      family: APE_FACT_FAMILIES.PROGRESSION_STRATEGIES,
      occurrenceIds: occurrenceId ? [occurrenceId] : [],
      window,
      beforeSignature: prescription,
      counts: { steps: totalSteps, ...Object.fromEntries(strategies.map((s) => [s.dimension, s.steps])) },
      measures: {
        strategies,
        epistemic: 'observed_behavior_not_preference'
      },
      limitations: ['silent_observation', 'not_a_declared_preference']
    })
  ].map((f) => ({
    ...f,
    epistemic: {
      ...(f.epistemic || {}),
      isRecommendation: false,
      isSilentObservation: true,
      isPreference: false
    }
  }));
}

function loadWeight(load) {
  if (!load || typeof load !== 'object') return null;
  const v = load.weight ?? load.kg ?? load.addedKg ?? load.totalKg ?? load.value;
  return Number.isFinite(Number(v)) ? Number(v) : null;
}
