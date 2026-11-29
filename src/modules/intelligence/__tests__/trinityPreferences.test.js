import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_TRINITY_PREFERENCES,
  readTrinityPreferences,
  writeTrinityPreferences,
  shouldPlayTrinityIntro,
  markTrinityIntroSeen,
  resetTrinityIntroDiscovery,
  TRINITY_PREFS_KEY_PREFIX,
} from '../preferences/trinityPreferences';
import { canTransition, TRINITY_STATES } from '../trinity/states';

describe('trinityPreferences', () => {
  beforeEach(() => {
    localStorage.removeItem(TRINITY_PREFS_KEY_PREFIX);
    localStorage.removeItem(`${TRINITY_PREFS_KEY_PREFIX}:anonymous`);
    localStorage.removeItem(`${TRINITY_PREFS_KEY_PREFIX}:user-a`);
    localStorage.removeItem(`${TRINITY_PREFS_KEY_PREFIX}:user-b`);
  });

  it('lit les valeurs par défaut', () => {
    expect(readTrinityPreferences()).toEqual(DEFAULT_TRINITY_PREFERENCES);
  });

  it('persiste autoPlay par utilisateur', () => {
    writeTrinityPreferences({ autoPlay: true }, 'user-a');
    expect(readTrinityPreferences('user-a').autoPlay).toBe(true);
    expect(readTrinityPreferences('user-b').autoPlay).toBe(false);

    writeTrinityPreferences({ autoPlay: false }, 'user-a');
    expect(readTrinityPreferences('user-a').autoPlay).toBe(false);
  });

  it('isole hasSeenIntro entre utilisateurs', () => {
    markTrinityIntroSeen('user-a');
    expect(readTrinityPreferences('user-a').hasSeenIntro).toBe(true);
    expect(readTrinityPreferences('user-b').hasSeenIntro).toBe(false);
  });

  it('first_open : joue tant que non vu', () => {
    expect(shouldPlayTrinityIntro()).toBe(true);
    markTrinityIntroSeen();
    expect(shouldPlayTrinityIntro()).toBe(false);
  });

  it('désactivation empêche le lancement', () => {
    writeTrinityPreferences({ enabled: false });
    expect(shouldPlayTrinityIntro()).toBe(false);
  });

  it('on_demand ne lance pas automatiquement', () => {
    writeTrinityPreferences({ frequency: 'on_demand', hasSeenIntro: false });
    expect(shouldPlayTrinityIntro()).toBe(false);
    expect(shouldPlayTrinityIntro(readTrinityPreferences(), { forceReplay: true })).toBe(true);
  });

  it('reset découverte', () => {
    markTrinityIntroSeen('user-a');
    resetTrinityIntroDiscovery('user-a');
    expect(readTrinityPreferences('user-a').hasSeenIntro).toBe(false);
  });
});

describe('trinity states', () => {
  it('autorise le parcours principal', () => {
    expect(canTransition(TRINITY_STATES.WELCOME, TRINITY_STATES.INITIALIZATION)).toBe(true);
    expect(canTransition(TRINITY_STATES.TRAINING_SEQUENCE, TRINITY_STATES.FINAL_SIMULATION)).toBe(true);
    expect(canTransition(TRINITY_STATES.DISCONNECTION_CONFIRMATION, TRINITY_STATES.EXIT_TRANSITION)).toBe(true);
  });

  it('refuse les sauts incohérents', () => {
    expect(canTransition(TRINITY_STATES.WELCOME, TRINITY_STATES.FINAL_SIMULATION)).toBe(false);
  });
});
