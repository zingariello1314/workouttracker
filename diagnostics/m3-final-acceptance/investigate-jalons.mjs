/**
 * Investigation jalons historiques (50/250 km, 100h, 10 tractions, phase collective).
 * Lecture seule — aucune mutation.
 */
import fs from 'fs';
import path from 'path';

const OUT = 'diagnostics/m3-final-acceptance';
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'chatgpt-review-pack'), { recursive: true });

const LIVE = 'diagnostics/m3-qual-audit-2026-12-09/replay/LIVE_INPUTS.json';
const BEFORE = 'diagnostics/m3-qual-audit-2026-12-09/analytical-audit.json';
const AFTER = 'diagnostics/m3-qual-recette-corrective/ANALYTICAL_AUDIT.json';
const FINAL = 'diagnostics/m3-final-acceptance/ANALYTICAL_AUDIT.json';
const CORR = 'diagnostics/m3-qual-recette-corrective/editorial-correspondence-75-requalified.json';

const live = JSON.parse(fs.readFileSync(LIVE, 'utf8'));
const before = fs.existsSync(BEFORE) ? JSON.parse(fs.readFileSync(BEFORE, 'utf8')) : null;
const afterPath = fs.existsSync(FINAL) ? FINAL : AFTER;
const after = JSON.parse(fs.readFileSync(afterPath, 'utf8'));
const corr = fs.existsSync(CORR) ? JSON.parse(fs.readFileSync(CORR, 'utf8')) : { unjustifiedSample: [] };

const afterCards = Object.values(after.cardRegistry || {});
const beforeCards = before ? Object.values(before.cardRegistry || {}) : [];

function findCards(cards, re) {
  return cards.filter((c) => re.test(`${c.title || ''} ${c.body || ''} ${c.evidence || ''}`));
}

/** 50 km ≠ 250 km — ancrage de frontière numérique. */
const RE_50_KM = /(^|[^\d])50\s*km\s*cumul/i;
const RE_10_KM = /(^|[^\d])10\s*km\s*cumul/i;
const RE_250_KM = /(^|[^\d])250\s*km\s*cumul/i;

function flattenGarminActivities(g) {
  const raw = g?.activities ?? g?.recentActivities ?? g?.runs ?? null;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'object') return [];
  const out = [];
  for (const value of Object.values(raw)) {
    if (Array.isArray(value)) out.push(...value);
    else if (value && typeof value === 'object') {
      for (const nested of Object.values(value)) {
        if (Array.isArray(nested)) out.push(...nested);
      }
    }
  }
  return out;
}

function activityKm(a) {
  const direct = Number(a.distanceKm ?? a.km);
  if (Number.isFinite(direct) && direct > 0) return direct > 80 ? direct / 1000 : direct;
  const meters = Number(a.distanceMeters || a.distance);
  if (Number.isFinite(meters) && meters > 0) return meters > 80 ? meters / 1000 : meters;
  return null;
}

function garminKmSummary(pack) {
  const g = pack?.garmin || pack?.sources?.garminData || pack?.sources?.garmin || null;
  const list = flattenGarminActivities(g);
  let km = 0;
  const dated = [];
  for (const a of list) {
    const d = activityKm(a);
    if (d != null && Number.isFinite(d)) {
      km += d;
      dated.push({
        date: String(a.date || a.startTime || a.startDate || a.calendarDate || '').slice(0, 10),
        km: d,
        name: a.name || a.type || a.activityType
      });
    }
  }
  dated.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  let cum = 0;
  const crossings = { 10: null, 50: null, 250: null };
  for (const row of dated) {
    cum += row.km;
    for (const t of [10, 50, 250]) {
      if (!crossings[t] && cum >= t) crossings[t] = { date: row.date, cum: Math.round(cum * 10) / 10 };
    }
  }
  return {
    activityCount: dated.length,
    totalKm: Math.round(km * 10) / 10,
    crossings,
    sample: dated.slice(0, 5),
    nesting:
      g?.activities && !Array.isArray(g.activities)
        ? { shape: 'categorized', keys: Object.keys(g.activities) }
        : Array.isArray(g?.activities)
          ? { shape: 'flat_array', length: g.activities.length }
          : { shape: g ? 'no_activities_field' : 'garmin_absent', keys: g ? Object.keys(g) : [] }
  };
}

