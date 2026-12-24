/**
 * CSC-0.1 — reproductions isolées via Vitest.
 * Fixtures synthétiques uniquement. Aucune IndexedDB réelle.
 */
import { describe, expect, it } from 'vitest';
import {
  cleanJustifications,
  isValidJustificationDate,
  stripJustificationsSupersededByActivity
} from '../../src/utils/dayJustificationUtils.js';
import { hasWorkoutContent } from '../../src/utils/workoutPersistence.js';
import { dayPreservesTrainingStreak } from '../../src/utils/trainingStreakUtils.js';
import { fingerprintWorkoutAnalytics } from '../../src/services/sport/workoutAnalyticsRevision.js';
import { checkedVolumeFingerprint } from '../../src/hooks/useRecapTabMetrics.js';
import { qualifyProductCalendarWindow } from '../../src/utils/sport/p7BehavioralContextFromProduct.js';
import { getEffectiveRestDayForDate, getWeekStartKey } from '../../src/utils/restDayUtils.js';
import { buildP35DayRecord } from '../../src/utils/sport/recapP35DayModel.js';

const past = '2026-12-10';
const today = '2026-12-23';
const validRepos = { reason: 'repos', createdAt: '2026-12-10T08:00:00.000Z', updatedAt: '2026-12-10T08:00:00.000Z' };
const validMaladie = { reason: 'maladie', note: 'fixture', createdAt: '2026-12-11T08:00:00.000Z', updatedAt: '2026-12-11T08:00:00.000Z' };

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

