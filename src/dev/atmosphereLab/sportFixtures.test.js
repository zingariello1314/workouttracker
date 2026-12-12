import { describe, expect, it } from 'vitest';
import { aggregateFixturePeriod, createAtmosphereSportFixture } from './sportFixtures';

describe('sportFixtures A3', () => {
  it('creates isolated mutable fixture without profile keys', () => {
    const f = createAtmosphereSportFixture('t');
    expect(f.source).toBe('fixture');
    expect(f.session.exercises.length).toBeGreaterThan(2);
    expect(f.challenges.some((c) => c.mode === 'manual')).toBe(true);
    expect(f.gtg.exercises.length).toBeGreaterThan(0);
    expect(f.auth.canMutate).toBe(true);
  });

  it('aggregates rolling windows without mixing GTG into reps', () => {
    const f = createAtmosphereSportFixture();
    const reps = aggregateFixturePeriod(f.days, { window: 'rolling-30', metric: 'reps' });
    const gtg = aggregateFixturePeriod(f.days, { window: 'rolling-30', metric: 'gtg' });
    expect(reps.days).toHaveLength(30);
    expect(reps.stats.totalReps).toBeGreaterThan(0);
    expect(gtg.stats.gtgReps).toBeGreaterThan(0);
    expect(reps.metric).toBe('reps');
    expect(gtg.metric).toBe('gtg');
  });
});
