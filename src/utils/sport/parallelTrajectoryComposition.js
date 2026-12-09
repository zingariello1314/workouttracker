/**
 * Mission 24/26 — trajectoires parallèles (enregistrements de stockage distincts).
 * Ne fusionne pas les identités ; compose une lecture structurelle informative.
 * Mission 26 — refuse le faux parallèle « deux cartes / même exercice ».
 */

import { claimFromDiscovery } from './analyticalClaim';
import { substantiveEquivalence, stablePublicationId, subjectKey } from './discoveryIdentity';
import { justifyParentChildLink } from './hierarchyLink';
import {
  resolvePrimaryWindowSessionPopulation,
  validateSumMeanSampleConsistency
} from './recapMetricContract';
import { ASSERTION_SCOPE, KINSHIP_CONFIDENCE, attachAssertionScope } from './movementIdentity';
import { getDayPlanSnapshot } from '../calendarDayPlanSnapshot';

/**
 * Lit la prescription historique depuis calendarDayPlanSnapshots pour un storageId.
 * Ne reconstruit pas un plan courant ; abstient si snapshot absent.
 */
export function resolvePrescriptionFromDayPlanSnapshots(snapshot, exerciseId, dates = []) {
  const id = String(exerciseId || '').replace(/^ex:/, '');
  if (!snapshot?.calendarDayPlanSnapshots || !id) {
    return { prescription: null, planProvenance: null, eligible: false, reason: 'no_snapshot_or_id' };
  }
  const found = [];
  for (const date of dates || []) {
    const day = getDayPlanSnapshot(snapshot, date);
    if (!day?.exercises?.length) continue;
    const hit = day.exercises.find((ex) => String(ex.storageId || ex.id) === id);
    const series = String(hit?.series || '').trim();
    if (series) {
      found.push({
        date,
        series,
        planProvenance: day.capturedAt ? 'historical_snapshot' : 'day_plan_snapshot'
      });
    }
  }
  if (!found.length) {
    return { prescription: null, planProvenance: null, eligible: false, reason: 'series_absent_in_snapshots' };
  }
  const unique = [...new Set(found.map((f) => f.series))];
  if (unique.length !== 1) {
    return {
      prescription: null,
      planProvenance: null,
      eligible: false,
      reason: 'conflicting_prescriptions',
      samples: found
    };
  }
  return {
    prescription: unique[0],
    planProvenance: found[0].planProvenance,
    eligible: true,
    reason: null,
    samples: found
  };
}

/** Enrichit les metrics membres avec la Rx snapshot si absente (raccordement pipeline). */
export function attachPrescriptionFromSnapshotsToMembers(members = [], snapshot = null) {
  if (!snapshot) return members || [];
  return (members || []).map((m) => {
    const discovery = m?.discovery || m;
    const metrics = discovery?.metrics || {};
    if (metrics.prescription || metrics.series || metrics.plannedSeries) return m;
    const exerciseId = metrics.exerciseId || metrics.storageId || String(subjectKey(discovery)).replace(/^ex:/, '');
    const dates = Array.isArray(metrics.dates) ? metrics.dates : [];
    const resolved = resolvePrescriptionFromDayPlanSnapshots(snapshot, exerciseId, dates);
    if (!resolved.eligible) return m;
    const nextMetrics = {
      ...metrics,
      prescription: resolved.prescription,
      series: resolved.prescription,
      planProvenance: resolved.planProvenance
    };
    if (m.discovery) {
      return { ...m, discovery: { ...m.discovery, metrics: nextMetrics } };
    }
    return { ...m, metrics: nextMetrics };
  });
}

/** Prescription commune lue sur les metrics des membres — jamais inventée. */
function extractSharedProgramContext(members = [], snapshot = null) {
  const enriched = attachPrescriptionFromSnapshotsToMembers(members, snapshot);
  const rows = (enriched || []).map((m) => {
    const metrics = m?.discovery?.metrics || m?.metrics || {};
    const prescription =
      metrics.prescription ||
      metrics.series ||
      metrics.plannedSeries ||
      metrics.planSeries ||
      null;
    const planProvenance = metrics.planProvenance || null;
    return { prescription: prescription ? String(prescription).trim() : null, planProvenance };
  });
  const withRx = rows.filter((r) => r.prescription);
  const unique = [...new Set(withRx.map((r) => r.prescription))];
  if (unique.length === 1 && withRx.length >= 2) {
    const provenances = [...new Set(withRx.map((r) => r.planProvenance).filter(Boolean))];
    return {
      eligible: true,
      sharedPrescription: unique[0],
      planProvenance: provenances[0] || 'member_metrics',
      members: enriched,
      sportKnowledgeRefs: [
        { id: 'sk.adaptive_regularity_tolerance', version: '1' },
        { id: 'sk.outlier_session_not_trend', version: '1' }
      ]
    };
  }
  return {
    eligible: false,
    sharedPrescription: null,
    planProvenance: null,
    members: enriched,
    sportKnowledgeRefs: []
  };
}

