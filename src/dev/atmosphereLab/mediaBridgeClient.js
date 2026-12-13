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

export async function ensureLabSession(base = getAtmosphereApiBase()) {
  if (_labToken && _labExpiresAt && Date.now() < _labExpiresAt - 60_000) {
    return { ok: true, token: _labToken, cached: true };
  }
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

export function clearLabSession() {
  _labToken = null;
  _labExpiresAt = null;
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
  await ensureLabSession(base);
  const res = await fetch(`${base}/api/v1/atmosphere/media/control-consent`, {
    method: 'POST',
    credentials: 'omit',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ allowed: Boolean(allowed) })
  });
  if (!res.ok) throw new Error(`consent ${res.status}`);
  return res.json();
}

export async function setAudioConsent(allowed, base = getAtmosphereApiBase()) {
  await ensureLabSession(base);
  const res = await fetch(`${base}/api/v1/atmosphere/consent/audio`, {
    method: 'POST',
    credentials: 'omit',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ allowed: Boolean(allowed) })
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
  await ensureLabSession(base);
  const res = await fetch(`${base}/api/v1/atmosphere/media/prefer-session`, {
    method: 'POST',
    credentials: 'omit',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      sourceAppId: sourceAppId || null,
      preferredAppHint: preferredAppHint || null
    })
  });
  if (!res.ok) throw new Error(`prefer ${res.status}`);
  return res.json();
}

export async function refreshMediaSnapshot(base = getAtmosphereApiBase()) {
  await ensureLabSession(base);
  return fetchMediaSnapshot(base);
}

export async function sendMediaCommand(command, seekMs = null, base = getAtmosphereApiBase()) {
  await ensureLabSession(base);
  const res = await fetch(`${base}/api/v1/atmosphere/media/command`, {
    method: 'POST',
    credentials: 'omit',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ command, seekMs })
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

/**
 * Connecte le flux de caractéristiques audio (nécessite consentement + token).
 * @param {(feat: object) => void} onFeatures
 * @param {{ onStatus?: (s: string) => void }} options
 */
export function connectAudioFeatures(onFeatures, options = {}) {
  const base = getAtmosphereApiBase();
  let closed = false;
  let ws = null;
  let reconnectTimer = null;

  const emitStatus = (s) => {
    if (typeof options.onStatus === 'function') options.onStatus(s);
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
    ws.onopen = () => emitStatus('live');
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'audio' && msg.payload) onFeatures(msg.payload);
        else if (msg.energy != null) onFeatures(msg);
      } catch {
        /* ignore */
      }
    };
    ws.onerror = () => emitStatus('ws-error');
    ws.onclose = () => {
      if (closed) return;
      emitStatus('reconnecting');
      reconnectTimer = window.setTimeout(() => {
        if (!closed) connect();
      }, 3000);
    };
  };

  connect();

  return {
    close() {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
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
