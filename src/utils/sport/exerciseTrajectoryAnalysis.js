/**
 * Couche analytique commune — trajectoire d’un exercice.
 *
 * Produit des faits calculés + une interprétation structurée AVANT rédaction.
 * Prototype branché sur disc_emergence et disc_exercise_progress.
 *
 * Règle d’or : ne jamais inventer de séries. La décomposition sets×reps
 * n’est « établie » que si exerciseSetLogs est structuré.
 */

import { collectLifetimeRepHistory } from './athleteJourney';
import { collectEnrichedExerciseHistory } from './recapExerciseProgressionAnalysis';
import { resolveExerciseSetsForAnalysis } from './exerciseSessionSetsResolver';
import { SET_INFERENCE_METHOD } from './exerciseSetInference';
import { movementFamily } from './recapExposureNarratives';
import { isDateInRecapWindow } from './recapMuscleLoadEngine';
import { composeAnalyticalReading } from './recapAnalyticalReading';
import { resolveUserFacingExerciseName, userFacingExerciseLabel } from './recapStrengthPeriodStats';
import {
  classifyVolumeAttribution,
  buildComposedEvidenceFromTrajectory,
  resolveVolumeLexicon
} from './recapComposedEvidence';
import {
  buildMetricFact,
  METRIC_REFERENT,
  METRIC_GRANULARITY,
  METRIC_UNIT
} from './recapMetricContract';
import { formatDayFr } from './recapTrainingTimeline';
import { enrichTrajectoryWithLoadSeriesReps } from './q05LoadSeriesRepsInteraction';

/** @typedef {'established'|'probable'|'watch'|'indeterminate'} Stance */

function round1(n) {
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 10) / 10;
}

function pctDelta(prev, curr) {
  if (!(prev > 0) || !Number.isFinite(curr)) return null;
  return round1(((curr - prev) / prev) * 100);
}

