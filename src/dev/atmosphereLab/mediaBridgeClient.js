/**
 * Client Media Bridge Atmosphere A1 — REST + WebSocket locaux.
 * Session lab Bearer en mémoire (jamais dans l'URL permanente / logs).
 * Mode mock uniquement si `forceMock` ou bridge indisponible (jamais silencieux).
 */

const DEFAULT_BASE = 'http://127.0.0.1:8000';

/** @type {string|null} */
let _labToken = null;
/** @type {number|null} */
let _labExpiresAt = null;
/** @type {Promise|null} single-flight renouvellement après 401 / expiry */
let _labRenewFlight = null;

export function getAtmosphereApiBase() {
  const fromEnv = String(import.meta.env.VITE_MOMENTUM_API_V1_BASE || '').trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  return DEFAULT_BASE;
}

export function getLabToken() {
  return _labToken;
}

function authHeaders(extra = {}) {
  const h = { ...extra };
  if (_labToken) {
    h.Authorization = `Bearer ${_labToken}`;
  }
  return h;
}

async function requestLabSession(base) {
  const res = await fetch(`${base}/api/v1/atmosphere/lab/session`, {
    method: 'POST',
    credentials: 'omit',
    headers: { Accept: 'application/json' }
  });
  if (!res.ok) throw new Error(`lab session ${res.status}`);
  const data = await res.json();
  _labToken = data.token || null;
  _labExpiresAt = Date.now() + (Number(data.expiresIn) || 21600) * 1000;
  return data;
}

export async function ensureLabSession(base = getAtmosphereApiBase()) {
  if (_labToken && _labExpiresAt && Date.now() < _labExpiresAt - 60_000) {
    return { ok: true, token: _labToken, cached: true };
  }
  if (_labRenewFlight) return _labRenewFlight;
  _labRenewFlight = requestLabSession(base).finally(() => {
    _labRenewFlight = null;
  });
  return _labRenewFlight;
}

export function clearLabSession() {
  _labToken = null;
  _labExpiresAt = null;
}

/**
 * Renouvellement forcé single-flight (backend restart / token révoqué).
 * N’applique aucun consentement — l’appelant ré-envoie sa préférence explicite.
 */
export async function renewLabSession(base = getAtmosphereApiBase()) {
  clearLabSession();
  if (_labRenewFlight) return _labRenewFlight;
  _labRenewFlight = requestLabSession(base).finally(() => {
    _labRenewFlight = null;
  });
  return _labRenewFlight;
}

/**
 * Fetch authentifié lab : 1 retry après 401 via renew single-flight.
 */
export async function labFetch(path, { base = getAtmosphereApiBase(), method = 'GET', body, headers } = {}) {
  await ensureLabSession(base);
  const url = path.startsWith('http') ? path : `${base}${path}`;
  const doFetch = () =>
    fetch(url, {
      method,
      credentials: 'omit',
      headers: authHeaders({ Accept: 'application/json', ...(headers || {}) }),
      body: body != null ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined
    });
  let res = await doFetch();
  if (res.status === 401) {
    await renewLabSession(base);
    res = await doFetch();
  }
  return res;
}

export function createEmptySnapshot(reason = 'unavailable') {
  return {
    ok: false,
    contractVersion: 1,
    bridge: 'none',
    state: reason,
    sessionCount: 0,
    sessions: [],
    selected: null,
    controlAllowed: false,
    mode: 'unavailable',
    updatedAt: new Date().toISOString()
  };
}

export function createMockSnapshot() {
  return {
    ok: true,
    contractVersion: 1,
    bridge: 'mock',
    mode: 'mock',
    state: 'paused',
    sessionCount: 1,
    controlAllowed: false,
    sessions: [
      {
        sourceAppId: 'mock.atmosphere',
        title: 'Prototype Atmosphere',
        artist: 'Session mock',
        album: 'A1 Lab',
        state: 'paused',
        playbackStatus: 'paused',
        hasThumbnail: true,
        controls: { play: true, pause: true, next: true, previous: true, seek: false },
        positionMs: 42000,
        durationMs: 180000,
        timelineReliable: true
      }
    ],
    selected: {
      sourceAppId: 'mock.atmosphere',
      title: 'Prototype Atmosphere',
      artist: 'Session mock · mode simulation',
      album: 'A1 Lab',
      state: 'paused',
      playbackStatus: 'paused',
      hasThumbnail: true,
      thumbnailDataUrl: '/wallpaper-bank/thumbs/w264.webp',
      controls: { play: true, pause: true, next: true, previous: true, seek: false },
      positionMs: 42000,
      durationMs: 180000,
      timelineReliable: true
    },
    updatedAt: new Date().toISOString()
  };
}

