import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AUTHENTICATION_SEQUENCE,
  DISCUSS_SPRINOIR_SEQUENCE,
  TRAINING_SEQUENCE,
  FINAL_DIALOGUE_SEQUENCE,
  FINAL_SIMULATION_SEQUENCE,
  PERSONAL_CODE_SEQUENCE,
  RECONNECT_SEQUENCE,
} from './sequences';
import { resolveTrinityAsset } from './assets';
import Typewriter, { previewTextAt } from './Typewriter';
import { resolveLineWords } from './wordTimeline';
import {
  clearSequenceOverride,
  getSequenceOverride,
  saveSequenceOverride,
  validateOverridePayload,
  writeTimelineOverridesDoc,
  readTimelineOverridesDoc,
} from './timelineOverrides';
import simulationTimeline from './timelines/simulation.json';
import loginTimeline from './timelines/login.json';
import trinityFaceTimeline from './timelines/trinity-face.json';
import hillzEndTimeline from './timelines/hillz-end.json';
import './trinity.css';

function withResolvedWords(line) {
  if (!line || line.image) return line;
  if (Array.isArray(line.words) && line.words.length) return line;
  const words = resolveLineWords(line);
  if (!words.length) return line;
  return { ...line, words, atMs: line.atMs ?? words[0].startMs, endMs: line.endMs ?? words.at(-1).endMs };
}

const NUDGE = [10, 25, 50, 100];