/** Analyse séance-par-séance lorsque les totaux par date sont fournis. */
function analyzeSessionPairGaps(members = [], sharedPrescription = null) {
  const plannedReps = (() => {
    const m = String(sharedPrescription || '').match(/(\d+)\s*[×x]\s*(\d+)/i);
    if (!m) return null;
    const n = Number(m[1]) * Number(m[2]);
    return Number.isFinite(n) && n > 0 ? n : null;
  })();

  const bySubject = (members || []).map((m) => {
    const metrics = m?.discovery?.metrics || m?.metrics || {};
    const sessions = Array.isArray(metrics.sessionTotals)
      ? metrics.sessionTotals
      : Array.isArray(metrics.dates) && metrics.totalReps != null
        ? null
        : null;
    const detail = Array.isArray(metrics.sessionTotals)
      ? metrics.sessionTotals
          .map((s) => ({
            date: s.date,
            reps: Number(s.reps),
            plannedReps: s.plannedReps != null ? Number(s.plannedReps) : plannedReps
          }))
          .filter((s) => s.date && Number.isFinite(s.reps))
      : [];
    return {
      subject: subjectKey(m.discovery || m),
      exerciseId: metrics.exerciseId || null,
      name: metrics.name || metrics.exerciseName || null,
      sessions: detail,
      shortenedSessionEvent: metrics.shortenedSessionEvent || null
    };
  });

  const allSessions = bySubject.flatMap((t) =>
    t.sessions.map((s) => ({ ...s, subject: t.subject, event: t.shortenedSessionEvent }))
  );
  const shortSessions = allSessions.filter(
    (s) =>
      plannedReps != null &&
      Number.isFinite(s.reps) &&
      s.reps > 0 &&
      s.reps < plannedReps * 0.7
  );
  const documentedShort = shortSessions.filter((s) => {
    const ev = s.event;
    return ev && ev.documented === true && (!ev.date || ev.date === s.date);
  });

  const weekdayPairs = countMondayFridayCyclePairs(bySubject);

  return {
    plannedReps,
    trajectories: bySubject,
    shortSessions,
    documentedShortenedSessions: documentedShort,
    repeatedShortfall: shortSessions.length >= 2,
    canExplainShortened:
      documentedShort.length === 1 &&
      shortSessions.length === 1 &&
      documentedShort[0].date === shortSessions[0].date,
    weekdayPairs
  };
}

/**
 * Paires lundi→vendredi dans la fenêtre (lundi apparié au vendredi suivant ≤6 j).
 * Ex. : lun 9/16/23 + ven 13/20/27 = 3 paires ; lun 30 non apparié.
 */
function countMondayFridayCyclePairs(trajectories = []) {
  const all = (trajectories || []).flatMap((t) =>
    (t.sessions || []).map((s) => ({
      date: s.date,
      reps: s.reps,
      subject: t.subject,
      dow: new Date(`${s.date}T12:00:00`).getDay()
    }))
  );
  const mondays = all
    .filter((s) => s.dow === 1)
    .sort((a, b) => a.date.localeCompare(b.date));
  const fridays = all
    .filter((s) => s.dow === 5)
    .sort((a, b) => a.date.localeCompare(b.date));
  const usedFri = new Set();
  const pairs = [];
  const unpairedMondays = [];
  for (const mon of mondays) {
    const fri = fridays.find((f) => {
      if (usedFri.has(f.date)) return false;
      if (f.date <= mon.date) return false;
      const ms =
        new Date(`${f.date}T12:00:00`).getTime() - new Date(`${mon.date}T12:00:00`).getTime();
      const days = ms / (24 * 3600 * 1000);
      return days > 0 && days <= 6;
    });
    if (fri) {
      usedFri.add(fri.date);
      pairs.push({ monday: mon.date, friday: fri.date });
    } else {
      unpairedMondays.push(mon.date);
    }
  }
  const unpairedFridays = fridays.filter((f) => !usedFri.has(f.date)).map((f) => f.date);
  return {
    completePairs: pairs,
    completePairCount: pairs.length,
    unpairedMondays,
    unpairedFridays
  };
}

