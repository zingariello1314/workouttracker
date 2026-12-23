import { describe, expect, it } from 'vitest';
import { createUndoStack } from './sceneStore.js';

describe('R034 undo transactions', () => {
  it('does not coalesce two distinct property keys inside 450ms', () => {
    const undo = createUndoStack();
    const a = { n: 1 };
    const b = { n: 2 };
    const c = { n: 3 };
    undo.push(a, { coalesceKey: 'inspect:e:intensity' });
    undo.push(b, { coalesceKey: 'inspect:e:intensity' });
    undo.push(c, { coalesceKey: 'inspect:e:width' });
    expect(undo.canUndo()).toBe(true);
    const afterWidth = undo.undo(c);
    expect(afterWidth).toEqual(c);
    const afterIntensity = undo.undo(afterWidth);
    expect(afterIntensity).toEqual(a);
  });

  it('keeps a long gesture as one transaction between begin and end', () => {
    const undo = createUndoStack();
    const start = { n: 0 };
    undo.beginGesture(start);
    undo.push({ n: 1 }, { coalesceKey: 'inspect:e:intensity' });
    undo.push({ n: 2 }, { coalesceKey: 'inspect:e:width' });
    undo.endGesture();
    const restored = undo.undo({ n: 9 });
    expect(restored).toEqual(start);
    expect(undo.canUndo()).toBe(false);
  });
});