const CATALOG = [
  {
    id: 'simulation',
    label: 'Simulation (hélico / sniper)',
    asset: 'simulation',
    sequenceKey: 'simulation',
    quality: () => simulationTimeline.quality?.status || 'lexical',
    method: () => simulationTimeline.method || '',
    durationHint: () => simulationTimeline.durationMs,
    wordCount: () =>
      (simulationTimeline.lines || []).reduce((n, l) => n + (l.words?.length || 0), 0),
    getSteps: () =>
      FINAL_SIMULATION_SEQUENCE.steps.map((s) => ({
        id: `sim-${s.id}`,
        speaker: 'system',
        startMs: s.startMs || s.lines.find((l) => l.atMs != null)?.atMs || 0,
        lines: s.lines.filter((l) => l.words || l.text || l.image),
        graphic: s.lines.filter((l) => l.image),
      })),
  },
  {
    id: 'hillz',
    label: 'S.Pri (hillz-end)',
    asset: 'hillzEnd',
    sequenceKey: 'hillz-end',
    quality: () => 'manual-correction / TRINITY validé 18680–19120',
    method: () => 'manual + voice-after-talkie v3.5',
    durationHint: () => DISCUSS_SPRINOIR_SEQUENCE.durationMs,
    wordCount: () => null,
    getSteps: () =>
      structuredClone(DISCUSS_SPRINOIR_SEQUENCE.steps).map((s) =>
        s.id === 's2'
          ? {
              ...s,
              events: [
                ...(hillzEndTimeline.soundEvents || []),
                {
                  id: 'protected-trinity',
                  kind: 'spoken',
                  atMs: 18680,
                  endMs: 19120,
                  label: 'TRINITY protégé (ne pas écraser)',
                  protected: true,
                },
              ],
            }
          : s
      ),
  },
  {
    id: 'train',
    label: 'Entraînement',
    asset: 'train',
    sequenceKey: 'train',
    quality: () => 'acoustic-annotation',
    method: () => 'energy',
    durationHint: () => TRAINING_SEQUENCE.durationMs,
    wordCount: () => null,
    getSteps: () =>
      TRAINING_SEQUENCE.steps.map((s, i) => ({
        id: `train-${i}`,
        speaker: 'system',
        startMs: s.startMs,
        lines: s.lines,
      })),
  },
  {
    id: 'init',
    label: 'Code personnel',
    asset: 'init',
    sequenceKey: 'init',
    quality: () => 'acoustic-annotation',
    method: () => 'energy',
    durationHint: () => null,
    wordCount: () => null,
    getSteps: () => [
      {
        id: 'init',
        speaker: 'system',
        startMs: 0,
        lines: PERSONAL_CODE_SEQUENCE.lines,
      },
    ],
  },
  {
    id: 'manuel',
    label: 'Dialogue + révélation (manuel)',
    asset: 'manuel',
    sequenceKey: 'manuel',
    quality: () => FINAL_DIALOGUE_SEQUENCE.alignment,
    method: () => 'faster-whisper fenêtres + remap v3.4',
    durationHint: () => FINAL_DIALOGUE_SEQUENCE.durationMs,
    wordCount: () =>
      [...FINAL_DIALOGUE_SEQUENCE.dialogueLines, ...FINAL_DIALOGUE_SEQUENCE.revealLines].reduce(
        (n, l) => n + (l.words?.length || 0),
        0
      ),
    getSteps: () => [
      {
        id: 'dialogue',
        speaker: 'mixed',
        startMs: FINAL_DIALOGUE_SEQUENCE.dialogueLines[0]?.atMs || 0,
        lines: FINAL_DIALOGUE_SEQUENCE.dialogueLines,
        events: (FINAL_DIALOGUE_SEQUENCE.soundEvents || []).filter(
          (e) => (e.atMs || 0) < (FINAL_DIALOGUE_SEQUENCE.revealAtMs || 0)
        ),
      },
      {
        id: 'reveal',
        speaker: 'trinity',
        startMs: FINAL_DIALOGUE_SEQUENCE.revealAtMs || 39860,
        lines: FINAL_DIALOGUE_SEQUENCE.revealLines,
        events: [
          ...(FINAL_DIALOGUE_SEQUENCE.graphicEvents || []),
          ...(FINAL_DIALOGUE_SEQUENCE.soundEvents || []).filter(
            (e) => (e.atMs || 0) >= (FINAL_DIALOGUE_SEQUENCE.revealAtMs || 0)
          ),
        ],
      },
      {
        id: 'continuity',
        speaker: 'system',
        startMs: 0,
        lines: [
          ...FINAL_DIALOGUE_SEQUENCE.dialogueLines,
          ...FINAL_DIALOGUE_SEQUENCE.revealLines,
        ],
        events: [
          ...(FINAL_DIALOGUE_SEQUENCE.graphicEvents || []),
          ...(FINAL_DIALOGUE_SEQUENCE.soundEvents || []),
        ],
      },
    ],
  },
  {
    id: 'face',
    label: 'Reconnexion / apparition',
    asset: 'trinityFace',
    sequenceKey: 'trinity-face',
    quality: () => 'v3.5 spoken+unspoken+sfx',
    method: () => trinityFaceTimeline.method || 'faster-whisper',
    durationHint: () => RECONNECT_SEQUENCE.durationMs,
    wordCount: () => null,
    getSteps: () => [
      {
        id: 'intro',
        speaker: 'system',
        startMs: 0,
        lines: RECONNECT_SEQUENCE.introLines.map(withResolvedWords),
        events: [
          ...(trinityFaceTimeline.soundEvents || []),
          {
            id: 'code-user-gate',
            kind: 'userGate',
            atMs: RECONNECT_SEQUENCE.codePauseBeforeMs ?? 10000,
            label: 'Pause audio — saisie code (userGate)',
          },
        ],
      },
      {
        id: 'confirm',
        speaker: 'system',
        startMs: RECONNECT_SEQUENCE.reconnectConfirmLines[0]?.atMs || 0,
        lines: RECONNECT_SEQUENCE.reconnectConfirmLines.map(withResolvedWords),
      },
      {
        id: 'appear',
        speaker: 'trinity',
        startMs: RECONNECT_SEQUENCE.appearanceLines[0]?.atMs || 0,
        lines: RECONNECT_SEQUENCE.appearanceLines.map(withResolvedWords),
      },
    ],
  },
  {
    id: 'login',
    label: 'Auth (Accès autorisé)',
    asset: 'login',
    sequenceKey: 'login',
    quality: () => loginTimeline.quality?.status || 'lexical-whisper',
    method: () => loginTimeline.method || 'faster-whisper',
    durationHint: () => loginTimeline.durationMs,
    wordCount: () =>
      (loginTimeline.lines || []).reduce((n, l) => n + (l.words?.length || 0), 0),
    getSteps: () => [
      {
        id: 'auth',
        speaker: 'system',
        startMs: 0,
        lines: AUTHENTICATION_SEQUENCE.lines,
      },
    ],
  },
];

