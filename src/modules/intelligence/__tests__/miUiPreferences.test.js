import { describe, expect, it, beforeEach } from 'vitest';
import {
  readMiUiPreferences,
  writeMiUiPreferences,
  MI_UI_PREFS_PREFIX,
} from '../preferences/miUiPreferences';
import { createEmptyDraft } from '../contracts/miContracts';

describe('miUiPreferences', () => {
  beforeEach(() => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(MI_UI_PREFS_PREFIX));
    keys.forEach((k) => localStorage.removeItem(k));
  });

  it('retourne les défauts sans données', () => {
    const prefs = readMiUiPreferences('test-user');
    expect(prefs.labRepresentation).toBe('spectre');
    expect(prefs.memoryView).toBe('cards');
    expect(prefs.drafts).toEqual([]);
  });

  it('persiste un brouillon et la vue mémoire', () => {
    const draft = createEmptyDraft('Bonjour Trinity');
    const next = writeMiUiPreferences(
      { drafts: [draft], activeDraftId: draft.id, memoryView: 'timeline' },
      'test-user'
    );
    expect(next.drafts).toHaveLength(1);
    expect(next.drafts[0].messages[0].text).toBe('Bonjour Trinity');
    expect(readMiUiPreferences('test-user').memoryView).toBe('timeline');
  });

  it('rejette une représentation inconnue', () => {
    writeMiUiPreferences({ labRepresentation: 'plasma-ball' }, 'test-user');
    expect(readMiUiPreferences('test-user').labRepresentation).toBe('spectre');
  });
});