function cleanTitle(row) {
  return String(row?.discovery?.title || row?.title || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Identité de stockage sportive (pas une carte, pas un producteur). */
export function isConcreteStorageSubject(sub) {
  const s = String(sub || '');
  return s.startsWith('ex:') || s.startsWith('match:') || s.startsWith('grp:');
}

function numMetric(v) {
  if (v == null) return null;
  if (typeof v === 'object' && v.value != null) {
    const n = Number(v.value);
    return Number.isFinite(n) ? n : null;
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Mission 28 — contrat métrique strict.
 * Totaux de fenêtre ≠ moyennes par séance ≠ moyennes de phase.
 * Ne jamais récupérer une moyenne pour combler un total manquant.
 */
function extractWindowTotalReps(d, m) {
  const ordered = [
    m.windowTotalReps,
    m.recentReps,
    m.currentReps,
    m.totalReps,
    m.periodReps,
    m.reps
  ];
  for (const c of ordered) {
    const n = numMetric(c);
    if (n != null && n > 0) return n;
  }
  const ovs = [
    ...(Array.isArray(m.observedValues) ? m.observedValues : []),
    ...(Array.isArray(d?.claim?.proof?.observedValues) ? d.claim.proof.observedValues : [])
  ];
  const prefer = ['windowTotalReps', 'recentReps', 'currentReps', 'totalReps', 'periodReps'];
  for (const id of prefer) {
    const hit = ovs.find((v) => v?.id === id || String(v?.id || '').endsWith(id));
    if (/mean|avg|perSession|arc(Late|Early)/i.test(String(hit?.id || ''))) continue;
    const n = numMetric(hit?.value ?? hit);
    if (n != null && n > 0) return n;
  }
  return null;
}

function extractPerSessionMean(d, m) {
  const ordered = [m.windowMeanPerSession, m.arcLateMean, m.recentMean, m.meanReps, m.avgReps];
  for (const c of ordered) {
    const n = numMetric(c);
    if (n != null && n > 0) return n;
  }
  const ovs = [
    ...(Array.isArray(m.observedValues) ? m.observedValues : []),
    ...(Array.isArray(d?.claim?.proof?.observedValues) ? d.claim.proof.observedValues : [])
  ];
  for (const id of ['windowMeanPerSession', 'arcLateMean', 'meanReps', 'avgReps']) {
    const hit = ovs.find((v) => v?.id === id || String(v?.id || '').endsWith(id));
    const n = numMetric(hit?.value ?? hit);
    if (n != null && n > 0) return n;
  }
  return null;
}

/** @deprecated alias — totaux uniquement */
function extractRecentReps(d, m) {
  return extractWindowTotalReps(d, m);
}

function extractPrevReps(d, m) {
  // Comparateur antérieur : totaux de fenêtre uniquement (pas arcEarlyMean / priorAvg)
  const ordered = [m.prevReps, m.priorTotal, m.beforeTotal, m.habitualReps];
  for (const c of ordered) {
    const n = numMetric(c);
    if (n != null && n > 0) return n;
  }
  const ovs = [
    ...(Array.isArray(m.observedValues) ? m.observedValues : []),
    ...(Array.isArray(d?.claim?.proof?.observedValues) ? d.claim.proof.observedValues : [])
  ];
  for (const id of ['prevReps', 'priorTotal', 'beforeTotal', 'habitualReps']) {
    const hit = ovs.find((v) => v?.id === id || String(v?.id || '').includes(id));
    if (/mean|avg|arcEarly|priorAvg|beforeMed|median/i.test(String(hit?.id || ''))) continue;
    const n = numMetric(hit?.value ?? hit);
    if (n != null && n > 0) return n;
  }
  return null;
}

function extractPrevPerSessionMean(d, m) {
  const ordered = [m.prevMeanPerSession, m.arcEarlyMean, m.priorAvg, m.beforeMed, m.habitualMedian];
  for (const c of ordered) {
    const n = numMetric(c);
    if (n != null && n > 0) return n;
  }
  return null;
}

function sessionFingerprint(row) {
  const d = row?.discovery || row;
  const m = d?.metrics || {};
  // Mission 30 — effectif lié aux totaux de fenêtre, pas à la longueur de l’arc.
  const population = resolvePrimaryWindowSessionPopulation(m);
  const sessionTotalDates = Array.isArray(m.sessionTotals)
    ? m.sessionTotals.map((s) => String(s?.date || '').slice(0, 10)).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x))
    : [];
  const dates =
    population.dates?.length > 0
      ? population.dates
      : sessionTotalDates.length > 0
        ? [...new Set(sessionTotalDates)].sort()
        : Array.isArray(m.dates)
          ? m.dates.map((x) => String(x).slice(0, 10)).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x))
          : [];
  const reps = extractWindowTotalReps(d, m);
  const prev = extractPrevReps(d, m);
  const meanPerSession = extractPerSessionMean(d, m);
  const prevMeanPerSession = extractPrevPerSessionMean(d, m);
  const consistency = validateSumMeanSampleConsistency({
    total: reps,
    mean: meanPerSession,
    sampleSize: population.sessionCount,
    comparable: population.comparableForSumMean !== false && population.sessionCount != null
  });
  return {
    dates,
    dateKey: dates.join(','),
    sessionCount: population.sessionCount,
    populationSource: population.source,
    populationReferent: population.referent,
    populationDistinctFromArc: population.distinctFromArc,
    metricConsistency: consistency,
    reps,
    prevReps: prev,
    meanPerSession,
    prevMeanPerSession,
    // Unité effective pour la comparaison volume (jamais mélanger mean↔total)
    volumeKind: reps != null || prev != null ? 'window_total' : meanPerSession != null ? 'per_session_mean' : null,
    family: d?.family || m.family || null,
    producer: m.producer || d?.kind || null,
    kind: d?.kind || null
  };
}

/**
 * Dimension analytique du parallèle (≠ sujet).
 * Mission 27 — deux lectures du même couple d’exercices restent distinctes
 * si la fenêtre d’observation / le motif diffèrent (ex. ~8 séances vs ~4).
 */
function parallelPhenomenonAspect(fingerprints, obsSpan) {
  const dateSig = fingerprints
    .map((f) => f.dateKey || '')
    .filter(Boolean)
    .sort()
    .join('~');
  const spanBucket =
    obsSpan == null ? 'span:na' : obsSpan <= 35 ? 'span:recent30' : obsSpan <= 100 ? 'span:quarter' : 'span:long';
  const sess = fingerprints.map((f) => f.sessionCount).filter((n) => n != null);
  const meanSess =
    sess.length > 0 ? Math.round(sess.reduce((a, b) => a + b, 0) / sess.length) : null;
  const sessBucket = meanSess == null ? 'sess:na' : `sess:${meanSess}`;
  // Empreinte courte stable des calendriers (pas le titre)
  let h = 0;
  for (let i = 0; i < dateSig.length; i += 1) h = (h * 31 + dateSig.charCodeAt(i)) >>> 0;
  const dateHash = dateSig ? h.toString(36).slice(0, 8) : 'nodates';
  return `${spanBucket}|${sessBucket}|cal:${dateHash}`;
}

function similarTrajectories(a, b) {
  const fa = sessionFingerprint(a);
  const fb = sessionFingerprint(b);
  if (fa.sessionCount != null && fb.sessionCount != null) {
    if (Math.abs(fa.sessionCount - fb.sessionCount) > 1) return false;
  }
  if (fa.reps != null && fb.reps != null && fa.reps > 0 && fb.reps > 0) {
    const ratio = Math.max(fa.reps, fb.reps) / Math.min(fa.reps, fb.reps);
    if (ratio > 1.35) return false;
  }
  // Même calendrier exact → souvent le même enregistrement vu par deux producteurs
  if (fa.dateKey && fa.dateKey === fb.dateKey && fa.dateKey.length > 0) {
    return false;
  }
  if (fa.dates.length >= 2 && fb.dates.length >= 2) {
    return true;
  }
  return fa.sessionCount >= 2 && fb.sessionCount >= 2;
}

