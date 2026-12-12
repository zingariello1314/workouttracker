import { describe, expect, it, beforeEach } from 'vitest';
import {
  noteTodayIntegrity,
  resetTodayIntegrityRing,
  snapshotTodayIntegrityRing,
  summarizeRepsForKeys
} from '../todayIntegrityDiag.js';

describe('todayIntegrityDiag', () => {
  beforeEach(() => {
    resetTodayIntegrityRing();
  });

  it('enregistre un anneau local sans fuite de champs libres', () => {
    noteTodayIntegrity('reps_edit', {
      storageKey: '2026-12-11_x',
      repsBefore: '20',
      repsAfter: '30',
      setCount: 6,
      setsSum: 30,
      secret: 'should-not-appear-in-summarize'
    });
    const ring = snapshotTodayIntegrityRing();
    expect(ring).toHaveLength(1);
    expect(ring[0].phase).toBe('reps_edit');
    expect(ring[0].repsAfter).toBe('30');
    expect(ring[0].secret).toBeUndefined();
  });

  it('summarizeRepsForKeys expose totaux et séries', () => {
    const key = '2026-12-11_x';
    const summary = summarizeRepsForKeys(
      {
        reps: { [key]: '30' },
        exerciseSetLogs: { [key]: { sets: [{ reps: 5 }, { reps: 5 }, { reps: 5 }, { reps: 5 }, { reps: 5 }, { reps: 5 }] } }
      },
      [key]
    );
    expect(summary[key]).toEqual({ reps: '30', setCount: 6, setsSum: 30 });
  });
});
