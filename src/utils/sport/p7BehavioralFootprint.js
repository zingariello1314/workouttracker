/**
 * P7 — Empreinte comportementale multidimensionnelle.
 * Compose buildAthleteTrainingIdentity ; pas de second moteur de régularité
 * ni de score global de discipline.
 */

import DateHelper from '../dateHelper';
import {
  buildAthleteTrainingIdentity,
  collectTrainingDays,
  meanStd,
  percentile,
  round1,
  IDENTITY_LOOKBACK_DAYS
} from './athleteTrainingIdentity';
import { daysBetweenYmd } from './recapTrainingTimeline';

const MIN_EPISODES_FOR_RESUME_CLAIM = 3;

function rateFromDays(days, spanDays) {
  if (!spanDays || spanDays < 1) return null;
  return round1(((days || 0) / spanDays) * 7);
}

/**
 * Calme entre deux jours d’entraînement enregistrés.
 * Sans plan fiable, ce n’est PAS une « séance manquée » confirmée.
 */
export function detectQuietStretches(trainingDays = [], { endYmd = null, excludeOpen = true } = {}) {
  const sorted = [...(trainingDays || [])].filter(Boolean).sort();
  const closed = [];
  for (let i = 1; i < sorted.length; i += 1) {
    const gapDays = daysBetweenYmd(sorted[i - 1], sorted[i]);
    if (gapDays == null || gapDays < 2) continue;
    closed.push({
      kind: 'quiet_stretch_between_records',
      startAfter: sorted[i - 1],
      resumeOn: sorted[i],
      quietDays: gapDays - 1,
      status: 'closed',
      mayInterpretAsMissedBehavior: false
    });
  }
  let open = null;
  if (endYmd && sorted.length) {
    const last = sorted[sorted.length - 1];
    const gap = daysBetweenYmd(last, endYmd);
    if (gap != null && gap >= 2) {
      open = {
        kind: 'open_quiet_stretch',
        startAfter: last,
        resumeOn: null,
        quietDays: gap,
        status: 'open',
        mayInterpretAsMissedBehavior: false
      };
    }
  }
  return {
    closed,
    open: excludeOpen ? open : open,
    /** Référence historique : épisodes clos uniquement (l’ouvert ne s’auto-normalise pas). */
    referenceEpisodes: closed
  };
}

/**
 * Profil de reprise empirique à partir d’épisodes clos (durée en jours calmes).
 * Pas de probabilité faussement précise ; effectifs et limites exposés.
 */
export function buildResumeProfile(closedEpisodes = []) {
  const durations = (closedEpisodes || [])
    .map((e) => e.quietDays)
    .filter((n) => Number.isFinite(n) && n >= 1);
  const n = durations.length;
  if (n < 1) {
    return {
      ready: false,
      episodeCount: 0,
      immediateResumeShare: null,
      medianQuietDays: null,
      p75QuietDays: null,
      maxQuietDays: null,
      typicallyProlongs: null,
      limits: ['Aucun épisode d’interruption/calme clos observé.']
    };
  }
  const immediate = durations.filter((d) => d <= 2).length;
  const { mean, std } = meanStd(durations);
  const median = percentile(durations, 0.5);
  const p75 = percentile(durations, 0.75);
  const max = Math.max(...durations);
  const prolongShare = durations.filter((d) => d >= 4).length / n;
  const typicallyProlongs =
    n >= MIN_EPISODES_FOR_RESUME_CLAIM ? prolongShare >= 0.4 : null;
  return {
    ready: n >= MIN_EPISODES_FOR_RESUME_CLAIM,
    episodeCount: n,
    immediateResumeShare: round1(immediate / n),
    meanQuietDays: round1(mean),
    stdQuietDays: round1(std),
    medianQuietDays: round1(median),
    p75QuietDays: round1(p75),
    maxQuietDays: max,
    prolongShare: round1(prolongShare),
    typicallyProlongs,
    limits: [
      n < MIN_EPISODES_FOR_RESUME_CLAIM
        ? `Effectif faible (${n} épisode(s)) : pas de profil de reprise affirmé.`
        : `Profil empirique sur ${n} épisodes clos — pas une probabilité individuelle calibrée.`,
      'Ces étirements calmes ne sont pas des absences confirmées sans plan.'
    ]
  };
}

/**
 * Trajectoire de fréquence : ascendant / descendant / stable / cyclique / indéterminé.
 * Compare moitié ancienne vs récente des semaines — sans fuite de l’épisode ouvert.
 */