function median(nums) {
  const a = (nums || []).filter((n) => Number.isFinite(n)).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

function meanOf(nums) {
  const a = (nums || []).filter((n) => Number.isFinite(n));
  if (!a.length) return null;
  return a.reduce((s, n) => s + n, 0) / a.length;
}

function weekdayLabelFr(ymd) {
  const d = new Date(`${String(ymd || '').slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][d.getDay()] || null;
}

/**
 * Homonymes (même nom affiché, ids distincts) : libellé utilisateur sans fusionner les clés.
 * Préfère un jour de semaine stable, sinon la dernière date observée.
 */
export function resolveHomonymDisplay(identity, sessionsTrace = [], peers = null) {
  const baseName = String(identity?.name || '').trim() || 'mouvement';
  const homonyms = peers?.skippedSameLabel || [];
  const dates = (sessionsTrace || []).map((s) => s?.date).filter(Boolean).sort();
  const last = dates[dates.length - 1] || null;
  const first = dates[0] || null;
  if (!homonyms.length) {
    return {
      displayName: baseName,
      titleName: baseName,
      distinctStorageLine: false,
      lastSessionDate: last,
      firstSessionDate: first,
      sessionCount: dates.length,
      habitualWeekday: null,
      homonymPeerIds: []
    };
  }
  const weekdays = dates.map(weekdayLabelFr).filter(Boolean);
  const sameWd =
    weekdays.length >= 2 && weekdays.every((w) => w === weekdays[0]) ? weekdays[0] : null;
  const singleWd = weekdays.length === 1 ? weekdays[0] : null;
  const habitualWeekday = sameWd || singleWd;
  let qualifier = null;
  if (habitualWeekday) qualifier = `séance du ${habitualWeekday}`;
  else if (last) qualifier = `ligne vue jusqu’au ${last}`;
  else if (dates.length) qualifier = `${dates.length} séances documentées`;
  const titleName = qualifier ? `${baseName} — ${qualifier}` : baseName;
  return {
    displayName: titleName,
    titleName,
    distinctStorageLine: true,
    lastSessionDate: last,
    firstSessionDate: first,
    sessionCount: dates.length,
    habitualWeekday,
    homonymPeerIds: homonyms.map((h) => String(h.exerciseId || h.id || '')).filter(Boolean)
  };
}

function mean(nums) {
  const a = (nums || []).filter((n) => Number.isFinite(n));
  if (!a.length) return null;
  return a.reduce((s, n) => s + n, 0) / a.length;
}

function daysBetween(a, b) {
  if (!a || !b) return null;
  const da = new Date(`${a}T12:00:00`);
  const db = new Date(`${b}T12:00:00`);
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return null;
  return Math.round((db - da) / 86400000);
}

/** Identité affichée normalisée — ne suffit jamais à equater deux exercices. */
function normalizeExerciseLabel(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function previousWindow(window) {
  if (!window?.start || !window?.end) return null;
  const span = daysBetween(window.start, window.end);
  if (span == null || span < 0) return null;
  const end = new Date(`${window.start}T12:00:00`);
  end.setDate(end.getDate() - 1);
  const start = new Date(end);
  start.setDate(start.getDate() - span);
  const ymd = (d) => d.toISOString().slice(0, 10);
  return { start: ymd(start), end: ymd(end) };
}

/**
 * Lit les séries d’une séance — trusted seulement si set logs structurés.
 */
export function readTrustedSessionSets(snapshot, date, exerciseId, expectedTotal) {
  const keys = [`${date}_${exerciseId}`, `${date}_${String(exerciseId)}`];
  const n = parseInt(String(exerciseId), 10);
  if (Number.isFinite(n)) keys.push(`${date}_${n}`);

  for (const key of keys) {
    const structured = snapshot?.exerciseSetLogs?.[key];
    const hasStructured = Array.isArray(structured?.sets) && structured.sets.length > 0;
    if (!hasStructured) continue;
    const resolved = resolveExerciseSetsForAnalysis(snapshot, key, null);
    if (!resolved?.sets?.length) continue;
    const reps = resolved.sets.map((s) => Math.floor(Number(s.reps) || 0)).filter((v) => v > 0);
    if (!reps.length) continue;
    const total = reps.reduce((s, v) => s + v, 0);
    if (expectedTotal != null && Math.abs(total - expectedTotal) > 1) {
      return {
        trusted: false,
        documented: false,
        contradiction: true,
        setReps: reps,
        setCount: reps.length,
        total,
        expectedTotal,
        source: 'structured_mismatch',
        authority: 'contradiction',
        schemeLabel: null,
        inferenceMethod: resolved.inference?.method || null
      };
    }
    const method = resolved.inference?.method || null;
    const inferenceConfidence =
      resolved.inference?.confidence != null && Number.isFinite(Number(resolved.inference.confidence))
        ? Number(resolved.inference.confidence)
        : null;
    // Compatibilité arithmétique ≠ preuve de saisie manuelle.
    // manual = B exécution ; legacy/null = provenance inconnue ; prescription/habit = C reconstruit.
    let authority = 'legacy_unknown';
    if (method === SET_INFERENCE_METHOD.MANUAL) authority = 'manual';
    else if (
      method === SET_INFERENCE_METHOD.PRESCRIPTION ||
      method === SET_INFERENCE_METHOD.HABIT ||
      method === SET_INFERENCE_METHOD.FATIGUE_FALLBACK ||
      method === SET_INFERENCE_METHOD.EQUAL
    ) {
      authority = 'documented_reconstructed';
    } else if (method === SET_INFERENCE_METHOD.LEGACY || !method) {
      authority = 'legacy_unknown';
    }
    const reconstructed = authority === 'documented_reconstructed';
    const schemeLabel =
      resolved.schemeLabel || `${reps.length}×${Math.round(total / reps.length)}`;
    return {
      // Preuve d’exécution série par série : uniquement manuel explicite.
      trusted: authority === 'manual',
      // Structure journalière cohérente avec le total (B manuel, legacy, ou C reconstruit)
      documented: true,
      contradiction: false,
      setReps: reps,
      setCount: reps.length,
      total,
      perSet: total / reps.length,
      source:
        authority === 'manual'
          ? 'recorded'
          : reconstructed
            ? `reconstructed_${method}`
            : 'legacy_unknown',
      inferenceMethod: method,
      inferenceConfidence,
      // La confidence algorithmique (ex. 0.92) qualifie la reconstruction, pas la réalisation.
      authority,
      schemeLabel
    };
  }
  return {
    trusted: false,
    documented: false,
    contradiction: false,
    setReps: null,
    setCount: null,
    total: expectedTotal ?? null,
    source: 'absent',
    authority: 'absent',
    schemeLabel: null
  };
}

function sessionFromLifetimeRow(snapshot, row, exerciseId) {
  const sets = readTrustedSessionSets(snapshot, row.date, exerciseId, row.reps);
  const usable = sets.documented === true && !sets.contradiction;
  return {
    date: row.date,
    totalReps: row.reps,
    // Structure exploitable pour comparer un format (niveaux B et C)
    setCount: usable ? sets.setCount : null,
    setReps: usable ? sets.setReps : null,
    perSet: usable ? sets.perSet : null,
    setsTrusted: sets.trusted === true,
    setsDocumented: usable,
    setsAuthority: sets.authority || (sets.contradiction ? 'contradiction' : 'absent'),
    setsSource: sets.source,
    contradiction: sets.contradiction || false,
    inferenceMethod: sets.inferenceMethod || null,
    inferenceConfidence: sets.inferenceConfidence ?? null,
    schemeLabel: usable ? sets.schemeLabel : null
  };
}

function buildSessionList(snapshot, exerciseId, window) {
  const lifetime = collectLifetimeRepHistory(snapshot, window?.end || null);
  let rows = [];
  for (const key of [exerciseId, String(exerciseId)]) {
    if (lifetime.has(key)) {
      rows = lifetime.get(key) || [];
      break;
    }
  }
  if (!rows.length) {
    const n = parseInt(String(exerciseId), 10);
    if (Number.isFinite(n) && lifetime.has(n)) rows = lifetime.get(n) || [];
  }
  return (rows || []).map((r) => sessionFromLifetimeRow(snapshot, r, exerciseId));
}

/**
 * Forme + chemin observé.
 * Un rebound (remontée depuis un creux) ne doit JAMAIS masquer un recul net
 * early→late : on sépare `kind` (motif local) et `path` / `primaryStory` (bilan).
 */
export function classifyShape(sessionTotals, sessionMeta = []) {
  const vals = (sessionTotals || []).filter((n) => Number.isFinite(n) && n > 0);
  if (vals.length < 2) {
    return {
      kind: 'insufficient',
      path: 'insufficient',
      primaryStory: 'insufficient',
      detail: 'Moins de 2 séances comparables',
      atypical: null,
      withoutAtypical: null
    };
  }
  const med = median(vals);
  const lastValPreview = vals[vals.length - 1];
  const preceding = vals.slice(0, -1);
  const precedingMed = preceding.length ? median(preceding) : med;
  // Plateau préalable : séances avant la dernière restent proches de leur médiane.
  const precedingStable =
    preceding.length >= 3 &&
    preceding.every((v) => Math.abs(v - precedingMed) <= Math.max(2, precedingMed * 0.12));
  const sessionsBelowPlateau = preceding.filter((v) => v < precedingMed * 0.85).length;
  // Une seule séance terminale bas/haut après plateau ≠ tendance multi-séances.
  const terminalPunctualDrop =
    precedingStable &&
    sessionsBelowPlateau === 0 &&
    lastValPreview < precedingMed * 0.75;
  const terminalPunctualRise =
    precedingStable &&
    preceding.filter((v) => v > precedingMed * 1.2).length === 0 &&
    lastValPreview > precedingMed * 1.35;

  let atypicalIndex = null;
  if (vals.length >= 3 && med > 0) {
    vals.forEach((v, i) => {
      if (v >= med * 1.8 || v <= med * 0.4) atypicalIndex = i;
    });
    // Post-P6 — baisse/hausse terminale isolée : atypique même si > 0,4× médiane (ex. 24/48).
    if (terminalPunctualDrop || terminalPunctualRise) {
      atypicalIndex = vals.length - 1;
    }
  }
  const without =
    atypicalIndex != null ? vals.filter((_, i) => i !== atypicalIndex) : vals;

  // Baisse/hausse progressive : ≥2 pas dans le sens, sans remontées/descentes contraires.
  const monotoneDown = (arr) => {
    if (arr.length < 3) return false;
    let drops = 0;
    let rises = 0;
    for (let i = 1; i < arr.length; i += 1) {
      if (arr[i] < arr[i - 1] - 1) drops += 1;
      if (arr[i] > arr[i - 1] + 1) rises += 1;
    }
    return drops >= 2 && rises === 0;
  };
  const monotoneUp = (arr) => {
    if (arr.length < 3) return false;
    let drops = 0;
    let rises = 0;
    for (let i = 1; i < arr.length; i += 1) {
      if (arr[i] > arr[i - 1] + 1) rises += 1;
      if (arr[i] < arr[i - 1] - 1) drops += 1;
    }
    return rises >= 2 && drops === 0;
  };

  // Première moitié vs seconde (jamais early===late parce que firstN===lastN)
  const halfK = Math.max(1, Math.min(3, Math.floor(vals.length / 2)));
  const firstN = vals.slice(0, halfK);
  const lastN = vals.slice(-halfK);
  const early = mean(firstN);
  const late = mean(lastN);
  const delta = pctDelta(early, late);
  const absDelta = early != null && late != null ? round1(late - early) : null;
  const troughVal = Math.min(...vals);
  const troughIdx = vals.indexOf(troughVal);
  const lastVal = vals[vals.length - 1];
  const recoveryFromTroughPct = troughVal > 0 ? pctDelta(troughVal, lastVal) : null;
  const recoveredVsEarly =
    early > 0 && lastVal >= early * 0.92
      ? 'full'
      : early > 0 && lastVal >= early * 0.75
        ? 'partial'
        : early > 0 && lastVal < early * 0.85
          ? 'still_down'
          : 'unclear';

  const meanAll = meanOf(vals);
  const variance =
    meanAll != null && meanAll > 0
      ? vals.reduce((s, v) => s + (v - meanAll) ** 2, 0) / vals.length
      : 0;
  const sessionCv = meanAll != null && meanAll > 0 ? Math.sqrt(variance) / meanAll : 0;
  // CV élevé + bilan early≈late : fluctuation sans tendance, pas un plateau « plat ».
  const highSessionVariability = sessionCv >= 0.15 && vals.length >= 4;

  let kind = 'fluctuation';
  if (monotoneDown(lastN) || monotoneDown(vals)) kind = 'steady_decline';
  else if (monotoneUp(lastN) || monotoneUp(vals)) kind = 'steady_rise';
  else if (Math.abs(delta || 0) < 8 && vals.length >= 3) {
    kind = highSessionVariability ? 'fluctuation' : 'plateau';
  } else if (delta != null && delta <= -15) kind = 'decline_phases';
  else if (delta != null && delta >= 15) kind = 'rise_phases';

  let path = kind;
  // Creux puis remontée : motif local, sans écraser le bilan net
  const hasTrough =
    troughIdx >= 1 &&
    troughIdx < vals.length - 1 &&
    troughVal < Math.min(med * 0.7, early * 0.55) &&
    lastVal > troughVal * 1.12;
  if (hasTrough) {
    if (recoveredVsEarly === 'full') {
      path = 'decline_then_full_recovery';
      kind = 'rebound';
    } else if (recoveredVsEarly === 'partial' || recoveredVsEarly === 'still_down') {
      path = 'decline_then_partial_recovery';
      kind = 'rebound';
    } else {
      path = 'trough_then_rise';
      kind = 'rebound';
    }
  } else if (kind === 'steady_decline' || kind === 'decline_phases') {
    path = monotoneDown(vals) ? 'progressive_decline' : 'decline_phases';
  } else if (kind === 'steady_rise' || kind === 'rise_phases') {
    path = monotoneUp(vals) ? 'progressive_rise' : 'rise_phases';
  }

  /** Bilan early→late : ce que le titre/conclusion doivent porter en priorité. */
  let primaryStory = 'unclear';
  if (delta != null && delta <= -15) primaryStory = 'net_decline';
  else if (delta != null && delta >= 15) primaryStory = 'net_rise';
  else if (path === 'decline_then_full_recovery') primaryStory = 'recovered';
  else if (path === 'decline_then_partial_recovery') primaryStory = 'partial_recovery';
  else if (kind === 'plateau') primaryStory = 'plateau';
  else if (kind === 'fluctuation' && Math.abs(delta || 0) < 8) primaryStory = 'fluctuation_no_trend';
  else if (kind === 'steady_decline' || kind === 'decline_phases') primaryStory = 'net_decline';
  else if (kind === 'steady_rise' || kind === 'rise_phases') primaryStory = 'net_rise';

  let withoutKind = kind;
  if (without.length >= 3) {
    const wk = Math.max(1, Math.min(3, Math.floor(without.length / 2)));
    const we = mean(without.slice(0, wk));
    const wl = mean(without.slice(-wk));
    const wd = pctDelta(we, wl);
    if (wd != null && Math.abs(wd) < 10 && Math.abs(delta || 0) >= 20) {
      withoutKind = 'outlier_driven';
      if (primaryStory === 'net_decline' || primaryStory === 'net_rise') {
        primaryStory = 'outlier_driven';
      }
    }
  }
  // Pic / creux isolé au milieu alors que début≈fin : l’écart affiché est trompeur
  if (
    atypicalIndex != null &&
    atypicalIndex > 0 &&
    atypicalIndex < vals.length - 1 &&
    Math.abs(delta || 0) < 12
  ) {
    withoutKind = 'outlier_driven';
    primaryStory = 'outlier_driven';
    kind = kind === 'plateau' || kind === 'fluctuation' ? 'fluctuation' : kind;
  }

  // Post-P6 — compter les baisses **en suffixe** (pas tout écart intermittent).
  let trailingDeclineCount = 0;
  const plateauRef = preceding.length >= 3 ? precedingMed : med;
  if (plateauRef > 0) {
    for (let i = vals.length - 1; i >= 0; i -= 1) {
      if (vals[i] < plateauRef * 0.85) trailingDeclineCount += 1;
      else break;
    }
  }
  let declineSessionCount = trailingDeclineCount;
  if (terminalPunctualDrop || terminalPunctualRise) {
    kind = 'punctual_drop';
    path = 'terminal_outlier';
    primaryStory = 'outlier_driven';
    withoutKind = 'outlier_driven';
    declineSessionCount = 1;
    trailingDeclineCount = 1;
  }

  // Niveau habituel majoritaire + plusieurs exceptions récentes (ex. 48×8 puis 24, 48, 24)
  // ≠ changement de niveau durable early→late.
  const stableBand = Math.max(2, med * 0.12);
  const majorityStableCount = vals.filter((v) => Math.abs(v - med) <= stableBand).length;
  const majorityStable = majorityStableCount >= Math.ceil(vals.length * 0.7);
  const recentLowIndexes = vals
    .map((v, i) => ({ v, i }))
    .filter((row) => row.i >= vals.length - halfK && row.v < med * 0.85)
    .map((row) => row.i);
  const earlyNearMedian =
    early != null && med > 0 && Math.abs(early - med) <= Math.max(2, med * 0.12);
  if (
    !terminalPunctualDrop &&
    !terminalPunctualRise &&
    majorityStable &&
    earlyNearMedian &&
    recentLowIndexes.length >= 2 &&
    (primaryStory === 'net_decline' || primaryStory === 'net_rise')
  ) {
    kind = 'intermittent_exceptions';
    path = 'repeated_recent_exceptions';
    primaryStory = 'repeated_recent_exceptions';
    withoutKind = 'outlier_driven';
    declineSessionCount = recentLowIndexes.length;
  }

  const earlyDates = sessionMeta.slice(0, halfK).map((s) => s?.date).filter(Boolean);
  const lateDates = sessionMeta.slice(-halfK).map((s) => s?.date).filter(Boolean);

  /**
   * Références nommées — ne pas les confondre dans le texte :
   * - arcEarlyMean = moyenne des premières séances de l’arc (départ d’interprétation)
   * - arcLateMean = moyenne des dernières séances de l’arc (peut mélanger creux+reprise)
   * - lastPerformance = dernière séance seule (niveau final observé)
   * - trough = minimum de l’arc
   * - recentExceptionMean = moyenne des seules séances exceptionnelles récentes
   *   (≠ arcLateMean : ex. 24+48+24 → lateMean 32, alors que les deux 24 → 24)
   * La reprise « pleine » se juge sur lastPerformance vs arcEarlyMean, pas sur arcLateMean.
   */
  const referenceLevels = {
    arcEarlyMean: round1(early),
    arcLateMean: round1(late),
    lastPerformance: round1(lastVal),
    trough: round1(troughVal),
    recoveryJudgedBy: 'last_session_vs_arc_early',
    recoveredVsEarly
  };

  const recentExceptionValues = recentLowIndexes.map((i) => round1(vals[i]));
  const recentExceptionMean =
    recentExceptionValues.length > 0 ? round1(mean(recentExceptionValues)) : null;
  const recentExceptionDates = recentLowIndexes
    .map((i) => sessionMeta[i]?.date)
    .filter(Boolean);

  return {
    kind,
    path,
    primaryStory,
    detail: `early≈${round1(early)} → late≈${round1(late)} (${delta != null ? `${delta}%` : '—'}) · last=${round1(lastVal)} · path=${path}`,
    earlyMean: round1(early),
    lateMean: round1(late),
    lastPerformance: round1(lastVal),
    deltaPct: delta,
    absDelta,
    sessionCount: vals.length,
    declineSessionCount,
    trailingDeclineCount,
    terminalPunctualDrop: Boolean(terminalPunctualDrop),
    terminalPunctualRise: Boolean(terminalPunctualRise),
    sessionCv: round1(sessionCv),
    highSessionVariability: Boolean(highSessionVariability),
    precedingPlateauMedian: preceding.length ? round1(precedingMed) : null,
    // Populations distinctes : exceptions récentes ≠ moyenne d’arc tardive
    lateArcHalfCount: halfK,
    recentExceptionValues:
      primaryStory === 'repeated_recent_exceptions' ? recentExceptionValues : [],
    recentExceptionMean:
      primaryStory === 'repeated_recent_exceptions' ? recentExceptionMean : null,
    recentExceptionDates:
      primaryStory === 'repeated_recent_exceptions' ? recentExceptionDates : [],
    trough: {
      value: round1(troughVal),
      index: troughIdx,
      date: sessionMeta[troughIdx]?.date || null,
      recoveryFromTroughPct
    },
    recoveredVsEarly,
    referenceLevels,
    earlyDates,
    lateDates,
    atypicalIndex,
    withoutAtypical: {
      kind: withoutKind,
      mean: round1(mean(without)),
      n: without.length
    }
  };
}

/**
 * @param {Array} sessions
 * @param {{ troughDate?: string|null }} [opts]
 */
function classifySetMechanism(sessions, opts = {}) {
  const all = sessions || [];
  const trusted = all.filter((s) => s.setsTrusted && s.setCount >= 1 && s.perSet != null);
  // Niveau C : structure journalière cohérente avec le total (prescription/habit inclus)
  const documented = all.filter(
    (s) =>
      (s.setsDocumented === true || s.setsTrusted === true) &&
      s.setCount >= 1 &&
      s.perSet != null &&
      !s.contradiction
  );
  const totalsOnly = all.filter((s) => !(s.setsDocumented || s.setsTrusted) || s.contradiction);
  const comparePool = documented.length >= 2 ? documented : trusted;
  const granularity =
    comparePool.length === 0
      ? 'totals_only'
      : totalsOnly.length === 0
        ? comparePool.every((s) => s.setsTrusted)
          ? 'full'
          : 'documented_partial'
        : 'partial';
  const coverage = {
    sessionCount: all.length,
    knownSetSessions: trusted.length,
    documentedSetSessions: documented.length,
    totalsOnlySessions: totalsOnly.length,
    totalsOnlyDates: totalsOnly.map((s) => s.date),
    granularity
  };

  if (comparePool.length < 2) {
    return {
      available: false,
      reason:
        comparePool.length === 0
          ? 'Détail des séries absent (pas de exerciseSetLogs structurés)'
          : 'Une seule séance avec séries lisibles — pas de comparaison de format',
      ...coverage
    };
  }

  const sorted = [...comparePool].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  let early;
  let late;
  const troughDate = opts.troughDate || null;

  // Si un creux est connu : comparer uniquement des séances AVANT vs APRÈS (pas de chevauchement)
  if (troughDate) {
    const beforeTrough = sorted.filter((s) => s.date < troughDate);
    const afterTrough = sorted.filter((s) => s.date > troughDate);
    if (beforeTrough.length >= 1 && afterTrough.length >= 1) {
      early = beforeTrough.slice(-Math.min(3, beforeTrough.length));
      late = afterTrough.slice(0, Math.min(3, afterTrough.length));
    }
  }

  if (!early || !late) {
    // Split chronologique sans chevauchement (évite qu’une même séance soit dans before et after)
    const mid = Math.floor(sorted.length / 2);
    early = sorted.slice(0, Math.max(1, mid));
    late = sorted.slice(Math.max(1, mid));
    if (!late.length && early.length >= 2) {
      late = [early[early.length - 1]];
      early = early.slice(0, -1);
    }
  }

  // Sécurité anti-chevauchement
  const earlyDateSet = new Set(early.map((s) => s.date));
  late = late.filter((s) => !earlyDateSet.has(s.date));
  if (!late.length) {
    return {
      available: false,
      reason: 'Pas assez de séances à séries connues distinctes pour comparer un avant/après',
      ...coverage
    };
  }

  const sampleOf = (rows) =>
    rows.map((s) => ({
      date: s.date,
      scheme: s.schemeLabel,
      total: s.totalReps,
      authority: s.setsAuthority || (s.setsTrusted ? 'recorded' : 'documented_reconstructed')
    }));

  const before = {
    setCount: round1(median(early.map((s) => s.setCount))),
    perSet: round1(median(early.map((s) => s.perSet))),
    volume: round1(median(early.map((s) => s.totalReps))),
    n: early.length,
    sample: sampleOf(early)
  };
  const after = {
    setCount: round1(median(late.map((s) => s.setCount))),
    perSet: round1(median(late.map((s) => s.perSet))),
    volume: round1(median(late.map((s) => s.totalReps))),
    n: late.length,
    sample: sampleOf(late)
  };

  const countUp = after.setCount - before.setCount >= 0.75;
  const countDown = before.setCount - after.setCount >= 0.75;
  const repsUp = after.perSet - before.perSet > 1;
  const repsDown = before.perSet - after.perSet > 1;

  const authorities = [...early, ...late].map(
    (s) => s.setsAuthority || (s.setsTrusted ? 'manual' : 'legacy_unknown')
  );
  const allManual = authorities.every((a) => a === 'manual');
  const anyReconstructed = authorities.some((a) => a === 'documented_reconstructed');
  const anyLegacy = authorities.some((a) => a === 'legacy_unknown');
  let authority = 'manual';
  if (allManual) authority = 'manual';
  else if (anyReconstructed && (anyLegacy || authorities.some((a) => a === 'manual')))
    authority = 'mixed';
  else if (anyReconstructed) authority = 'documented_reconstructed';
  else if (anyLegacy) authority = 'legacy_unknown';

  let kind = 'stable_format';
  let detail = 'Sur les séances où le détail de séries est connu, le format reste du même ordre.';
  if (countUp && !repsDown && !repsUp) {
    kind = 'more_sets_same_reps';
    detail = `Le nombre de séries augmente (${before.setCount} → ${after.setCount}), les répétitions par série restent du même ordre (~${before.perSet}).`;
  } else if (countDown && !repsDown && !repsUp) {
    kind = 'fewer_sets_same_reps';
    detail = `Le nombre de séries baisse (${before.setCount} → ${after.setCount}), les répétitions par série restent du même ordre (~${before.perSet}).`;
  } else if (!countUp && !countDown && repsDown) {
    kind = 'same_sets_fewer_reps';
    detail = `Le nombre de séries reste ~${after.setCount} ; ce qui baisse, ce sont les répétitions par série (~${before.perSet} → ~${after.perSet}).`;
  } else if (!countUp && !countDown && repsUp) {
    kind = 'same_sets_more_reps';
    detail = `Le nombre de séries reste ~${after.setCount} ; les répétitions par série augmentent (~${before.perSet} → ~${after.perSet}).`;
  } else if (countUp && repsDown) {
    kind = 'more_sets_fewer_reps';
    detail = `Plus de séries mais moins de répétitions par série.`;
  } else if (countDown && repsUp) {
    kind = 'fewer_sets_more_reps';
    detail = `Moins de séries mais plus de répétitions par série.`;
  }

  if (authority === 'documented_reconstructed' && kind !== 'stable_format') {
    detail = `${detail} Structures lues sur des journaux reconstruits (prescription/habitude) cohérents avec les totaux — une confiance de reconstruction ne prouve pas la réalisation série par série.`;
  } else if (authority === 'mixed' && kind !== 'stable_format') {
    detail = `${detail} Lecture mixte (saisies / legacy / reconstruits) cohérente avec les totaux — le volume reste certain, le format est documenté sans certitude d’exécution manuelle partout.`;
  } else if (authority === 'legacy_unknown' && kind !== 'stable_format') {
    detail = `${detail} Détails de séries sans provenance manuelle explicite (legacy) : utiles comme structure documentée, pas comme preuve de saisie.`;
  } else if (authority !== 'manual' && kind === 'stable_format') {
    detail = `${detail} Stabilité lue sur des journaux documentés ; les totaux restent la référence certaine.`;
  }

  // Pendant un creux sans séries connues : on ne peut pas affirmer la stabilité du format sur toute la trajectoire
  const troughTotalsOnly =
    troughDate &&
    totalsOnly.filter((s) => s.date >= troughDate && !late.some((l) => l.date === s.date));
  const missingDuringTrough = Array.isArray(troughTotalsOnly) ? troughTotalsOnly.length : 0;
  if ((granularity === 'partial' || granularity === 'documented_partial') && missingDuringTrough > 0) {
    detail = `${detail} ${missingDuringTrough} séance${missingDuringTrough > 1 ? 's' : ''} du creux n’ont qu’un total de répétitions : la structure de séries pendant la baisse n’est pas démontrée.`;
  }

  const volPct = pctDelta(before.volume, after.volume);
  const maintained =
    late.length >= 2 &&
    late.every((s) => Math.abs(s.totalReps - after.volume) / Math.max(after.volume, 1) <= 0.2);

  let stance =
    maintained && (countUp || repsUp || countDown || repsDown) ? 'established' : 'probable';
  // « established » réservé aux formats manuels explicites des deux côtés.
  if (authority !== 'manual' && stance === 'established') stance = 'probable';
  if ((granularity === 'partial' || granularity === 'documented_partial') && missingDuringTrough > 0) {
    stance = 'watch';
  }

  return {
    available: true,
    kind,
    detail,
    before,
    after,
    volumeDeltaPct: volPct,
    maintained,
    stance,
    authority,
    ...coverage,
    missingSetDetailDuringTrough: missingDuringTrough
  };
}

function classifyInstallation(allSessions, windowSessions, window) {
  const beforeWindow = (allSessions || []).filter((s) => window?.start && s.date < window.start);
  const inWindow = windowSessions || [];
  if (!inWindow.length) {
    return { kind: 'insufficient', detail: 'Aucune séance dans la fenêtre', stance: 'indeterminate' };
  }
  const firstEver = beforeWindow.length === 0;
  const span =
    inWindow.length >= 2
      ? daysBetween(inWindow[0].date, inWindow[inWindow.length - 1].date)
      : 0;

  if (!firstEver && beforeWindow.length) {
    const gap = daysBetween(beforeWindow[beforeWindow.length - 1].date, inWindow[0].date);
    if (gap != null && gap >= 21) {
      return {
        kind: 'returning',
        detail: `Réapparition après ${gap} jours`,
        gapDays: gap,
        sessionsInWindow: inWindow.length,
        firstEver: false,
        stance: 'established'
      };
    }
    return {
      kind: 'already_known',
      detail: 'Exercice déjà présent dans l’historique avant la fenêtre',
      sessionsInWindow: inWindow.length,
      firstEver: false,
      stance: 'established'
    };
  }

  if (inWindow.length === 1) {
    return {
      kind: 'first_session',
      detail: firstEver
        ? 'Première séance connue dans l’historique disponible'
        : 'Une seule séance dans la fenêtre',
      sessionsInWindow: 1,
      firstEver,
      stance: 'established'
    };
  }

  // Installation durable : ≥3 séances sur ≥14 jours
  if (inWindow.length >= 3 && span != null && span >= 14) {
    const vols = inWindow.map((s) => s.totalReps);
    const risingOrFlat = vols[vols.length - 1] >= vols[0] * 0.9;
    return {
      kind: risingOrFlat ? 'installed' : 'installing_irregular',
      detail: `${inWindow.length} séances sur ${span} jours`,
      sessionsInWindow: inWindow.length,
      spanDays: span,
      firstEver,
      stance: risingOrFlat ? 'probable' : 'watch',
      stage: risingOrFlat ? 'durable_integration' : 'installing'
    };
  }

  // Installation progressive : ≥3 séances mais fenêtre encore courte
  if (inWindow.length >= 3 && span != null && span >= 7) {
    return {
      kind: 'installing',
      detail: `${inWindow.length} séances sur ${span} jours — installation progressive, pas encore une habitude durable`,
      sessionsInWindow: inWindow.length,
      spanDays: span,
      firstEver,
      stance: 'probable',
      stage: 'installing'
    };
  }

  // Deux séances espacées = répétition du format / de la présence, PAS une installation
  if (inWindow.length >= 2 && span != null && span >= 7) {
    return {
      kind: 'repeated',
      detail: `${inWindow.length} séances sur ${span} jours — répétition du format, trop tôt pour parler d’installation durable`,
      sessionsInWindow: inWindow.length,
      spanDays: span,
      firstEver,
      stance: 'probable',
      stage: 'repetition'
    };
  }

  return {
    kind: 'first_cluster',
    detail: `${inWindow.length} séances rapprochées`,
    sessionsInWindow: inWindow.length,
    spanDays: span,
    firstEver,
    stance: 'watch',
    stage: 'appearance'
  };
}

/** Familles témoins compatibles (pompes ↔ dips ↔ développé). */
function relatedFamilies(fam) {
  if (fam === 'pushup' || fam === 'push') return new Set(['pushup', 'push']);
  if (fam === 'pull') return new Set(['pull']);
  if (fam === 'legs') return new Set(['legs']);
  return fam && fam !== 'other' ? new Set([fam]) : new Set();
}

function analyzePeers(
  snapshot,
  exerciseId,
  name,
  window,
  getExerciseNameById,
  allSessionsForSubject,
  shapeHint = null
) {
  const fam = movementFamily(exerciseId, name, getExerciseNameById);
  const famSet = relatedFamilies(fam);
  if (!famSet.size) {
    return { available: false, reason: 'Famille de mouvement non classée', verdict: 'insufficient', items: [] };
  }

  const subjectLabel = normalizeExerciseLabel(name);
  const lifetime = collectLifetimeRepHistory(snapshot, window?.end || null);
  const items = [];
  const skippedSameLabel = [];
  for (const [exId, rows] of lifetime.entries()) {
    if (String(exId) === String(exerciseId)) continue;
    const peerName = resolveUserFacingExerciseName(exId, getExerciseNameById);
    if (!peerName || peerName === 'un mouvement') continue;
    // Identité stable : un même libellé + id différent = variante ambiguë, pas un témoin
    if (subjectLabel && normalizeExerciseLabel(peerName) === subjectLabel) {
      skippedSameLabel.push({ exerciseId: String(exId), name: peerName, reason: 'same_display_name_different_id' });
      continue;
    }
    const peerFam = movementFamily(exId, peerName, getExerciseNameById);
    if (!famSet.has(peerFam)) continue;

    const inWin = (rows || []).filter((r) => isDateInRecapWindow(r.date, window));
    if (inWin.length < 3) continue;
    const mid = Math.floor(inWin.length / 2);
    const early = mean(inWin.slice(0, Math.max(1, mid)).map((r) => r.reps));
    const late = mean(inWin.slice(Math.max(1, mid)).map((r) => r.reps));
    const delta = pctDelta(early, late);
    const stable = delta != null && Math.abs(delta) <= 15;
    items.push({
      exerciseId: String(exId),
      name: peerName,
      sessions: inWin.length,
      earlyMean: round1(early),
      lateMean: round1(late),
      deltaPct: delta,
      stable
    });
  }

  items.sort((a, b) => b.sessions - a.sessions);
  // Dédupe entre témoins : un même libellé affiché ne doit apparaître qu’une fois (garde le + de séances)
  const seenPeerLabels = new Set();
  const deduped = [];
  const skippedPeerDupLabels = [];
  for (const it of items) {
    const lab = normalizeExerciseLabel(it.name);
    if (lab && seenPeerLabels.has(lab)) {
      skippedPeerDupLabels.push({
        exerciseId: it.exerciseId,
        name: it.name,
        reason: 'duplicate_peer_display_name'
      });
      continue;
    }
    if (lab) seenPeerLabels.add(lab);
    deduped.push(it);
  }
  const top = deduped.slice(0, 4);
  if (!top.length) {
    return {
      available: false,
      reason: skippedSameLabel.length || skippedPeerDupLabels.length
        ? 'Pas assez de témoins comparables après exclusion des homonymes (même nom, autre id)'
        : 'Pas assez de témoins comparables (≥3 séances)',
      verdict: 'insufficient',
      items: [],
      family: fam,
      skippedSameLabel: [...skippedSameLabel, ...skippedPeerDupLabels]
    };
  }

  const subjectInWin = (allSessionsForSubject || []).filter((s) => isDateInRecapWindow(s.date, window));
  const subjEarly = mean(subjectInWin.slice(0, Math.max(1, Math.floor(subjectInWin.length / 2))).map((s) => s.totalReps));
  const subjLate = mean(subjectInWin.slice(Math.max(1, Math.floor(subjectInWin.length / 2))).map((s) => s.totalReps));
  const subjDelta = pctDelta(subjEarly, subjLate);
  const story = shapeHint?.primaryStory || null;
  const isReboundStory = story === 'recovered' || story === 'partial_recovery' || shapeHint?.kind === 'rebound';

  const stablePeers = top.filter((p) => p.stable);
  const decliningPeers = top.filter((p) => (p.deltaPct || 0) <= -15);

  const peerPhrase = (list) =>
    list
      .slice(0, 3)
      .map((p) => {
        const level = p.lateMean != null ? `autour de ${Math.round(p.lateMean)} répétitions par séance` : 'stables';
        return `${p.name} (${level})`;
      })
      .join(' et ');

  let verdict = 'insufficient';
  let detail = '';
  if (subjDelta != null && subjDelta <= -15 && stablePeers.length >= 1 && decliningPeers.length === 0) {
    verdict = 'localized';
    detail = `Le recul reste localisé : ${peerPhrase(stablePeers)} restent du même ordre. Ce n’est donc pas une baisse générale de la famille ${
      fam === 'pushup' || fam === 'push'
        ? 'poussée'
        : fam === 'legs'
          ? 'jambes'
          : fam === 'pull'
            ? 'tirage'
            : fam
    }.`;
  } else if (subjDelta != null && subjDelta <= -15 && decliningPeers.length >= 2) {
    verdict = 'shared';
    detail = `Plusieurs mouvements comparables baissent aussi (${peerPhrase(decliningPeers)}) : le signal dépasse ce mouvement seul, sans que les données prouvent une cause unique.`;
  } else if (isReboundStory && stablePeers.length >= 1) {
    // Ne pas appeler « hausse localisée » une reprise après creux
    verdict = 'localized_recovery';
    detail = `La trajectoire (creux puis reprise) porte surtout ici, tandis que ${peerPhrase(stablePeers)} ${stablePeers.length > 1 ? 'restent' : 'reste'} stable${stablePeers.length > 1 ? 's' : ''}.`;
  } else if (subjDelta != null && subjDelta >= 15 && stablePeers.length >= 1) {
    verdict = 'localized_rise';
    detail = `La hausse porte surtout ici, tandis que ${peerPhrase(stablePeers)} ${stablePeers.length > 1 ? 'restent' : 'reste'} stable${stablePeers.length > 1 ? 's' : ''}.`;
  } else {
    verdict = 'mixed';
    detail = 'Les témoins disponibles ne permettent pas d’isoler clairement si le signal est local ou partagé.';
  }

  return {
    available: true,
    family: fam,
    relatedFamilies: [...famSet],
    skippedSameLabel: [...skippedSameLabel, ...skippedPeerDupLabels],
    verdict,
    detail,
    subjectDeltaPct: subjDelta,
    items: top,
    stance: verdict === 'localized' || verdict === 'shared' ? 'probable' : 'watch'
  };
}

function horizonPhrase(window) {
  const start = window?.start;
  const end = window?.end;
  if (!start || !end) return 'la période affichée';
  const span = Math.round((new Date(`${end}T12:00:00Z`) - new Date(`${start}T12:00:00Z`)) / 86400000) + 1;
  if (span <= 1) return "aujourd'hui";
  if (span <= 8) return 'ces 7 jours';
  if (span <= 35) return 'ces 30 jours';
  if (span <= 100) return 'ces 3 mois';
  if (span <= 200) return 'ces 6 mois';
  if (span <= 400) return 'cette année';
  return 'la période affichée';
}

/**
 * Prose partagée « exceptions récentes » — populations distinctes :
 * niveau habituel / valeurs des exceptions / moyenne d’arc tardive (si citée).
 */
function deExerciseLabel(name) {
  const n = String(name || '').trim();
  if (!n) return 'ce mouvement';
  // Élision devant voyelle / H muet courant en noms d’exercices
  if (/^[aeiouyhàâäéèêëïîôùûüAEIOUYH]/i.test(n)) return `d’${n}`;
  return `de ${n}`;
}

function formatRepeatedExceptionsMain({ shortName, shape, scopeLead = '', homonymScope = '' }) {
  const habitual = shape.precedingPlateauMedian ?? shape.earlyMean;
  const nLow = shape.declineSessionCount || shape.recentExceptionValues?.length || 0;
  const exceptionMean =
    shape.recentExceptionMean != null
      ? shape.recentExceptionMean
      : shape.recentExceptionValues?.length
        ? shape.recentExceptionValues.reduce((s, v) => s + v, 0) / shape.recentExceptionValues.length
        : null;
  const last = shape.lastPerformance;
  const lateN = shape.lateArcHalfCount || null;
  const lateMean = shape.lateMean;
  const exceptionBit =
    exceptionMean != null
      ? `${nLow} réalisation${nLow > 1 ? 's' : ''} récente${nLow > 1 ? 's' : ''} s’établissent à ≈${round1(exceptionMean)}${
          last != null ? ` (dernière : ${last})` : ''
        }`
      : `${nLow} séances récentes sous ce niveau${last != null ? ` (dernière : ${last})` : ''}`;
  const lateArcBit =
    lateMean != null &&
    exceptionMean != null &&
    lateN != null &&
    Math.abs(Number(lateMean) - Number(exceptionMean)) > 0.5
      ? `. La moyenne des ${lateN} dernières séances de l’arc (≈${lateMean}) mélange encore ces exceptions avec des séances habituelles`
      : '';
  return `${scopeLead}le niveau habituel ${deExerciseLabel(shortName)} reste autour de ≈${habitual} répétitions par séance. ${exceptionBit}${lateArcBit}, sans démontrer à lui seul un nouveau niveau durable. La récurrence de ces exceptions mérite d’être signalée, sans conclure à un palier installé.${homonymScope}`;
}

/** Mécanisme de séries admissible en prose assertive (pas sur exceptions / reconstructions). */
function admissibleSetMechanismForStory(setMechanism, shape) {
  if (!setMechanism?.available) return null;
  const story = shape?.primaryStory;
  if (story === 'repeated_recent_exceptions' || story === 'outlier_driven') {
    return null;
  }
  const auth = setMechanism.authority;
  if (
    (setMechanism.kind === 'fewer_sets_same_reps' || setMechanism.kind === 'fewer_sets_more_reps') &&
    auth &&
    auth !== 'manual'
  ) {
    return null;
  }
  return setMechanism;
}

function buildFindings({
  identity,
  volume,
  setMechanism,
  shape,
  peers,
  installation,
  mode,
  temporalScope = null,
  window = null,
  sessionsTrace = [],
  loadSeriesReps = null
}) {
  const limits = [];
  const positions = [];
  if (loadSeriesReps?.proseHint) {
    positions.push({
      claim: 'q05_load_series_reps',
      stance: loadSeriesReps.mayClaimGlobalProgress
        ? 'probable'
        : loadSeriesReps.primaryReading === 'load_up_reps_down' ||
            loadSeriesReps.primaryReading === 'load_down_reps_up'
          ? 'indeterminate'
          : 'established',
      text: loadSeriesReps.proseHint
    });
  }
  const homonym = resolveHomonymDisplay(identity, sessionsTrace, peers);
  // Titres : nom désambiguïsé si homonyme ; prose interne garde le nom court.
  const label = homonym.titleName || identity.name;
  const shortName = identity.name;

  if (!setMechanism.available) {
    limits.push({
      id: 'no_set_detail',
      text: setMechanism.reason,
      affects: 'Impossible de décomposer séries vs reps/série'
    });
  } else if (setMechanism.granularity === 'partial') {
    limits.push({
      id: 'partial_set_detail',
      text: `${setMechanism.totalsOnlySessions || 0} séance(s) n’ont qu’un total — la structure de séries n’est pas connue partout`,
      affects: 'Ne pas généraliser l’évolution des reps/série à toute la trajectoire'
    });
  }
  if ((peers.skippedSameLabel || []).length) {
    limits.push({
      id: 'peer_same_label_excluded',
      text: `Témoin(s) exclus pour homonymie (même nom affiché, autre id) : ${(peers.skippedSameLabel || [])
        .map((p) => p.name || 'variante')
        .join(', ')}`,
      affects: 'Comparaison fondée sur des identifiants stables uniquement'
    });
  }
  // Limite « une séance atypique » réservée au vrai outlier — pas aux exceptions répétées.
  if (shape.primaryStory === 'outlier_driven') {
    limits.push({
      id: 'outlier',
      text: 'Une séance atypique influence fortement la moyenne',
      affects: 'Ne pas conclure à une tendance durable sans la retirer'
    });
  }
  if (peers.verdict === 'insufficient') {
    limits.push({
      id: 'no_peers',
      text: peers.reason || 'Témoins insuffisants',
      affects: 'Portée (local vs global) indéterminée'
    });
  }

  let main = null;
  let mechanism = null;
  let peerScope = null;
  let implication = null;
  let titleHint = null;
  let pathNote = null;

  const arcN = shape.sessionCount || temporalScope?.arcSessionCount || volume.windowSessionCount || 0;
  const lexicon = resolveVolumeLexicon({ setMechanism, peers, ok: true });
  const volumeNoun = lexicon.maySayPerformance
    ? `tes performances en ${shortName.toLowerCase()}`
    : `ton volume de répétitions enregistré sur ${shortName.toLowerCase()}`;
  const homonymScope =
    homonym.distinctStorageLine && homonym.lastSessionDate
      ? ` Cette trajectoire (stockage distinct) s’arrête au ${homonym.lastSessionDate}${
          homonym.habitualWeekday ? ` — créneau typique : ${homonym.habitualWeekday}` : ''
        } ; une autre ligne porte le même nom sans être fusionnée.`
      : '';
  const scopeLead = (() => {
    if (!temporalScope?.interpretingWithHistory) return '';
    const before = temporalScope.contextSessionCountBeforeWindow || 0;
    const inWin = temporalScope.windowSessionCount || 0;
    if (before > 0 && inWin > 0) {
      return `Sur les ${arcN} dernières séances (dont ${before} avant la fenêtre sélectionnée, ${inWin} dedans), `;
    }
    if (before > 0) {
      return `En lisant les ${arcN} dernières séances jusqu’à la fin de la fenêtre (contexte hors fenêtre inclus), `;
    }
    return '';
  })();
  const troughDateFr = shape.trough?.date ? formatDayFr(shape.trough.date, true) : null;

  if (mode === 'emergence') {
    if (installation.kind === 'installed' || installation.kind === 'installing') {
      titleHint =
        installation.kind === 'installed'
          ? `${identity.name} s'installe dans ton entraînement`
          : `${identity.name} commence à s'installer`;
      main = {
        stance: installation.stance,
        text: `${identity.name} apparaît sur ${installation.sessionsInWindow} séances réparties sur ${installation.spanDays || '—'} jours${
          installation.firstEver ? ' — première présence connue dans l’historique disponible' : ''
        }.`
      };
    } else if (installation.kind === 'repeated') {
      titleHint = `${identity.name} : format repris, pas encore installé`;
      main = {
        stance: 'probable',
        text: `${identity.name} apparaît sur ${installation.sessionsInWindow} séances réparties sur ${installation.spanDays || '—'} jours${
          installation.firstEver ? ' — première présence connue dans l’historique disponible' : ''
        }. C’est une répétition du format, pas encore une installation durable dans le programme.`
      };
    } else if (installation.kind === 'first_session') {
      titleHint = homonym.distinctStorageLine
        ? `${label} : une ligne, une séance`
        : `${shortName} entre dans ton historique`;
      main = {
        stance: 'established',
        text: homonym.distinctStorageLine
          ? `Cette ligne de ${shortName} n’a qu’une séance dans la période (${volume.windowTotal} répétitions). Une autre ligne porte le même nom sans équivalence démontrée : elles restent séparées.`
          : installation.firstEver
            ? `Tu enregistres ${shortName} pour la première fois dans l’historique disponible : ${volume.windowTotal} répétitions sur cette séance.`
            : `Une seule séance de ${shortName} dans la période (${volume.windowTotal} répétitions).`
      };
      implication = {
        stance: 'probable',
        text: 'Reproduire ce volume sur la prochaine séance confirme le départ ; augmenter tout de suite le total mélangerait l’apprentissage du geste et une dose nouvelle.'
      };
    } else if (installation.kind === 'returning') {
      titleHint = `${identity.name} ${
        /\b(pompes|dips|tractions|relevés|extensions|hyperextensions|oiseaux|développés)\b/i.test(
          String(identity.name || '')
        )
          ? 'reviennent'
          : 'revient'
      } après une interruption`;
      const returnTotal = volume.windowTotal;
      const returnPerSession =
        volume.windowSessionCount > 0
          ? round1(returnTotal / volume.windowSessionCount)
          : volume.firstSessionTotal;
      const priorMean =
        volume.prevComparable != null && volume.prevSessionCount > 0
          ? round1(volume.prevComparable / volume.prevSessionCount)
          : null;
      const vsPrior =
        priorMean != null && priorMean > 0 && returnPerSession != null
          ? Math.round((returnPerSession / priorMean) * 100)
          : null;
      let returnScheme = '';
      if (setMechanism.available && setMechanism.after) {
        const a = setMechanism.after;
        const b = setMechanism.before;
        if (a.setCount != null && a.perSet != null) {
          const lateSample = (a.sample || []).map((s) => s.scheme).filter(Boolean);
          const impliedTotal =
            Number(a.setCount) > 0 && Number(a.perSet) > 0
              ? Math.round(Number(a.setCount) * Number(a.perSet))
              : null;
          const actualReturn =
            returnPerSession != null
              ? returnPerSession
              : returnTotal != null
                ? returnTotal
                : null;
          const mismatch =
            impliedTotal != null &&
            actualReturn != null &&
            Math.abs(impliedTotal - actualReturn) >= Math.max(3, impliedTotal * 0.12);
          if (mismatch) {
            returnScheme = ` Total de reprise : ${Math.round(actualReturn)} répétitions`;
            if (b?.setCount != null && b?.perSet != null) {
              returnScheme += ` (format antérieur observé ≈ ${b.setCount} × ${b.perSet}`;
              returnScheme += impliedTotal
                ? ` ; schéma médian de reprise ≈ ${a.setCount} × ${a.perSet} ≠ total saisi)`
                : ')';
            } else if (lateSample.length === 1) {
              returnScheme += ` · séries saisies : ${lateSample[0]}`;
            }
          } else {
            returnScheme =
              b?.setCount != null && b?.perSet != null
                ? ` Format habituel environ ${b.setCount} × ${b.perSet}, reprise en environ ${a.setCount} × ${a.perSet}`
                : ` Format de reprise observé : environ ${a.setCount} × ${a.perSet}`;
            if (lateSample.length === 1 && lateSample[0] !== `${a.setCount}×${a.perSet}`) {
              returnScheme += ` (${lateSample[0]})`;
            }
          }
        }
      }
      const vsBit =
        vsPrior != null
          ? `, soit ${vsPrior} % du volume moyen des séances antérieures (≈${priorMean} reps/séance)`
          : '';
      main = {
        stance: 'established',
        text: `${identity.name} : ${installation.detail}. La reprise totalise ${returnTotal} répétitions sur ${
          volume.windowSessionCount || 1
        } séance${(volume.windowSessionCount || 1) > 1 ? 's' : ''}${vsBit}.${
          returnScheme ? `${returnScheme}.` : ''
        }`.replace(/\.\./g, '.')
      };
      if (setMechanism.available && setMechanism.before && setMechanism.after) {
        const lostSets =
          setMechanism.before.setCount != null &&
          setMechanism.after.setCount != null &&
          setMechanism.after.setCount < setMechanism.before.setCount;
        const lostPerSet =
          setMechanism.before.perSet != null &&
          setMechanism.after.perSet != null &&
          setMechanism.after.perSet < setMechanism.before.perSet;
        if (lostSets || lostPerSet) {
          mechanism = {
            stance: 'probable',
            text: lostSets && lostPerSet
              ? 'La baisse de volume vient à la fois d’une série en moins et de répétitions par série plus basses.'
              : lostSets
                ? 'La baisse de volume vient surtout de la perte d’une série, pas d’un effondrement des répétitions par série.'
                : 'Le nombre de séries tient ; ce qui baisse, ce sont surtout les répétitions par série.'
          };
        } else if (setMechanism.detail) {
          mechanism = {
            stance: setMechanism.stance || 'established',
            text: setMechanism.detail
          };
        }
      }
    } else if (installation.kind === 'already_known') {
      const sessionsInWindow = volume.windowSessionCount || installation.sessionsInWindow || 0;
      const windowReps = volume.windowTotal;
      titleHint =
        sessionsInWindow > 1
          ? `${identity.name} : ${sessionsInWindow} séances sur ${horizonPhrase(window)}`
          : `${identity.name} : une séance sur ${horizonPhrase(window)}, exercice déjà pratiqué`;
      main = {
        stance: 'established',
        text: `${identity.name} était déjà pratiqué avant cette fenêtre. Sur ${horizonPhrase(window)} : ${sessionsInWindow} séance${sessionsInWindow > 1 ? 's' : ''}${
          windowReps ? `, ${windowReps} répétitions` : ''
        }. Ce compte est celui de la fenêtre affichée, pas celui d'une fenêtre plus longue. Ce n’est pas un retour après une longue absence.`
      };
    } else {
      titleHint = `${identity.name} dans la période`;
      main = { stance: 'indeterminate', text: installation.detail };
    }

    if (setMechanism.available && (setMechanism.kind === 'more_sets_same_reps' || setMechanism.kind === 'same_sets_more_reps')) {
      mechanism = {
        stance: setMechanism.stance,
        text: setMechanism.detail,
        maintained: setMechanism.maintained
      };
      // Ne pas promouvoir en « s'installe » avant le stade installing/installed (≥3 séances)
      if (
        setMechanism.maintained &&
        (installation.kind === 'installed' || installation.kind === 'installing') &&
        installation.sessionsInWindow >= 3
      ) {
        titleHint = `${identity.name} s'installe dans ton entraînement`;
        main = {
          stance: 'probable',
          text: `${identity.name} : tu es passé d’environ ${setMechanism.before.setCount} × ${setMechanism.before.perSet} à environ ${setMechanism.after.setCount} × ${setMechanism.after.perSet}, soit une hausse de ${setMechanism.volumeDeltaPct ?? '—'} % du volume par séance, reproduite sur les séances suivantes.`
        };
      } else if (setMechanism.maintained && installation.kind === 'repeated') {
        mechanism = {
          stance: 'probable',
          text: `Le format connu est repris (≈${setMechanism.after.setCount} × ${setMechanism.after.perSet}) : répétition, pas encore une installation durable.`,
          maintained: true
        };
      }
    }
    if (volume.prevComparable != null && volume.windowTotal > 0 && volume.prevComparable === 0 && installation.firstEver) {
      positions.push({
        claim: 'intro_vs_prev_window',
        stance: 'established',
        text: `Au total, ${volume.windowTotal} répétitions sur la période, contre aucune sur la période précédente comparable.`
      });
    }

    // Overlay shape : en emergence, l’installation seule ne doit pas écraser
    // une thèse de volume déjà démontrée (exceptions, outlier, tendance nette).
    {
      const story = shape.primaryStory || 'unclear';
      if (story === 'repeated_recent_exceptions') {
        titleHint = `${label} : plusieurs séances récentes sous le niveau habituel`;
        main = {
          stance: 'probable',
          text: formatRepeatedExceptionsMain({ shortName, shape, scopeLead, homonymScope })
        };
      } else if (story === 'outlier_driven' || shape.withoutAtypical?.kind === 'outlier_driven') {
        titleHint = `${label} : une séance atypique, pas encore une tendance`;
        const plateauBit =
          shape.terminalPunctualDrop && shape.precedingPlateauMedian != null
            ? `Après ${Math.max(0, (shape.sessionCount || 1) - 1)} séances autour de ${shape.precedingPlateauMedian} répétitions, la dernière descend à ${shape.lastPerformance}. Cette baisse ponctuelle réduit la moyenne récente (≈${shape.lateMean}), sans permettre de conclure à un recul installé.`
            : shape.terminalPunctualRise && shape.precedingPlateauMedian != null
              ? `Après un plateau autour de ${shape.precedingPlateauMedian} répétitions, une séance monte à ${shape.lastPerformance}. Écart ponctuel, pas une hausse installée.`
              : `l’écart sur ${shortName} (≈${shape.earlyMean} → ≈${shape.lateMean} répétitions par séance) est surtout tiré par une séance hors norme ; sans elle, la tendance nette disparaît.`;
        main = {
          stance: 'watch',
          text: `${scopeLead}${plateauBit}${homonymScope}`
        };
      }
    }
  } else {
    // ——— progress : bilan primaryStory d’abord, path ensuite ———
    const story = shape.primaryStory || 'unclear';
    const almostHalf = shape.deltaPct != null && shape.deltaPct <= -40;
    const troughBit =
      shape.trough?.value != null && (shape.path || '').includes('partial_recovery')
        ? ` Après un creux vers ${shape.trough.value} répétitions${
            troughDateFr ? ` (${troughDateFr})` : ''
          }, le niveau remonte vers ${shape.lateMean}, mais reste en retrait du départ.`
        : shape.path === 'decline_then_full_recovery'
          ? ` Un creux vers ${shape.trough?.value ?? '—'} a été suivi d’un retour près du niveau de départ.`
          : '';

    if (story === 'repeated_recent_exceptions') {
      titleHint = `${label} : plusieurs séances récentes sous le niveau habituel`;
      main = {
        stance: 'probable',
        text: formatRepeatedExceptionsMain({ shortName, shape, scopeLead, homonymScope })
      };
    } else if (story === 'outlier_driven' || shape.withoutAtypical?.kind === 'outlier_driven') {
      titleHint = `${label} : une séance atypique, pas encore une tendance`;
      const plateauBit =
        shape.terminalPunctualDrop && shape.precedingPlateauMedian != null
          ? `Après ${Math.max(0, (shape.sessionCount || 1) - 1)} séances autour de ${shape.precedingPlateauMedian} répétitions, la dernière descend à ${shape.lastPerformance}. Cette baisse ponctuelle réduit la moyenne récente (≈${shape.lateMean}), sans permettre de conclure à un recul installé.`
          : shape.terminalPunctualRise && shape.precedingPlateauMedian != null
            ? `Après un plateau autour de ${shape.precedingPlateauMedian} répétitions, une séance monte à ${shape.lastPerformance}. Écart ponctuel, pas une hausse installée.`
            : `l’écart sur ${shortName} (≈${shape.earlyMean} → ≈${shape.lateMean} répétitions par séance) est surtout tiré par une séance hors norme ; sans elle, la tendance nette disparaît.`;
      main = {
        stance: 'watch',
        text: `${scopeLead}${plateauBit}${homonymScope}`
      };
    } else if (story === 'net_decline' || story === 'partial_recovery') {
      titleHint = almostHalf
        ? `${label} : presque deux fois moins de répétitions par séance`
        : story === 'partial_recovery'
          ? `${label} : recul net malgré une reprise partielle`
          : `${label} : le volume par séance recule`;
      main = {
        stance: shape.path === 'progressive_decline' || shape.kind === 'steady_decline' ? 'established' : 'probable',
        text: `${scopeLead}${volumeNoun} ${
          lexicon.maySayPerformance ? 'sont passées' : 'est passé'
        } d’environ ${shape.earlyMean} à ${shape.lateMean} répétitions par séance${
          shape.deltaPct != null ? `, soit ${shape.deltaPct} %` : ''
        }${shape.absDelta != null ? ` (${shape.absDelta > 0 ? '+' : ''}${shape.absDelta} reps)` : ''}${
          arcN >= 3 ? ` sur ${arcN} séances` : ''
        }.${troughBit}`
      };
      if (shape.path === 'decline_then_partial_recovery') {
        pathNote = {
          stance: 'probable',
          text: `Le chemin n’est pas une baisse monotone seule : il y a eu un creux puis une reprise partielle ; le niveau final reste toutefois sous le départ.`
        };
      }
    } else if (story === 'recovered') {
      const lastPerf = shape.lastPerformance ?? shape.referenceLevels?.lastPerformance;
      const troughVal = shape.trough?.value ?? '—';
      const troughDate = troughDateFr ? ` (${troughDateFr})` : '';
      titleHint = `${label} : recul puis retour au niveau de départ`;
      main = {
        stance: 'probable',
        text: `${scopeLead}${shortName} est passé par un creux (≈${troughVal}${troughDate}) puis la dernière séance est revenue à ≈${lastPerf} répétitions, proche du départ de l’arc (≈${shape.earlyMean}). La moyenne des dernières séances de l’arc (≈${shape.lateMean}) mélange encore creux et reprise : ce n’est pas le niveau final.${homonymScope}`
      };
    } else if (story === 'net_rise') {
      titleHint = `${label} : le volume par séance progresse`;
      main = {
        stance: 'probable',
        text: `${scopeLead}${shortName} : d’environ ${shape.earlyMean} à ${shape.lateMean} répétitions par séance (${shape.deltaPct} %)${
          arcN >= 3 ? ` sur ${arcN} séances` : ''
        }.${homonymScope}`
      };
    } else if (story === 'plateau') {
      titleHint = `${label} : niveau récemment stable`;
      main = {
        stance: 'probable',
        text: `${scopeLead}le volume par séance de ${shortName} reste autour de ≈${shape.lateMean} répétitions, avec peu de variation d’une séance à l’autre.${homonymScope}`
      };
    } else if (story === 'fluctuation_no_trend') {
      titleHint = `${label} : volume sans tendance nette`;
      main = {
        stance: 'probable',
        text: `${scopeLead}les séances de ${shortName} oscillent autour de ≈${shape.lateMean} répétitions sans direction early→late claire (variabilité inter-séances, pas un plateau plat).${homonymScope}`
      };
    } else {
      titleHint = `${label} : évolution irrégulière`;
      main = {
        stance: 'indeterminate',
        text: `${scopeLead}les séances de ${shortName} ne dessinent pas une tendance nette (${shape.detail}).${homonymScope}`
      };
    }

    {
      const admissibleMech = admissibleSetMechanismForStory(setMechanism, shape);
      if (admissibleMech) {
        mechanism = {
          stance: admissibleMech.stance,
          text: admissibleMech.detail,
          kind: admissibleMech.kind
        };
      } else if (
        shape.primaryStory === 'repeated_recent_exceptions' &&
        setMechanism?.available &&
        setMechanism.authority &&
        setMechanism.authority !== 'manual'
      ) {
        mechanism = {
          stance: 'watch',
          text:
            'La structure exacte de certaines séances (nombre de séries) reste incertaine sur des journaux reconstruits — seuls les totaux de répétitions sont certains.',
          kind: 'set_structure_uncertain'
        };
      } else if (volume?.attribution?.detail) {
        mechanism = {
          stance: volume.attribution.stance || 'probable',
          text: volume.attribution.detail,
          kind: volume.attribution.kind
        };
      }
    }

    if (
      peers.available &&
      (peers.verdict === 'localized' ||
        peers.verdict === 'shared' ||
        peers.verdict === 'localized_rise' ||
        peers.verdict === 'localized_recovery')
    ) {
      peerScope = { stance: peers.stance, text: peers.detail, verdict: peers.verdict };
    }

    // Implication : règles explicites, cible = niveau récent observé (pas de milieu inventé)
    const netDown = story === 'net_decline' || story === 'partial_recovery';
    const netUp = story === 'net_rise';
    if ((main?.stance === 'established' || main?.stance === 'probable') && shape.lateMean != null) {
      if (netDown && shape.deltaPct != null && shape.deltaPct <= -20 && peers.verdict === 'localized') {
        const recent = Math.max(1, Math.round(shape.lateMean));
        implication = {
          stance: 'probable',
          ruleId: 'stabilize_at_recent_level_when_localized_decline',
          text: `Plutôt que d’augmenter la difficulté, conserve les mêmes conditions d’exécution et cherche d’abord à stabiliser le volume récent observé (autour de ${recent} répétitions par séance) avant de remonter. Ne confonds pas une hausse éventuelle d’activité globale avec une progression sur ce mouvement.`
        };
      } else if (netDown && shape.deltaPct != null && shape.deltaPct <= -20 && peers.verdict === 'shared') {
        implication = {
          stance: 'watch',
          ruleId: 'shared_decline_no_isolate_fix',
          text: `Plusieurs mouvements comparables reculent aussi : traiter ce signal comme une baisse de famille, pas comme un problème isolé à ce mouvement.`
        };
      } else if (netUp && shape.deltaPct != null && shape.deltaPct >= 15) {
        const recent = Math.max(1, Math.round(shape.lateMean));
        implication = {
          stance: 'watch',
          ruleId: 'hold_recent_raised_volume',
          text: `Consolide d’abord le volume récent observé (autour de ${recent} répétitions par séance) avant d’ajouter une dose nouvelle.`
        };
      } else if (story === 'recovered') {
        implication = {
          stance: 'watch',
          ruleId: 'hold_after_full_recovery',
          text: `Le retour près du niveau de départ est confirmé sur les séances récentes : le maintenir sur les prochaines séances avant de changer la dose.`
        };
      }
    }
  }

  if (main) positions.push({ claim: 'main', ...main });
  if (pathNote) positions.push({ claim: 'path', ...pathNote });
  if (mechanism) positions.push({ claim: 'mechanism', ...mechanism });
  if (peerScope) positions.push({ claim: 'peers', ...peerScope });
  if (implication) positions.push({ claim: 'implication', ...implication });

  return {
    titleHint,
    main,
    pathNote,
    mechanism,
    peerScope,
    implication,
    limits,
    positions,
    primaryStory: shape.primaryStory || null,
    path: shape.path || null,
    homonymDisplay: homonym
  };
}