function horizonDaysOf(voiceKey) {
  const map = {
    today: 1,
    week: 7,
    month: 30,
    quarter: 90,
    '3m': 90,
    half: 180,
    '6m': 180,
    year: 365,
    '1y': 365,
    '2y': 730,
    all: 900
  };
  return map[voiceKey] ?? null;
}

function daysBetween(a, b) {
  if (!a || !b) return null;
  return Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
}

/**
 * Regroupe uniquement des sujets de stockage concrets et distincts.
 * Deux producteurs du même exercice ≠ deux créneaux.
 */
export function findParallelTrajectoryClusters(rows = []) {
  const byTitle = new Map();
  (rows || []).forEach((row, index) => {
    const title = cleanTitle(row);
    if (!title || title.length < 8) return;
    if (!byTitle.has(title)) byTitle.set(title, []);
    byTitle.get(title).push({ row, index });
  });

  const clusters = [];
  for (const [title, members] of byTitle) {
    if (members.length < 2) continue;
    const pairs = [];
    for (let i = 0; i < members.length; i += 1) {
      for (let j = i + 1; j < members.length; j += 1) {
        const left = members[i].row;
        const right = members[j].row;
        const leftSub = subjectKey(left.discovery || left);
        const rightSub = subjectKey(right.discovery || right);
        // Mission 26 — cause racine : ne jamais compter deux cartes du même exercice
        if (!isConcreteStorageSubject(leftSub) || !isConcreteStorageSubject(rightSub)) continue;
        if (leftSub === rightSub) continue;

        const eq = substantiveEquivalence(left.discovery || left, right.discovery || right);
        // Équivalence vraie (même sujet) déjà exclue ; on veut similarité à sujets distincts
        if (eq.equivalent === true && eq.reason !== 'same_title_distinct_subjects') continue;
        if (
          eq.reason !== 'same_title_distinct_subjects' &&
          eq.reason !== 'same_title_unresolved_subjects' &&
          eq.reason !== 'distinct_subjects'
        ) {
          const lt = cleanTitle(left);
          const rt = cleanTitle(right);
          if (lt !== rt) continue;
        }
        if (!similarTrajectories(left, right)) continue;
        pairs.push([members[i], members[j], eq, leftSub, rightSub]);
      }
    }
    if (!pairs.length) continue;
    const used = new Set();
    const group = [];
    members.forEach((m) => {
      if (used.has(m.index)) return;
      const related = pairs.some(
        ([a, b]) => a.index === m.index || b.index === m.index || group.some((g) => g.index === a.index || g.index === b.index)
      );
      if (related || pairs.some(([a, b]) => a.index === m.index || b.index === m.index)) {
        group.push(m);
        used.add(m.index);
      }
    });
    const uniqueSubjects = new Set(
      group.map((m) => subjectKey(m.row.discovery || m.row)).filter(isConcreteStorageSubject)
    );
    if (group.length >= 2 && uniqueSubjects.size >= 2) {
      clusters.push({ title, members: group, uniqueSubjects: [...uniqueSubjects] });
    }
  }
  return clusters;
}

function displayName(row) {
  const d = row?.discovery || row;
  return (
    d?.metrics?.name ||
    d?.metrics?.exerciseName ||
    String(d?.title || '').split(':')[0].trim() ||
    'mouvement'
  );
}

function collectSourceEvents(members) {
  const events = [];
  const seen = new Set();
  members.forEach((row) => {
    const d = row?.discovery || row;
    const claim = row?.claim || d?.claim || null;
    const fromClaim = Array.isArray(claim?.proof?.sourceEvents) ? claim.proof.sourceEvents : [];
    const dates = sessionFingerprint(row).dates;
    fromClaim.forEach((e) => {
      const id = e?.id || e?.date || JSON.stringify(e);
      if (seen.has(id)) return;
      seen.add(id);
      events.push(e);
    });
    dates.forEach((date) => {
      const id = `session:${date}:${subjectKey(d)}`;
      if (seen.has(id)) return;
      seen.add(id);
      events.push({ id, date, subject: subjectKey(d), kind: 'session' });
    });
  });
  return events.slice(0, 24);
}

/**
 * Compose une lecture structurelle informative et marque les membres comme approfondissements.
 */
