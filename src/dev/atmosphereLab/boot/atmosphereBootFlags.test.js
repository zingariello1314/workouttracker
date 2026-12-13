import { describe, expect, it, beforeEach } from 'vitest';
import {
  buildBootLabUrl,
  isBootFlowEnabled,
  isCriticalBootReady,
  isExperimentalLoadingEnabled,
  markBootDone,
  matchAtmosphereShortcut,
  parseAtmosphereShortcut,
  resetExperimentalPrefs,
  saveExperimentalPrefs,
  shouldRedirectStartToAtmosphere,
  syncFlagsFromQuery
} from './atmosphereBootFlags.js';
import { exitViaOverlay, isOverlayActive, registerOverlayExit } from './atmosphereOverlayBridge.js';
import { consumeAtmosphereHandoffOnce, __resetAtmosphereHandoffConsumerForTests } from '../unlock/atmosphereHandoffConsumer.js';
import { writeUnlockHandoff, assertHandoffIsNotAuthorization } from '../unlock/unlockHandoff.js';
import { beginCanonicalUnlock } from '../unlock/unlockCanonicalFlow.js';

function store() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k)
  };
}

function fakeWin(search = '', pathname = '/', hostname = 'localhost') {
  return {
    location: { search, pathname, hostname, origin: `http://${hostname}:3001` },
    localStorage: store(),
    sessionStorage: store()
  };
}

describe('R024 boot flow flags', () => {
  it('OFF par défaut', () => {
    const w = fakeWin();
    expect(isBootFlowEnabled(w)).toBe(false);
    expect(shouldRedirectStartToAtmosphere(w)).toBe(false);
  });

  it('?atmosphereBoot=1 persiste puis =0 purge (réversible)', () => {
    const w = fakeWin('?atmosphereBoot=1');
    syncFlagsFromQuery(w);
    expect(w.localStorage.getItem('momentum.atmosphere.bootFlow')).toBe('1');
    const w2 = { ...w, location: { ...w.location, search: '' } };
    expect(shouldRedirectStartToAtmosphere(w2)).toBe(true);
    const w3 = { ...w, location: { ...w.location, search: '?atmosphereBoot=0' } };
    syncFlagsFromQuery(w3);
    expect(w.localStorage.getItem('momentum.atmosphere.bootFlow')).toBe(null);
    expect(shouldRedirectStartToAtmosphere(w3)).toBe(false);
  });

  it('pas de redirection : hôte non-dev, déjà dans le Lab, boot fait, handoff, OAuth, autre chemin', () => {
    const base = () => {
      const w = fakeWin('');
      w.localStorage.setItem('momentum.atmosphere.bootFlow', '1');
      return w;
    };
    expect(shouldRedirectStartToAtmosphere(base())).toBe(true);
    const remote = base();
    remote.location.hostname = 'momentum.example.com';
    expect(shouldRedirectStartToAtmosphere(remote)).toBe(false);
    const lab = base();
    lab.location.search = '?atmosphereLab=1';
    expect(shouldRedirectStartToAtmosphere(lab)).toBe(false);
    const done = base();
    markBootDone(done);
    expect(shouldRedirectStartToAtmosphere(done)).toBe(false);
    const handoff = base();
    handoff.sessionStorage.setItem('momentum.atmosphere.unlockHandoff', '{}');
    expect(shouldRedirectStartToAtmosphere(handoff)).toBe(false);
    const oauth = base();
    oauth.location.search = '?code=abc&state=x';
    expect(shouldRedirectStartToAtmosphere(oauth)).toBe(false);
    const other = base();
    other.location.pathname = '/settings';
    expect(shouldRedirectStartToAtmosphere(other)).toBe(false);
  });

  it('URL boot = Lab + boot + lock expérimental (query, non persistée)', () => {
    expect(buildBootLabUrl(fakeWin())).toContain('atmosphereLab=1&atmosphereBoot=1&atmosphereExperimentalLock=1');
  });

  it('couches critiques = immédiat + interactif (musical / métier ne bloquent pas)', () => {
    expect(isCriticalBootReady({ immediate: 'ready', interactive: 'ready', media: 'pending', sport: 'pending' })).toBe(true);
    expect(isCriticalBootReady({ immediate: 'ready', interactive: 'pending', media: 'ready', sport: 'ready' })).toBe(false);
  });
});