/**
 * @param {object} opts
 * @param {object} opts.snapshot
 * @param {string|number} opts.exerciseId
 * @param {string} opts.exerciseName
 * @param {{start?:string,end?:string}} opts.window
 * @param {function} [opts.getExerciseNameById]
 * @param {'emergence'|'progress'} [opts.mode]
 */
export function buildExerciseTrajectory({
  snapshot,
  exerciseId,
  exerciseName,
  window,
  getExerciseNameById = null,
  mode = 'progress',
  computeScope = null
} = {}) {
  const id = String(exerciseId || '');
  const name = userFacingExerciseLabel(
    exerciseName || resolveUserFacingExerciseName(id, getExerciseNameById),
    id
  );
  const exclusions = [];
  const diagnostics = { missing: [], contradictions: [] };

  if (!snapshot || !id || !window?.end) {
    return {
      ok: false,
      reason: 'snapshot, exerciseId ou window.end manquant',
      identity: { id, name },
      exclusions,
      diagnostics
    };
  }

  if (computeScope?.memoTrajectory) {
    const key = computeScope.trajectoryKey?.(id, window, mode);
    if (key) {
      return computeScope.memoTrajectory(key, () =>
        buildExerciseTrajectoryUncached({
          snapshot,
          exerciseId: id,
          exerciseName: name,
          window,
          getExerciseNameById,
          mode
        })
      );
    }
  }

  return buildExerciseTrajectoryUncached({
    snapshot,
    exerciseId: id,
    exerciseName: name,
    window,
    getExerciseNameById,
    mode
  });
}