export function classifyFrequencyTrajectory(weekVals = []) {
  const v = (weekVals || []).filter((n) => Number.isFinite(n));
  if (v.length < 6) {
    return {
      label: 'undetermined',
      reason: 'too_few_weeks',
      olderMean: null,
      recentMean: null,
      delta: null
    };
  }
  const mid = Math.floor(v.length / 2);
  const older = v.slice(0, mid);
  const recent = v.slice(mid);
  const o = meanStd(older).mean;
  const r = meanStd(recent).mean;
  const delta = round1(r - o);
  const amp = Math.max(meanStd(v).std, 0.35);
  let label = 'stable';
  if (delta >= amp * 0.85) label = 'ascending';
  else if (delta <= -amp * 0.85) label = 'descending';
  else {
    // Cyclic heuristique légère : alternance haut/bas sans tendance nette
    let flips = 0;
    for (let i = 2; i < v.length; i += 1) {
      const a = v[i - 2] - v[i - 1];
      const b = v[i - 1] - v[i];
      if (a * b < 0 && Math.abs(a) + Math.abs(b) > amp) flips += 1;
    }
    if (flips >= Math.max(2, Math.floor(v.length / 4))) label = 'cyclic';
  }
  return {
    label,
    olderMean: round1(o),
    recentMean: round1(r),
    delta,
    amp: round1(amp)
  };
}

/**
 * Meilleure période soutenable : fenêtre glissante de 4 semaines avec taux élevé
 * ET variabilité limitée — pas le pic 100 % trop court.
 */
export function findSustainableHighPeriod(weeks = []) {
  if (!weeks?.length || weeks.length < 4) return null;
  let best = null;
  for (let i = 0; i <= weeks.length - 4; i += 1) {
    const slice = weeks.slice(i, i + 4);
    const vals = slice.map((w) => w.sessions);
    const { mean, std } = meanStd(vals);
    const score = mean - std * 0.6;
    if (!best || score > best.score) {
      best = {
        start: slice[0].start,
        end: slice[3].end,
        meanPerWeek: round1(mean),
        stdPerWeek: round1(std),
        weekCount: 4,
        score: round1(score)
      };
    }
  }
  return best;
}

/**
 * Références temporelles multiples (antérieures à l’événement courant).
 */
export function buildMultiTemporalReferences({
  trainingDays = [],
  endYmd,
  weeks = [],
  openStretch = null
} = {}) {
  if (!endYmd) return { ready: false };
  const refEnd =
    openStretch?.startAfter && openStretch.startAfter < endYmd
      ? openStretch.startAfter
      : endYmd;
  const daysBeforeOpen = trainingDays.filter((d) => d <= refEnd);
  const last7 = DateHelper.addDays(refEnd, -6);
  const last28 = DateHelper.addDays(refEnd, -27);
  const last90 = DateHelper.addDays(refEnd, -89);
  const d7 = daysBeforeOpen.filter((d) => d >= last7).length;
  const d28 = daysBeforeOpen.filter((d) => d >= last28).length;
  const d90 = daysBeforeOpen.filter((d) => d >= last90).length;
  const weekVals = (weeks || []).map((w) => w.sessions);
  // Exclure la semaine de l’épisode ouvert de la référence récente si présent
  const weeksForRef =
    openStretch?.status === 'open'
      ? (weeks || []).filter((w) => w.end <= refEnd)
      : weeks || [];
  const refVals = weeksForRef.map((w) => w.sessions);
  const full = meanStd(refVals.length ? refVals : weekVals);
  const sustainable = findSustainableHighPeriod(weeksForRef.length ? weeksForRef : weeks);
  const trajectory = classifyFrequencyTrajectory(refVals.length ? refVals : weekVals);

  return {
    ready: true,
    referenceEnd: refEnd,
    openEpisodeExcluded: Boolean(openStretch?.status === 'open'),
    immediate: { windowDays: 7, sessions: d7, ratePerWeek: rateFromDays(d7, 7) },
    recent: { windowDays: 28, sessions: d28, ratePerWeek: rateFromDays(d28, 28) },
    covered90: { windowDays: 90, sessions: d90, ratePerWeek: rateFromDays(d90, 90) },
    fullHistory: {
      meanPerWeek: round1(full.mean),
      stdPerWeek: round1(full.std),
      weeksUsed: refVals.length || weekVals.length
    },
    sustainableHighPeriod: sustainable,
    trajectory,
    note:
      'Références calculées avant l’épisode ouvert éventuel — pas d’auto-normalisation de l’interruption en cours.'
  };
}

function weeklyCounts(trainingDays, endYmd, weekCount = 18) {
  const set = new Set(trainingDays);
  const weeks = [];
  for (let w = 0; w < weekCount; w += 1) {
    const weekEnd = DateHelper.addDays(endYmd, -7 * w);
    const weekStart = DateHelper.addDays(weekEnd, -6);
    let n = 0;
    set.forEach((d) => {
      if (d >= weekStart && d <= weekEnd) n += 1;
    });
    weeks.push({ start: weekStart, end: weekEnd, sessions: n });
  }
  weeks.reverse();
  const firstActive = weeks.findIndex((w) => w.sessions > 0);
  return firstActive < 0 ? [] : weeks.slice(firstActive);
}

