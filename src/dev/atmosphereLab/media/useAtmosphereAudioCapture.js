/**
 * Capture audio Atmosphere (consent + features + sim).
 * Isolé de LabRoot pour AUDIO-REAL-01/02 — source de vérité audio inchangée.
 */
import { useEffect, useRef, useState } from 'react';
import {
  connectAudioFeatures,
  setAudioConsent,
  getAtmosphereApiBase,
  ensureLabSession,
  getLabToken
} from '../mediaBridgeClient';

/**
 * @param {{ pageVisible: boolean, simAudio?: boolean }} opts
 */
function applyNativeFeatures(feat, setters) {
  const energy = Math.min(1, Math.max(0, Number(feat.energy) || 0));
  const rms = Math.min(1, Math.max(0, Number(feat.rmsRaw) || 0));
  const fromRms = Math.min(1, rms / 0.22);
  const src = String(feat.source || '');
  const native = src.startsWith('wasapi') || src.includes('process') || src.includes('loopback');
  const ts = Number(feat.ts) || Date.now() / 1000;
  const age = Date.now() / 1000 - ts;
  setters.setAudioLevel(Math.max(energy, fromRms));
  setters.setAudioBands(Array.isArray(feat.bands) ? feat.bands : null);
  setters.setAudioStatusLabel(feat.source || 'réel');
  setters.setNativeMeta({
    fresh: native && age < 4,
    source: src || null,
    ts,
    seq: Number(feat.seq) || 0,
    energy,
    rmsRaw: rms,
    silence: Boolean(feat.silence)
  });
}

export function useAtmosphereAudioCapture({ pageVisible, simAudio = false } = {}) {
  const [audioAllowed, setAudioAllowed] = useState(false);
  // Idle = 0 (pas de fausse réactivité Edge) — AUDIO-REAL-01
  const [audioLevel, setAudioLevel] = useState(0);
  const [audioBands, setAudioBands] = useState(null);
  const [audioStatusLabel, setAudioStatusLabel] = useState('idle');
  const [nativeMeta, setNativeMeta] = useState({
    fresh: false,
    source: null,
    ts: 0,
    energy: 0,
    rmsRaw: 0,
    silence: true
  });
  const audioRef = useRef(null);
  const audioConsentRef = useRef(false);

  useEffect(() => {
    audioConsentRef.current = audioAllowed;
  }, [audioAllowed]);

  useEffect(() => {
    audioRef.current?.close?.();
    audioRef.current = null;
    const stopNative = async () => {
      try {
        await ensureLabSession();
        const token = getLabToken();
        if (!token) return;
        await fetch(`${getAtmosphereApiBase()}/api/v1/atmosphere/audio/stop`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch {
        /* ignore */
      }
    };

    if (!pageVisible) {
      setAudioStatusLabel('suspendu');
      setAudioLevel(0);
      setAudioBands(null);
      setNativeMeta({ fresh: false, source: null, ts: 0, energy: 0, rmsRaw: 0, silence: true });
      void stopNative();
      return undefined;
    }
    // Pas de fausse réactivité : sans capture, level=0 (sauf simAudio = oscillateur honnête étiqueté sim).
    if (!audioAllowed && !simAudio) {
      setAudioStatusLabel('idle');
      setAudioLevel(0);
      setAudioBands(null);
      setNativeMeta({ fresh: false, source: null, ts: 0, energy: 0, rmsRaw: 0, silence: true });
      return undefined;
    }
    if (simAudio) {
      setAudioStatusLabel('simulé');
      let raf = 0;
      const t0 = performance.now();
      const tick = (ts) => {
        const t = (ts - t0) / 1000;
        const energy = 0.35 + 0.35 * Math.abs(Math.sin(t * 2.2));
        const bands = Array.from({ length: 8 }, (_, i) => {
          const base = 0.2 + 0.55 * Math.abs(Math.sin(t * (1.4 + i * 0.35) + i));
          return Math.min(1, base * (0.7 + 0.3 * energy));
        });
        setAudioLevel(energy);
        setAudioBands(bands);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }

    // restart capture after visible
    (async () => {
      try {
        await ensureLabSession();
        const token = getLabToken();
        await fetch(`${getAtmosphereApiBase()}/api/v1/atmosphere/audio/start?preferProcess=true`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch {
        /* consent route may already start */
      }
    })();

    audioRef.current = connectAudioFeatures(
      (feat) => {
        applyNativeFeatures(feat, {
          setAudioLevel,
          setAudioBands,
          setAudioStatusLabel,
          setNativeMeta
        });
      },
      { onStatus: setAudioStatusLabel }
    );
    return () => {
      audioRef.current?.close?.();
      void stopNative();
    };
  }, [audioAllowed, simAudio, pageVisible]);

  const toggleAudioConsent = async () => {
    const next = !audioAllowed;
    if (
      next &&
      !window.confirm(
        'Autoriser la capture audio processus/sortie ? Pas de micro, pas de PCM disque. Révoquable.'
      )
    ) {
      return;
    }
    try {
      const res = await setAudioConsent(next);
      setAudioAllowed(Boolean(res.audioCaptureAllowed ?? next));
      if (!next) {
        setAudioBands(null);
        setAudioStatusLabel('révoqué');
        setNativeMeta({ fresh: false, source: null, ts: 0, energy: 0, rmsRaw: 0, silence: true });
      }
    } catch (e) {
      console.warn(e);
      setAudioAllowed(false);
    }
  };

  return {
    audioAllowed,
    audioLevel,
    audioBands,
    audioStatusLabel,
    audioConsentRef,
    nativeMeta,
    toggleAudioConsent
  };
}
