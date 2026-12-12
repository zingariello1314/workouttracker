/**
 * Préférences de connexion musicale — indépendantes des scènes.
 * Ne pas mélanger avec saveScenePack.
 */

const KEY = 'momentum.atmosphere.mediaConnection.v1';

export const MEDIA_POLICIES = {
  AUTO: 'auto',
  PREFERRED_APP: 'preferredApp',
  MANUAL: 'manual',
  DISABLED: 'disabled'
};

export const FALLBACK_POLICIES = {
  STICK: 'stick',
  WAIT: 'wait',
  PROPOSE: 'propose',
  AUTO_SWITCH: 'autoSwitch'
};

const DEFAULTS = {
  policy: MEDIA_POLICIES.PREFERRED_APP,
  preferredAppHint: 'spotify',
  preferredSourceAppId: null,
  fallback: FALLBACK_POLICIES.WAIT,
  integrationEnabled: true
};

export function loadMediaConnectionPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || typeof raw !== 'object') return { ...DEFAULTS };
    return { ...DEFAULTS, ...raw };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveMediaConnectionPrefs(partial) {
  const next = { ...loadMediaConnectionPrefs(), ...partial, updatedAt: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

/** Famille d'app depuis un sourceAppId GSMTC */
export function appFamilyFromSourceId(sourceAppId = '') {
  const s = String(sourceAppId).toLowerCase();
  if (s.includes('spotify')) return 'spotify';
  if (s.includes('chrome') || s.includes('google.chrome')) return 'chrome';
  if (s.includes('msedge') || s.includes('edge')) return 'edge';
  if (s.includes('firefox')) return 'firefox';
  if (s.includes('applemusic') || s.includes('itunes')) return 'applemusic';
  if (s.includes('youtubemusic')) return 'youtubemusic';
  const base = s.split('!')[0].split('.')[0];
  return base || 'unknown';
}

export function labelForAppFamily(family) {
  const map = {
    spotify: 'Spotify',
    chrome: 'Google Chrome',
    edge: 'Microsoft Edge',
    firefox: 'Firefox',
    applemusic: 'Apple Music',
    youtubemusic: 'YouTube Music'
  };
  return map[family] || family || 'Application';
}

/**
 * Diagnostique utilisateur à partir du snapshot bridge.
 */
export function diagnoseMediaLink({ snapshot, bridgeStatus, prefs, controlAllowed, audioAllowed }) {
  const sessions = snapshot?.sessions || [];
  const selected = snapshot?.selected || null;
  const mode = snapshot?.mode || bridgeStatus;

  if (prefs?.policy === MEDIA_POLICIES.DISABLED || prefs?.integrationEnabled === false) {
    return { code: 'integration_off', severity: 'info', message: 'Intégration musicale désactivée.' };
  }
  if (mode === 'unavailable' || mode === 'connecting') {
    return { code: 'bridge_unavailable', severity: 'error', message: 'Service local Media Bridge indisponible ou en connexion.' };
  }
  if (!sessions.length) {
    return {
      code: 'no_session',
      severity: 'warn',
      message: 'Aucun lecteur détecté (GSMTC). Lancez Spotify ou un lecteur compatible.'
    };
  }
  if (!selected) {
    return { code: 'none_selected', severity: 'warn', message: 'Des lecteurs sont détectés mais aucune source n’est sélectionnée.' };
  }
  const hasMeta = Boolean(selected.title || selected.artist);
  if (!hasMeta) {
    const fam = appFamilyFromSourceId(selected.sourceAppId);
    const better = sessions.find(
      (s) =>
        s.sourceAppId !== selected.sourceAppId &&
        (s.title || s.artist) &&
        (s.state === 'playing' || s.playbackStatus === 'Playing')
    );
    if (better) {
      return {
        code: 'wrong_or_empty_source',
        severity: 'warn',
        message: `Source « ${labelForAppFamily(fam)} » sans métadonnées. Une autre session a un titre — ouvrez Connexion musicale pour choisir.`,
        suggestSourceAppId: better.sourceAppId
      };
    }
    return {
      code: 'metadata_missing',
      severity: 'warn',
      message: `Session ${labelForAppFamily(fam)} détectée, mais métadonnées momentanément indisponibles.`
    };
  }
  if (!selected.timelineReliable) {
    return {
      code: 'timeline_missing',
      severity: 'info',
      message: 'Métadonnées OK — timeline non fiable (progression limitée).'
    };
  }
  if (!controlAllowed) {
    return { code: 'controls_off', severity: 'info', message: 'Lecteur connecté — commandes non autorisées.' };
  }
  return { code: 'ok', severity: 'ok', message: 'Liaison musicale opérationnelle.' };
}