function buildExerciseTrajectoryUncached({
  snapshot,
  exerciseId,
  exerciseName,
  window,
  getExerciseNameById = null,
  mode = 'progress'
}) {
  const id = String(exerciseId || '');
  const name = String(exerciseName || '');
  const exclusions = [];
  const diagnostics = { missing: [], contradictions: [] };

  const allSessions = buildSessionList(snapshot, id, window);
  const windowSessions = allSessions.filter((s) => isDateInRecapWindow(s.date, window));
  const prevWin = previousWindow(window);
  const prevSessions = prevWin
    ? allSessions.filter((s) => isDateInRecapWindow(s.date, prevWin))
    : [];

  // Enrichissement optionnel (noms / schéma) sans inventer de séries
  try {
    const enriched = collectEnrichedExerciseHistory(snapshot, id, { end: window.end }, getExerciseNameById);
    const byDate = new Map(enriched.map((e) => [e.dateYmd, e]));
    windowSessions.forEach((s) => {
      const e = byDate.get(s.date);
      if (e && !s.setsTrusted && e.source === 'structured' && e.sets?.length > 1) {
        // déjà couvert par readTrustedSessionSets
      }
    });
  } catch {
    /* ignore */
  }

  if (!windowSessions.length && !allSessions.length) {
    diagnostics.missing.push('Aucune séance cochée pour cet exercice');
  }

  windowSessions.forEach((s) => {
    if (s.contradiction) {
      diagnostics.contradictions.push({
        date: s.date,
        text: 'Total agrégé ≠ somme des séries structurées'
      });
    }
  });

  const windowTotals = windowSessions.map((s) => s.totalReps);
  const windowSpan = window?.start ? daysBetween(window.start, window.end) : null;
  const shortWindow = windowSpan != null && windowSpan <= 10;

  // Arc d’interprétation : dernières séances ≤ fin de fenêtre (contexte hors fenêtre si besoin)
  const cappedLifetime = allSessions.filter((s) => !window?.end || s.date <= window.end);
  const arcSessions =
    mode === 'progress'
      ? cappedLifetime.slice(-Math.max(8, shortWindow ? 8 : 5))
      : windowSessions.length >= 2
        ? windowSessions
        : cappedLifetime.slice(-8);
  const contextBefore = arcSessions.filter((s) => window?.start && s.date < window.start);
  // Vrai dès que l’arc consomme des séances antérieures à la fenêtre sélectionnée
  const interpretingWithHistory = mode === 'progress' && contextBefore.length > 0;

  const prevTotals = prevSessions.map((s) => s.totalReps);
  const prevMean = prevTotals.length ? mean(prevTotals) : null;
  const volumeBase = {
    windowSessionCount: windowSessions.length,
    lifetimeSessionCount: allSessions.length,
    windowTotal: windowTotals.reduce((s, n) => s + n, 0),
    prevComparable: prevSessions.reduce((s, n) => s + n.totalReps, 0),
    prevSessionCount: prevSessions.length,
    /** Moyenne des séances DANS la fenêtre sélectionnée uniquement */
    meanPerSession: round1(mean(windowTotals)),
    medianPerSession: round1(median(windowTotals)),
    firstSessionTotal: windowSessions[0]?.totalReps ?? null,
    lastSessionTotal: windowSessions[windowSessions.length - 1]?.totalReps ?? null,
    frequencyPerWeek:
      windowSessions.length >= 2 && window?.start
        ? round1(
            (windowSessions.length / Math.max(1, daysBetween(window.start, window.end) + 1)) * 7
          )
        : null
  };
  const volume = {
    ...volumeBase,
    attribution: classifyVolumeAttribution({
      ...volumeBase,
      prevMeanPerSession: prevMean
    })
  };

  const shapeSource = mode === 'progress' && arcSessions.length >= 2 ? arcSessions : windowSessions;
  const shape = classifyShape(
    shapeSource.map((s) => s.totalReps),
    shapeSource
  );

  const mechSource =
    mode === 'progress' && arcSessions.length >= 2
      ? arcSessions
      : windowSessions.length >= 2
        ? windowSessions
        : allSessions;
  const setMechanism = classifySetMechanism(mechSource, {
    troughDate: shape?.trough?.date || null
  });

  const temporalScope = {
    windowStart: window.start || null,
    windowEnd: window.end || null,
    windowSpanDays: windowSpan,
    windowSessionCount: windowSessions.length,
    windowDates: windowSessions.map((s) => s.date),
    contextSessionCountBeforeWindow: contextBefore.length,
    contextDatesBeforeWindow: contextBefore.map((s) => s.date),
    arcSessionCount: arcSessions.length,
    arcStartDate: arcSessions[0]?.date || null,
    arcEndDate: arcSessions[arcSessions.length - 1]?.date || null,
    interpretingWithHistory,
    /** Séances dans la fenêtre vs utilisées seulement comme contexte */
    distinction:
      interpretingWithHistory
        ? 'events_in_window_plus_pre_window_context'
        : 'window_or_full_arc_aligned'
  };

  const installation = classifyInstallation(allSessions, windowSessions, window);
  const peers = analyzePeers(
    snapshot,
    id,
    name,
    window,
    getExerciseNameById,
    allSessions,
    shape
  );

  const identity = {
    id,
    name,
    family: peers.family || movementFamily(id, name, getExerciseNameById),
    status: installation.kind,
    firstEver: Boolean(installation.firstEver)
  };

  if (!setMechanism.available) exclusions.push({ id: 'sets', reason: setMechanism.reason });
  if (!peers.available) exclusions.push({ id: 'peers', reason: peers.reason });

  const sessionsTrace = arcSessions.slice(-40);
  let loadSeriesReps = enrichTrajectoryWithLoadSeriesReps({
    snapshot,
    exerciseId: id,
    sessions: mechSource,
    setMechanism,
    volumeAttribution: volume.attribution || null,
    unit: 'reps'
  });
  // Q06 — une progression dimensionnelle hors fenêtre sélectionnée n’est pas publiable ici.
  if (loadSeriesReps && !(Number(volume.windowSessionCount) > 0)) {
    loadSeriesReps = {
      ...loadSeriesReps,
      mayClaimGlobalProgress: false,
      mayClaimGlobalRegression: false,
      windowGate: 'no_sessions_in_selected_window',
      proseHint: null
    };
  }

  const findings = buildFindings({
    identity,
    volume,
    setMechanism,
    shape,
    peers,
    installation,
    mode,
    temporalScope,
    window,
    sessionsTrace,
    loadSeriesReps
  });
  const homonymDisplay = resolveHomonymDisplay(identity, sessionsTrace, peers);

  const trajectory = {
    ok: true,
    mode,
    identity: {
      ...identity,
      displayName: homonymDisplay.titleName,
      distinctStorageLine: homonymDisplay.distinctStorageLine,
      habitualWeekday: homonymDisplay.habitualWeekday,
      lastSessionDate: homonymDisplay.lastSessionDate
    },
    homonymDisplay,
    windows: {
      selected: window,
      previousComparable: prevWin,
      lifetimeEnd: window.end
    },
    temporalScope,
    sessions: {
      inWindow: windowSessions,
      previous: prevSessions,
      lifetime: allSessions,
      interpretationArc: arcSessions,
      // cap pour metrics/console
      trace: sessionsTrace
    },
    volume,
    setMechanism,
    loadSeriesReps,
    shape,
    peers,
    installation,
    findings,
    exclusions,
    diagnostics
  };
  trajectory.composedEvidence = buildComposedEvidenceFromTrajectory(trajectory, {
    volumeAttribution: volume.attribution
  });
  return trajectory;
}

