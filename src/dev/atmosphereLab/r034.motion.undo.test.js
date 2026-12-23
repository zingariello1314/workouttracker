import { describe, expect, it } from 'vitest';
import { nextAutoMotionProfile, resolveEffectiveMotionProfile } from './motion/resolveMotionProfile.js';
import { createUndoStack } from './sceneStore.js';

describe('R034 Auto hysteresis', () => {
  it('drops quality only after a real load dip, then requires a higher fps to restore', () => {
    expect(nextAutoMotionProfile('quality', 60)).toBe('quality');
    expect(nextAutoMotionProfile('quality', 44)).toBe('quality');
    expect(nextAutoMotionProfile('quality', 40)).toBe('balanced');
    expect(nextAutoMotionProfile('balanced', 40)).toBe('balanced');
    expect(nextAutoMotionProfile('balanced', 34)).toBe('economy');
    expect(nextAutoMotionProfile('economy', 44)).toBe('economy');
    expect(nextAutoMotionProfile('economy', 52)).toBe('balanced');
    expect(nextAutoMotionProfile('balanced', 56)).toBe('balanced');
    expect(nextAutoMotionProfile('balanced', 60)).toBe('quality');
  });

  it('keeps reduced motion from forcing the economy profile', () => {
    expect(resolveEffectiveMotionProfile('quality', { reducedMotion: true })).toBe('quality');
    expect(resolveEffectiveMotionProfile('balanced', { reducedMotion: true })).toBe('balanced');
  });
});

describe('R034 gesture transaction vs 450ms coalesce', () => {
  it('does not split a long slider gesture even after 450ms', async () => {
    const undo = createUndoStack();
    const start = { n: 0 };
    undo.beginGesture(start);
    undo.push({ n: 1 }, { coalesceKey: 'inspect:e:intensity' });
    await new Promise((r) => setTimeout(r, 500));
    undo.push({ n: 2 }, { coalesceKey: 'inspect:e:intensity' });
    undo.endGesture();
    expect(undo.undo({ n: 9 })).toEqual(start);
    expect(undo.canUndo()).toBe(false);
  });
});
