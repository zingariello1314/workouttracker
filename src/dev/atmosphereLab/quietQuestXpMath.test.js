import { describe, expect, it } from 'vitest';
import { applyQuietQuestXpDelta } from './quietQuestXpMath.js';

describe('quietQuestXpMath (aligné updateUserXP)', () => {
  it('ajoute XP sans level-up', () => {
    const next = applyQuietQuestXpDelta({ level: 1, currentXP: 10, xpForNextLevel: 2500 }, 40);
    expect(next).toEqual({ level: 1, currentXP: 50, xpForNextLevel: 2500 });
  });

  it('passe de niveau avec la même courbe ×1.1', () => {
    const next = applyQuietQuestXpDelta({ level: 1, currentXP: 2490, xpForNextLevel: 2500 }, 20);
    expect(next.level).toBe(2);
    expect(next.currentXP).toBe(10);
    expect(next.xpForNextLevel).toBe(Math.round(2500 * 1.1));
  });

  it('déduplique via delta 0', () => {
    const prev = { level: 3, currentXP: 100, xpForNextLevel: 3000 };
    expect(applyQuietQuestXpDelta(prev, 0)).toEqual(prev);
  });
});