export async function fetchAtmosphereHealth(base = getAtmosphereApiBase()) {
  const res = await fetch(`${base}/api/v1/atmosphere/health`, { credentials: 'omit' });
  if (!res.ok) throw new Error(`health ${res.status}`);
  return res.json();
}

export async function fetchMediaSnapshot(base = getAtmosphereApiBase()) {
  const res = await fetch(`${base}/api/v1/atmosphere/media/snapshot`, { credentials: 'omit' });
  if (!res.ok) throw new Error(`snapshot ${res.status}`);
  const data = await res.json();
  return { ...data, mode: 'live' };
}

export async function setControlConsent(allowed, base = getAtmosphereApiBase()) {
  const res = await labFetch('/api/v1/atmosphere/media/control-consent', {
    base,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: { allowed: Boolean(allowed) }
  });
  if (!res.ok) throw new Error(`consent ${res.status}`);
  return res.json();
}

export async function setAudioConsent(allowed, base = getAtmosphereApiBase()) {
  const res = await labFetch('/api/v1/atmosphere/consent/audio', {
    base,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: { allowed: Boolean(allowed) }
  });
  if (!res.ok) throw new Error(`audio consent ${res.status}`);
  return res.json();
}

export async function fetchAudioStatus(base = getAtmosphereApiBase()) {
  const res = await fetch(`${base}/api/v1/atmosphere/audio/status`, { credentials: 'omit' });
  if (!res.ok) throw new Error(`audio status ${res.status}`);
  return res.json();
}

export async function preferSession(
  sourceAppId,
  { preferredAppHint = null, base = getAtmosphereApiBase() } = {}
) {
  const res = await labFetch('/api/v1/atmosphere/media/prefer-session', {
    base,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: {
      sourceAppId: sourceAppId || null,
      preferredAppHint: preferredAppHint || null
    }
  });
  if (!res.ok) throw new Error(`prefer ${res.status}`);
  return res.json();
}

export async function refreshMediaSnapshot(base = getAtmosphereApiBase()) {
  await ensureLabSession(base);
  return fetchMediaSnapshot(base);
}

export async function sendMediaCommand(command, seekMs = null, base = getAtmosphereApiBase()) {
  const res = await labFetch('/api/v1/atmosphere/media/command', {
    base,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: { command, seekMs }
  });
  if (!res.ok) throw new Error(`command ${res.status}`);
  return res.json();
}

export async function killAtmosphereBridge(base = getAtmosphereApiBase()) {
  const headers = authHeaders();
  const res = await fetch(`${base}/api/v1/atmosphere/kill-switch`, {
    method: 'POST',
    credentials: 'omit',
    headers
  });
  clearLabSession();
  if (!res.ok && res.status !== 401) throw new Error(`kill ${res.status}`);
  return res.ok ? res.json() : { ok: true, killed: true, note: 'session already gone' };
}

export async function fetchAudioFeaturesOnce(base = getAtmosphereApiBase()) {
  await ensureLabSession(base);
  const res = await fetch(`${base}/api/v1/atmosphere/audio/features`, {
    credentials: 'omit',
    headers: authHeaders({ Accept: 'application/json' })
  });
  if (!res.ok) throw new Error(`features ${res.status}`);
  return res.json();
}

function isNativeAudioPayload(feat) {
  const src = String(feat?.source || '');
  return src.startsWith('wasapi') || src.includes('process') || src.includes('loopback');
}

/**
 * Connecte le flux de caractéristiques audio (nécessite consentement + token).
 * WS prioritaire ; poll HTTP si le socket n’émet pas (capture déjà en last_features).
 * @param {(feat: object) => void} onFeatures
 * @param {{ onStatus?: (s: string) => void }} options
 */