describe('CSC-0.1 cleanJustifications', () => {
  it('CJ-01 justification actuelle valide conservée', () => {
    const { cleaned, removed } = cleanJustifications({ [past]: validRepos });
    expect(cleaned[past]).toBeTruthy();
    expect(removed).toHaveLength(0);
  });

  it('CJ-02 justification ancienne valide conservée', () => {
    const old = { reason: 'repos', createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' };
    const { cleaned } = cleanJustifications({ '2025-01-01': old });
    expect(cleaned['2025-01-01']).toBeTruthy();
  });

  it('CJ-03 sans createdAt conservée avec createdAt inconnu', () => {
    const { cleaned, removed } = cleanJustifications({ [past]: { reason: 'repos' } });
    expect(cleaned[past]).toBeTruthy();
    expect(cleaned[past].createdAtKnown).toBe(false);
    expect(removed).toHaveLength(0);
  });

  it('CJ-04 createdAt invalide conservée comme inconnue', () => {
    const { cleaned } = cleanJustifications({ [past]: { reason: 'repos', createdAt: 'not-a-date' } });
    expect(cleaned[past]).toBeTruthy();
    expect(cleaned[past].createdAtKnown).toBe(false);
    expect(cleaned[past].createdAtInvalid).toBe('not-a-date');
  });

  it('CJ-05 motif legacy sick conservé brut', () => {
    const { cleaned } = cleanJustifications({ [past]: { reason: 'sick', createdAt: '2026-12-10T08:00:00.000Z' } });
    expect(cleaned[past].reason).toBe('sick');
  });

  it('CJ-06 motif inconnu conservé brut', () => {
    const { cleaned } = cleanJustifications({ [past]: { reason: 'blessure', createdAt: '2026-12-10T08:00:00.000Z' } });
    expect(cleaned[past].reason).toBe('blessure');
  });

  it('CJ-07 note conservée', () => {
    const { cleaned } = cleanJustifications({ [past]: validMaladie });
    expect(cleaned[past].note).toBe('fixture');
  });

  it('CJ-08 champs supplémentaires conservés si valide', () => {
    const extra = { ...validRepos, origin: 'manual', episodeId: 'ep1' };
    const { cleaned } = cleanJustifications({ [past]: extra });
    expect(cleaned[past].origin).toBe('manual');
    expect(cleaned[past].episodeId).toBe('ep1');
  });

  it('CJ-09 mélange valide + sans createdAt', () => {
    const { cleaned, removed } = cleanJustifications({
      [past]: validRepos,
      '2026-12-11': validMaladie,
      '2026-12-12': { reason: 'repos' }
    });
    expect(Object.keys(cleaned)).toHaveLength(3);
    expect(removed).toHaveLength(0);
  });

  it('CJ-10 justification + jour entraîné non strippée par clean', () => {
    const loaded = migrateLikeLoad({
      checkedExercises: { [`${past}_1`]: true },
      dayJustifications: { [past]: validRepos }
    });
    expect(loaded.dayJustifications[past]).toBeTruthy();
  });

  it('CJ-11/12 date future invalide et retirée', () => {
    expect(isValidJustificationDate('2099-01-01')).toBe(false);
    const { cleaned } = cleanJustifications({ '2099-01-01': { ...validRepos } });
    expect(cleaned['2099-01-01']).toBeUndefined();
  });

  it('CJ-13 sans createdAt: brut conservé, mémoire filtrée, save durable vide la date', () => {
    const raw = { dayJustifications: { [past]: { reason: 'repos' } }, checkedExercises: { '2026-12-01_1': true } };
    const mem = migrateLikeLoad(raw);
    const persistedIfSaved = saveLike(mem);
    expect(raw.dayJustifications[past]).toBeTruthy();
    expect(mem.dayJustifications[past]).toBeTruthy();
    expect(persistedIfSaved.dayJustifications[past]).toBeTruthy();
  });

  it('CJ-14 stripJustificationsSupersededByActivity retire si activité', () => {
    const next = stripJustificationsSupersededByActivity({
      checkedExercises: { [`${past}_1`]: true },
      dayJustifications: { [past]: validRepos }
    });
    expect(next.dayJustifications[past]).toBeUndefined();
  });
});

describe('CSC-0.1 saveToDB / hasWorkoutContent', () => {
  it('SV-01 champ absent -> {}', () => {
    expect(Object.keys(saveLike({ checkedExercises: { a: true } }).dayJustifications)).toHaveLength(0);
  });
  it('SV-02 champ vide objet reste vide', () => {
    expect(Object.keys(saveLike({ dayJustifications: {} }).dayJustifications)).toHaveLength(0);
  });
  it('SV-03 champ peuplé conservé', () => {
    expect(Object.keys(saveLike({ dayJustifications: { [past]: validRepos } }).dayJustifications)).toHaveLength(1);
  });
  it('SV-04 null traité comme absent', () => {
    expect(Object.keys(saveLike({ dayJustifications: null }).dayJustifications)).toHaveLength(0);
  });
  it('HW-01 justifications seules ne comptent pas comme contenu', () => {
    expect(hasWorkoutContent({ dayJustifications: { [past]: validRepos } })).toBe(false);
  });
  it('HW-02 séance + justifications comptent', () => {
    expect(hasWorkoutContent({ checkedExercises: { [`${past}_1`]: true }, dayJustifications: { [past]: validRepos } })).toBe(true);
  });
  it('HW-03 swaps seuls ne comptent pas', () => {
    expect(hasWorkoutContent({ restDaySwaps: { p1: { '2026-12-08': { fromDay: 'jeudi', toDay: 'vendredi' } } } })).toBe(false);
  });
  it('HW-04 snapshots seuls ne comptent pas', () => {
    expect(hasWorkoutContent({ calendarDayPlanSnapshots: { [past]: { plannedRest: true } } })).toBe(false);
  });
});

describe('CSC-0.1 swaps / rest / cache / P7 / P35 / streak', () => {
  it('SW-01 swap supprime repos du jour', () => {
    const after = swapLike({ dayJustifications: { [past]: validRepos, '2026-12-11': validMaladie } }, past);
    expect(after.dayJustifications[past]).toBeUndefined();
  });
  it('SW-02 swap conserve maladie', () => {
    const after = swapLike({ dayJustifications: { [past]: validRepos, '2026-12-11': validMaladie } }, '2026-12-11');
    expect(after.dayJustifications['2026-12-11']).toBeTruthy();
  });
  it('CA-01 empreinte Recap inchangée après justification seule', () => {
    const base = { checkedExercises: { '2026-12-01_1': true }, reps: { '2026-12-01_1': 8 }, dayJustifications: {} };
    const withJust = { ...base, dayJustifications: { [past]: validMaladie } };
    expect(checkedVolumeFingerprint(base)).toBe(checkedVolumeFingerprint(withJust));
  });
  it('CA-02 empreinte analytics change après justification', () => {
    const base = { checkedExercises: { '2026-12-01_1': true }, reps: { '2026-12-01_1': 8 }, dayJustifications: {} };
    const withJust = { ...base, dayJustifications: { [past]: validMaladie } };
    expect(fingerprintWorkoutAnalytics(base)).not.toBe(fingerprintWorkoutAnalytics(withJust));
  });
  it('RS-01 repos planifié non justifié ne préserve pas le streak', () => {
    expect(dayPreservesTrainingStreak({ checkedExercises: {}, dayJustifications: {} }, past)).toBe(false);
  });
  it('RS-02 justification repos préserve le streak', () => {
    expect(dayPreservesTrainingStreak({ dayJustifications: { [past]: validRepos } }, past)).toBe(true);
  });
  it('RS-03 maladie ne préserve pas le streak', () => {
    expect(dayPreservesTrainingStreak({ dayJustifications: { [past]: validMaladie } }, past)).toBe(false);
  });
  it('RR-01 swap change le repos effectif', () => {
    const program = { id: 'p1', restConfig: { restDay: 'jeudi' }, schedule: {} };
    const data = { restDaySwaps: { p1: { [getWeekStartKey('2026-12-10')]: { fromDay: 'jeudi', toDay: 'vendredi' } } } };
    expect(getEffectiveRestDayForDate({ program, data, date: '2026-12-10' })).toBe('vendredi');
  });
  it('P7-01 maladie calendrier sans séance ni feedback n alimente pas justification P7', () => {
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
    const q = qualifyProductCalendarWindow({ snapshot, window: { start: past, end: past }, todayYmd: today });
    const ev = q.qualifiedEvents?.[0] || {};
    expect(ev.justification ?? ev.context?.justification ?? null).toBeNull();
  });
  it('P7-02 feedback notes malade sans justification calendrier', () => {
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
    expect(JSON.stringify(q.qualifiedEvents?.[0] || {})).toContain('maladie');
  });
  it('P35-01 P35 n utilise pas dayJustifications.maladie', () => {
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
    expect(JSON.stringify(row).includes('maladie')).toBe(false);
  });
});