function WaveformCanvas({ peaks, durationMs, tMs, words, onSeek }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !peaks?.length) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = 72;
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0c1210';
    ctx.fillRect(0, 0, w, h);
    const mid = h / 2;
    ctx.strokeStyle = '#2a6';
    ctx.beginPath();
    for (let i = 0; i < peaks.length; i += 1) {
      const x = (i / peaks.length) * w;
      const amp = peaks[i] * (h * 0.42);
      ctx.moveTo(x, mid - amp);
      ctx.lineTo(x, mid + amp);
    }
    ctx.stroke();
    (words || []).forEach((word) => {
      const x0 = (word.startMs / Math.max(1, durationMs)) * w;
      const x1 = (word.endMs / Math.max(1, durationMs)) * w;
      ctx.fillStyle = 'rgba(0, 200, 120, 0.12)';
      ctx.fillRect(x0, 0, Math.max(1, x1 - x0), h);
    });
    const playX = (tMs / Math.max(1, durationMs)) * w;
    ctx.strokeStyle = '#0f8';
    ctx.beginPath();
    ctx.moveTo(playX, 0);
    ctx.lineTo(playX, h);
    ctx.stroke();
  }, [peaks, durationMs, tMs, words]);

  return (
    <canvas
      ref={canvasRef}
      className="trinity-sync-lab__wave"
      onClick={(e) => {
        if (!durationMs || !onSeek) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const ratio = (e.clientX - rect.left) / rect.width;
        onSeek(ratio * durationMs);
      }}
    />
  );
}

async function decodePeaks(url, bins = 900) {
  if (!url) return [];
  const cacheKey = `trinity.synclab.wave:${url}:${bins}`;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length === bins) return parsed;
    }
  } catch {
    /* ignore */
  }
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return [];
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(buf.slice(0));
    const ch = audio.getChannelData(0);
    const block = Math.max(1, Math.floor(ch.length / bins));
    const peaks = new Array(bins).fill(0);
    for (let i = 0; i < bins; i += 1) {
      let max = 0;
      const start = i * block;
      for (let j = 0; j < block && start + j < ch.length; j += 1) {
        max = Math.max(max, Math.abs(ch[start + j]));
      }
      peaks[i] = max;
    }
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify(peaks));
    } catch {
      /* quota */
    }
    return peaks;
  } finally {
    await ctx.close().catch(() => {});
  }
}

/**
 * SyncLab TRINITY — accessible depuis Système → Paramètres.
 */
