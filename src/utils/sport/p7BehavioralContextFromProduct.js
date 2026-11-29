/**
 * P7 — Adaptateur produit → behavioralContext.
 * Chaîne : snapshot/calendrier → qualification → empreinte → contexte pour applyP7Layer.
 * Aucune absence inventée : plan compare-eligible requis.
 */

import DateHelper from '../dateHelper';
import { getDayPlanSnapshot } from '../calendarDayPlanSnapshot';
import {
  isPlanCompareEligible,
  isHistoricalFrozenSnapshot
} from '../calendarPlanCaptureP33';
import { PLAN_PROVENANCE } from './plannedVsPerformedAssessment';
import {
  qualifyCalendarEvent,
  EVENT_QUALIFICATION,
  summarizeQualificationSet
} from './p7EventQualification';
import { collectTrainingDays } from './athleteTrainingIdentity';
import { extractDayFeedback } from './recapP35DayModel';
import { resolveSportObjective } from './p7SportObjective';
import { daysBetweenYmd } from './recapTrainingTimeline';

function dayHasRecordedActivity(snapshot, dateStr) {
  const checked = snapshot?.checkedExercises || {};
  const reps = snapshot?.reps || {};
  const prefix = `${dateStr}_`;
  for (const k of Object.keys(checked)) {
    if (k.startsWith(prefix) && checked[k] === true) return true;
  }
  for (const k of Object.keys(reps)) {
    if (k.startsWith(prefix) && (parseInt(String(reps[k]), 10) || 0) > 0) return true;
  }
  const sessions = snapshot?.enduranceData?.sessions || {};
  for (const arr of Object.values(sessions)) {
    if (!Array.isArray(arr)) continue;
    for (const s of arr) {
      const d = String(s?.date || s?.dateStr || s?.ymd || '').slice(0, 10);
      if (d === dateStr) return true;
    }
  }
  return false;
}

function dayHasPartialActivity(snapshot, dateStr) {
  const snap = getDayPlanSnapshot(snapshot, dateStr);
  const planned = Array.isArray(snap?.exercises) ? snap.exercises : [];
  if (!planned.length) return false;
  const checked = snapshot?.checkedExercises || {};
  const reps = snapshot?.reps || {};
  let done = 0;
  planned.forEach((ex) => {
    const id = ex?.id;
    if (id == null) return;
    const key = `${dateStr}_${id}`;
    if (checked[key] === true || (parseInt(String(reps[key]), 10) || 0) > 0) done += 1;
  });
  return done > 0 && done < planned.length;
}

/**
 * Report documenté dans les sources produit (si présent).
 * Absents → null (ne pas inventer).
 */
export function readPostponementFlags(snapshot, dateStr) {
  const dv = snapshot?.dailyVariations?.[dateStr];
  if (!dv || typeof dv !== 'object') return { postponed: false, postponedRealized: false, documented: false };
  const postponed =
    dv.postponed === true ||
    Boolean(dv.postponedTo) ||
    Boolean(dv.deferredTo) ||
    dv.status === 'postponed';
  if (!postponed) return { postponed: false, postponedRealized: false, documented: false };
  const target = String(dv.postponedTo || dv.deferredTo || '').slice(0, 10);
  const postponedRealized =
    dv.postponedRealized === true ||
    (Boolean(target) && dayHasRecordedActivity(snapshot, target));
  return { postponed: true, postponedRealized, documented: true, postponedTo: target || null };
}

function mapPlanProvenance(snap) {
  if (!snap) return PLAN_PROVENANCE.UNKNOWN;
  if (isPlanCompareEligible(snap)) return PLAN_PROVENANCE.HISTORICAL;
  if (isHistoricalFrozenSnapshot(snap) && snap.planCompareEligible === false) {
    return PLAN_PROVENANCE.UNKNOWN;
  }
  // Contenu live / provisional : ne pas rétro-appliquer comme plan historique
  if (snap.provisional === true || snap.status === 'provisional_forecast') {
    return PLAN_PROVENANCE.CURRENT_ONLY;
  }
  if (Array.isArray(snap.exercises) && snap.exercises.length && !isPlanCompareEligible(snap)) {
    return PLAN_PROVENANCE.CURRENT_ONLY;
  }
  return PLAN_PROVENANCE.UNKNOWN;
}

