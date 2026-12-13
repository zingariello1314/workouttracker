/**
 * R024 AXE 2 — flags réversibles du parcours expérimental
 *   Start → Loading Studio (signaux réels) → Atmosphere → unlock canonique → Accueil
 * et de l'accès transversal (overlay Atmosphere depuis Momentum).
 *
 * Aucun de ces flags n'accorde la moindre autorisation : l'auth / App Lock restent seuls juges.
 * Tout est OFF par défaut. Réversible :
 *   - ?atmosphereBoot=1 (active et persiste) / ?atmosphereBoot=0 (désactive et purge)
 *   - ?atmosphereTransversal=1 / =0
 *   - localStorage `momentum.atmosphere.bootFlow` / `momentum.atmosphere.transversal`
 * Limité aux hôtes de développement (localhost / 127.0.0.1 / import.meta.env.DEV), comme le Lab.
 */

export const BOOT_FLOW_KEY = 'momentum.atmosphere.bootFlow';
export const TRANSVERSAL_KEY = 'momentum.atmosphere.transversal';
export const BOOT_DONE_SESSION_KEY = 'momentum.atmosphere.bootDone';
/** 1 = Studio de chargement dans le Lab boot ; 0 = coupé. Absent = hérite du parcours boot (R024). */
export const LOADING_EXPERIMENTAL_KEY = 'momentum.atmosphere.loadingExperimental';
/** Préférences Réglages Momentum. N’échangent pas Welcome Gate ni App Lock de production. */
export const EXPERIMENTAL_PREFS_KEY = 'momentum.atmosphere.experimentalPrefs.v1';
const HANDOFF_KEY = 'momentum.atmosphere.unlockHandoff';

export const DEFAULT_EXPERIMENTAL_PREFS = {
  screen: 'historical',
  loading: false,
  unlockButton: false,
  pinPanel: false,
  quickAccess: false,
  shortcut: ''
};

const BOOT_QUERY = 'atmosphereBoot';
const TRANSVERSAL_QUERY = 'atmosphereTransversal';

function safeParams(win) {
  try {
    return new URLSearchParams(win.location.search);
  } catch {
    return new URLSearchParams('');
  }
}

export function isLocalDevHost(win = typeof window !== 'undefined' ? window : null, isDev = false) {
  if (!win) return false;
  if (isDev) return true;
  const h = win.location?.hostname;
  return h === 'localhost' || h === '127.0.0.1';
}

