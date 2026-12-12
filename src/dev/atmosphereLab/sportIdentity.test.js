import { describe, expect, it } from 'vitest';
import {
  fingerprintIdentity,
  resolveWorkoutScopeKey,
  userFacingSportMessage
} from './sportIdentity';

describe('sportIdentity DATA-04', () => {
  it('admin → main (aligné WorkoutContext)', () => {
    expect(
      resolveWorkoutScopeKey({
        isAuthenticated: true,
        currentUser: { id: 'abc', role: 'admin' }
      })
    ).toBe('main');
  });

  it('user → user-{id}', () => {
    expect(
      resolveWorkoutScopeKey({
        isAuthenticated: true,
        currentUser: { id: 'e479daa467dbe1e5e23e429e14f4c9d0', role: 'user' }
      })
    ).toBe('user-e479daa467dbe1e5e23e429e14f4c9d0');
  });

  it('sans session → null (pas de pickBestScope)', () => {
    expect(resolveWorkoutScopeKey({ isAuthenticated: false, currentUser: null })).toBeNull();
  });

  it('empreinte non sensible stable', () => {
    const a = fingerprintIdentity('user-1');
    const b = fingerprintIdentity('user-1');
    expect(a).toBe(b);
    expect(a).toMatch(/^fp:[0-9a-f]{8}$/);
  });

  it('message utilisateur sans cause technique en titre', () => {
    const msg = userFacingSportMessage('no_workout_row');
    expect(msg.title).toContain('données Sport');
    expect(msg.title).not.toContain('no_workout_row');
  });
});