function enumerateYmd(start, end) {
  if (!start || !end || start > end) return [];
  const out = [];
  let d = start;
  while (d <= end) {
    out.push(d);
    d = DateHelper.addDays(d, 1);
  }
  return out;
}

function justificationFromFeedback(fb) {
  if (!fb?.filled) return null;
  if (fb.douleur != null && Number(fb.douleur) >= 5) return 'douleur';
  const notes = String(fb.notes || '').toLowerCase();
  if (/maladie|malade|flu|grippe|sick|illness/i.test(notes)) return 'maladie';
  if (/douleur|pain|blessure/i.test(notes)) return 'douleur';
  if (/motivation|envie|flemme/i.test(notes)) return 'motivation';
  return null;
}

/**
 * Qualifie les jours de la fenêtre à partir des sources produit.
 */
export function qualifyProductCalendarWindow({
  snapshot = null,
  window = null,
  todayYmd = null
} = {}) {
  const start = window?.start;
  const end = window?.end;
  if (!snapshot || !start || !end) {
    return {
      ok: false,
      abstainReason: 'missing_snapshot_or_window',
      qualifiedEvents: [],
      coverage: { reason: 'aucune_donnee_fenetre' }
    };
  }

  const today = todayYmd || end;
  const dates = enumerateYmd(start, end);
  const qualifiedEvents = [];
  const coverageStats = {
    frozenCompareEligibleDays: 0,
    unknownPlanDays: 0,
    recordedDays: 0,
    confirmedMissDays: 0,
    postponedDocumented: 0,
    openDays: 0
  };

  dates.forEach((date) => {
    const snap = getDayPlanSnapshot(snapshot, date);
    const provenance = mapPlanProvenance(snap);
    const openDay = date === today || date > today;
    const restProgrammed =
      snap?.plannedRest === true ||
      snap?.dayKind === 'planned_rest' ||
      (Array.isArray(snap?.exercises) && snap.exercises.length === 0 && snap?.dayKind === 'rest');
    const plannedWorkout =
      provenance === PLAN_PROVENANCE.HISTORICAL &&
      Array.isArray(snap?.exercises) &&
      snap.exercises.length > 0 &&
      !restProgrammed;
    const recorded = dayHasRecordedActivity(snapshot, date);
    const partial = plannedWorkout && dayHasPartialActivity(snapshot, date);
    const post = readPostponementFlags(snapshot, date);
    const fb = extractDayFeedback(snapshot, date);
    const justification = justificationFromFeedback(fb);

    if (provenance === PLAN_PROVENANCE.HISTORICAL) coverageStats.frozenCompareEligibleDays += 1;
    else coverageStats.unknownPlanDays += 1;
    if (recorded) coverageStats.recordedDays += 1;
    if (openDay) coverageStats.openDays += 1;
    if (post.documented) coverageStats.postponedDocumented += 1;

    const q = qualifyCalendarEvent({
      date,
      planProvenance: provenance,
      planned: plannedWorkout ? true : provenance === PLAN_PROVENANCE.UNKNOWN ? null : false,
      recorded,
      partial,
      postponed: post.postponed,
      postponedRealized: post.postponedRealized,
      justification,
      openDay,
      restProgrammed,
      programVersionId: snap?.programId || snap?.programIdentity || null
    });
    if (q.mayInterpretAsMissedBehavior) coverageStats.confirmedMissDays += 1;
    qualifiedEvents.push(q);
  });

  return {
    ok: true,
    abstainReason: null,
    qualifiedEvents,
    coverage: coverageStats,
    summary: summarizeQualificationSet(qualifiedEvents)
  };
}

/**
 * Construit l’épisode d’interruption ouvert/clos à partir des absences confirmées récentes.
 */
