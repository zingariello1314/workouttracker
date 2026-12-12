import { describe, expect, it } from 'vitest';
import {
  createDefaultScene,
  detectCollisions,
  repairCollidingMusicLayout,
  defaultItem
} from './sceneSchema';

describe('scene layout A2C', () => {
  it('music preset has no accidental clock/lyrics collision', () => {
    const scene = createDefaultScene('music');
    const hits = detectCollisions(scene.items);
    const bad = hits.filter(
      ([, , ta, tb]) =>
        (ta === 'clock' && tb === 'lyrics') || (ta === 'lyrics' && tb === 'clock')
    );
    expect(bad).toEqual([]);
  });

  it('lyrics-focus and cover-focus are distinct', () => {
    const a = createDefaultScene('lyrics-focus');
    const b = createDefaultScene('cover-focus');
    expect(a.items.find((i) => i.type === 'lyrics')).toBeTruthy();
    expect(b.items.find((i) => i.type === 'coverFlow')).toBeTruthy();
    expect(a.name).toMatch(/Lyrics/i);
    expect(b.name).toMatch(/Cover/i);
  });

  it('repairCollidingMusicLayout fixes centered z10 pile', () => {
    const broken = createDefaultScene('custom');
    broken.items = [
      defaultItem('background', { id: 'bg', zIndex: 0, w: 1, h: 1 }),
      defaultItem('clock', { id: 'clock', x: 0.5, y: 0.4, w: 0.4, h: 0.3, zIndex: 10 }),
      defaultItem('lyrics', { id: 'lyrics', x: 0.5, y: 0.42, w: 0.5, h: 0.28, zIndex: 10 }),
      defaultItem('coverFlow', { id: 'cf', x: 0.5, y: 0.5, w: 0.3, h: 0.2, zIndex: 10 }),
      defaultItem('player', { id: 'player', x: 0.5, y: 0.88, w: 0.4, h: 0.1, zIndex: 10 })
    ];
    expect(detectCollisions(broken.items).length).toBeGreaterThan(0);
    const fixed = repairCollidingMusicLayout(broken);
    const hits = detectCollisions(fixed.items).filter(
      ([, , ta, tb]) =>
        (ta === 'clock' && tb === 'lyrics') || (ta === 'lyrics' && tb === 'clock')
    );
    expect(hits).toEqual([]);
    expect(fixed.items.find((i) => i.type === 'clock').zIndex).not.toBe(
      fixed.items.find((i) => i.type === 'lyrics').zIndex
    );
  });
});
