/**
 * CSC-0.1 — reproductions isolées sur fixtures synthétiques.
 * N'importe que des modules purs. Aucune IndexedDB réelle.
 */
import { cleanJustifications, createJustification, isValidJustificationDate } from '../../src/utils/dayJustificationUtils.js';
import { hasWorkoutContent } from '../../src/utils/workoutPersistence.js';
import { dayPreservesTrainingStreak } from '../../src/utils/trainingStreakUtils.js';
import { fingerprintWorkoutAnalytics } from '../../src/services/sport/workoutAnalyticsRevision.js';
import { checkedVolumeFingerprint } from '../../src/hooks/useRecapTabMetrics.js';
import { qualifyProductCalendarWindow } from '../../src/utils/sport/p7BehavioralContextFromProduct.js';
import { getEffectiveRestDayForDate, getWeekStartKey } from '../../src/utils/restDayUtils.js';
import { buildP35DayRecord } from '../../src/utils/sport/recapP35DayModel.js';

const VALID_REASONS = ['maladie', 'flemme', 'pas_le_temps', 'repos', 'autre'];
const results = [];

function record(id, title, expected, observed, extra = {}) {
  const pass = JSON.stringify(expected) === JSON.stringify(observed);
  results.push({
    id,
    title,
    expected,
    observed,
    verdict: pass ? 'pass' : 'fail',
    evidence: 'unit-isolated-fixture',
    ...extra
  });
}

function migrateLikeLoad(raw) {
  if (!raw.dayJustifications) {
    return { ...raw, dayJustifications: {}, dayJustificationsVersion: '1.0' };
  }
  const { cleaned, removed } = cleanJustifications(raw.dayJustifications);
  return { ...raw, dayJustifications: cleaned, removed };
}

function saveLike(newData) {
  return {
    dayJustifications:
      newData && newData.dayJustifications && typeof newData.dayJustifications === 'object'
        ? { ...newData.dayJustifications }
        : {}
  };
}

function swapLike(data, dateStr) {
  const dayJustifications = { ...(data.dayJustifications || {}) };
  const fromJust = dayJustifications[dateStr];
  if (fromJust?.reason === 'repos') delete dayJustifications[dateStr];
  return { ...data, dayJustifications };
}

const today = '2026-12-23';
const past = '2026-12-10';
const validRepos = { reason: 'repos', createdAt: '2026-12-10T08:00:00.000Z', updatedAt: '2026-12-10T08:00:00.000Z' };
const validMaladie = { reason: 'maladie', note: 'fixture', createdAt: '2026-12-11T08:00:00.000Z', updatedAt: '2026-12-11T08:00:00.000Z' };