export function buildConfirmedMissEpisode(qualifiedEvents = [], { endYmd = null } = {}) {
  const misses = (qualifiedEvents || []).filter((e) => e?.mayInterpretAsMissedBehavior);
  if (!misses.length) {
    return { episode: null, resumeObserved: false, confirmedMissEpisodes: [] };
  }
  const sorted = [...misses].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  // Regrouper en épisodes consécutifs (jours calendaires avec absences confirmées proches)
  const episodes = [];
  let cur = null;
  sorted.forEach((m) => {
    if (!cur) {
      cur = {
        status: 'open',
        startAfter: m.date,
        missedCount: 1,
        dates: [m.date],
        quietDays: 1,
        justification: m.justification || null
      };
      return;
    }
    const gap = daysBetweenYmd(cur.dates[cur.dates.length - 1], m.date);
    if (gap != null && gap <= 3) {
      cur.missedCount += 1;
      cur.dates.push(m.date);
      cur.quietDays = cur.missedCount;
      if (m.justification) cur.justification = m.justification;
    } else {
      cur.status = 'closed';
      episodes.push(cur);
      cur = {
        status: 'open',
        startAfter: m.date,
        missedCount: 1,
        dates: [m.date],
        quietDays: 1,
        justification: m.justification || null
      };
    }
  });
  if (cur) episodes.push(cur);

  // Reprise : activité enregistrée après la dernière absence de l’épisode le plus récent
  const latest = episodes[episodes.length - 1];
  const lastMiss = latest.dates[latest.dates.length - 1];
  const laterRecords = (qualifiedEvents || []).filter(
    (e) =>
      e?.date > lastMiss &&
      e?.sources?.recorded === true &&
      (!endYmd || e.date <= endYmd)
  );
  const resumeObserved = laterRecords.length > 0;
  if (resumeObserved) {
    latest.status = 'closed';
    latest.resumeOn = laterRecords[0].date;
  }

  return {
    episode: {
      missedCount: latest.missedCount,
      status: latest.status,
      startAfter: latest.startAfter,
      dates: latest.dates,
      justification: latest.justification || null
    },
    resumeObserved,
    confirmedMissEpisodes: episodes,
    justification: latest.justification || null
  };
}

function detectLoadIntensification(snapshot, window) {
  if (!snapshot || !window?.end) return false;
  const end = window.end;
  const recentStart = DateHelper.addDays(end, -13);
  const priorStart = DateHelper.addDays(end, -27);
  const priorEnd = DateHelper.addDays(end, -14);
  const diffs = [];
  const priors = [];
  enumerateYmd(recentStart, end).forEach((d) => {
    const fb = extractDayFeedback(snapshot, d);
    if (fb.filled && fb.difficulte != null) diffs.push(fb.difficulte);
  });
  enumerateYmd(priorStart, priorEnd).forEach((d) => {
    const fb = extractDayFeedback(snapshot, d);
    if (fb.filled && fb.difficulte != null) priors.push(fb.difficulte);
  });
  if (diffs.length < 2 || priors.length < 2) return false;
  const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  return avg(diffs) - avg(priors) >= 1.5;
}

/**
 * Point d’entrée : construit behavioralContext + métadonnées de couverture.
 */