export default function TrinitySyncLab({ onClose }) {
  const audioRef = useRef(null);
  const loopRef = useRef(null);
  const dirtyRef = useRef(false);
  const [catalogId, setCatalogId] = useState('simulation');
  const [audioUrl, setAudioUrl] = useState('');
  const [peaks, setPeaks] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [tMs, setTMs] = useState(0);
  const [durationMs, setDurationMs] = useState(
    FINAL_SIMULATION_SEQUENCE.durationMs || 38920
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [wordIdx, setWordIdx] = useState(0);
  const [steps, setSteps] = useState(() => CATALOG[0].getSteps());
  const [baseline, setBaseline] = useState(() => CATALOG[0].getSteps());
  const [history, setHistory] = useState([]);
  const [syncOffsetMs, setSyncOffsetMs] = useState(0);
  const [status, setStatus] = useState('');
  const [rate, setRate] = useState(1);
  const [loopWord, setLoopWord] = useState(false);
  const [loopPhrase, setLoopPhrase] = useState(false);
  const [dirty, setDirty] = useState(false);

  const catalog = CATALOG.find((c) => c.id === catalogId) || CATALOG[0];
  const hasLocal = Boolean(getSequenceOverride(catalog.sequenceKey));

  useEffect(() => {
    let cancelled = false;
    const base = catalog.getSteps();
    const ov = getSequenceOverride(catalog.sequenceKey);
    let initial = structuredClone(base);
    if (ov?.lines?.length) {
      initial = initial.map((step) => ({
        ...step,
        lines: (step.lines || []).map((line) => {
          if (line.image) {
            const ev = (ov.graphicEvents || []).find(
              (e) =>
                (line.image === 'helicopter' && e.id === 'heli-gif') ||
                (line.image === 'sniper' && e.id === 'sniper-gif')
            );
            return ev ? { ...line, atMs: ev.atMs } : line;
          }
          const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
          const hit = ov.lines.find((l) => norm(l.text) === norm(line.text));
          if (!hit?.words) return line;
          return {
            ...line,
            words: hit.words,
            atMs: hit.atMs,
            endMs: hit.endMs,
          };
        }),
      }));
      if (!cancelled) setStatus('Corrections locales chargées');
    }
    setBaseline(structuredClone(base));
    setSteps(initial);
    setStepIdx(0);
    setWordIdx(0);
    setHistory([]);
    setDirty(false);
    dirtyRef.current = false;
    setPeaks([]);
    (async () => {
      const r = await resolveTrinityAsset(catalog.asset);
      if (cancelled) return;
      setAudioUrl(r.url || '');
      if (r.url) {
        try {
          const p = await decodePeaks(r.url);
          if (!cancelled) setPeaks(p);
        } catch {
          if (!cancelled) setStatus('Forme d’onde indisponible');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [catalogId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, [rate, audioUrl]);

  const lines = steps[stepIdx]?.lines || [];
  const textLines = lines.filter((l) => l.words || l.text);
  const words = useMemo(() => {
    const all = [];
    textLines.forEach((line, li) => {
      const realIndex = lines.indexOf(line);
      resolveLineWords(line).forEach((w, wi) => {
        all.push({ ...w, lineIndex: realIndex, wordIndex: wi });
      });
    });
    return all;
  }, [lines, textLines]);

  const currentWord = words[wordIdx] || null;
  const graphicLines = lines.filter((l) => l.image);

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
    setDirty(true);
  }, []);

  const pushHistory = useCallback(() => {
    setHistory((h) => [...h.slice(-40), structuredClone(steps)]);
    markDirty();
  }, [steps, markDirty]);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      setSteps(prev);
      markDirty();
      return h.slice(0, -1);
    });
  }, [markDirty]);

  const nudgeWord = useCallback(
    (edge, delta) => {
      if (!currentWord) return;
      pushHistory();
      setSteps((prev) => {
        const next = structuredClone(prev);
        const line = next[stepIdx].lines[currentWord.lineIndex];
        if (!line.words) return prev;
        const w = line.words[currentWord.wordIndex];
        if (edge === 'start') w.startMs = Math.max(0, w.startMs + delta);
        else if (edge === 'end') w.endMs = Math.max(w.startMs + 30, w.endMs + delta);
        else if (edge === 'both') {
          w.startMs = Math.max(0, w.startMs + delta);
          w.endMs = Math.max(w.startMs + 30, w.endMs + delta);
        }
        line.atMs = line.words[0]?.startMs;
        line.endMs = line.words[line.words.length - 1]?.endMs;
        return next;
      });
    },
    [currentWord, pushHistory, stepIdx]
  );

  const nudgePhrase = useCallback(
    (delta, mode = 'shift') => {
      const line = steps[stepIdx]?.lines?.[currentWord?.lineIndex ?? 0];
      if (!line?.words?.length) return;
      pushHistory();
      setSteps((prev) => {
        const next = structuredClone(prev);
        const L = next[stepIdx].lines[currentWord.lineIndex];
        if (mode === 'shift') {
          L.words.forEach((w) => {
            w.startMs = Math.max(0, w.startMs + delta);
            w.endMs = Math.max(w.startMs + 30, w.endMs + delta);
          });
        } else if (mode === 'stretch-end') {
          const t0 = L.words[0].startMs;
          const t1 = Math.max(t0 + 80, L.words[L.words.length - 1].endMs + delta);
          const oldSpan = Math.max(1, L.words[L.words.length - 1].endMs - t0);
          L.words.forEach((w) => {
            const rs = (w.startMs - t0) / oldSpan;
            const re = (w.endMs - t0) / oldSpan;
            w.startMs = Math.round(t0 + rs * (t1 - t0));
            w.endMs = Math.round(t0 + re * (t1 - t0));
          });
        }
        L.atMs = L.words[0].startMs;
        L.endMs = L.words[L.words.length - 1].endMs;
        return next;
      });
    },
    [currentWord, pushHistory, stepIdx, steps]
  );

  const nudgeGraphic = useCallback(
    (delta) => {
      if (!graphicLines.length) return;
      pushHistory();
      setSteps((prev) => {
        const next = structuredClone(prev);
        next[stepIdx].lines.forEach((l) => {
          if (l.image && l.atMs != null) l.atMs = Math.max(0, l.atMs + delta);
        });
        return next;
      });
    },
    [graphicLines.length, pushHistory, stepIdx]
  );

  const getMediaTime = useCallback(() => audioRef.current?.currentTime ?? tMs / 1000, [tMs]);
  const isMediaPaused = useCallback(() => !playing, [playing]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return undefined;
    const onTime = () => setTMs(a.currentTime * 1000);
    const onMeta = () => setDurationMs(a.duration * 1000);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onMeta);
    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onMeta);
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
    };
  }, [audioUrl]);

  const seek = (ms) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = Math.max(0, ms / 1000);
    setTMs(ms);
  };

  const markAtPlayhead = (edge) => {
    if (!currentWord) return;
    const ms = Math.round(tMs);
    pushHistory();
    setSteps((prev) => {
      const next = structuredClone(prev);
      const line = next[stepIdx].lines[currentWord.lineIndex];
      const w = line.words[currentWord.wordIndex];
      if (edge === 'start') {
        w.startMs = ms;
        if (w.endMs < ms + 30) w.endMs = ms + 30;
      } else {
        w.endMs = Math.max(w.startMs + 30, ms);
      }
      return next;
    });
    setStatus(`Repère ${edge} posé à ${ms} ms (à affiner — latence humaine)`);
  };

  const replayWord = () => {
    if (!currentWord || !audioRef.current) return;
    if (loopRef.current) clearInterval(loopRef.current);
    seek(currentWord.startMs);
    audioRef.current.play();
    const stopAt = currentWord.endMs + 80;
    loopRef.current = setInterval(() => {
      if (!audioRef.current) return;
      if (audioRef.current.currentTime * 1000 >= stopAt) {
        if (loopWord) {
          seek(currentWord.startMs);
          audioRef.current.play();
        } else {
          audioRef.current.pause();
          clearInterval(loopRef.current);
          loopRef.current = null;
        }
      }
    }, 30);
  };

  const replayPhrase = () => {
    const line = steps[stepIdx]?.lines?.[currentWord?.lineIndex ?? 0];
    if (!line?.words?.length || !audioRef.current) return;
    if (loopRef.current) clearInterval(loopRef.current);
    const start = line.words[0].startMs;
    const end = line.words[line.words.length - 1].endMs + 80;
    seek(start);
    audioRef.current.play();
    loopRef.current = setInterval(() => {
      if (!audioRef.current) return;
      if (audioRef.current.currentTime * 1000 >= end) {
        if (loopPhrase) {
          seek(start);
          audioRef.current.play();
        } else {
          audioRef.current.pause();
          clearInterval(loopRef.current);
          loopRef.current = null;
        }
      }
    }, 30);
  };

  const buildExportPayload = () => {
    const allLines = [];
    const graphicEvents = [];
    steps.forEach((s) => {
      (s.lines || []).forEach((line) => {
        if (line.image) {
          graphicEvents.push({
            id:
              line.image === 'helicopter'
                ? 'heli-gif'
                : line.image === 'sniper'
                  ? 'sniper-gif'
                  : line.image,
            atMs: line.atMs ?? 0,
            ref: line.image,
          });
          return;
        }
        if (!line.words && !line.text) return;
        allLines.push({
          text: line.text,
          atMs: line.atMs,
          endMs: line.endMs,
          words: (line.words || []).map((w) => ({
            t: w.t,
            startMs: w.startMs,
            endMs: w.endMs,
          })),
        });
      });
    });
    return {
      version: 1,
      id: catalog.sequenceKey,
      audio: catalog.asset,
      durationMs: Math.round(durationMs),
      method: 'TrinitySyncLab manual',
      lines: allLines,
      graphicEvents,
      steps,
      updatedAt: new Date().toISOString(),
    };
  };

  const applyLocal = () => {
    const payload = buildExportPayload();
    saveSequenceOverride(catalog.sequenceKey, payload);
    dirtyRef.current = false;
    setDirty(false);
    setStatus('Corrections enregistrées localement — actives au prochain rejeu');
  };

  const restoreOrigin = () => {
    pushHistory();
    clearSequenceOverride(catalog.sequenceKey);
    setSteps(structuredClone(baseline));
    dirtyRef.current = false;
    setDirty(false);
    setStatus('Timeline d’origine restaurée (corrections locales effacées)');
  };

  const exportJson = () => {
    const payload = buildExportPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${catalog.sequenceKey}-synclab.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus('JSON exporté');
  };

  const exportAllCorrections = () => {
    const doc = readTimelineOverridesDoc();
    const blob = new Blob([JSON.stringify(doc, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trinity-timeline-overrides.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Toutes les corrections exportées');
  };

  const exportSyncBundle = () => {
    const payload = {
      version: 1,
      kind: 'trinity-sync-bundle',
      exportedAt: new Date().toISOString(),
      activeSequence: catalog.sequenceKey,
      localOverrides: readTimelineOverridesDoc(),
      currentEdit: buildExportPayload(),
      anomalies: anomalies.map((a) => a.label),
      catalog: CATALOG.map((c) => ({
        id: c.id,
        sequenceKey: c.sequenceKey,
        label: c.label,
        quality: typeof c.quality === 'function' ? c.quality() : c.quality,
        method: typeof c.method === 'function' ? c.method() : '',
        hasLocalOverride: Boolean(getSequenceOverride(c.sequenceKey)),
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'trinity-sync-bundle.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Bundle sync exporté');
  };

  const importJson = async (file) => {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const check = validateOverridePayload(data);
      if (!check.ok) throw new Error(check.errors.join('; '));
      if (data.sequences) {
        writeTimelineOverridesDoc({ version: 1, sequences: data.sequences });
        setStatus('Corrections importées (toutes séquences)');
        setCatalogId((id) => id);
        return;
      }
      if (Array.isArray(data.steps)) {
        pushHistory();
        setSteps(data.steps);
        setStatus('Timeline importée (non encore appliquée)');
        return;
      }
      if (Array.isArray(data.lines)) {
        saveSequenceOverride(data.id || catalog.sequenceKey, data);
        setStatus('Corrections séquence importées — rechargez la séquence');
      }
    } catch (e) {
      setStatus(`Import échoué : ${e.message}`);
    }
  };

  const requestClose = () => {
    if (dirtyRef.current) {
      const ok = window.confirm(
        'Modifications non enregistrées. Quitter quand même ? (Utilisez « Appliquer » pour persister.)'
      );
      if (!ok) return;
    }
    onClose?.();
  };

  const snap = previewTextAt(
    lines.filter((l) => !l.image || l.atMs != null),
    tMs,
    syncOffsetMs
  );

  const [anomalyCursor, setAnomalyCursor] = useState(0);

  const anomalies = useMemo(() => {
    const list = [];
    words.forEach((w, wi) => {
      const dur = w.endMs - w.startMs;
      const chars = Math.max(1, String(w.t || '').trim().length || 1);
      const mpc = dur / chars;
      const base = { wordIndex: wi, startMs: w.startMs, label: '' };
      if (mpc < 12) {
        list.push({
          ...base,
          label: `Trop rapide: ${JSON.stringify(w.t)} (${Math.round(mpc)} ms/car)`,
        });
      }
      if (mpc > 450) {
        list.push({
          ...base,
          label: `Trop lent: ${JSON.stringify(w.t)} (${Math.round(mpc)} ms/car)`,
        });
      }
      if (w.endMs < w.startMs) {
        list.push({ ...base, label: `Invalide: ${JSON.stringify(w.t)}` });
      }
      if (String(w.method || '').includes('estimated') || String(w.method || '').includes('uncertain')) {
        list.push({ ...base, label: `Estimé/incertain: ${JSON.stringify(w.t)}` });
      }
      if (String(w.method || '').includes('unspoken')) {
        // Cadence narrative — ne pas signaler comme anomalie lexicale
      }
    });
    return list.filter((a) => !String(words[a.wordIndex]?.method || '').includes('unspoken'));
  }, [words]);

  const jumpNextAnomaly = () => {
    if (!anomalies.length) return;
    const next = anomalyCursor % anomalies.length;
    const a = anomalies[next];
    setAnomalyCursor(next + 1);
    setWordIdx(a.wordIndex);
    seek(a.startMs);
  };

  const ui = (
    <div className="trinity-sync-lab" role="dialog" aria-label="Éditeur de synchronisation TRINITY">
      <header className="trinity-sync-lab__head">
        <strong>TRINITY SyncLab</strong>
        <span>
          {Math.round(tMs)} ms / {Math.round(durationMs)} ms
        </span>
        <span className="trinity-sync-lab__quality">
          {typeof catalog.quality === 'function' ? catalog.quality() : catalog.quality}
          {hasLocal ? ' · corrections locales' : ''}
          {dirty ? ' · non enregistré' : ''}
        </span>
        <button type="button" onClick={requestClose}>
          Retour aux paramètres
        </button>
      </header>

      <audio ref={audioRef} src={audioUrl} preload="auto" />

      <div className="trinity-sync-lab__controls">
        <label>
          Séquence
          <select value={catalogId} onChange={(e) => setCatalogId(e.target.value)}>
            {CATALOG.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => (playing ? audioRef.current?.pause() : audioRef.current?.play())}
        >
          {playing ? 'Pause' : 'Lecture'}
        </button>
        <button
          type="button"
          onClick={() => {
            seek(0);
            audioRef.current?.pause();
          }}
        >
          Stop
        </button>
        <label>
          Vitesse
          <select value={rate} onChange={(e) => setRate(Number(e.target.value))}>
            <option value={0.5}>0.5×</option>
            <option value={0.75}>0.75×</option>
            <option value={1}>1×</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={loopWord}
            onChange={(e) => setLoopWord(e.target.checked)}
          />{' '}
          Boucle mot
        </label>
        <label>
          <input
            type="checkbox"
            checked={loopPhrase}
            onChange={(e) => setLoopPhrase(e.target.checked)}
          />{' '}
          Boucle phrase
        </label>
        <button type="button" onClick={() => seek(Math.max(0, tMs - 500))}>
          −500 ms
        </button>
        <button type="button" onClick={() => seek(tMs + 500)}>
          +500 ms
        </button>
        <label>
          Offset global
          <input
            type="number"
            value={syncOffsetMs}
            onChange={(e) => setSyncOffsetMs(Number(e.target.value) || 0)}
            step={10}
          />
        </label>
        <button type="button" onClick={undo} disabled={!history.length}>
          Annuler
        </button>
        <button type="button" onClick={applyLocal}>
          Appliquer
        </button>
        <button type="button" onClick={restoreOrigin}>
          Restaurer l’origine
        </button>
        <button type="button" onClick={exportJson}>
          Exporter séquence
        </button>
        <button type="button" onClick={exportAllCorrections}>
          Exporter toutes corrections
        </button>
        <button type="button" onClick={exportSyncBundle}>
          Exporter bundle sync
        </button>
        <button type="button" onClick={jumpNextAnomaly} disabled={!anomalies.length}>
          Anomalie suivante ({anomalies.length})
        </button>
        <label className="trinity-sync-lab__import">
          Importer
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])}
          />
        </label>
      </div>

      <WaveformCanvas
        peaks={peaks}
        durationMs={durationMs}
        tMs={tMs}
        words={words}
        onSeek={seek}
      />

      <input
        type="range"
        min={0}
        max={Math.max(1, durationMs)}
        value={Math.min(tMs, durationMs)}
        onChange={(e) => seek(Number(e.target.value))}
        className="trinity-sync-lab__scrub"
      />

      <div className="trinity-sync-lab__meta">
        <span>Audio: {catalog.asset}</span>
        <span>Repères: {words.length}</span>
        <span>Méthode: {typeof catalog.method === 'function' ? catalog.method() : ''}</span>
      </div>

      <div className="trinity-sync-lab__body">
        <div className="trinity-sync-lab__sidebar">
          <p>Réplique / étape</p>
          <select
            value={stepIdx}
            onChange={(e) => {
              setStepIdx(Number(e.target.value));
              setWordIdx(0);
            }}
          >
            {steps.map((s, i) => (
              <option key={s.id} value={i}>
                {s.id} ({s.speaker}) @ {s.startMs} ms
              </option>
            ))}
          </select>
          <p>Mot</p>
          <select value={wordIdx} onChange={(e) => setWordIdx(Number(e.target.value))}>
            {words.map((w, i) => (
              <option key={`${w.startMs}-${i}`} value={i}>
                [{w.startMs}–{w.endMs}] {JSON.stringify(w.t)}
              </option>
            ))}
          </select>
          {steps[stepIdx]?.lines?.some((l) => l.kind === 'unspoken') && (
            <p className="trinity-sync-lab__status">
              Ligne unspoken : cadence artistique (pas d’ASR). Ajuster atMs / charsPerSecond
              via décalage de phrase ou export JSON.
            </p>
          )}
          {currentWord && (
            <div className="trinity-sync-lab__nudge">
              <p>
                {currentWord.method?.includes('unspoken') ? '[unspoken] ' : ''}
                « {currentWord.t.trim()} » {currentWord.startMs} → {currentWord.endMs} (
                {currentWord.endMs - currentWord.startMs} ms)
              </p>
              <div className="trinity-sync-lab__nudge-row">
                <button type="button" onClick={() => markAtPlayhead('start')}>
                  Début = tête
                </button>
                <button type="button" onClick={() => markAtPlayhead('end')}>
                  Fin = tête
                </button>
              </div>
              {NUDGE.map((n) => (
                <div key={n} className="trinity-sync-lab__nudge-row">
                  <button type="button" onClick={() => nudgeWord('start', -n)}>
                    début −{n}
                  </button>
                  <button type="button" onClick={() => nudgeWord('start', n)}>
                    début +{n}
                  </button>
                  <button type="button" onClick={() => nudgeWord('end', -n)}>
                    fin −{n}
                  </button>
                  <button type="button" onClick={() => nudgeWord('end', n)}>
                    fin +{n}
                  </button>
                  <button type="button" onClick={() => nudgeWord('both', -n)}>
                    mot −{n}
                  </button>
                  <button type="button" onClick={() => nudgeWord('both', n)}>
                    mot +{n}
                  </button>
                </div>
              ))}
              <p>Phrase entière</p>
              <div className="trinity-sync-lab__nudge-row">
                <button type="button" onClick={() => nudgePhrase(-50, 'shift')}>
                  phrase −50
                </button>
                <button type="button" onClick={() => nudgePhrase(50, 'shift')}>
                  phrase +50
                </button>
                <button type="button" onClick={() => nudgePhrase(-100, 'shift')}>
                  phrase −100
                </button>
                <button type="button" onClick={() => nudgePhrase(100, 'shift')}>
                  phrase +100
                </button>
              </div>
              {graphicLines.length > 0 && (
                <>
                  <p>Événements graphiques (GIF)</p>
                  <div className="trinity-sync-lab__nudge-row">
                    <button type="button" onClick={() => nudgeGraphic(-50)}>
                      GIF −50
                    </button>
                    <button type="button" onClick={() => nudgeGraphic(50)}>
                      GIF +50
                    </button>
                    <button type="button" onClick={() => nudgeGraphic(-100)}>
                      GIF −100
                    </button>
                    <button type="button" onClick={() => nudgeGraphic(100)}>
                      GIF +100
                    </button>
                  </div>
                  {graphicLines.map((g) => (
                    <p key={g.image} className="trinity-sync-lab__status">
                      {g.image} @ {g.atMs} ms
                    </p>
                  ))}
                </>
              )}
              <button type="button" onClick={replayWord}>
                Rejouer le mot
              </button>
              <button type="button" onClick={replayPhrase}>
                Rejouer la phrase
              </button>
              <button type="button" onClick={() => seek(currentWord.startMs)}>
                Aller au début
              </button>
            </div>
          )}
          {anomalies.length > 0 && (
            <div className="trinity-sync-lab__anom">
              <p>Anomalies ({anomalies.length})</p>
              {anomalies.slice(0, 12).map((a) => (
                <button
                  key={`${a.wordIndex}-${a.label}`}
                  type="button"
                  className="trinity-sync-lab__anom-btn"
                  onClick={() => {
                    setWordIdx(a.wordIndex);
                    seek(a.startMs);
                  }}
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}
          {Array.isArray(steps[stepIdx]?.events) && steps[stepIdx].events.length > 0 && (
            <div className="trinity-sync-lab__anom">
              <p>Événements (scène / SFX / UI)</p>
              {steps[stepIdx].events.map((ev) => (
                <button
                  key={ev.id || `${ev.kind}-${ev.atMs}`}
                  type="button"
                  className="trinity-sync-lab__anom-btn"
                  onClick={() => seek(ev.atMs || 0)}
                  title={ev.kind || 'event'}
                >
                  [{ev.atMs ?? '?'}
                  {ev.endMs != null ? `–${ev.endMs}` : ''} ms] {ev.label || ev.id}
                </button>
              ))}
            </div>
          )}
          {status && <p className="trinity-sync-lab__status">{status}</p>}
        </div>

        <div className="trinity-sync-lab__preview trinity-immersive">
          <p className="trinity-sync-lab__preview-label">
            Rendu Typewriter réel (horloge audio)
            {catalogId === 'manuel' && tMs >= (FINAL_DIALOGUE_SEQUENCE.matrixAtMs || 39660)
              ? ' · Matrix ON'
              : ''}
            {catalogId === 'manuel' && tMs >= (FINAL_DIALOGUE_SEQUENCE.buttonAtMs || 51800)
              ? ' · Bouton ON'
              : ''}
          </p>
          {catalogId === 'manuel' && tMs >= (FINAL_DIALOGUE_SEQUENCE.matrixAtMs || 39660) && (
            <div
              className="trinity-matrix-fallback"
              style={{ opacity: FINAL_DIALOGUE_SEQUENCE.matrixOpacity, pointerEvents: 'none' }}
              aria-hidden
            />
          )}
          <Typewriter
            key={`${catalogId}-${stepIdx}-${words.map((w) => `${w.startMs}-${w.endMs}`).join(',')}`}
            className="Typist"
            lines={lines}
            getMediaTime={getMediaTime}
            isMediaPaused={isMediaPaused}
            syncOffsetMs={syncOffsetMs}
          />
          {catalogId === 'manuel' && tMs >= (FINAL_DIALOGUE_SEQUENCE.buttonAtMs || 51800) && (
            <p className="trinity-sync-lab__status">
              {FINAL_DIALOGUE_SEQUENCE.consultLabel}
            </p>
          )}
          <pre className="trinity-sync-lab__snap">{JSON.stringify(snap.texts, null, 2)}</pre>
        </div>
      </div>
    </div>
  );

  return createPortal(ui, document.body);
}