describe('R024 overlay bridge', () => {
  it('sans overlay : exitViaOverlay = false ; avec : appelle le handler', () => {
    expect(isOverlayActive()).toBe(false);
    expect(exitViaOverlay({ kind: 'exit' })).toBe(false);
    const calls = [];
    const off = registerOverlayExit((d) => calls.push(d));
    expect(isOverlayActive()).toBe(true);
    expect(exitViaOverlay({ kind: 'return-context' })).toBe(true);
    expect(calls).toEqual([{ kind: 'return-context' }]);
    off();
    expect(isOverlayActive()).toBe(false);
  });
});

describe('R024 handoff ≠ autorisation', () => {
  beforeEach(() => {
    globalThis.sessionStorage = store();
    __resetAtmosphereHandoffConsumerForTests();
  });

  it('le handoff est un contexte de navigation, isAuthorization=false', () => {
    const p = writeUnlockHandoff({ reason: 'atmosphere-unlock' });
    expect(p.isAuthorization).toBe(false);
    expect(assertHandoffIsNotAuthorization(p)).toBe(true);
    expect(assertHandoffIsNotAuthorization({ ...p, isAuthorization: true })).toBe(false);
  });

  it('le consommateur ne retourne qu un booléen (aucun token / identité)', () => {
    writeUnlockHandoff({ reason: 'atmosphere-unlock' });
    expect(consumeAtmosphereHandoffOnce()).toBe(true);
    expect(consumeAtmosphereHandoffOnce()).toBe(true); // mémoïsé
  });

  it('un handoff falsifié (isAuthorization=true) est rejeté', () => {
    sessionStorage.setItem(
      'momentum.atmosphere.unlockHandoff',
      JSON.stringify({ v: 1, kind: 'navigation-context', isAuthorization: true, at: Date.now(), reason: 'x' })
    );
    expect(consumeAtmosphereHandoffOnce()).toBe(false);
  });

  it('retour contexte sans auth => require-auth ; verrouillé => PIN (jamais de retour direct)', async () => {
    const d1 = await beginCanonicalUnlock({ mode: 'experimental', isAuthenticated: false, intent: 'return-context' });
    expect(d1.action).toBe('require-auth');
    const d2 = await beginCanonicalUnlock({
      mode: 'experimental',
      isAuthenticated: true,
      intent: 'return-context',
      appLock: { lockReady: true, isLocked: true, record: { codeHash: 'h', salt: 's', mode: 'pin4' } }
    });
    expect(d2.action).toBe('show-pin');
  });
});

describe('R025 réglages expérimentaux réversibles', () => {
  it('écran historique par défaut, Atmosphere n active que le flag boot', () => {
    const w = fakeWin();
    expect(saveExperimentalPrefs({ screen: 'atmosphere' }, w).screen).toBe('atmosphere');
    expect(w.localStorage.getItem('momentum.atmosphere.bootFlow')).toBe('1');
    expect(w.sessionStorage.getItem('momentum.atmosphere.unlockHandoff')).toBe(null);
    resetExperimentalPrefs(w);
    expect(w.localStorage.getItem('momentum.atmosphere.bootFlow')).toBe(null);
    expect(shouldRedirectStartToAtmosphere(w)).toBe(false);
  });

  it('chargement explicite 0 coupe le studio sans toucher le boot absent', () => {
    const w = fakeWin('?atmosphereLab=1&atmosphereBoot=1');
    expect(isExperimentalLoadingEnabled(w)).toBe(true);
    saveExperimentalPrefs({ loading: false }, w);
    expect(isExperimentalLoadingEnabled(w)).toBe(false);
    w.localStorage.removeItem('momentum.atmosphere.loadingExperimental');
    expect(isExperimentalLoadingEnabled(w)).toBe(true);
  });

  it('raccourci exige un modificateur', () => {
    expect(parseAtmosphereShortcut('A')).toBe(null);
    expect(parseAtmosphereShortcut('')).toBe(null);
    const p = parseAtmosphereShortcut('Alt+Shift+A');
    expect(matchAtmosphereShortcut({ key: 'a', altKey: true, shiftKey: true, ctrlKey: false, metaKey: false }, p)).toBe(true);
    expect(matchAtmosphereShortcut({ key: 'a', altKey: false, shiftKey: true, ctrlKey: false, metaKey: false }, p)).toBe(false);
  });
});