/** Preuve lisible (jamais de codes internes type LOCALIZED_RECOVERY dans l’UI). */
function formatPeerVerdictEvidenceFr(verdict) {
  const v = String(verdict || '');
  switch (v) {
    case 'LOCALIZED_RECOVERY':
    case 'localized_recovery':
      return 'autres mouvements stables';
    case 'LOCALIZED_DECLINE':
    case 'localized_decline':
      return 'recul localisé vs témoins';
    case 'SHARED_RISE':
    case 'shared_rise':
      return 'hausse partagée avec des mouvements proches';
    case 'SHARED_DECLINE':
    case 'shared_decline':
      return 'baisse partagée avec des mouvements proches';
    case 'INSUFFICIENT':
    case 'insufficient':
      return null;
    default:
      // Ne pas exposer un code technique brut.
      return /^[A-Z0-9_]+$/.test(v) ? null : v;
  }
}

/**
 * Rédige titre/body/evidence à partir d’une trajectoire structurée.
 * Aucun recalcul statistique ici.
 */
export function renderExerciseTrajectoryCopy(trajectory, { legacyBits = {} } = {}) {
  if (!trajectory?.ok) {
    return {
      title: legacyBits.title || null,
      body: legacyBits.body || null,
      evidence: legacyBits.evidence || null,
      usedTrajectory: false
    };
  }

  const f = trajectory.findings || {};
  const name = trajectory.identity?.name || 'Cet exercice';
  const title = f.titleHint || legacyBits.title || name;
  const mainText = f.main?.text || '';
  const mechText = f.mechanism?.text || '';
  const alreadyHasScheme = /\d+\s*×\s*\d+/.test(mainText) || /\d+\s*×\s*\d+/.test(mechText);

  let mechanism = null;
  if (mechText && !alreadyHasScheme) {
    mechanism = mechText;
  } else if (
    !alreadyHasScheme &&
    !mechText &&
    trajectory.setMechanism?.available &&
    trajectory.setMechanism.before &&
    trajectory.setMechanism.after
  ) {
    const b = trajectory.setMechanism.before;
    const a = trajectory.setMechanism.after;
    if (b.setCount != null && a.setCount != null && b.perSet != null && a.perSet != null) {
      mechanism = `Le volume par séance passe d’environ ${b.setCount} × ${b.perSet} à environ ${a.setCount} × ${a.perSet}${
        trajectory.setMechanism.volumeDeltaPct != null
          ? ` (${trajectory.setMechanism.volumeDeltaPct} %)`
          : ''
      }${trajectory.setMechanism.maintained ? ', et ce format se maintient sur les séances suivantes' : ''}`;
    }
  } else if (mechText && alreadyHasScheme && !mainText.includes(mechText.slice(0, 24))) {
    if (!/\d+\s*×\s*\d+/.test(mechText)) mechanism = mechText;
  }

  const scopeParts = [];
  if (f.pathNote?.text) scopeParts.push(f.pathNote.text);
  if (f.peerScope?.text) scopeParts.push(f.peerScope.text);
  const q05Pos = (f.positions || []).find((p) => p.claim === 'q05_load_series_reps');
  if (q05Pos?.text) scopeParts.push(q05Pos.text);
  else if (trajectory.loadSeriesReps?.proseHint) scopeParts.push(trajectory.loadSeriesReps.proseHint);
  const introClaim = (f.positions || []).find((p) => p.claim === 'intro_vs_prev_window');
  if (introClaim?.text && !String(mainText).includes(String(trajectory.volume.windowTotal))) {
    scopeParts.push(introClaim.text);
  }

  let limit = null;
  const hardLimit = (f.limits || []).find((l) => l.id === 'outlier' || l.id === 'no_set_detail');
  if (hardLimit && f.main?.stance === 'indeterminate') {
    limit = hardLimit.text;
  } else if (
    hardLimit?.id === 'no_set_detail' &&
    !trajectory.setMechanism?.available &&
    trajectory.mode === 'progress'
  ) {
    limit = 'Sans détail de séries, on lit le volume par séance, pas la structure interne';
  }

  const reading = composeAnalyticalReading({
    titleThesis: title,
    constat: mainText || null,
    mechanism,
    scope: scopeParts.length ? scopeParts.join(' ') : null,
    implication: f.implication?.text || null,
    limit
  });

  const rawStory = trajectory.shape?.primaryStory || trajectory.shape?.path || null;
  // Ne jamais exposer les labels techniques unclear / insufficient dans l’UI.
  const storyChip =
    rawStory && !/^(unclear|insufficient|indeterminate)$/i.test(String(rawStory))
      ? String(rawStory).replace(/_/g, ' ')
      : null;
  const shape = trajectory.shape || {};
  const outlierEvidence =
    shape.terminalPunctualDrop || shape.terminalPunctualRise || shape.primaryStory === 'outlier_driven'
      ? (() => {
          const plateau = shape.precedingPlateauMedian;
          const last = shape.lastPerformance;
          const nPrev = Math.max(0, (shape.sessionCount || 1) - 1);
          if (plateau != null && last != null && nPrev >= 1) {
            return `${nPrev}×≈${Math.round(plateau)} → 1×${Math.round(last)}`;
          }
          return null;
        })()
      : null;
  const evidenceParts = outlierEvidence
    ? [outlierEvidence, 'baisse ponctuelle']
    : [
        trajectory.temporalScope?.interpretingWithHistory
          ? `arc ${trajectory.temporalScope.arcSessionCount} (fenêtre ${trajectory.temporalScope.windowSessionCount})`
          : trajectory.volume.windowSessionCount != null
            ? `${trajectory.volume.windowSessionCount} séances`
            : null,
        storyChip,
        shape.deltaPct != null ? `${shape.deltaPct} %` : null,
        trajectory.setMechanism?.available
          ? `${trajectory.setMechanism.before?.setCount}×${trajectory.setMechanism.before?.perSet}→${trajectory.setMechanism.after?.setCount}×${trajectory.setMechanism.after?.perSet}`
          : null,
        trajectory.peers?.verdict && trajectory.peers.verdict !== 'insufficient'
          ? formatPeerVerdictEvidenceFr(trajectory.peers.verdict)
          : null
      ].filter(Boolean);

  return {
    title: reading.title,
    body: reading.body || legacyBits.body || '',
    evidence: evidenceParts.join(' · ') || legacyBits.evidence || '',
    usedTrajectory: true,
    readingBeats: reading.beats,
    trajectorySummary: {
      installation: trajectory.installation?.kind,
      shape: trajectory.shape?.kind,
      path: trajectory.shape?.path || null,
      primaryStory: trajectory.shape?.primaryStory || null,
      setMechanism: trajectory.setMechanism?.available ? trajectory.setMechanism.kind : null,
      peers: trajectory.peers?.verdict || null,
      implicationRule: f.implication?.ruleId || null,
      temporalScope: trajectory.temporalScope || null,
      stances: (f.positions || []).map((p) => `${p.claim}:${p.stance}`)
    }
  };
}

