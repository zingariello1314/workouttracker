import { describe, expect, it } from 'vitest';
import { logicalSnapThreshold, snapMoveToGuides } from './smartGuides.js';

describe('smartGuides GUIDE-01', () => {
  const moving = {
    id: 'a',
    x: 0.3,
    y: 0.3,
    w: 0.2,
    h: 0.2,
    anchor: { x: 'center', y: 'center' }
  };

  it('snap au centre horizontal de la scène', () => {
    const r = snapMoveToGuides({
      moving,
      nextX: 0.505,
      nextY: 0.3,
      others: [],
      threshold: 0.01
    });
    expect(r.x).toBeCloseTo(0.5, 5);
    expect(r.guides.some((g) => g.type === 'scene-center-x')).toBe(true);
  });

  it('snap au centre d’un voisin', () => {
    const other = {
      id: 'b',
      x: 0.7,
      y: 0.4,
      w: 0.2,
      h: 0.2,
      anchor: { x: 'center', y: 'center' }
    };
    const r = snapMoveToGuides({
      moving,
      nextX: 0.3,
      nextY: 0.402,
      others: [other],
      threshold: 0.01
    });
    expect(r.y).toBeCloseTo(0.4, 5);
    expect(r.guides.some((g) => g.type === 'align-center-y')).toBe(true);
  });

  it('Alt / disabled → pas de snap', () => {
    const r = snapMoveToGuides({
      moving,
      nextX: 0.505,
      nextY: 0.3,
      others: [],
      enabled: false
    });
    expect(r.x).toBe(0.505);
    expect(r.guides).toHaveLength(0);
  });

  it('seuil logique suit le zoom visuel', () => {
    expect(logicalSnapThreshold(5, 500)).toBeCloseTo(0.01, 5);
    expect(logicalSnapThreshold(5, 1000)).toBeCloseTo(0.005, 5);
  });
});