function readFlag(win, queryName, storageKey) {
  if (!win) return false;
  const q = safeParams(win).get(queryName);
  if (q === '1') return true;
  if (q === '0') return false;
  try {
    return win.localStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

export function isBootFlowEnabled(win = typeof window !== 'undefined' ? window : null, isDev = false) {
  return isLocalDevHost(win, isDev) && readFlag(win, BOOT_QUERY, BOOT_FLOW_KEY);
}

export function isTransversalEnabled(win = typeof window !== 'undefined' ? window : null, isDev = false) {
  return isLocalDevHost(win, isDev) && readFlag(win, TRANSVERSAL_QUERY, TRANSVERSAL_KEY);
}

/** Persiste / purge les flags depuis la query (=1 persiste, =0 purge). */
export function syncFlagsFromQuery(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return;
  const q = safeParams(win);
  const pairs = [
    [BOOT_QUERY, BOOT_FLOW_KEY],
    [TRANSVERSAL_QUERY, TRANSVERSAL_KEY]
  ];
  for (const [name, key] of pairs) {
    const v = q.get(name);
    try {
      if (v === '1') win.localStorage.setItem(key, '1');
      else if (v === '0') win.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
  if (q.get(BOOT_QUERY) === '0') {
    try {
      win.sessionStorage.removeItem(BOOT_DONE_SESSION_KEY);
    } catch {
      /* ignore */
    }
  }
}

export function setBootFlowEnabled(on, win = typeof window !== 'undefined' ? window : null) {
  if (!win) return;
  try {
    if (on) win.localStorage.setItem(BOOT_FLOW_KEY, '1');
    else win.localStorage.removeItem(BOOT_FLOW_KEY);
  } catch {
    /* ignore */
  }
}

export function setTransversalEnabled(on, win = typeof window !== 'undefined' ? window : null) {
  if (!win) return;
  try {
    if (on) win.localStorage.setItem(TRANSVERSAL_KEY, '1');
    else win.localStorage.removeItem(TRANSVERSAL_KEY);
  } catch {
    /* ignore */
  }
}

function notifyFlags(win) {
  try {
    win.dispatchEvent?.(new CustomEvent('momentum:atmosphere-flags'));
  } catch {
    /* ignore */
  }
}

/**
 * Studio de chargement expérimental.
 * Absent : suit le parcours boot (R024). '0' le coupe. '1' le demande.
 * N’affecte pas le chargement historique de production.
 */
export function isExperimentalLoadingEnabled(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return false;
  try {
    const v = win.localStorage.getItem(LOADING_EXPERIMENTAL_KEY);
    if (v === '0') return false;
    if (v === '1') return true;
  } catch {
    /* ignore */
  }
  return isBootFlowLabMode(win);
}

export function setExperimentalLoadingEnabled(on, win = typeof window !== 'undefined' ? window : null) {
  if (!win) return;
  try {
    win.localStorage.setItem(LOADING_EXPERIMENTAL_KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
  notifyFlags(win);
}

export function readExperimentalPrefs(win = typeof window !== 'undefined' ? window : null) {
  const base = { ...DEFAULT_EXPERIMENTAL_PREFS };
  if (!win) return base;
  try {
    const raw = JSON.parse(win.localStorage.getItem(EXPERIMENTAL_PREFS_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      if (raw.screen === 'atmosphere' || raw.screen === 'historical') base.screen = raw.screen;
      base.loading = raw.loading === true;
      base.unlockButton = raw.unlockButton === true;
      base.pinPanel = raw.pinPanel === true;
      base.quickAccess = raw.quickAccess === true;
      base.shortcut = typeof raw.shortcut === 'string' ? raw.shortcut : '';
      if (raw.unlockSnapshot && typeof raw.unlockSnapshot === 'object') {
        base.unlockSnapshot = raw.unlockSnapshot;
      }
    }
  } catch {
    /* ignore */
  }
  if (isBootFlowEnabled(win)) base.screen = 'atmosphere';
  if (isTransversalEnabled(win)) base.quickAccess = true;
  try {
    const loading = win.localStorage.getItem(LOADING_EXPERIMENTAL_KEY);
    if (loading === '1') base.loading = true;
    if (loading === '0') base.loading = false;
  } catch {
    /* ignore */
  }
  return base;
}

/**
 * Persiste les préférences et les flags dérivés. Réversible.
 * Ne pose aucun handoff et n’accorde aucune autorisation.
 */
export function saveExperimentalPrefs(partial = {}, win = typeof window !== 'undefined' ? window : null) {
  if (!win) return readExperimentalPrefs(win);
  const prev = readExperimentalPrefs(win);
  const next = {
    ...prev,
    ...partial,
    screen: partial.screen === 'atmosphere' ? 'atmosphere' : partial.screen === 'historical' ? 'historical' : prev.screen,
    shortcut: typeof (partial.shortcut ?? prev.shortcut) === 'string' ? (partial.shortcut ?? prev.shortcut) : ''
  };
  if (partial.unlockSnapshot === null) delete next.unlockSnapshot;
  try {
    const stored = { ...next };
    win.localStorage.setItem(EXPERIMENTAL_PREFS_KEY, JSON.stringify(stored));
  } catch {
    /* ignore */
  }
  if (Object.prototype.hasOwnProperty.call(partial, 'screen')) {
    setBootFlowEnabled(next.screen === 'atmosphere', win);
  }
  if (Object.prototype.hasOwnProperty.call(partial, 'loading')) {
    setExperimentalLoadingEnabled(next.loading === true, win);
  }
  if (Object.prototype.hasOwnProperty.call(partial, 'quickAccess')) {
    setTransversalEnabled(next.quickAccess === true, win);
  }
  notifyFlags(win);
  return next;
}

export function resetExperimentalPrefs(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return DEFAULT_EXPERIMENTAL_PREFS;
  try {
    win.localStorage.removeItem(EXPERIMENTAL_PREFS_KEY);
    win.localStorage.removeItem(LOADING_EXPERIMENTAL_KEY);
  } catch {
    /* ignore */
  }
  setBootFlowEnabled(false, win);
  setTransversalEnabled(false, win);
  notifyFlags(win);
  return { ...DEFAULT_EXPERIMENTAL_PREFS };
}

/**
 * Raccourci configurable. Un modificateur (Alt, Ctrl ou Meta) est obligatoire
 * pour ne pas capturer la frappe dans le texte.
 * @returns {{ alt: boolean, shift: boolean, ctrl: boolean, meta: boolean, key: string } | null}
 */
export function parseAtmosphereShortcut(spec) {
  if (!spec || typeof spec !== 'string') return null;
  const parts = spec.split('+').map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return null;
  const parsed = { alt: false, shift: false, ctrl: false, meta: false, key: '' };
  for (const p of parts) {
    const l = p.toLowerCase();
    if (l === 'alt' || l === 'option') parsed.alt = true;
    else if (l === 'shift') parsed.shift = true;
    else if (l === 'ctrl' || l === 'control') parsed.ctrl = true;
    else if (l === 'meta' || l === 'cmd' || l === 'command' || l === 'win') parsed.meta = true;
    else if (!parsed.key) parsed.key = p.length === 1 ? p.toUpperCase() : p;
    else return null;
  }
  if (!parsed.key) return null;
  if (!parsed.alt && !parsed.ctrl && !parsed.meta) return null;
  return parsed;
}

export function matchAtmosphereShortcut(event, parsed) {
  if (!parsed || !event) return false;
  if (Boolean(event.altKey) !== parsed.alt) return false;
  if (Boolean(event.shiftKey) !== parsed.shift) return false;
  if (Boolean(event.ctrlKey) !== parsed.ctrl) return false;
  if (Boolean(event.metaKey) !== parsed.meta) return false;
  const k = typeof event.key === 'string' && event.key.length === 1 ? event.key.toUpperCase() : event.key;
  return k === parsed.key;
}

/** Le Lab tourne-t-il dans le mode "boot" (Start → Loading → Atmosphere) ? */
export function isBootFlowLabMode(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return false;
  return safeParams(win).get(BOOT_QUERY) === '1' && safeParams(win).get('atmosphereLab') === '1';
}

export function isBootDone(win = typeof window !== 'undefined' ? window : null) {
  try {
    return win.sessionStorage.getItem(BOOT_DONE_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

/** Marque le Start comme traité pour cette session (évite toute boucle de redirection). */
export function markBootDone(win = typeof window !== 'undefined' ? window : null) {
  try {
    win.sessionStorage.setItem(BOOT_DONE_SESSION_KEY, '1');
  } catch {
    /* ignore */
  }
}

/** Lecture NON destructive du handoff (le consommateur reste HomePage). */
function hasPendingHandoff(win) {
  try {
    return Boolean(win.sessionStorage.getItem(HANDOFF_KEY));
  } catch {
    return false;
  }
}

/**
 * Start : doit-on rediriger vers le Lab en mode boot ?
 * Non si : flag off, hôte non-dev, déjà dans le Lab, boot déjà fait, handoff en attente,
 * chemin ≠ "/", retour OAuth (code/state/error), ou captures dédiées.
 */
export function shouldRedirectStartToAtmosphere(
  win = typeof window !== 'undefined' ? window : null,
  isDev = false
) {
  if (!win) return false;
  if (!isBootFlowEnabled(win, isDev)) return false;
  const q = safeParams(win);
  if (q.get('atmosphereLab') === '1') return false;
  if (q.get('anatomyPreviewCapture') === '1') return false;
  if (q.get(BOOT_QUERY) === '0') return false;
  if (q.has('code') || q.has('state') || q.has('error') || q.has('returnAtmosphere')) return false;
  if (win.location.pathname !== '/') return false;
  if (isBootDone(win)) return false;
  if (hasPendingHandoff(win)) return false;
  return true;
}

export function buildBootLabUrl(win = typeof window !== 'undefined' ? window : null) {
  const base = `${win.location.origin}/`;
  return `${base}?atmosphereLab=1&atmosphereBoot=1&atmosphereExperimentalLock=1`;
}

/**
 * Seules les couches critiques bloquent le bouton Déverrouiller :
 * immédiat (fond / horloge) + interactif (auth résolue). Musical / Métier continuent en
 * arrière-plan (états "pending"/"skipped" restent visibles, jamais masqués ni simulés).
 */
export function isCriticalBootReady(layers = {}) {
  return layers.immediate === 'ready' && layers.interactive === 'ready';
}