export function connectAudioFeatures(onFeatures, options = {}) {
  const base = getAtmosphereApiBase();
  let closed = false;
  let ws = null;
  let reconnectTimer = null;
  let pollTimer = null;
  let wsLive = false;
  let lastWsFeatAt = 0;

  const emitStatus = (s) => {
    if (typeof options.onStatus === 'function') options.onStatus(s);
  };

  const ingest = (feat) => {
    if (!feat || typeof feat !== 'object') return;
    if (feat.type === 'ping' || feat.type === 'session_ended' || feat.type === 'kill_switch') return;
    onFeatures(feat);
  };

  const connect = async () => {
    try {
      await ensureLabSession(base);
    } catch {
      emitStatus('no-session');
      return;
    }
    if (!_labToken) {
      emitStatus('no-token');
      return;
    }
    // §16 : jeton via Sec-WebSocket-Protocol (`atm.<token>`), jamais en query string
    const wsUrl = base.replace(/^http/, 'ws') + `/api/v1/atmosphere/audio/ws`;
    emitStatus('connecting');
    ws = new WebSocket(wsUrl, [`atm.${_labToken}`]);
    ws.onopen = () => {
      wsLive = true;
      emitStatus('live');
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'ping') return;
        lastWsFeatAt = Date.now();
        if (msg.type === 'audio' && msg.payload) ingest(msg.payload);
        else if (msg.energy != null || msg.source) ingest(msg);
      } catch {
        /* ignore */
      }
    };
    ws.onerror = () => emitStatus('ws-error');
    ws.onclose = () => {
      wsLive = false;
      if (closed) return;
      emitStatus('reconnecting');
      reconnectTimer = window.setTimeout(() => {
        if (!closed) connect();
      }, 3000);
    };
  };

  pollTimer = window.setInterval(async () => {
    if (closed) return;
    const wsFresh = wsLive && Date.now() - lastWsFeatAt < 1500;
    if (wsFresh) return;
    try {
      const feat = await fetchAudioFeaturesOnce(base);
      if (isNativeAudioPayload(feat) || Number(feat?.energy) > 0 || Number(feat?.rmsRaw) > 0) {
        ingest(feat);
        if (!wsLive) emitStatus('http-poll');
      }
    } catch {
      /* session / consent */
    }
  }, 220);

  connect();

  return {
    close() {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (pollTimer) window.clearInterval(pollTimer);
      if (ws) {
        try {
          ws.close();
        } catch {
          /* ignore */
        }
      }
    }
  };
}

/**
 * @param {(snap: object) => void} onSnapshot
 * @param {{ forceMock?: boolean, onStatus?: (s: string) => void, fallbackMock?: boolean }} options
 */
export function connectMediaBridge(onSnapshot, options = {}) {
  const base = getAtmosphereApiBase();
  let closed = false;
  let ws = null;
  let reconnectTimer = null;
  let pollTimer = null;
  let mode = options.forceMock ? 'mock' : 'connecting';

  const emitStatus = (s) => {
    if (typeof options.onStatus === 'function') options.onStatus(s);
  };

  const apply = (snap) => {
    if (closed) return;
    onSnapshot({ ...snap, mode: snap.mode || mode });
  };

  const startMock = () => {
    mode = 'mock';
    emitStatus('mock');
    apply(createMockSnapshot());
  };

  const startPollFallback = () => {
    if (pollTimer) return;
    pollTimer = window.setInterval(async () => {
      try {
        const snap = await fetchMediaSnapshot(base);
        mode = 'live-poll';
        emitStatus('live-poll');
        apply(snap);
      } catch {
        /* keep last */
      }
    }, 2000);
  };

  const connectWs = async () => {
    if (options.forceMock) {
      startMock();
      return;
    }
    try {
      await fetchAtmosphereHealth(base);
      await ensureLabSession(base);
    } catch {
      mode = 'unavailable';
      emitStatus('unavailable');
      apply(createEmptySnapshot('unavailable'));
      if (options.fallbackMock) startMock();
      return;
    }

    if (!_labToken) {
      try {
        await ensureLabSession(base);
      } catch {
        /* handled below */
      }
    }
    if (!_labToken) {
      mode = 'unavailable';
      emitStatus('no-token');
      startPollFallback();
      return;
    }
    // §16 : jeton via Sec-WebSocket-Protocol (`atm.<token>`), jamais en query string
    const wsUrl = base.replace(/^http/, 'ws') + `/api/v1/atmosphere/media/ws`;
    emitStatus('connecting');
    ws = new WebSocket(wsUrl, [`atm.${_labToken}`]);
    ws.onopen = () => {
      mode = 'live';
      emitStatus('live');
    };
    ws.onmessage = (ev) => {
      try {
        const snap = JSON.parse(ev.data);
        if (snap?.type === 'ping') return;
        apply({ ...snap, mode: 'live' });
      } catch {
        /* ignore */
      }
    };
    ws.onerror = () => {
      emitStatus('ws-error');
    };
    ws.onclose = () => {
      if (closed) return;
      emitStatus('reconnecting');
      startPollFallback();
      reconnectTimer = window.setTimeout(() => {
        if (!closed) connectWs();
      }, 2500);
    };
  };

  connectWs();

  return {
    close() {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (pollTimer) window.clearInterval(pollTimer);
      if (ws) {
        try {
          ws.close();
        } catch {
          /* ignore */
        }
      }
      void killAtmosphereBridge(base).catch(() => {});
    },
    getMode: () => mode
  };
}

export { extrapolatePosition, createPlaybackClock, trackGeneration } from './playbackClock';
