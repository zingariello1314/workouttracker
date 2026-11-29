/**
 * Gestionnaire audio centralisé TRINITY.
 * Une seule piste active, anti-StrictMode, nettoyage complet.
 */

import { resolveTrinityAsset } from './assets.js';

let singleton = null;

export function getTrinityAudioManager() {
  if (!singleton) singleton = new TrinityAudioManager();
  return singleton;
}

export class TrinityAudioManager {
  constructor() {
    /** @type {HTMLAudioElement | null} */
    this._audio = null;
    this._generation = 0;
    this._listeners = new Set();
    this._muted = false;
    this._volume = 1;
    this._currentId = null;
    this._endedHandlers = new Set();
    /** @type {Set<(t: number, id: string|null) => void>} */
    this._timeHandlers = new Set();
    this._onTimeUpdate = null;
  }

  /**
   * @param {(t: number, id: string|null) => void} handler
   * @returns {() => void} unsubscribe
   */
  subscribeTimeUpdate(handler) {
    this._timeHandlers.add(handler);
    return () => this._timeHandlers.delete(handler);
  }

  setVolume(v) {
    this._volume = Math.min(1, Math.max(0, Number(v) || 0));
    if (this._audio) this._audio.volume = this._muted ? 0 : this._volume;
  }

  setMuted(muted) {
    this._muted = Boolean(muted);
    if (this._audio) this._audio.volume = this._muted ? 0 : this._volume;
  }

  get currentId() {
    return this._currentId;
  }

  get currentTime() {
    return this._audio?.currentTime ?? 0;
  }

  get paused() {
    return !this._audio || this._audio.paused;
  }

  /** Pause sans détruire la piste (ex. saisie code reconnexion). */
  pause() {
    if (this._audio && !this._audio.paused) {
      try {
        this._audio.pause();
      } catch {
        /* ignore */
      }
    }
  }

  /** Reprend la piste courante si elle est en pause. */
  async resume() {
    if (!this._audio) return { ok: false, reason: 'no_audio' };
    if (!this._audio.paused) return { ok: true, alreadyPlaying: true };
    try {
      await this._audio.play();
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: 'resume_failed', error: e };
    }
  }

  /**
   * @param {number} seconds
   */
  seek(seconds) {
    if (!this._audio) return;
    const t = Math.max(0, Number(seconds) || 0);
    try {
      this._audio.currentTime = t;
    } catch {
      /* ignore */
    }
  }

  /**
   * @param {import('./assets.js').TrinityAssetId} assetId
   * @param {{ onEnded?: () => void, onError?: (err: Error) => void, onPlaying?: () => void }} [opts]
   */
  async play(assetId, opts = {}) {
    const gen = ++this._generation;
    this.stop({ soft: true });

    const resolved = await resolveTrinityAsset(assetId);
    if (gen !== this._generation) return { ok: false, reason: 'stale' };

    if (!resolved.url || resolved.missing) {
      const err = new Error(`Audio TRINITY manquant: ${assetId}`);
      opts.onError?.(err);
      return { ok: false, reason: 'missing', isPlaceholder: resolved.isPlaceholder };
    }

    const audio = new Audio();
    audio.preload = 'auto';
    audio.src = resolved.url;
    audio.volume = this._muted ? 0 : this._volume;
    this._audio = audio;
    this._currentId = assetId;

    const onEnded = () => {
      if (gen !== this._generation) return;
      this._currentId = null;
      opts.onEnded?.();
      this._endedHandlers.forEach((h) => h(assetId));
    };
    const onError = () => {
      if (gen !== this._generation) return;
      opts.onError?.(new Error(`Lecture impossible: ${assetId}`));
    };
    const onPlaying = () => {
      if (gen !== this._generation) return;
      opts.onPlaying?.();
    };

    const onTimeUpdate = () => {
      if (gen !== this._generation) return;
      const t = audio.currentTime;
      this._timeHandlers.forEach((h) => h(t, assetId));
      opts.onTimeUpdate?.(t);
    };

    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('timeupdate', onTimeUpdate);
    this._onTimeUpdate = onTimeUpdate;

    try {
      await audio.play();
      if (gen !== this._generation) {
        audio.pause();
        return { ok: false, reason: 'stale' };
      }
      return { ok: true, isPlaceholder: resolved.isPlaceholder };
    } catch (e) {
      opts.onError?.(e instanceof Error ? e : new Error(String(e)));
      return { ok: false, reason: 'play_failed', error: e };
    }
  }

  /**
   * @param {{ soft?: boolean }} [opts] soft = ne bump pas generation (interne)
   */
  stop(opts = {}) {
    if (!opts.soft) this._generation += 1;
    if (this._audio) {
      try {
        if (this._onTimeUpdate) {
          this._audio.removeEventListener('timeupdate', this._onTimeUpdate);
          this._onTimeUpdate = null;
        }
        this._audio.pause();
        this._audio.removeAttribute('src');
        this._audio.load();
      } catch {
        /* ignore */
      }
      this._audio = null;
    }
    this._currentId = null;
  }

  destroy() {
    this.stop();
    this._endedHandlers.clear();
    this._timeHandlers.clear();
    this._listeners.clear();
  }
}