export function buildBehavioralContextFromProduct({
  snapshot = null,
  window = null,
  todayYmd = null,
  openEnd = false,
  profileQuestionnaireRaw = null,
  userObjective = null,
  lookbackDaysForMisses = 21
} = {}) {
  const objective = resolveSportObjective(snapshot, {
    userObjective,
    profileQuestionnaireRaw
  });

  if (!snapshot || !window?.end) {
    return {
      ok: false,
      abstainReason: 'missing_snapshot_or_window',
      abstainClass: 'source_indisponible',
      behavioralContext: null,
      userObjective: objective.known ? objective.value : null,
      objective,
      plannedMissEvidence: null,
      programHistoricallyReconstructible: false,
      coverage: { reason: 'aucune_donnee' }
    };
  }

  const end = window.end;
  const start =
    window.start ||
    DateHelper.addDays(end, -((lookbackDaysForMisses || 21) - 1));
  const qual = qualifyProductCalendarWindow({
    snapshot,
    window: { start, end },
    todayYmd: todayYmd || (openEnd ? end : null)
  });

  if (!qual.ok) {
    return {
      ok: false,
      abstainReason: qual.abstainReason,
      abstainClass: 'source_indisponible',
      behavioralContext: null,
      userObjective: objective.known ? objective.value : null,
      objective,
      plannedMissEvidence: null,
      programHistoricallyReconstructible: false,
      coverage: qual.coverage
    };
  }

  const reconstructible = (qual.coverage?.frozenCompareEligibleDays || 0) >= 1;
  const ep = buildConfirmedMissEpisode(qual.qualifiedEvents, { endYmd: end });
  const loadIntensifiedBefore = detectLoadIntensification(snapshot, { start, end });

  // plannedMissEvidence pour régularité v1 : true seulement si au moins une absence confirmée
  let plannedMissEvidence = null;
  if (qual.summary.mayInterpretMissed) plannedMissEvidence = true;
  else if (
    qual.coverage.frozenCompareEligibleDays === 0 &&
    qual.coverage.recordedDays >= 0
  ) {
    plannedMissEvidence = false; // pas de preuve de séance attendue
  }

  const hasSignal =
    Boolean(ep.episode) ||
    Boolean(ep.resumeObserved) ||
    qual.summary.hasPostponedRealized ||
    (qual.summary.hasUnknownCoverage && !qual.summary.mayInterpretMissed);

  // Family skew : absences confirmées vs familles — léger, à partir des intitulés de plan
  let familySkew = null;
  if (ep.episode?.dates?.length) {
    const familyCounts = {};
    ep.episode.dates.forEach((d) => {
      const snap = getDayPlanSnapshot(snapshot, d);
      (snap?.exercises || []).forEach((ex) => {
        const fam = ex?.muscleGroup || ex?.group || ex?.family || 'autre';
        familyCounts[fam] = (familyCounts[fam] || 0) + 1;
      });
    });
    const top = Object.entries(familyCounts).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] >= 2) {
      familySkew = {
        underrepresented: true,
        family: String(top[0]),
        rateLabel: `${top[1]} absence(s) confirmée(s) associées`
      };
    }
  }

  const trainingDays = collectTrainingDays(
    snapshot,
    DateHelper.addDays(end, -89),
    end
  );

  const abstainClass = !hasSignal
    ? reconstructible
      ? 'aucune_conclusion_justifiee'
      : 'plan_historique_absent'
    : null;

  const behavioralHints = {
    historicallyMaintainedRatePerWeek:
      trainingDays.length >= 14
        ? Math.round((trainingDays.length / 90) * 7 * 10) / 10
        : null,
    highVariability: false,
    preferLightReturn: Boolean(ep.resumeObserved === false && ep.episode?.missedCount >= 2),
    underrepresentedFamily: familySkew?.family || null
  };

  return {
    ok: true,
    abstainReason: hasSignal ? null : abstainClass,
    abstainClass,
    triggered: hasSignal,
    behavioralContext: {
      qualifiedEvents: qual.qualifiedEvents,
      episode: ep.episode,
      confirmedMissEpisodes: ep.confirmedMissEpisodes,
      justification: ep.justification || null,
      resumeObserved: ep.resumeObserved,
      loadIntensifiedBefore,
      familySkew,
      behavioralHints,
      coverage: {
        ...qual.coverage,
        reconstructible,
        summary: qual.summary,
        abstainClass
      }
    },
    userObjective: objective.known ? objective.value : null,
    objective,
    plannedMissEvidence,
    programHistoricallyReconstructible: reconstructible,
    programChanged: Boolean(snapshot?.trainingPrefs?.programChangedFlag),
    coverage: {
      ...qual.coverage,
      reconstructible,
      hasSignal,
      abstainClass,
      objectiveKnown: objective.known
    }
  };
}