function durationSummary(pack) {
  const sessions = pack?.sources?.sessionDurations || {};
  const entries = Object.entries(sessions || {});
  let knownMin = 0;
  let knownCount = 0;
  let unknownCount = 0;
  for (const [, v] of entries) {
    const m = Number(v?.minutes ?? v?.durationMin ?? v);
    if (Number.isFinite(m) && m > 0) {
      knownMin += m;
      knownCount += 1;
    } else unknownCount += 1;
  }
  const garmin = pack?.garmin || pack?.sources?.garminData;
  const gActs = flattenGarminActivities(garmin);
  let garminMin = 0;
  for (const a of gActs) {
    const m = Number(a.durationMin || a.movingTimeMin || (a.durationSec ? a.durationSec / 60 : 0));
    if (m > 0) garminMin += m;
  }
  return {
    sessionDurationEntries: entries.length,
    knownDurationSessions: knownCount,
    unknownDurationSessions: unknownCount,
    knownHours: Math.round((knownMin / 60) * 10) / 10,
    garminActivityHours: Math.round((garminMin / 60) * 10) / 10,
    note: '112 séances ≠ 112 durées connues — ne pas confondre'
  };
}

function pullupObjectiveCards(cards) {
  return findCards(cards, /10\s*tractions|objectif.*traction|tractions?\s+pronation/i).map((c) => ({
    period: c.period || c.horizon,
    title: c.title,
    disposition: c.disposition || c.p6Disposition,
    body: c.body,
    kind: c.kind,
    metrics: {
      maxSet: c.metrics?.maxSetReps || c.metrics?.bestSet || null,
      sessionReps: c.metrics?.windowTotalReps || c.metrics?.recentReps || null
    }
  }));
}

const garmin = garminKmSummary(live);
const durations = durationSummary(live);

const after50 = findCards(afterCards, RE_50_KM);
const after10 = findCards(afterCards, RE_10_KM);
const after250 = findCards(afterCards, RE_250_KM);