/** Sérialisation légère pour metrics / console (pas de duplication massive). */
export function trajectoryToMetrics(trajectory) {
  if (!trajectory?.ok) return { trajectoryOk: false, trajectoryReason: trajectory?.reason || null };
  const richness =
    (trajectory.setMechanism?.available ? 2 : 0) +
    (trajectory.peers?.available && trajectory.peers.verdict !== 'insufficient' ? 2 : 0) +
    (trajectory.findings?.implication ? 2 : 0) +
    (trajectory.findings?.positions?.length || 0);
  const vol = trajectory.volume || {};
  const shape = trajectory.shape || {};
  const metricFacts = {
    windowTotalReps: buildMetricFact({
      value: vol.windowTotal,
      exerciseId: trajectory.identity?.id,
      subjectKey: trajectory.identity?.id ? `ex:${trajectory.identity.id}` : null,
      granularity: METRIC_GRANULARITY.TOTAL,
      unit: METRIC_UNIT.REPS,
      denominator: 'window',
      referent: METRIC_REFERENT.PRIMARY_WINDOW,
      aggregation: 'sum',
      sampleSize: vol.windowSessionCount,
      source: 'exerciseTrajectory.volume',
      reliability: 'high',
      labelFr: 'reps totales (fenêtre sélectionnée)'
    }),
    prevWindowTotalReps: buildMetricFact({
      value: vol.prevComparable,
      exerciseId: trajectory.identity?.id,
      subjectKey: trajectory.identity?.id ? `ex:${trajectory.identity.id}` : null,
      granularity: METRIC_GRANULARITY.TOTAL,
      unit: METRIC_UNIT.REPS,
      denominator: 'window',
      referent: METRIC_REFERENT.PREVIOUS_EQUAL_WINDOW,
      aggregation: 'sum',
      sampleSize: vol.prevSessionCount,
      source: 'exerciseTrajectory.volume',
      reliability: 'high',
      labelFr: 'reps totales (fenêtre précédente comparable)'
    }),
    windowMeanPerSession: buildMetricFact({
      value: vol.meanPerSession,
      exerciseId: trajectory.identity?.id,
      subjectKey: trajectory.identity?.id ? `ex:${trajectory.identity.id}` : null,
      granularity: METRIC_GRANULARITY.PER_SESSION,
      unit: METRIC_UNIT.REPS,
      denominator: 'session',
      referent: METRIC_REFERENT.PRIMARY_WINDOW,
      aggregation: 'mean',
      sampleSize: vol.windowSessionCount,
      source: 'exerciseTrajectory.volume',
      reliability: 'high',
      labelFr: 'reps/séance (fenêtre sélectionnée)'
    }),
    arcEarlyMean: buildMetricFact({
      value: shape.earlyMean,
      exerciseId: trajectory.identity?.id,
      granularity: METRIC_GRANULARITY.PER_SESSION,
      unit: METRIC_UNIT.REPS,
      denominator: 'session',
      referent: METRIC_REFERENT.ARC_EARLY_LATE,
      aggregation: 'mean_early_arc',
      source: 'exerciseTrajectory.shape',
      reliability: 'medium',
      labelFr: 'reps/séance (début d’arc)'
    }),
    arcLateMean: buildMetricFact({
      value: shape.lateMean,
      exerciseId: trajectory.identity?.id,
      granularity: METRIC_GRANULARITY.PER_SESSION,
      unit: METRIC_UNIT.REPS,
      denominator: 'session',
      referent: METRIC_REFERENT.ARC_EARLY_LATE,
      aggregation: 'mean_late_arc',
      source: 'exerciseTrajectory.shape',
      reliability: 'medium',
      labelFr: 'reps/séance (fin d’arc)'
    })
  };
  return {
    trajectoryOk: true,
    // Mission 29 — champs plats totaux (composition / claims), distincts des moyennes
    recentReps: Number.isFinite(Number(vol.windowTotal)) ? Number(vol.windowTotal) : null,
    prevReps: Number.isFinite(Number(vol.prevComparable)) ? Number(vol.prevComparable) : null,
    windowTotalReps: Number.isFinite(Number(vol.windowTotal)) ? Number(vol.windowTotal) : null,
    sessionCount: vol.windowSessionCount ?? null,
    // Alias plats pour validateurs (même population que metricFacts / volume)
    meanPerSession: Number.isFinite(Number(vol.meanPerSession)) ? Number(vol.meanPerSession) : null,
    windowMeanPerSession: Number.isFinite(Number(vol.meanPerSession))
      ? Number(vol.meanPerSession)
      : null,
    arcEarlyMean: Number.isFinite(Number(shape.earlyMean)) ? Number(shape.earlyMean) : null,
    arcLateMean: Number.isFinite(Number(shape.lateMean)) ? Number(shape.lateMean) : null,
    metricFacts,
    trajectoryMode: trajectory.mode,
    trajectoryInstallation: trajectory.installation?.kind || null,
    trajectoryShape: trajectory.shape?.kind || null,
    trajectoryPath: trajectory.shape?.path || null,
    trajectoryPrimaryStory: trajectory.shape?.primaryStory || null,
    trajectorySetMechanism: trajectory.setMechanism?.available ? trajectory.setMechanism.kind : null,
    trajectorySetAvailable: Boolean(trajectory.setMechanism?.available),
    trajectorySetGranularity: trajectory.setMechanism?.granularity || null,
    trajectoryPeers: trajectory.peers?.verdict || null,
    trajectoryReferenceLevels: trajectory.shape?.referenceLevels || null,
    peersSkippedSameLabel: trajectory.peers?.skippedSameLabel || [],
    distinctStorageLine: Boolean(trajectory.homonymDisplay?.distinctStorageLine),
    kinshipConfidence: trajectory.homonymDisplay?.distinctStorageLine
      ? 'name_document_only'
      : trajectory.identity?.id
        ? 'storage_id'
        : null,
    comparatorMissing:
      vol.prevComparable == null &&
      shape.earlyMean == null &&
      !(trajectory.windows?.previousComparable)
        ? true
        : false,
    displayName: trajectory.homonymDisplay?.titleName || trajectory.identity?.displayName || null,
    habitualWeekday: trajectory.homonymDisplay?.habitualWeekday || null,
    lastSessionDate: trajectory.homonymDisplay?.lastSessionDate || trajectory.identity?.lastSessionDate || null,
    homonymPeerIds: trajectory.homonymDisplay?.homonymPeerIds || [],
    trajectoryTitleHint: trajectory.findings?.titleHint || null,
    trajectoryImplicationRule: trajectory.findings?.implication?.ruleId || null,
    trajectoryRichness: richness,
    trajectoryLimits: (trajectory.findings?.limits || []).map((l) => l.id),
    trajectoryPositions: (trajectory.findings?.positions || []).map((p) => ({
      claim: p.claim,
      stance: p.stance,
      text: p.text
    })),
    temporalScope: trajectory.temporalScope || null,
    // Mission 30 — dates = population fenêtre primaire (porte les totaux) ;
    // arcDates = trace historique complète (ne doit pas gonfler sessionCount).
    dates: (() => {
      const windowSet = new Set(trajectory.temporalScope?.windowDates || []);
      const trace = trajectory.sessions?.trace || [];
      if (windowSet.size > 0) {
        return trace.filter((s) => windowSet.has(s.date)).map((s) => s.date);
      }
      return trace.map((s) => s.date);
    })(),
    arcDates: (trajectory.sessions?.trace || []).map((s) => s.date),
    windowDates: trajectory.temporalScope?.windowDates || null,
    sessions: (trajectory.sessions?.trace || []).map((s) => ({
      date: s.date,
      reps: s.totalReps,
      setCount: s.setCount,
      setReps: s.setReps,
      setsTrusted: s.setsTrusted,
      setsDocumented: s.setsDocumented,
      setsAuthority: s.setsAuthority,
      schemeLabel: s.schemeLabel,
      inSelectedWindow: trajectory.temporalScope?.windowDates?.includes(s.date) ?? null
    })),
    sessionTotals: (trajectory.sessions?.trace || [])
      .map((s) => s.totalReps)
      .filter((n) => Number.isFinite(Number(n))),
    sessionDates: (trajectory.sessions?.trace || []).map((s) => s.date),
    visualKind:
      trajectory.shape?.primaryStory === 'outlier_driven' ||
      trajectory.shape?.primaryStory === 'repeated_recent_exceptions' ||
      trajectory.shape?.terminalPunctualDrop
        ? 'trajectory_sessions'
        : null,
    volume: trajectory.volume,
    setMechanism: trajectory.setMechanism,
    loadSeriesReps: trajectory.loadSeriesReps
      ? {
          schema: trajectory.loadSeriesReps.schema || null,
          primaryReading: trajectory.loadSeriesReps.primaryReading || null,
          mayClaimGlobalProgress: trajectory.loadSeriesReps.mayClaimGlobalProgress === true,
          mayClaimGlobalRegression: trajectory.loadSeriesReps.mayClaimGlobalRegression === true,
          reason: trajectory.loadSeriesReps.reason || null,
          proseHint: trajectory.loadSeriesReps.proseHint || null,
          dimensions: trajectory.loadSeriesReps.dimensions || null
        }
      : null,
    shape: trajectory.shape,
    peers: {
      verdict: trajectory.peers?.verdict,
      detail: trajectory.peers?.detail,
      items: trajectory.peers?.items || []
    },
    installation: trajectory.installation,
    exclusions: trajectory.exclusions,
    diagnostics: trajectory.diagnostics,
    // Brouillon produit par la couche (avant gate)
    draftTitle: trajectory.findings?.titleHint || null,
    // Lecture structurée (constat → mécanisme → portée → implication)
    analyticalReading: {
      constat: trajectory.findings?.main?.text || null,
      mechanism:
        trajectory.findings?.mechanism?.text ||
        (trajectory.setMechanism?.available ? trajectory.setMechanism.kind : null) ||
        null,
      scope:
        trajectory.findings?.pathNote?.text ||
        trajectory.findings?.peerScope?.text ||
        null,
      implication: trajectory.findings?.implication?.text || trajectory.findings?.implication?.ruleId || null,
      limits: (trajectory.findings?.limits || []).map((l) => l.id || l.text).filter(Boolean)
    },
    // F3 — preuves composées (structurées, pas du texte parsé)
    composedEvidence: trajectory.composedEvidence || buildComposedEvidenceFromTrajectory(trajectory),
    composedFactCount: trajectory.composedEvidence?.factCount ?? null,
    composedOk: Boolean(trajectory.composedEvidence?.composed)
  };
}
