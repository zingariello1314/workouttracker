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
import { enrichParallelWithCycleRelation } from './q04CycleRelationEngine.js';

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

/** Clé de mouvement pour regrouper des titres différents (même geste, IDs distincts). */
function movementClusterKey(row) {
  const d = row?.discovery || row;
  const name = String(
    d?.metrics?.name ||
      d?.metrics?.exerciseName ||
      String(d?.title || '').split(':')[0] ||
      ''
  )
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ');
  if (name.length >= 4) return `name:${name}`;
  return null;
}

/**
 * Totaux par séance depuis le snapshot (sans fusionner les IDs).
 * Sert la thèse de régularité (modal/exceptions) quand sessionTotals manque sur les cartes.
 */
export function sessionTotalsForExerciseFromSnapshot(snapshot, exerciseId, window = null) {
  const id = String(exerciseId || '').replace(/^ex:/, '');
  if (!snapshot?.reps || !id) return [];
  const out = [];
  for (const [key, raw] of Object.entries(snapshot.reps || {})) {
    const m = String(key).match(/^(\d{4}-\d{2}-\d{2})_(.+)$/);
    if (!m) continue;
    const date = m[1];
    const keyId = String(m[2]).replace(/_(semaineA|semaineB)$/, '');
    if (keyId !== id) continue;
    if (window?.start && date < window.start) continue;
    if (window?.end && date > window.end) continue;
    const reps = Number(raw);
    if (!Number.isFinite(reps) || reps <= 0) continue;
    out.push({ date, reps });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Niveau habituel + exceptions sur l’union des séances de plusieurs créneaux. */
export function assessHabitualLevelAcrossSlots(sessionGroups = []) {
  const all = (sessionGroups || []).flatMap((g) =>
    (g.sessions || []).map((s) => ({
      date: s.date,
      reps: Number(s.reps),
      subject: g.subject || null
    }))
  ).filter((s) => s.date && Number.isFinite(s.reps) && s.reps > 0);
  if (all.length < 4) {
    return { ok: false, reason: 'insufficient_sessions', sessions: all.length };
  }
  const counts = new Map();
  all.forEach((s) => {
    const k = Math.round(s.reps);
    counts.set(k, (counts.get(k) || 0) + 1);
  });
  let modal = null;
  let modalN = 0;
  for (const [reps, n] of counts) {
    if (n > modalN || (n === modalN && (modal == null || reps > modal))) {
      modal = reps;
      modalN = n;
    }
  }
  const exceptions = all.filter((s) => Math.round(s.reps) !== modal);
  const ratio = modalN / all.length;
  return {
    ok: true,
    modalLevel: modal,
    modalCount: modalN,
    sessionCount: all.length,
    exceptionCount: exceptions.length,
    exceptions: exceptions.slice(0, 6),
    stabilityRatio: Math.round(ratio * 1000) / 1000,
    isStableWithExceptions: ratio >= 0.7 && exceptions.length >= 1 && exceptions.length <= 2,
    isFullyStable: ratio >= 0.85 && exceptions.length === 0
  };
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
 * Regroupe aussi par nom de mouvement lorsque les titres de producteurs diffèrent
 * (ex. structural_memory vs format_consolidation sur le même geste).
 */
export function findParallelTrajectoryClusters(rows = []) {
  const byKey = new Map();
  (rows || []).forEach((row, index) => {
    const title = cleanTitle(row);
    const moveKey = movementClusterKey(row);
    const keys = [];
    if (title && title.length >= 8) keys.push(`title:${title}`);
    if (moveKey) keys.push(moveKey);
    if (!keys.length) return;
    // Une seule entrée par index dans chaque bucket pour éviter les doubles.
    const primary = moveKey || `title:${title}`;
    if (!byKey.has(primary)) byKey.set(primary, []);
    if (!byKey.get(primary).some((m) => m.index === index)) {
      byKey.get(primary).push({ row, index });
    }
  });

  const clusters = [];
  const seenSubjectPairs = new Set();
  for (const [bucketKey, members] of byKey) {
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

        const pairId = [leftSub, rightSub].sort().join('|');
        if (seenSubjectPairs.has(pairId)) continue;

        const eq = substantiveEquivalence(left.discovery || left, right.discovery || right);
        // Équivalence vraie (même sujet) déjà exclue ; on veut similarité à sujets distincts
        if (eq.equivalent === true && eq.reason !== 'same_title_distinct_subjects') continue;
        const sameTitle = cleanTitle(left) === cleanTitle(right) && cleanTitle(left).length >= 8;
        const sameMove =
          movementClusterKey(left) &&
          movementClusterKey(left) === movementClusterKey(right);
        if (
          !sameTitle &&
          !sameMove &&
          eq.reason !== 'same_title_distinct_subjects' &&
          eq.reason !== 'same_title_unresolved_subjects' &&
          eq.reason !== 'distinct_subjects'
        ) {
          continue;
        }
        if (!similarTrajectories(left, right) && !(sameMove && sameTitle === false)) {
          // Même mouvement, titres différents : tolérer si ≥2 dates de chaque côté.
          const fa = sessionFingerprint(left);
          const fb = sessionFingerprint(right);
          if (!(fa.dates?.length >= 2 && fb.dates?.length >= 2)) continue;
        }
        pairs.push([members[i], members[j], eq, leftSub, rightSub]);
        seenSubjectPairs.add(pairId);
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
      clusters.push({
        title: bucketKey.replace(/^(title:|name:)/, ''),
        members: group,
        uniqueSubjects: [...uniqueSubjects],
        clusterBy: bucketKey.startsWith('name:') ? 'movement_name' : 'title'
      });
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
    const rawMembers = cluster.members.map((m) => m.row);
    const name = displayName(rawMembers[0]);
    const uniqueSubjectsEarly = [
      ...new Set(rawMembers.map((r) => subjectKey(r.discovery || r)).filter(isConcreteStorageSubject))
    ];
    if (uniqueSubjectsEarly.length < 2) {
      decisions.push({
        action: 'skip_parallel_same_subject',
        reason: 'insufficient_distinct_storage_subjects',
        subjects: uniqueSubjectsEarly,
        title: cluster.title
      });
      return;
    }

    // Fenêtre d’observation provisoire (dates membres) pour charger les sessionTotals.
    const provisionalDates = rawMembers
      .flatMap((r) => {
        const m = r?.discovery?.metrics || r?.metrics || {};
        return Array.isArray(m.dates) ? m.dates : [];
      })
      .map((x) => String(x).slice(0, 10))
      .filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x))
      .sort();
    const enrichStart = provisionalDates[0] || window?.start || null;
    const enrichEnd = provisionalDates[provisionalDates.length - 1] || window?.end || null;

    // Enrichir sessionTotals depuis le snapshot (autorité pour la composition parallèle).
    // Ne pas conserver d’éventuels sessionTotals producteurs incomplets qui bloqueraient l’un des créneaux.
    const membersEnriched = (rawMembers || []).map((m) => {
      const d = m?.discovery || m;
      const metrics = d?.metrics || {};
      const exId =
        metrics.exerciseId ||
        metrics.storageId ||
        String(subjectKey(d) || '').replace(/^ex:/, '');
      const totals = sessionTotalsForExerciseFromSnapshot(snapshot, exId, {
        start: enrichStart,
        end: enrichEnd
      });
      if (!totals.length) return m;
      const nextMetrics = { ...metrics, sessionTotals: totals, exerciseId: exId || metrics.exerciseId };
      if (m.discovery) {
        return { ...m, discovery: { ...m.discovery, metrics: nextMetrics } };
      }
      return { ...m, metrics: nextMetrics };
    });

    // Une occurrence de stockage = un membre. Plusieurs cartes du même sujet
    // ne doivent pas produire plusieurs « occurrences » narratives ni des OV dupliqués.
    const pickRicher = (a, b) => {
      const ma = a?.discovery?.metrics || a?.metrics || {};
      const mb = b?.discovery?.metrics || b?.metrics || {};
      const sa = Array.isArray(ma.sessionTotals) ? ma.sessionTotals.length : 0;
      const sb = Array.isArray(mb.sessionTotals) ? mb.sessionTotals.length : 0;
      if (sb !== sa) return sb > sa ? b : a;
      const ca = Number(ma.sessionCount) || 0;
      const cb = Number(mb.sessionCount) || 0;
      if (cb !== ca) return cb > ca ? b : a;
      const ia = Number(a.informativeValue ?? a.discovery?.informativeValue) || 0;
      const ib = Number(b.informativeValue ?? b.discovery?.informativeValue) || 0;
      return ib >= ia ? b : a;
    };
    const bySubject = new Map();
    for (const m of membersEnriched) {
      const sub = subjectKey(m.discovery || m);
      if (!isConcreteStorageSubject(sub)) continue;
      if (!bySubject.has(sub)) bySubject.set(sub, m);
      else bySubject.set(sub, pickRicher(bySubject.get(sub), m));
    }
    const members = [...bySubject.values()];
    const uniqueSubjects = [...bySubject.keys()];
    if (uniqueSubjects.length < 2) {
      decisions.push({
        action: 'skip_parallel_same_subject',
        reason: 'insufficient_distinct_storage_subjects_after_dedupe',
        subjects: uniqueSubjects,
        title: cluster.title
      });
      return;
    }

    const fingerprints = members.map(sessionFingerprint);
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
    const sessionTotalDates = members.flatMap((m) => {
      const totals = m?.discovery?.metrics?.sessionTotals || m?.metrics?.sessionTotals || [];
      return totals.map((s) => String(s?.date || '').slice(0, 10));
    }).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x));
    const datePool = [...allDates, ...sessionTotalDates].sort();
    const obsStart = datePool[0] || window?.start || null;
    const obsEnd = datePool[datePool.length - 1] || window?.end || null;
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
    const habitual = assessHabitualLevelAcrossSlots(sessionAnalysis.trajectories || []);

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

    // Populations par créneau : séances d’occurrence (sessionTotals) ≠ totaux de fenêtre fingerprint.
    const slotPopulations = (sessionAnalysis.trajectories || []).map((slot, idx) => {
      const fp = fingerprints[idx] || {};
      const sessions = Array.isArray(slot.sessions) ? slot.sessions : [];
      const reps = sessions.map((s) => Number(s.reps)).filter((n) => Number.isFinite(n) && n > 0);
      const mean =
        reps.length > 0
          ? Math.round((reps.reduce((a, b) => a + b, 0) / reps.length) * 10) / 10
          : null;
      const sessionSum = reps.length > 0 ? Math.round(reps.reduce((a, b) => a + b, 0)) : null;
      // Autorité : somme des séances d’occurrence > total fingerprint (peut être mean ou autre période).
      return {
        subject: slot.subject || trajectories[idx]?.subject || null,
        exerciseId: slot.exerciseId || null,
        sessionCount: reps.length,
        meanPerSession: mean,
        windowTotalReps: sessionSum != null ? sessionSum : fp.reps ?? null,
        prevWindowTotalReps: sessionSum != null ? null : fp.prevReps ?? null,
        fingerprintSessionCount: fp.sessionCount ?? null,
        sessions,
        quantified: reps.length > 0
      };
    });
    const quantifiedSlots = slotPopulations.filter((s) => s.quantified);
    const bothSlotsSessionComparable = quantifiedSlots.length >= 2;
    const slotSessionCounts = slotPopulations.map((s) => s.sessionCount).filter((n) => n > 0);
    const slotCountBreakdown =
      slotSessionCounts.length >= 2
        ? slotSessionCounts.map((n) => Math.round(n)).join('+')
        : null;
    const occurrenceCount = uniqueSubjects.length;
    const occurrenceNoun =
      occurrenceCount === 2 ? 'les deux occurrences' : `ces ${occurrenceCount} occurrences`;
    const creneauNoun =
      occurrenceCount === 2 ? 'les deux créneaux' : `les ${occurrenceCount} créneaux`;

    // Autorité narrative = mêmes totaux/moyennes que observedValues (sessionSum),
    // jamais les fingerprint.recentReps (peuvent être mean ou autre agrégat).
    const narrativeTotals = quantifiedSlots
      .map((s) => s.windowTotalReps)
      .filter((n) => Number.isFinite(n));
    const narrativeMeans = quantifiedSlots
      .map((s) => s.meanPerSession)
      .filter((n) => Number.isFinite(n));
    const narrativeVolumeBasis =
      narrativeTotals.length >= 2
        ? 'window_total'
        : narrativeMeans.length >= 2
          ? 'per_session_mean'
          : volumeBasis;
    const narrativeMeanReps =
      narrativeVolumeBasis === 'window_total' && narrativeTotals.length >= 2
        ? Math.round(narrativeTotals.reduce((s, n) => s + n, 0) / narrativeTotals.length)
        : narrativeVolumeBasis === 'per_session_mean' && narrativeMeans.length >= 2
          ? Math.round(narrativeMeans.reduce((s, n) => s + n, 0) / narrativeMeans.length)
          : meanReps;
    const narrativeCompare =
      narrativeVolumeBasis === 'window_total' ? narrativeTotals : narrativeMeans;
    const narrativeSpreadRatio =
      narrativeCompare.length >= 2
        ? Math.max(...narrativeCompare) / Math.min(...narrativeCompare)
        : volumeSpreadRatio;
    const narrativeTightlyConverged =
      narrativeSpreadRatio != null && narrativeSpreadRatio <= 1.05;
    const narrativeNearRange =
      narrativeSpreadRatio != null && narrativeSpreadRatio <= 1.15;
    const exactTotalsBit =
      narrativeTotals.length >= 2
        ? `${narrativeTotals.map((n) => Math.round(n)).join(' et ')} répétitions`
        : null;

    const slotMeanProgresses = (slot) => {
      const sessions = sessionAnalysis.trajectories?.find((t) => t.subject === slot.subject)?.sessions;
      const reps = (Array.isArray(sessions) ? sessions : [])
        .map((s) => Number(s.reps))
        .filter((n) => Number.isFinite(n) && n > 0);
      if (reps.length < 4) return null;
      const mid = Math.floor(reps.length / 2);
      const early = reps.slice(0, mid).reduce((a, b) => a + b, 0) / mid;
      const late = reps.slice(mid).reduce((a, b) => a + b, 0) / (reps.length - mid);
      if (!(Number.isFinite(early) && Number.isFinite(late))) return null;
      return late > early + 0.5;
    };
    const progressSignals = quantifiedSlots.map(slotMeanProgresses);
    const provenAllRising =
      progressSignals.length >= 2 && progressSignals.every((x) => x === true);

    const trajBits = trajectories
      .slice(0, 4)
      .map((t, idx) => {
        const slot = slotPopulations[idx] || null;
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
              ? `occurrence ${wd || idx + 1}`
              : `occurrence ${idx + 1}`;
        // Thèse habituelle / stabilité : narrer uniquement le niveau par séance du créneau.
        if (habitual?.ok && (habitual.isStableWithExceptions || habitual.isFullyStable)) {
          if (slot?.quantified) {
            return `${label} : ${slot.meanPerSession} reps/séance en moyenne sur ${slot.sessionCount} séance${slot.sessionCount > 1 ? 's' : ''} (historique distinct)`;
          }
          return `${label} : volume par séance non chiffré sur cette occurrence`;
        }
        // Hors thèse habituelle : chiffres = slotPopulations (même source que OV).
        if (slot?.quantified) {
          if (narrativeVolumeBasis === 'per_session_mean' || slot.windowTotalReps == null) {
            return `${label} : ${slot.meanPerSession} répétitions par séance en moyenne sur ${slot.sessionCount} séance${slot.sessionCount > 1 ? 's' : ''}`;
          }
          return `${label} : total de fenêtre ${Math.round(slot.windowTotalReps)} répétitions sur ${slot.sessionCount} séance${slot.sessionCount > 1 ? 's' : ''}`;
        }
        return `${label} : volume d’occurrence non chiffré via les séances observées`;
      })
      .join(' ; ');

    const aspect = parallelPhenomenonAspect(fingerprints, obsSpan);
    const sessionCountsDistinct =
      slotSessionCounts.length >= 2 && new Set(slotSessionCounts.map((n) => Math.round(n))).size > 1;
    const equalSlotCounts =
      slotSessionCounts.length >= 2 && new Set(slotSessionCounts.map((n) => Math.round(n))).size === 1;
    const sessionBit = sessionCountsDistinct
      ? ` (${slotSessionCounts.map((n) => Math.round(n)).join(' et ')} séances)`
      : equalSlotCounts
        ? ` (${Math.round(slotSessionCounts[0])} séances chacune)`
        : meanSessions != null
          ? ` (≈${Math.round(meanSessions)} séances en moyenne par occurrence)`
          : '';

    const habitualBothSlotsOk =
      Boolean(habitual?.ok) && bothSlotsSessionComparable && (habitual.isStableWithExceptions || habitual.isFullyStable);
    const habitualOneSlotOnly =
      Boolean(habitual?.ok) &&
      !bothSlotsSessionComparable &&
      quantifiedSlots.length === 1 &&
      (habitual.isFullyStable || habitual.isStableWithExceptions);

    let title;
    if (habitualBothSlotsOk && habitual.isStableWithExceptions) {
      title = `${name} : niveau habituel ${habitual.modalLevel} reps, ${habitual.exceptionCount} exception${habitual.exceptionCount > 1 ? 's' : ''} sur ${habitual.sessionCount} séances`;
    } else if (habitualBothSlotsOk && habitual.isFullyStable) {
      title =
        occurrenceCount === 2
          ? `${name} : niveau stable à ${habitual.modalLevel} reps sur les deux créneaux`
          : `${name} : niveau stable à ${habitual.modalLevel} reps sur ${occurrenceCount} créneaux`;
    } else if (habitualOneSlotOnly) {
      title = `${name} : niveau ${habitual.isFullyStable ? 'stable' : 'habituel'} à ${habitual.modalLevel} reps sur l’occurrence documentée`;
    } else if (programCtx.eligible && sessionAnalysis.canExplainShortened) {
      title = `${name} : régularité de programme préservée malgré une séance écourtée`;
    } else if (programCtx.eligible && sessionAnalysis.shortSessions.length === 1 && occurrenceCount === 2) {
      title = `${name} : réalisation proche sur deux créneaux, un écart ponctuel non expliqué`;
    } else if (programCtx.eligible && narrativeNearRange && occurrenceCount === 2) {
      title = `${name} : réalisation régulière sur deux créneaux du programme${sessionBit}`;
    } else if (occurrenceCount === 2) {
      title = `${name} : deux occurrences distinctes à comparer${sessionBit}`;
    } else {
      title = `${name} : ${occurrenceCount} occurrences distinctes à comparer${sessionBit}`;
    }

    const volumeUnitLabel =
      narrativeVolumeBasis === 'per_session_mean' ? 'répétitions par séance' : 'répétitions sur la période';
    const ofName = /^[AEIOUÀÂÄÉÈÊËÎÏÔÖÙÛÜYaeiouàâäéèêëîïôöùûüy]/i.test(String(name || ''))
      ? `d’${name}`
      : `de ${name}`;

    let proximityBit;
    if (habitualBothSlotsOk && (habitual.isStableWithExceptions || habitual.isFullyStable)) {
      const exDates = (habitual.exceptions || []).map((e) => e.date).filter(Boolean);
      const unionBit = slotCountBreakdown
        ? `${habitual.sessionCount} séances au total (${slotCountBreakdown} sur les créneaux)`
        : `${habitual.sessionCount} séances au total sur ${creneauNoun}`;
      proximityBit = habitual.isFullyStable
        ? `Sur ${unionBit} (${obsStart} → ${obsEnd}), le niveau par séance reste à ${habitual.modalLevel} répétitions. Les historiques restent distincts ; on compare la régularité du geste, sans fusionner les séries ni les totaux de fenêtre.`
        : `Sur ${unionBit} (${obsStart} → ${obsEnd}), ${habitual.modalCount} restent à ${habitual.modalLevel} répétitions par séance${
            exDates.length
              ? ` ; exception${exDates.length > 1 ? 's' : ''} le ${exDates.join(', ')} (${(habitual.exceptions || [])
                  .map((e) => e.reps)
                  .join('/')})`
              : ''
          }. La moyenne des totaux de créneau n’est pas la meilleure thèse : le niveau habituel et l’exception le sont. Les historiques restent distincts.`;
    } else if (habitualOneSlotOnly) {
      proximityBit = `Sur l’occurrence documentée (${quantifiedSlots[0].sessionCount} séance${quantifiedSlots[0].sessionCount > 1 ? 's' : ''}, ${obsStart} → ${obsEnd}), le niveau par séance reste autour de ${habitual.modalLevel} répétitions. L’autre créneau n’a pas de volume par séance admissible dans cette fenêtre : aucune stabilité commune n’est affirmée.`;
    } else if (programCtx.eligible && exactTotalsBit && occurrenceCount === 2) {
      proximityBit = `Sur la période ${obsStart} → ${obsEnd}, les deux créneaux ${ofName} totalisent ${exactTotalsBit}${
        sessionAnalysis.plannedReps != null
          ? ` (prescription commune ${programCtx.sharedPrescription} = ${sessionAnalysis.plannedReps} reps/séance)`
          : programCtx.sharedPrescription
            ? ` (prescription commune ${programCtx.sharedPrescription})`
            : ''
      }.`;
    } else if (narrativeTightlyConverged && narrativeMeanReps != null && occurrenceCount === 2) {
      proximityBit = `Les deux créneaux ${ofName} convergent vers environ ${narrativeMeanReps} ${volumeUnitLabel} entre le ${obsStart} et le ${obsEnd}${
        exactTotalsBit ? ` (${exactTotalsBit})` : ''
      }.`;
    } else if (narrativeNearRange && narrativeMeanReps != null && occurrenceCount === 2) {
      proximityBit = `Les deux créneaux ${ofName} restent dans une fourchette proche (${exactTotalsBit || `≈ ${narrativeMeanReps} ${volumeUnitLabel}`} ; écart maximal d’environ ${Math.round(
        (narrativeSpreadRatio - 1) * 100
      )} %) entre le ${obsStart} et le ${obsEnd}.`;
    } else if (occurrenceCount > 2) {
      proximityBit = `${occurrenceCount} occurrences ${ofName} sont regroupées pour comparaison ; chaque historique reste distinct, sans équivalence artificielle entre toutes les paires.`;
    } else {
      proximityBit = `Les occurrences ${ofName} présentent des volumes distincts à comparer.`;
    }

    // Q04 — lecture cycle observé (totaux proches ≠ mêmes moyennes / stabilité / exceptions).
    const cycleRelation = enrichParallelWithCycleRelation({
      slotPopulations,
      habitual,
      narrativeVolumeBasis,
      planProvenance: programCtx.planProvenance || null,
      occurrenceCount
    });
    if (cycleRelation.proseHint && cycleRelation.publishAsPrimaryThesis) {
      proximityBit = `${proximityBit} ${cycleRelation.proseHint}`;
    }

    const programBit = programCtx.eligible
      ? `La proximité reflète surtout la fidélité à une même prescription de programme, pas automatiquement une divergence de progression entre ${occurrenceNoun}.`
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
      // Les paires lundi–vendredi / min(left,right) ne décrivent que deux créneaux.
      if (occurrenceCount > 2) {
        return `Avec ${occurrenceCount} occurrences, aucune équivalence « toutes paires comparables » n’est affirmée ; seules des sous-comparaisons explicites restent valides.`;
      }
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

    const pubStart = window?.start || null;
    const pubEnd = window?.end || null;
    const obsBeyondPublication =
      pubStart &&
      obsStart &&
      String(obsStart) < String(pubStart);
    const temporalScopeBit = obsBeyondPublication
      ? `Fenêtre d’observation ${obsStart} → ${obsEnd} : plus large que la période affichée (${pubStart} → ${pubEnd || '…'}) ; les dates antérieures servent de contexte historique, pas de séances de la période courante.`
      : temporalMismatch
        ? `Cette lecture s’appuie sur une fenêtre d’observation (${obsStart} → ${obsEnd}) ; elle ne résume pas à elle seule l’horizon affiché.`
        : null;
    const distinctHistoriesBit = `${occurrenceNoun.charAt(0).toUpperCase()}${occurrenceNoun.slice(1)} restent des historiques distincts : on compare leur réalisation, sans fusionner leurs trajectoires.`;

    const body = [
      proximityBit,
      trajBits ? `${trajBits}.` : null,
      programBit,
      pairBit,
      exceptionBit,
      provenAllRising && !programCtx.eligible && !habitualBothSlotsOk
        ? 'Chacun progresse en niveau par séance par rapport à sa propre moitié antérieure d’historique.'
        : null,
      temporalScopeBit,
      distinctHistoriesBit,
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
        meanReps: narrativeMeanReps != null ? narrativeMeanReps : meanReps,
        volumeBasis: narrativeVolumeBasis || volumeBasis,
        fingerprintVolumeBasis: volumeBasis,
        volumeUnit:
          (narrativeVolumeBasis || volumeBasis) === 'per_session_mean'
            ? 'reps_per_session'
            : 'reps_window_total',
        narrativeAuthority: 'slot_session_totals',
        volumeSpreadRatio: narrativeSpreadRatio,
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
        habitualLevel: habitual?.ok
          ? {
              modalLevel: habitual.modalLevel,
              modalCount: habitual.modalCount,
              sessionCount: habitual.sessionCount,
              exceptionCount: habitual.exceptionCount,
              stabilityRatio: habitual.stabilityRatio,
              bothSlotsComparable: bothSlotsSessionComparable,
              thesis: habitualBothSlotsOk
                ? habitual.isStableWithExceptions
                  ? 'stable_with_exceptions'
                  : 'fully_stable'
                : habitualOneSlotOnly
                  ? 'single_slot_documented'
                  : 'unstable_or_mixed'
            }
          : null,
        cycleRelation,
        slotPopulations,
        // Sujet = trajectoires réelles, pas period_activity
        subjectKey: `parallel:${uniqueSubjects.slice().sort().join('+')}`,
        name,
        // window* = observation (contrat claim) ; présentation ailleurs
        windowStart: obsStart,
        windowEnd: obsEnd,
        populationLabel: `${uniqueSubjects.length}_storage_trajectories`,
        observationWindow: { start: obsStart, end: obsEnd, spanDays: obsSpan },
        publicationWindow: {
          start: window?.start || null,
          end: window?.end || null
        },
        comparisonWindow: {
          start: window?.start || obsStart,
          end: window?.end || obsEnd
        },
        presentationWindow: {
          start: window?.start || null,
          end: window?.end || null
        },
        historicalContext: obsBeyondPublication
          ? {
              start: obsStart,
              end: pubStart,
              role: 'reference_outside_publication',
              note: 'dates_before_publication_are_context_not_current_period_sessions'
            }
          : null,
        presentationHorizon: voiceKey || null,
        temporalMismatch: temporalMismatch || false,
        observationBeyondPublication: Boolean(obsBeyondPublication),
        analyticalAspect: aspect,
        // Sujet canonique ≠ phénomène (dimension + épisode calendaire)
        phenomenonKey: `parallel|${uniqueSubjects.slice().sort().join('+')}|${aspect}`,
        // Contrat population : ids uniques + agrégation explicite (jamais total≈moyenne sous le même id).
        observedValues: [
          { id: 'parallelCount', value: uniqueSubjects.length, unit: 'trajectories', aggregation: 'count' },
          ...(habitual?.ok
            ? [
                {
                  id: 'habitualModalLevel',
                  value: habitual.modalLevel,
                  unit: 'reps_per_session',
                  aggregation: 'mode',
                  population: 'union_sessions_both_slots',
                  n: habitual.sessionCount
                },
                {
                  id: 'habitualSessionCount',
                  value: habitual.sessionCount,
                  unit: 'sessions',
                  aggregation: 'count',
                  population: 'union_sessions_both_slots'
                },
                {
                  id: 'habitualExceptionCount',
                  value: habitual.exceptionCount,
                  unit: 'sessions',
                  aggregation: 'count'
                }
              ]
            : []),
          ...slotPopulations.slice(0, 6).flatMap((s) => {
            const rows = [];
            if (s.subject && s.sessionCount > 0) {
              rows.push({
                id: `slotSessionCount:${s.subject}`,
                value: s.sessionCount,
                unit: 'sessions',
                aggregation: 'count',
                population: 'occurrence_sessions'
              });
            }
            if (s.subject && s.meanPerSession != null) {
              rows.push({
                id: `slotMeanPerSession:${s.subject}`,
                value: s.meanPerSession,
                unit: 'reps_per_session',
                aggregation: 'mean',
                population: 'occurrence_sessions',
                n: s.sessionCount
              });
            }
            if (s.subject && s.windowTotalReps != null) {
              rows.push({
                id: `slotWindowTotal:${s.subject}`,
                value: s.windowTotalReps,
                unit: 'reps_window_total',
                aggregation: 'sum',
                population: 'occurrence_session_sum'
              });
            }
            if (s.subject && s.prevWindowTotalReps != null) {
              rows.push({
                id: `slotPrevWindowTotal:${s.subject}`,
                value: s.prevWindowTotalReps,
                unit: 'reps_window_total',
                aggregation: 'sum',
                population: 'fingerprint_prior_window'
              });
            }
            return rows;
          })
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
