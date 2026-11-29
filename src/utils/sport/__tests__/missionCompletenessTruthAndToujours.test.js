import { describe, it, expect } from 'vitest';
import { windowContainsDate } from '../p8DependencyContract';
import { buildEightPeriodWindows } from '../p8RecapInvalidation';
import { createEmptyWorkoutAggregate, projectPersistedWorkout } from '../../../services/workout/workoutAggregateDefaults';
import { WORKOUT_METADATA_FIELDS, pickWorkoutMetadataFromAggregate } from '../../workoutSessionPersistence';

describe('Mission complétude — vérité Toujours + journal', () => {
  it('windowContainsDate : start null couvre toute date ≤ end (Toujours)', () => {
    expect(windowContainsDate({ start: null, end: '2026-11-01' }, '2015-01-01')).toBe(true);
    expect(windowContainsDate({ start: null, end: '2026-11-01' }, '2026-11-01')).toBe(true);
    expect(windowContainsDate({ start: null, end: '2026-11-01' }, '2026-11-02')).toBe(false);
  });

  it('buildEightPeriodWindows(all) n’impose plus un plafond 3650', () => {
    const wins = buildEightPeriodWindows('2026-11-01');
    expect(wins.all.start).toBeNull();
    expect(wins.all.end).toBe('2026-11-01');
    expect(wins.all.coversAllHistory).toBe(true);
    // Une correction ancienne doit être dans « all »
    expect(windowContainsDate(wins.all, '2010-06-15')).toBe(true);
  });

  it('sportEventJournal fait partie du schéma persisté et des métadonnées agrégat', () => {
    expect(Object.prototype.hasOwnProperty.call(createEmptyWorkoutAggregate(), 'sportEventJournal')).toBe(
      true
    );
    expect(WORKOUT_METADATA_FIELDS).toContain('sportEventJournal');
    const projected = projectPersistedWorkout({
      sportEventJournal: {
        schema: 'momentum.p8SportEventJournal.v1',
        introducedAt: '2026-11-01',
        entries: [
          {
            field: 'reps',
            storageKey: '2026-10-20_exA',
            eventTime: '2026-10-20',
            knownAt: '2026-11-01T12:00:00.000Z',
            beforeValue: 30,
            afterValue: 36
          }
        ]
      }
    });
    expect(projected.sportEventJournal.entries).toHaveLength(1);
    expect(projected.sportEventJournal.entries[0].beforeValue).toBe(30);
    const meta = pickWorkoutMetadataFromAggregate(projected);
    expect(meta.sportEventJournal.entries[0].beforeValue).toBe(30);
    expect(meta.sportEventJournal.entries[0].afterValue).toBe(36);
  });
});