/**
 * Point d’entrée : empreinte comportementale (dimensions A–G séparées).
 */
export function buildBehavioralFootprint({
  snapshot = null,
  window = null,
  getExerciseNameById = null,
  identity = null,
  /** Absences confirmées fournies par qualification (optionnel). */
  confirmedMissEpisodes = null
} = {}) {
  const end = window?.end;
  if (!end) {
    return { ready: false, reason: 'no_window', identity: identity || { ready: false } };
  }

  const id =
    identity ||
    (snapshot
      ? buildAthleteTrainingIdentity({ snapshot, window, getExerciseNameById })
      : { ready: false, reason: 'no_snapshot' });

  const start = DateHelper.addDays(end, -(IDENTITY_LOOKBACK_DAYS - 1));
  const trainingDays = snapshot ? collectTrainingDays(snapshot, start, end) : [];
  const weeks = trainingDays.length ? weeklyCounts(trainingDays, end, 18) : [];
  const stretches = detectQuietStretches(trainingDays, { endYmd: end, excludeOpen: true });
  const resumeFromQuiet = buildResumeProfile(stretches.referenceEpisodes);

  // Si des absences confirmées sont fournies, profil de reprise distinct (preuve plan).
  const missEpisodes = Array.isArray(confirmedMissEpisodes) ? confirmedMissEpisodes : [];
  const closedMisses = missEpisodes.filter((e) => e.status === 'closed');
  const openMiss = missEpisodes.find((e) => e.status === 'open') || null;
  const resumeFromMisses = closedMisses.length
    ? buildResumeProfile(
        closedMisses.map((e) => ({
          quietDays: e.missedCount || e.quietDays || 1
        }))
      )
    : null;

  const refs = buildMultiTemporalReferences({
    trainingDays,
    endYmd: end,
    weeks,
    openStretch: openMiss
      ? {
          status: 'open',
          startAfter: openMiss.startAfter || stretches.open?.startAfter
        }
      : stretches.open
  });

  const structure = {
    frequency: id.ready ? id.frequency : null,
    variability: id.ready
      ? {
          stdPerWeek: id.frequency?.stdPerWeek,
          bandLow: id.frequency?.bandLow,
          bandHigh: id.frequency?.bandHigh
        }
      : null,
    trainingDaysObserved: trainingDays.length,
    weeksObserved: weeks.length,
    note: 'Structure dérivée de la fréquence enregistrée ; adhérence plan seulement si qualification le permet.'
  };

  const dynamics = {
    trajectory: refs.trajectory || { label: 'undetermined' },
    recentRate: refs.recent?.ratePerWeek ?? null,
    historicalMean: refs.fullHistory?.meanPerWeek ?? null
  };

  const interruptions = {
    quietStretches: stretches,
    confirmedMissEpisodes: missEpisodes,
    openConfirmed: openMiss,
    openQuiet: stretches.open,
    note:
      'Les étirements calmes entre enregistrements ≠ absences confirmées. Interprétation comportementale d’absence uniquement via qualification.'
  };

  const resilience = {
    fromQuietStretches: resumeFromQuiet,
    fromConfirmedMisses: resumeFromMisses,
    preferred:
      resumeFromMisses?.ready
        ? 'confirmed_misses'
        : resumeFromQuiet.ready
          ? 'quiet_stretches_empirical'
          : 'insufficient'
  };

  const sustainability = {
    sustainableHighPeriod: refs.sustainableHighPeriod,
    programFit:
      id.ready && refs.recent?.ratePerWeek != null && id.frequency?.meanPerWeek != null
        ? {
            recentVsHabit: round1(
              (refs.recent.ratePerWeek || 0) - (id.frequency.meanPerWeek || 0)
            )
          }
        : null
  };

  const context = {
    programVersionAware: false,
    coverage: {
      identityReady: Boolean(id.ready),
      weeks: weeks.length,
      days: trainingDays.length
    }
  };

  const sportingConsequences = {
    deferred: true,
    note: 'Conséquences musculaires/techniques via recovery_context et ledger — pas de déficit physiologique inventé ici.'
  };

  const ready =
    Boolean(id.ready) || trainingDays.length >= 8 || missEpisodes.length > 0;

  return {
    ready,
    reason: ready ? null : id.reason || 'insufficient_history',
    identity: id,
    structure,
    dynamics,
    interruptions,
    resilience,
    sustainability,
    context,
    sportingConsequences,
    multiTemporalRefs: refs,
    asOf: end
  };
}