const cases = {
  '50km': {
    before: findCards(beforeCards, RE_50_KM).map((c) => ({
      period: c.period,
      title: c.title,
      body: c.body,
      disposition: c.disposition || c.p6Disposition
    })),
    after: after50.map((c) => ({
      period: c.period,
      title: c.title,
      body: c.body,
      disposition: c.disposition || c.p6Disposition
    })),
    after10ConfusionCheck: {
      matchedByOldRegexBug: findCards(afterCards, /50\s*km cumul/i).length,
      matchedByAnchored50: after50.length,
      matched10Only: after10.length,
      note: 'L’ancienne regex /50\\s*km cumul/i capturait aussi « 250 km cumulés »'
    },
    sourceCrossing: garmin.crossings,
    decision:
      garmin.activityCount === 0
        ? 'Indéterminé : aucune activité course Garmin dans LIVE (dailyMetrics seulement) — ne pas invalider ni forcer 50 km'
        : garmin.crossings[50] && !after50.length
          ? 'Absente sans justification apparente si le cumul source atteint 50 km — à qualifier selon couverture publication'
          : garmin.crossings[50]
            ? 'Cumul source atteint 50 km'
            : 'Cumul source < 50 km',
    status:
      after50.length
        ? 'preserved'
        : garmin.activityCount === 0
          ? 'indeterminate_garmin_activities_absent'
          : garmin.crossings[50]
            ? 'absent_possibly_unjustified_or_horizon_gap'
            : 'indeterminate_or_invalidated_by_coverage'
  },
  '250km': {
    before: findCards(beforeCards, RE_250_KM).map((c) => ({
      period: c.period,
      title: c.title,
      body: c.body,
      disposition: c.disposition || c.p6Disposition
    })),
    after: after250.map((c) => ({
      period: c.period,
      title: c.title,
      body: c.body
    })),
    sourceCrossing: garmin.crossings[250],
    totalKm: garmin.totalKm,
    status:
      garmin.activityCount === 0
        ? 'indeterminate_garmin_activities_absent'
        : garmin.totalKm >= 250
          ? after250.length
            ? 'preserved'
            : 'absent_with_source_support'
          : 'likely_invalid_or_coverage_gap'
  },
  '100h': {
    before: findCards(beforeCards, /100\s*heures/i).map((c) => ({
      period: c.period,
      title: c.title,
      body: c.body
    })),
    after: findCards(afterCards, /100\s*heures/i).map((c) => ({
      period: c.period,
      title: c.title,
      body: c.body
    })),
    durations,
    status:
      durations.knownHours >= 100 || durations.garminActivityHours >= 100
        ? findCards(afterCards, /100\s*heures/i).length
          ? 'preserved'
          : 'absent_check_duration_definition'
        : 'likely_invalid_if_based_on_session_count_without_durations'
  },
  '10_tractions': {
    before: pullupObjectiveCards(beforeCards),
    after: pullupObjectiveCards(afterCards),
    rule: '20 reps cumulées ≠ max 10 consécutives ; objectif utilisateur non démontré → abstention légitime possible',
    status: 'likely_legitimate_removal_if_objective_inferred'
  },
  collective_load: {
    before: findCards(beforeCards, /phase collective|augmentation de charge/i).map((c) => ({
      period: c.period,
      title: c.title,
      body: c.body,
      kind: c.kind
    })),
    afterParents: findCards(afterCards, /phase collective|augmentation de charge/i).map((c) => ({
      period: c.period,
      title: c.title,
      disposition: c.disposition || c.p6Disposition
    })),
    afterIndividuals: findCards(afterCards, /charge|plus lourd|kg/i)
      .filter((c) => /disc_|load|resistance|weight/i.test(String(c.kind || '')))
      .slice(0, 12)
      .map((c) => ({ period: c.period, title: c.title, kind: c.kind, disposition: c.disposition || c.p6Disposition })),
    status: 'parent_may_be_legitimately_absent_if_individuals_preserved'
  }
};

const unjustified = (corr.unjustifiedSample || corr.classified || [])
  .filter((c) =>
    /indetermine|jalon_sans|jalon_meme_famille|soft_hit_insuffisant|perte/i.test(c.classification || '')
  )
  .slice(0, 20)
  .map((c) => ({
    title: c.beforeTitle,
    classification: c.classification,
    disposition: c.disposition,
    argument: c.argument
  }));

const report = {
  schema: 'momentum.m3FinalJalonReconciliation.v2',
  auditSource: afterPath,
  garmin,
  durations,
  cases,
  unjustifiedOpen: unjustified,
  note:
    'Ne pas forcer unjustifiedCount=0. 50 km ≠ 10 km ≠ 250 km (regex ancrée). Activités Garmin catégorisées/aplaties auditées. Durées connues ≠ nombre de séances. Cas indéterminés conservés si sources absentes.'
};

fs.writeFileSync(path.join(OUT, 'jalon-reconciliation.json'), JSON.stringify(report, null, 2));
fs.writeFileSync(
  path.join(OUT, 'chatgpt-review-pack/jalon-reconciliation.json'),
  JSON.stringify(report, null, 2)
);
console.log(
  JSON.stringify(
    {
      auditSource: afterPath,
      garminTotalKm: garmin.totalKm,
      garminNesting: garmin.nesting,
      crossings: garmin.crossings,
      durations,
      statuses: Object.fromEntries(Object.entries(cases).map(([k, v]) => [k, v.status])),
      regex50vsBug: cases['50km'].after10ConfusionCheck
    },
    null,
    2
  )
);