export function applyParallelTrajectoryComposition(
  rows = [],
  { voiceKey = null, window = null, snapshot = null } = {}
) {
  const working = [...(rows || [])];
  const clusters = findParallelTrajectoryClusters(working);
  const composed = [];
  const decisions = [];
  const rejectedSameSubject = [];

  // Instrumentation : paires même sujet écartées (pour audit / non-régression)
  (rows || []).forEach((row, index) => {
    const title = cleanTitle(row);
    if (!title) return;
    for (let j = index + 1; j < (rows || []).length; j += 1) {
      if (cleanTitle(rows[j]) !== title) continue;
      const a = subjectKey(row.discovery || row);
      const b = subjectKey(rows[j].discovery || rows[j]);
      if (isConcreteStorageSubject(a) && a === b) {
        rejectedSameSubject.push({
          title,
          subject: a,
          reason: 'same_storage_subject_not_parallel',
          producers: [row.discovery?.kind || row.kind, rows[j].discovery?.kind || rows[j].kind]
        });
      }
    }
  });

  clusters.forEach((cluster) => {
    const members = cluster.members.map((m) => m.row);
    const fingerprints = members.map(sessionFingerprint);
    const name = displayName(members[0]);
    const uniqueSubjects = [
      ...new Set(members.map((r) => subjectKey(r.discovery || r)).filter(isConcreteStorageSubject))
    ];
    if (uniqueSubjects.length < 2) {
      decisions.push({
        action: 'skip_parallel_same_subject',
        reason: 'insufficient_distinct_storage_subjects',
        subjects: uniqueSubjects,
        title: cluster.title
      });
      return;
    }

    const trajectories = members.map((r, i) => {
      const fp = fingerprints[i];
      const sub = subjectKey(r.discovery || r);
      const canDelta = fp.reps != null && fp.prevReps != null && fp.prevReps > 0;
      const meanDelta =
        !canDelta &&
        fp.meanPerSession != null &&
        fp.prevMeanPerSession != null &&
        fp.prevMeanPerSession > 0
          ? Math.round(fp.meanPerSession - fp.prevMeanPerSession)
          : null;
      return {
        subject: sub,
        name: displayName(r),
        recentReps: fp.reps,
        prevReps: fp.prevReps,
        meanPerSession: fp.meanPerSession,
        prevMeanPerSession: fp.prevMeanPerSession,
        volumeKind: fp.volumeKind,
        sessions: fp.sessionCount,
        dates: fp.dates,
        family: fp.family,
        producer: fp.producer,
        delta: canDelta ? Math.round(fp.reps - fp.prevReps) : meanDelta,
        deltaKind: canDelta ? 'window_total' : meanDelta != null ? 'per_session_mean' : null
      };
    });

    const sessionCounts = fingerprints.map((f) => f.sessionCount).filter((n) => n != null);
    const reps = fingerprints.map((f) => f.reps).filter((n) => Number.isFinite(n));
    const means = fingerprints.map((f) => f.meanPerSession).filter((n) => Number.isFinite(n));
    const meanSessions =
      sessionCounts.length > 0
        ? Math.round(sessionCounts.reduce((s, n) => s + n, 0) / sessionCounts.length)
        : null;
    // meanReps = moyenne des TOTAUX de trajectoire ; sinon moyenne des moyennes/séance (étiquette distincte)
    const volumeBasis = reps.length >= 2 ? 'window_total' : means.length >= 2 ? 'per_session_mean' : null;
    const meanReps =
      volumeBasis === 'window_total'
        ? Math.round(reps.reduce((s, n) => s + n, 0) / reps.length)
        : volumeBasis === 'per_session_mean'
          ? Math.round(means.reduce((s, n) => s + n, 0) / means.length)
          : null;
    const compareSeries = volumeBasis === 'window_total' ? reps : means;
    const allDates = fingerprints.flatMap((f) => f.dates).filter(Boolean).sort();
    const obsStart = allDates[0] || window?.start || null;
    const obsEnd = allDates[allDates.length - 1] || window?.end || null;
    const obsSpan = daysBetween(obsStart, obsEnd);
    const hDays = horizonDaysOf(voiceKey);
    const temporalMismatch =
      hDays != null && hDays >= 90 && obsSpan != null && obsSpan > 0 && obsSpan < hDays * 0.45;

    const volumeSpreadRatio =
      compareSeries.length >= 2
        ? Math.max(...compareSeries) / Math.min(...compareSeries)
        : null;
    // Mission 37 — « convergent » réservé à une proximité réelle (≤5 %), pas au seuil large 15 %.
    const tightlyConverged = volumeSpreadRatio != null && volumeSpreadRatio <= 1.05;
    const nearRange = volumeSpreadRatio != null && volumeSpreadRatio <= 1.15;
    const converged = nearRange;
    const deltas = trajectories.map((t) => t.delta).filter((n) => n != null);
    const allRising = deltas.length >= 2 && deltas.every((d) => d > 0);

    const programCtx = extractSharedProgramContext(members, snapshot);
    const sessionAnalysis = analyzeSessionPairGaps(
      programCtx.members || members,
      programCtx.sharedPrescription
    );

    const weekdayHint = (dateStr) => {
      if (!dateStr) return '';
      try {
        const d = new Date(`${dateStr}T12:00:00`);
        const day = d.getDay();
        if (day === 1) return 'lundi';
        if (day === 5) return 'vendredi';
        return '';
      } catch {
        return '';
      }
    };

    const trajBits = trajectories
      .slice(0, 4)
      .map((t, idx) => {
        const wd =
          weekdayHint((t.dates || [])[0]) ||
          weekdayHint(sessionAnalysis.trajectories?.[idx]?.sessions?.[0]?.date);
        const label =
          trajectories.length === 2
            ? wd
              ? `occurrence du ${wd}`
              : idx === 0
                ? 'première occurrence'
                : 'seconde occurrence'
            : wd
              ? `occurrence ${wd}`
              : `occurrence ${idx + 1}`;
        let recent;
        let prev = '';
        if (t.recentReps != null) {
          recent = `${t.recentReps} répétitions réalisées`;
          // Ne citer « auparavant » que si le comparateur apporte une info distincte.
          if (
            t.prevReps != null &&
            t.delta != null &&
            t.delta !== 0 &&
            Number(t.prevReps) !== Number(t.recentReps)
          ) {
            const deltaBit =
              t.delta > 0
                ? `, soit ${t.delta} de plus qu’auparavant`
                : `, soit ${Math.abs(t.delta)} de moins qu’auparavant`;
            prev = ` (${t.prevReps} auparavant${deltaBit})`;
          }
        } else if (t.meanPerSession != null) {
          recent = `${t.meanPerSession} répétitions par séance en moyenne`;
        } else {
          recent = 'volume récent non chiffré';
        }
        const sess = t.sessions != null ? ` sur ${t.sessions} séances` : '';
        return `${label} : ${recent}${prev}${sess}`;
      })
      .join(' ; ');

    const aspect = parallelPhenomenonAspect(fingerprints, obsSpan);
    const totals = trajectories.map((t) => t.recentReps).filter((n) => Number.isFinite(n));
    const exactTotalsBit =
      totals.length >= 2 ? `${totals.map((n) => Math.round(n)).join(' et ')} répétitions` : null;
    const sessionCountsDistinct =
      sessionCounts.length >= 2 && new Set(sessionCounts.map((n) => Math.round(n))).size > 1;
    const sessionBit = sessionCountsDistinct
      ? ` (${sessionCounts.map((n) => Math.round(n)).join(' et ')} séances)`
      : meanSessions != null
        ? ` (${Math.round(meanSessions)} séances chacune)`
        : '';

    let title;
    if (programCtx.eligible && sessionAnalysis.canExplainShortened) {
      title = `${name} : régularité de programme préservée malgré une séance écourtée`;
    } else if (programCtx.eligible && sessionAnalysis.shortSessions.length === 1) {
      title = `${name} : réalisation proche sur deux créneaux, un écart ponctuel non expliqué`;
    } else if (programCtx.eligible && nearRange) {
      title = `${name} : réalisation régulière sur deux créneaux du programme${sessionBit}`;
    } else if (uniqueSubjects.length === 2) {
      title = `${name} : deux occurrences distinctes à comparer${sessionBit}`;
    } else {
      title = `${name} : ${uniqueSubjects.length} occurrences distinctes à comparer${sessionBit}`;
    }

    const volumeUnitLabel =
      volumeBasis === 'per_session_mean' ? 'répétitions par séance' : 'répétitions sur la période';
    const ofName = /^[AEIOUÀÂÄÉÈÊËÎÏÔÖÙÛÜYaeiouàâäéèêëîïôöùûüy]/i.test(String(name || ''))
      ? `d’${name}`
      : `de ${name}`;

    let proximityBit;
    if (programCtx.eligible && exactTotalsBit) {
      proximityBit = `Sur la période ${obsStart} → ${obsEnd}, les deux créneaux ${ofName} totalisent ${exactTotalsBit}${
        sessionAnalysis.plannedReps != null
          ? ` (prescription commune ${programCtx.sharedPrescription} = ${sessionAnalysis.plannedReps} reps/séance)`
          : programCtx.sharedPrescription
            ? ` (prescription commune ${programCtx.sharedPrescription})`
            : ''
      }.`;
    } else if (tightlyConverged && meanReps != null) {
      proximityBit = `Les deux créneaux ${ofName} totalisent chacun environ ${meanReps} ${volumeUnitLabel} entre le ${obsStart} et le ${obsEnd}.`;
    } else if (nearRange && meanReps != null) {
      proximityBit = `Les deux créneaux ${ofName} restent proches (${exactTotalsBit || `≈ ${meanReps} ${volumeUnitLabel}`} ; écart maximal d’environ ${Math.round(
        (volumeSpreadRatio - 1) * 100
      )} %) entre le ${obsStart} et le ${obsEnd}.`;
    } else {
      proximityBit = `Les occurrences ${ofName} présentent des volumes distincts à comparer.`;
    }

    const programBit = programCtx.eligible
      ? `La proximité reflète surtout la fidélité à une même prescription de programme, pas automatiquement une divergence de progression entre les deux emplacements.`
      : null;
    let exceptionBit = null;
    if (programCtx.eligible && sessionAnalysis.canExplainShortened) {
      const short = sessionAnalysis.documentedShortenedSessions[0];
      const delta =
        sessionAnalysis.plannedReps != null
          ? sessionAnalysis.plannedReps - short.reps
          : null;
      exceptionBit =
        `La séance du ${short.date} est documentée comme écourtée ` +
        `(${short.reps} répétitions contre ${sessionAnalysis.plannedReps} prescrites` +
        (delta != null ? `, soit ${delta} de moins` : '') +
        `) : cet écart ponctuel explique la différence de volume entre les créneaux, ` +
        `sans invalider la régularité des autres séances observées.`;
    } else if (
      programCtx.eligible &&
      sessionAnalysis.shortSessions.length === 1 &&
      !sessionAnalysis.canExplainShortened
    ) {
      const short = sessionAnalysis.shortSessions[0];
      exceptionBit =
        `Le ${short.date}, ${short.reps} répétitions seulement sont enregistrées ` +
        `pour une prescription ${programCtx.sharedPrescription}` +
        (sessionAnalysis.plannedReps != null ? ` (${sessionAnalysis.plannedReps})` : '') +
        ` ; aucune justification n’est disponible — on ne peut pas affirmer une séance volontairement écourtée, ni en déduire une baisse de capacité.`;
    } else if (programCtx.eligible && sessionAnalysis.repeatedShortfall) {
      exceptionBit =
        `Plusieurs séances restent sous la prescription commune : l’écart n’est pas réduit à une exception unique.`;
    } else if (programCtx.eligible) {
      exceptionBit =
        `Un écart de volume entre créneaux n’implique pas une séance écourtée tant qu’un événement spécifique n’est pas démontré.`;
    }

    const pairBit = (() => {
      const wp = sessionAnalysis.weekdayPairs;
      if (wp && Number.isFinite(wp.completePairCount) && wp.completePairCount > 0) {
        const n = wp.completePairCount;
        const head =
          n === 1
            ? 'Une paire lundi–vendredi entièrement observée'
            : n === 3
              ? 'Trois paires lundi–vendredi entièrement observées'
              : `${n} paires lundi–vendredi entièrement observées`;
        const unpairedMon = (wp.unpairedMondays || [])[0];
        const unpairedFri = (wp.unpairedFridays || [])[0];
        const unpaired = unpairedMon
          ? ` Le lundi ${unpairedMon} n’est pas apparié à un vendredi dans cette fenêtre.`
          : unpairedFri
            ? ` Le vendredi ${unpairedFri} n’est pas apparié à un lundi dans cette fenêtre.`
            : '';
        return `${head}.${unpaired}`;
      }
      const left = sessionAnalysis.trajectories?.[0]?.sessions || [];
      const right = sessionAnalysis.trajectories?.[1]?.sessions || [];
      if (left.length < 2 || right.length < 2) return null;
      const paired = Math.min(left.length, right.length);
      const unpaired =
        left.length !== right.length
          ? ` La dernière séance d’un créneau (${left.length > right.length ? left[left.length - 1]?.date : right[right.length - 1]?.date}) n’a pas de paire complète dans cette fenêtre.`
          : '';
      return `Parmi les séances observées, ${paired} paire${paired > 1 ? 's' : ''} de créneaux sont comparables.${unpaired}`;
    })();

    const body = [
      proximityBit,
      trajBits ? `${trajBits}.` : null,
      programBit,
      pairBit,
      exceptionBit,
      allRising && !programCtx.eligible
        ? 'Chacun progresse par rapport à sa propre période antérieure.'
        : null,
      temporalMismatch
        ? `Cette lecture s’appuie sur une fenêtre récente (${obsStart} → ${obsEnd}) ; elle ne résume pas à elle seule un horizon plus long.`
        : 'Les deux emplacements restent des historiques distincts : on compare leur réalisation du programme, sans fusionner leurs trajectoires.',
      'Les preuves détaillées (séries, prescriptions, dates) restent dans l’inspection.'
    ]
      .filter(Boolean)
      .join(' ');

    const sourceEvents = collectSourceEvents(members);
    const parentDiscovery = {
      kind: 'disc_composed_parallel_trajectories',
      title,
      body,
      evidence: uniqueSubjects.join(' · '),
      nature: members[0]?.discovery?.nature || members[0]?.nature || 'trajectory',
      family: members[0]?.discovery?.family || 'repertoire',
      informativeValue: Math.max(
        ...members.map((r) => Number(r.discovery?.informativeValue ?? r.informativeValue) || 40),
        70
      ) + (temporalMismatch ? 0 : 8),
      metrics: attachAssertionScope(
        {
        producer: 'parallelTrajectoryComposition',
        parallelSubjects: uniqueSubjects,
        memberFingerprints: fingerprints,
        trajectories,
        meanSessions,
        meanReps,
        volumeBasis,
        volumeUnit: volumeBasis === 'per_session_mean' ? 'reps_per_session' : 'reps_window_total',
        narrativeAuthority: 'composition',
        thesis: 'parallel_storage_trajectories',
        exerciseId: null,
        prescription: programCtx.sharedPrescription || null,
        planProvenance: programCtx.planProvenance || null,
        sportKnowledgeRefs: programCtx.sportKnowledgeRefs || [],
        sessionAnalysis: {
          plannedReps: sessionAnalysis.plannedReps,
          shortSessionDates: sessionAnalysis.shortSessions.map((s) => s.date),
          documentedShortened: sessionAnalysis.canExplainShortened,
          repeatedShortfall: sessionAnalysis.repeatedShortfall,
          weekdayPairs: sessionAnalysis.weekdayPairs || null,
          trajectories: sessionAnalysis.trajectories.map((t) => ({
            subject: t.subject,
            exerciseId: t.exerciseId,
            sessions: t.sessions
          }))
        },
        // Sujet = trajectoires réelles, pas period_activity
        subjectKey: `parallel:${uniqueSubjects.slice().sort().join('+')}`,
        name,
        // window* = observation (contrat claim) ; présentation ailleurs
        windowStart: obsStart,
        windowEnd: obsEnd,
        populationLabel: `${uniqueSubjects.length}_storage_trajectories`,
        observationWindow: { start: obsStart, end: obsEnd, spanDays: obsSpan },
        comparisonWindow: {
          start: window?.start || obsStart,
          end: window?.end || obsEnd
        },
        presentationWindow: {
          start: window?.start || null,
          end: window?.end || null
        },
        presentationHorizon: voiceKey || null,
        temporalMismatch: temporalMismatch || false,
        analyticalAspect: aspect,
        // Sujet canonique ≠ phénomène (dimension + épisode calendaire)
        phenomenonKey: `parallel|${uniqueSubjects.slice().sort().join('+')}|${aspect}`,
        observedValues: [
          { id: 'parallelCount', value: uniqueSubjects.length, unit: 'trajectories' },
          ...(meanSessions != null
            ? [{ id: 'meanSessions', value: meanSessions, unit: 'count' }]
            : []),
          ...(meanReps != null ? [{ id: 'meanReps', value: meanReps, unit: 'reps' }] : []),
          ...trajectories
            .filter((t) => t.recentReps != null)
            .slice(0, 6)
            .map((t) => ({
              id: `recentReps:${t.subject}`,
              value: t.recentReps,
              unit: 'reps'
            })),
          ...trajectories
            .filter((t) => t.prevReps != null)
            .slice(0, 6)
            .map((t) => ({
              id: `prevReps:${t.subject}`,
              value: t.prevReps,
              unit: 'reps'
            }))
        ],
        // Mission 27 — identité de phénomène inclut dimension/épisode, pas seulement les sujets
        conclusionKey: `parallel_traj|${uniqueSubjects.slice().sort().join('+')}|${aspect}|${uniqueSubjects.length}`
      },
        {
          assertionScope: ASSERTION_SCOPE.MOVEMENT_SAME_NAME_UNCONFIRMED,
          kinshipConfidence: KINSHIP_CONFIDENCE.NAME_ONLY,
          storageIds: uniqueSubjects,
          related: true,
          equivalenceEstablished: false,
          merged: false
        }
      ),
      drafting: { authority: 'composition' },
      childIds: [],
      hierarchyChildren: []
    };

    // Abaisser le poids sur horizons longs si la preuve est récente
    if (temporalMismatch) {
      parentDiscovery.informativeValue = Math.min(Number(parentDiscovery.informativeValue) || 40, 48);
      parentDiscovery.wasPriorityHint = false;
    }

    // Autorité d’identité : conclusionKey (phénomène+aspect), pas le titre
    const parentId = parentDiscovery.metrics.conclusionKey;
    parentDiscovery.id = parentId;
    parentDiscovery.occurrenceId = parentId;
    parentDiscovery.phenomenonId = parentDiscovery.metrics.phenomenonKey;
    parentDiscovery.metrics.occurrenceId = parentId;

    const memberClaim = members[0]?.claim || members[0]?.discovery?.claim || null;
    const synthesized =
      claimFromDiscovery(parentDiscovery, {
        start: parentDiscovery.metrics.observationWindow?.start || parentDiscovery.metrics.windowStart,
        end: parentDiscovery.metrics.observationWindow?.end || parentDiscovery.metrics.windowEnd
      }) || null;
    const parentClaim = synthesized
      ? {
          ...synthesized,
          subject: {
            key: parentDiscovery.metrics.subjectKey,
            label: name,
            trajectories: uniqueSubjects
          },
          scope: {
            ...(synthesized.scope || {}),
            start:
              parentDiscovery.metrics.observationWindow?.start ||
              synthesized.scope?.start ||
              memberClaim?.scope?.start ||
              null,
            end:
              parentDiscovery.metrics.observationWindow?.end ||
              synthesized.scope?.end ||
              memberClaim?.scope?.end ||
              null,
            observationWindow: parentDiscovery.metrics.observationWindow,
            comparisonWindow: parentDiscovery.metrics.comparisonWindow,
            presentationHorizon: voiceKey || null
          },
          population: {
            id: parentDiscovery.metrics.populationLabel,
            label: `${uniqueSubjects.length} trajectoires ${name}`
          },
          proof: {
            ...(synthesized.proof || {}),
            observedValues: parentDiscovery.metrics.observedValues,
            sourceEvents,
            analyticalAspect: aspect,
            observationWindow: parentDiscovery.metrics.observationWindow,
            similarity: {
              converged,
              meanReps,
              meanSessions,
              subjects: uniqueSubjects,
              volumeBasis
            }
          },
          analyticalAspect: aspect,
          producer: 'parallelTrajectoryComposition'
        }
      : memberClaim;
    parentDiscovery.claim = parentClaim;

    const parentRow = {
      discovery: parentDiscovery,
      claim: parentClaim,
      p6Disposition: 'consolidated',
      wasPriority: !temporalMismatch,
      parallelCluster: true
    };

    const childIds = [];
    cluster.members.forEach(({ row, index }) => {
      const link = justifyParentChildLink(parentRow, row, { maxEpisodeGapDays: 60 });
      const childSub = subjectKey(row.discovery || row);
      const hierarchyLink = link.ok
        ? link
        : {
            ok: true,
            relation: 'parallel_trajectory_deepening',
            reason: 'verified_parallel_storage_trajectories',
            proof: {
              parentId,
              childSubject: childSub,
              parallelSubjects: uniqueSubjects,
              sharedTitle: cluster.title,
              observationWindow: parentDiscovery.metrics.observationWindow,
              note: 'Identités de stockage distinctes, contenu analytique comparable'
            }
          };
      const next = {
        ...working[index],
        p6Disposition: 'deepening_of_collective',
        collapsedInto: parentId,
        hierarchyLink,
        wasPriority: false,
        discovery: {
          ...(working[index].discovery || {}),
          p6Disposition: 'deepening_of_collective',
          collapsedInto: parentId,
          hierarchyLink,
          informativeValue: Math.min(Number(working[index].discovery?.informativeValue) || 40, 28)
        }
      };
      working[index] = next;
      childIds.push(stablePublicationId(next.discovery || next));
      decisions.push({
        id: stablePublicationId(next.discovery || next),
        action: 'demote_to_parallel_deepening',
        reason: 'parallel_storage_trajectories',
        into: parentId,
        linkProof: hierarchyLink.proof
      });
    });

    parentDiscovery.childIds = childIds;
    parentDiscovery.hierarchyChildren = childIds;
    parentRow.discovery = parentDiscovery;
    composed.push(parentRow);
    decisions.push({
      id: parentId,
      action: 'compose_parallel_trajectories',
      reason: 'structural_reading_over_redundant_priorities',
      children: childIds,
      subjects: uniqueSubjects,
      temporalMismatch
    });
  });

  return {
    rows: [...working, ...composed],
    composedCount: composed.length,
    decisions,
    rejectedSameSubject: rejectedSameSubject.slice(0, 40)
  };
}