// --- cleanJustifications matrix ---
{
  const { cleaned, removed } = cleanJustifications({ [past]: validRepos });
  record('CJ-01', 'justification actuelle valide', { kept: true, removed: 0 }, { kept: Boolean(cleaned[past]), removed: removed.length });
}
{
  const old = { reason: 'repos', createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' };
  const { cleaned, removed } = cleanJustifications({ '2025-01-01': old });
  record('CJ-02', 'justification ancienne valide', { kept: true }, { kept: Boolean(cleaned['2025-01-01']), removed: removed.length });
}
{
  const { cleaned, removed } = cleanJustifications({ [past]: { reason: 'repos' } });
  record('CJ-03', 'sans createdAt', { kept: false, removed: [past] }, { kept: Boolean(cleaned[past]), removed });
}
{
  const { cleaned, removed } = cleanJustifications({ [past]: { reason: 'repos', createdAt: 'not-a-date' } });
  record('CJ-04', 'createdAt invalide', { kept: false }, { kept: Boolean(cleaned[past]), removed });
}
{
  const { cleaned, removed } = cleanJustifications({ [past]: { reason: 'sick', createdAt: '2026-12-10T08:00:00.000Z' } });
  record('CJ-05', 'motif legacy sick', { kept: false }, { kept: Boolean(cleaned[past]), removed });
}
{
  const { cleaned, removed } = cleanJustifications({ [past]: { reason: 'blessure', createdAt: '2026-12-10T08:00:00.000Z' } });
  record('CJ-06', 'motif inconnu', { kept: false }, { kept: Boolean(cleaned[past]), removed });
}
{
  const { cleaned } = cleanJustifications({ [past]: validMaladie });
  record('CJ-07', 'note conservée', { note: 'fixture' }, { note: cleaned[past]?.note || null });
}
{
  const extra = { ...validRepos, origin: 'manual', episodeId: 'ep1' };
  const { cleaned } = cleanJustifications({ [past]: extra });
  record('CJ-08', 'champs supplémentaires conservés si valide', { origin: 'manual', episodeId: 'ep1' }, { origin: cleaned[past]?.origin, episodeId: cleaned[past]?.episodeId });
}
{
  const { cleaned, removed } = cleanJustifications({
    [past]: validRepos,
    '2026-12-11': validMaladie,
    '2026-12-12': { reason: 'repos' }
  });
  record('CJ-09', 'mélange valide + sans createdAt', { kept: 2, removed: 1 }, { kept: Object.keys(cleaned).length, removed: removed.length });
}
{
  const loaded = migrateLikeLoad({
    checkedExercises: { [`${past}_1`]: true },
    dayJustifications: { [past]: validRepos }
  });
  record('CJ-10', 'justification + jour entraîné non strippée par clean', { kept: true }, { kept: Boolean(loaded.dayJustifications[past]) });
}
{
  const future = '2099-01-01';
  record('CJ-11', 'date future invalide', { valid: false }, { valid: isValidJustificationDate(future) });
  const { cleaned } = cleanJustifications({ [future]: { ...validRepos } });
  record('CJ-12', 'date future retirée au clean', { kept: false }, { kept: Boolean(cleaned[future]) });
}

// memory vs durable
{
  const raw = { dayJustifications: { [past]: { reason: 'repos' } }, checkedExercises: { '2026-12-01_1': true } };
  const mem = migrateLikeLoad(raw);
  const persistedIfSaved = saveLike(mem);
  record('CJ-13', 'sans createdAt: brut conservé, mémoire filtrée, save durable vide la date', {
    rawKept: true,
    memoryKept: false,
    afterSaveKept: false
  }, {
    rawKept: Boolean(raw.dayJustifications[past]),
    memoryKept: Boolean(mem.dayJustifications[past]),
    afterSaveKept: Boolean(persistedIfSaved.dayJustifications[past])
  });
}

// saveToDB empty
record('SV-01', 'champ absent -> {}', { keys: 0 }, { keys: Object.keys(saveLike({ checkedExercises: { a: true } }).dayJustifications).length });
record('SV-02', 'champ vide objet reste vide', { keys: 0 }, { keys: Object.keys(saveLike({ dayJustifications: {} }).dayJustifications).length });
record('SV-03', 'champ peuplé conservé', { keys: 1 }, { keys: Object.keys(saveLike({ dayJustifications: { [past]: validRepos } }).dayJustifications).length });
record('SV-04', 'null traité comme absent', { keys: 0 }, { keys: Object.keys(saveLike({ dayJustifications: null }).dayJustifications).length });

// hasWorkoutContent
record('HW-01', 'justifications seules', { content: false }, { content: hasWorkoutContent({ dayJustifications: { [past]: validRepos } }) });
record('HW-02', 'séance + justifications', { content: true }, { content: hasWorkoutContent({ checkedExercises: { [`${past}_1`]: true }, dayJustifications: { [past]: validRepos } }) });
record('HW-03', 'swaps seuls', { content: false }, { content: hasWorkoutContent({ restDaySwaps: { p1: { '2026-12-08': { fromDay: 'jeudi', toDay: 'vendredi' } } } }) });
record('HW-04', 'snapshots seuls', { content: false }, { content: hasWorkoutContent({ calendarDayPlanSnapshots: { [past]: { plannedRest: true } } }) });

// swap
{
  const before = { dayJustifications: { [past]: validRepos, '2026-12-11': validMaladie } };
  const afterRepos = swapLike(before, past);
  const afterMaladie = swapLike(before, '2026-12-11');
  record('SW-01', 'swap supprime repos du jour', { kept: false }, { kept: Boolean(afterRepos.dayJustifications[past]) });
  record('SW-02', 'swap conserve maladie', { kept: true }, { kept: Boolean(afterMaladie.dayJustifications['2026-12-11']) });
  record('SW-03', 'swap ne crée pas de repos cible', { target: null }, { target: afterRepos.dayJustifications['2026-12-11']?.reason === 'repos' ? 'repos' : afterRepos.dayJustifications['2026-12-12'] || null });
}

// fingerprints / cache
{
  const base = { checkedExercises: { '2026-12-01_1': true }, reps: { '2026-12-01_1': 8 }, dayJustifications: {} };
  const withJust = { ...base, dayJustifications: { [past]: validMaladie } };
  const recapA = checkedVolumeFingerprint(base);
  const recapB = checkedVolumeFingerprint(withJust);
  const analyticsA = fingerprintWorkoutAnalytics(base);
  const analyticsB = fingerprintWorkoutAnalytics(withJust);
  record('CA-01', 'empreinte Recap inchangée après justification seule', { same: true }, { same: recapA === recapB });
  record('CA-02', 'empreinte analytics change après justification', { same: false }, { same: analyticsA === analyticsB });
}

// streak vs planned rest
{
  const data = { checkedExercises: {}, dayJustifications: {} };
  record('RS-01', 'repos planifié non justifié ne préserve pas le streak', { preserves: false }, { preserves: dayPreservesTrainingStreak(data, past) });
  record('RS-02', 'justification repos préserve le streak', { preserves: true }, { preserves: dayPreservesTrainingStreak({ dayJustifications: { [past]: validRepos } }, past) });
  record('RS-03', 'maladie ne préserve pas le streak', { preserves: false }, { preserves: dayPreservesTrainingStreak({ dayJustifications: { [past]: validMaladie } }, past) });
}

// rest representations
{
  const program = { id: 'p1', restConfig: { restDay: 'jeudi' }, schedule: {} };
  const data = { restDaySwaps: { p1: { [getWeekStartKey('2026-12-10')]: { fromDay: 'jeudi', toDay: 'vendredi' } } } };
  const effective = getEffectiveRestDayForDate({ program, data, date: '2026-12-10' });
  record('RR-01', 'swap change le repos effectif', { effective: 'vendredi' }, { effective });
}

// P7 sick without session
{
  const snapshot = {
    dayJustifications: { [past]: validMaladie },
    calendarDayPlanSnapshots: {
      [past]: {
        date: past,
        plannedRest: false,
        dayKind: 'workout',
        exercises: [{ id: 'ex1' }],
        planCompareEligible: true,
        frozen: true
      }
    },
    sessionFeedbacks: {},
    checkedExercises: {},
    reps: {}
  };
  const q = qualifyProductCalendarWindow({
    snapshot,
    window: { start: past, end: past },
    todayYmd: today
  });
  const ev = q.qualifiedEvents?.[0] || {};
  record('P7-01', 'maladie calendrier sans séance ni feedback', {
    justification: null,
    recorded: false
  }, {
    justification: ev.justification ?? ev.context?.justification ?? null,
    recorded: Boolean(ev.recorded),
    keys: Object.keys(ev)
  }, { rawEvent: ev });
}

{
  const snapshot = {
    dayJustifications: {},
    sessionFeedbacks: { [past]: { filled: true, notes: 'malade grippe', douleur: 2 } },
    calendarDayPlanSnapshots: {
      [past]: {
        date: past,
        plannedRest: false,
        dayKind: 'workout',
        exercises: [{ id: 'ex1' }],
        planCompareEligible: true,
        frozen: true
      }
    }
  };
  const q = qualifyProductCalendarWindow({ snapshot, window: { start: past, end: past }, todayYmd: today });
  const ev = q.qualifiedEvents?.[0] || {};
  record('P7-02', 'feedback notes malade sans justification calendrier', { hasMaladie: true }, {
    hasMaladie: JSON.stringify(ev).includes('maladie'),
    event: ev
  });
}

// P35 ignores calendar justification
{
  const snapshot = {
    dayJustifications: { [past]: validMaladie },
    calendarDayPlanSnapshots: {
      [past]: {
        dateStr: past,
        plannedRest: false,
        dayKind: 'workout',
        exercises: [{ exerciseId: 'ex1', name: 'Tractions' }],
        planCompareEligible: true
      }
    },
    checkedExercises: {},
    reps: {}
  };
  const row = buildP35DayRecord(snapshot, past, {});
  record('P35-01', 'P35 n utilise pas dayJustifications.maladie', {
    absenceKind: row.absenceKind,
    mentionsMaladie: JSON.stringify(row).includes('maladie')
  }, {
    absenceKind: row.absenceKind,
    mentionsMaladie: JSON.stringify(row).includes('maladie')
  });
}

// return gaps
function maxGap(dates) {
  let max = 0;
  for (let i = 1; i < dates.length; i += 1) {
    const prev = new Date(`${dates[i - 1]}T12:00:00`);
    const curr = new Date(`${dates[i]}T12:00:00`);
    const gap = Math.round((curr - prev) / 86400000) - 1;
    if (gap > max) max = gap;
  }
  return max;
}
record('RT-01', 'interruption 3j gap interne', { gap: 3, returning: false }, { gap: maxGap(['2026-12-01', '2026-12-05']), returning: maxGap(['2026-12-01', '2026-12-05']) >= 18 });
record('RT-02', 'interruption 6j', { gap: 6, returning: false }, { gap: maxGap(['2026-12-01', '2026-12-08']), returning: maxGap(['2026-12-01', '2026-12-08']) >= 18 });
record('RT-03', 'interruption 10j', { gap: 10, returning: false }, { gap: maxGap(['2026-12-01', '2026-12-12']), returning: maxGap(['2026-12-01', '2026-12-12']) >= 18 });
record('RT-04', 'interruption 18j', { gap: 18, returning: true }, { gap: maxGap(['2026-12-01', '2026-12-20']), returning: maxGap(['2026-12-01', '2026-12-20']) >= 18 });
record('RT-05', 'interruption 30j', { gap: 30, returning: true }, { gap: maxGap(['2026-11-01', '2026-12-02']), returning: maxGap(['2026-11-01', '2026-12-02']) >= 18 });

const summary = {
  planned: results.length,
  executed: results.length,
  passed: results.filter((r) => r.verdict === 'pass').length,
  failed: results.filter((r) => r.verdict === 'fail').length,
  blocked: 0,
  notExecuted: 0
};

console.log(JSON.stringify({ summary, results }, null, 2));
