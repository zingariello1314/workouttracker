/**
 * Playback Clock A2C-runtime — instance unique partagée (lecteur + paroles).
 *
 * Cause racine A2C-01/02/03 (vidéo 2026-12-12 000440) :
 *   |err| > HARD_MS traitait un GSMTC en retard (~3 s) comme un seek arrière,
 *   puis catch_up produisait des bonds de 4–5 s. Motif observé : 3:02→3:00→3:05.
 *
 * Règles :
 * - Native derrière estimate pendant lecture continue → HOLD (jamais de snap-back).
 * - Native devant modérément → catch_up borné.
 * - Native devant fortement → seek avant (discontinuité forward).
 * - Seek arrière uniquement si : intent Momentum, OU native a elle-même sauté en arrière
 *   vs dernière native (pas vs estimate), OU session/track change.
 */

export const PLAYBACK_CLOCK_REVISION = 'a2c-runtime-clock-v3';

/** @typedef {'none'|'anchor'|'seek_fwd'|'seek_back'|'seek_intent'|'track_change'|'session_change'|'pause'|'resume'|'stale'|'hold'|'catch_up'|'dup'} ClockEvent */

export function trackGeneration(selected) {
  if (!selected) return 'none';
  return [
    selected.sourceAppId || '',
    selected.title || '',
    selected.artist || '',
    selected.album || '',
    selected.durationMs ?? '',
    selected.thumbnailHash || ''
  ].join('|');
}

export function createPlaybackClock({ maxTrace = 240 } = {}) {
  const state = {
    gen: 'none',
    sessionId: null,
    positionMs: null,
    durationMs: null,
    rate: 1,
    playing: false,
    reliable: false,
    anchorPos: null,
    anchorMono: null,
    nativePositionMs: null,
    snapshotAgeMs: null,
    lastEvent: /** @type {ClockEvent} */ ('none'),
    lastReason: '',
    lastHardResyncAt: null,
    lastNativePos: null,
    consecutiveSameNative: 0,
    pendingSeekIntent: null, // { targetMs, mono, untilMono }
    revision: PLAYBACK_CLOCK_REVISION,
    instanceId: `clk_${Math.random().toString(36).slice(2, 9)}`
  };

  const FORWARD_HARD_MS = 2800;
  /**
   * Seek arrière : uniquement un saut natif large.
   * Un lag GSMTC de 2–5 s fait souvent baisser la native vs prevNative sans seek réel
   * (vidéo Fournaise/DEADLINE). Ne jamais utiliser |estimate−native| pour un seek arrière.
   */
  const NATIVE_BACK_JUMP_MS = 8000;
  /** Redémarrage même morceau : native ≈ 0 alors que prevNative était nettement plus loin. */
  const RESTART_NEAR_ZERO_MS = 2000;
  const RESTART_MIN_PREV_MS = 4000;
  const RESTART_MIN_DROP_MS = 2500;
  const CATCH_UP_MS = 150;
  const CATCH_UP_BLEND = 0.28;
  const CATCH_UP_MAX_STEP_MS = 900; // avoid 4–5 s visual jumps
  const DUP_EPS_MS = 40;
  const MAX_AGE_CORRECT_MS = 4000;

  const trace = [];

  function pushTrace(row) {
    trace.push(row);
    if (trace.length > maxTrace) trace.shift();
  }

  function clampPos(pos) {
    if (pos == null) return null;
    if (state.durationMs != null) return Math.min(state.durationMs, Math.max(0, pos));
    return Math.max(0, pos);
  }

  function estimate(nowMono = performance.now()) {
    if (!state.reliable || state.anchorPos == null || state.anchorMono == null) {
      return snapshot(nowMono, false);
    }
    let pos = state.anchorPos;
    if (state.playing) {
      pos = state.anchorPos + (nowMono - state.anchorMono) * state.rate;
    }
    pos = clampPos(pos);
    state.positionMs = pos;
    return snapshot(nowMono, true);
  }

  function snapshot(nowMono, reliable) {
    return {
      positionMs: reliable ? state.positionMs : state.nativePositionMs,
      durationMs: state.durationMs,
      reliable,
      playing: state.playing,
      gen: state.gen,
      nativePositionMs: state.nativePositionMs,
      snapshotAgeMs: state.snapshotAgeMs,
      lastEvent: state.lastEvent,
      lastReason: state.lastReason,
      anchorPos: state.anchorPos,
      anchorMono: state.anchorMono,
      revision: state.revision,
      instanceId: state.instanceId,
      mono: nowMono
    };
  }

  function setAnchor(pos, mono, event, reason) {
    state.anchorPos = clampPos(pos);
    state.anchorMono = mono;
    state.lastEvent = event;
    state.lastReason = reason || event;
  }

  /**
   * Projette la position native au moment de réception si timelineLastUpdated est connu.
   * Évite un décalage systématique (âge snapshot) sans double extrapolation ultérieure.
   */
  function ageCorrectedNative(nativePos, playing, rate) {
    const age = state.snapshotAgeMs;
    if (age == null || !Number.isFinite(age) || age <= 0 || !playing) return nativePos;
    const use = Math.min(MAX_AGE_CORRECT_MS, age);
    return clampPos(nativePos + use * rate);
  }

  /**
   * Annonce un seek initié par Momentum (corrélation avec le prochain ingest).
   */
  function noteSeekIntent(targetMs, { ttlMs = 2500, nowMono = performance.now() } = {}) {
    const mono = nowMono;
    state.pendingSeekIntent = {
      targetMs: Number(targetMs),
      mono,
      untilMono: mono + ttlMs
    };
  }

  function consumeSeekIntent(nowMono, nativePos) {
    const intent = state.pendingSeekIntent;
    if (!intent) return false;
    if (nowMono > intent.untilMono) {
      state.pendingSeekIntent = null;
      return false;
    }
    if (nativePos == null) return false;
    // Native near target OR any large move after intent
    if (Math.abs(nativePos - intent.targetMs) < 3500) {
      state.pendingSeekIntent = null;
      return true;
    }
    return false;
  }

  /**
   * @param {object|null} selected
   * @param {{ receivedMono?: number, wallReceivedAt?: string|number, measuredAt?: string|number, seekIntent?: boolean }} meta
   */
  function ingest(selected, meta = {}) {
    const nowMono = meta.receivedMono ?? performance.now();
    const gen = trackGeneration(selected);
    const nativePos = selected?.positionMs ?? null;
    const durationMs = selected?.durationMs ?? null;
    const reliable = Boolean(
      selected?.timelineReliable && nativePos != null && durationMs != null && durationMs > 0
    );
    const playing = selected?.state === 'playing';
    const rate =
      typeof selected?.playbackRate === 'number' && selected.playbackRate > 0
        ? selected.playbackRate
        : 1;
    const sessionId = selected?.sourceAppId || null;

    // Âge : préférer timelineLastUpdated (mesure) à l'heure de réception
    let measureAge = null;
    const measuredAt = meta.measuredAt ?? selected?.timelineLastUpdated ?? null;
    if (measuredAt != null) {
      const wall =
        typeof measuredAt === 'number' ? measuredAt : Date.parse(measuredAt);
      if (Number.isFinite(wall)) measureAge = Math.max(0, Date.now() - wall);
    }
    let recvAge = null;
    if (meta.wallReceivedAt != null) {
      const wall =
        typeof meta.wallReceivedAt === 'number'
          ? meta.wallReceivedAt
          : Date.parse(meta.wallReceivedAt);
      if (Number.isFinite(wall)) recvAge = Math.max(0, Date.now() - wall);
    }
    state.snapshotAgeMs = measureAge ?? recvAge;
    state.nativePositionMs = nativePos;
    state.durationMs = durationMs;
    state.rate = rate;

    const prevNative = state.lastNativePos;
    if (prevNative != null && nativePos != null && Math.abs(nativePos - prevNative) < DUP_EPS_MS) {
      state.consecutiveSameNative += 1;
    } else {
      state.consecutiveSameNative = 0;
    }

    const estBefore =
      state.reliable && state.anchorPos != null ? estimate(nowMono).positionMs : nativePos;

    const record = (event, reason, corrected) => {
      pushTrace({
        mono: nowMono,
        native: nativePos,
        estimatedBefore: estBefore,
        estimatedAfter: corrected,
        ageMs: state.snapshotAgeMs,
        event,
        reason,
        playing,
        gen,
        sessionId,
        revision: state.revision,
        instanceId: state.instanceId
      });
    };

    if (!selected || !reliable) {
      state.gen = gen;
      state.sessionId = sessionId;
      state.reliable = false;
      state.playing = playing;
      state.anchorPos = null;
      state.anchorMono = null;
      state.positionMs = nativePos;
      state.lastEvent = 'stale';
      state.lastReason = 'unreliable_or_missing';
      state.lastNativePos = nativePos;
      record('stale', state.lastReason, nativePos);
      return estimate(nowMono);
    }

    const sessionChanged =
      state.sessionId != null && sessionId != null && sessionId !== state.sessionId;
    const genChanged = gen !== state.gen && state.gen !== 'none';

    if (sessionChanged || genChanged) {
      state.gen = gen;
      state.sessionId = sessionId;
      state.playing = playing;
      state.reliable = true;
      const ev = sessionChanged ? 'session_change' : 'track_change';
      setAnchor(ageCorrectedNative(nativePos, playing, rate), nowMono, ev, ev);
      state.lastHardResyncAt = nowMono;
      state.lastNativePos = nativePos;
      state.pendingSeekIntent = null;
      const out = estimate(nowMono);
      record(ev, ev, out.positionMs);
      return out;
    }
    state.gen = gen;
    state.sessionId = sessionId;

    if (!state.reliable || state.anchorPos == null || state.anchorMono == null) {
      state.playing = playing;
      state.reliable = true;
      setAnchor(ageCorrectedNative(nativePos, playing, rate), nowMono, 'anchor', 'first_anchor');
      state.lastNativePos = nativePos;
      const out = estimate(nowMono);
      record('anchor', 'first_anchor', out.positionMs);
      return out;
    }

    if (!state.playing && playing) {
      state.playing = true;
      state.reliable = true;
      setAnchor(ageCorrectedNative(nativePos, playing, rate), nowMono, 'resume', 'resume_native');
      state.lastNativePos = nativePos;
      const out = estimate(nowMono);
      record('resume', 'resume_native', out.positionMs);
      return out;
    }

    if (state.playing && !playing) {
      const est = estimate(nowMono);
      state.playing = false;
      setAnchor(est.positionMs, nowMono, 'pause', 'freeze_estimate');
      state.lastNativePos = nativePos;
      const out = estimate(nowMono);
      record('pause', 'freeze_estimate', out.positionMs);
      return out;
    }

    state.playing = playing;
    state.reliable = true;

    // Pause : suivre native avec seuil raisonnable
    if (!playing) {
      const delta = Math.abs(nativePos - (state.anchorPos ?? nativePos));
      if (delta > 80) {
        setAnchor(nativePos, nowMono, 'hold', 'paused_follow_native');
      } else {
        state.lastEvent = 'hold';
        state.lastReason = 'paused_stable';
      }
      state.lastNativePos = nativePos;
      const out = estimate(nowMono);
      record(state.lastEvent, state.lastReason, out.positionMs);
      return out;
    }

    // —— playing continuous ——
    const estPos = estBefore ?? nativePos;
    const err = nativePos - estPos; // + native ahead
    const intentHit = meta.seekIntent || consumeSeekIntent(nowMono, nativePos);
    const nativeBackJump =
      prevNative != null && nativePos < prevNative - NATIVE_BACK_JUMP_MS;

    // Intent Momentum → reposition immédiat
    if (intentHit) {
      setAnchor(nativePos, nowMono, 'seek_intent', 'momentum_seek_intent');
      state.lastHardResyncAt = nowMono;
      state.lastNativePos = nativePos;
      const out = estimate(nowMono);
      record('seek_intent', 'momentum_seek_intent', out.positionMs);
      return out;
    }

    // Redémarrage même piste (souvent < 8 s de chute mais native ≈ 0).
    const nearZeroRestart =
      prevNative != null &&
      nativePos <= RESTART_NEAR_ZERO_MS &&
      prevNative >= RESTART_MIN_PREV_MS &&
      prevNative - nativePos >= RESTART_MIN_DROP_MS;

    // Seek arrière : saut natif large UNIQUEMENT (pas le retard estimate−native).
    // Les lags 2–5 s (Fournaise/DEADLINE) baissent aussi prevNative→native : exclus ici.
    if (nativeBackJump || nearZeroRestart) {
      const reason = nearZeroRestart && !nativeBackJump
        ? `same_track_restart_${Math.round(prevNative)}→${Math.round(nativePos)}`
        : `native_backward_jump_${Math.round(prevNative - nativePos)}ms`;
      setAnchor(ageCorrectedNative(nativePos, playing, rate), nowMono, 'seek_back', reason);
      state.lastHardResyncAt = nowMono;
      state.lastNativePos = nativePos;
      const out = estimate(nowMono);
      record('seek_back', state.lastReason, out.positionMs);
      return out;
    }

    // Seek avant : UNIQUEMENT si native est devant l'estimate.
    // Un rattrapage GSMTC (native qui saute de +4s mais reste derrière estimate)
    // ne doit PAS réancrer sur native (sinon retour arrière affiché).
    if (err > FORWARD_HARD_MS) {
      setAnchor(nativePos, nowMono, 'seek_fwd', 'native_ahead_hard');
      state.lastHardResyncAt = nowMono;
      state.lastNativePos = nativePos;
      const out = estimate(nowMono);
      record('seek_fwd', state.lastReason, out.positionMs);
      return out;
    }

    // Native ahead moderately → catch-up borné
    if (err > CATCH_UP_MS) {
      const step = Math.min(err * CATCH_UP_BLEND, CATCH_UP_MAX_STEP_MS);
      const blended = estPos + step;
      setAnchor(blended, nowMono, 'catch_up', `ahead_${Math.round(err)}ms_step_${Math.round(step)}`);
      state.lastNativePos = nativePos;
      const out = estimate(nowMono);
      record('catch_up', state.lastReason, out.positionMs);
      return out;
    }

    // Native behind OR nearly equal → HOLD (même si |err| > 2800)
    // C'est le cas GSMTC retardé qui produisait les faux seeks.
    if (state.consecutiveSameNative > 0 && err >= -DUP_EPS_MS && err <= CATCH_UP_MS) {
      state.lastEvent = 'dup';
      state.lastReason = 'duplicate_native';
    } else {
      state.lastEvent = 'hold';
      state.lastReason =
        err < -50
          ? `native_lag_${Math.round(-err)}ms_hold`
          : 'native_aligned_hold';
    }
    state.lastNativePos = nativePos;
    const out = estimate(nowMono);
    record(state.lastEvent, state.lastReason, out.positionMs);
    return out;
  }

  function getState() {
    return { ...state, ...estimate() };
  }

  function getTrace() {
    return trace.slice();
  }

  function clearTrace() {
    trace.length = 0;
  }

  function exportTraceSummary() {
    const rows = trace.slice();
    let unjustifiedBack = 0;
    let maxBack = 0;
    let catchUps = 0;
    let falseSeeks = 0;
    let corrections = 0;
    for (let i = 1; i < rows.length; i += 1) {
      const a = rows[i - 1];
      const b = rows[i];
      if (a.estimatedAfter == null || b.estimatedAfter == null) continue;
      const d = b.estimatedAfter - a.estimatedAfter;
      const dt = Math.max(1, b.mono - a.mono);
      // During continuous play, estimate should not jump back > 200ms without seek_* event
      if (
        a.playing &&
        b.playing &&
        d < -200 &&
        !String(b.event).startsWith('seek') &&
        b.event !== 'track_change' &&
        b.event !== 'session_change' &&
        b.event !== 'pause'
      ) {
        unjustifiedBack += 1;
        maxBack = Math.max(maxBack, -d);
      }
      if (b.event === 'catch_up') catchUps += 1;
      if (b.event === 'seek_back' && String(b.reason).includes('lag')) falseSeeks += 1;
      // Legacy false pattern: seek while reason was abs hard with lag — count seek_back only from native jump
      if (['catch_up', 'seek_fwd', 'seek_back', 'seek_intent', 'anchor'].includes(b.event)) {
        corrections += 1;
      }
    }
    return {
      samples: rows.length,
      unjustifiedBacksteps: unjustifiedBack,
      maxUnjustifiedBackMs: maxBack,
      catchUpEvents: catchUps,
      falseSeekSuspects: falseSeeks,
      correctionEvents: corrections,
      revision: PLAYBACK_CLOCK_REVISION
    };
  }

  function reset() {
    Object.assign(state, {
      gen: 'none',
      sessionId: null,
      positionMs: null,
      durationMs: null,
      rate: 1,
      playing: false,
      reliable: false,
      anchorPos: null,
      anchorMono: null,
      nativePositionMs: null,
      snapshotAgeMs: null,
      lastEvent: 'none',
      lastReason: '',
      lastHardResyncAt: null,
      lastNativePos: null,
      consecutiveSameNative: 0,
      pendingSeekIntent: null
    });
    clearTrace();
  }

  return {
    ingest,
    estimate,
    getState,
    reset,
    noteSeekIntent,
    getTrace,
    clearTrace,
    exportTraceSummary,
    trackGeneration,
    revision: PLAYBACK_CLOCK_REVISION,
    instanceId: state.instanceId,
    _state: state
  };
}

export function startClockTicker(clock, onTick, { visible = true } = {}) {
  let raf = 0;
  let stopped = false;
  const loop = () => {
    if (stopped) return;
    const snap = clock.estimate();
    onTick(snap);
    if (visible && snap.playing && snap.reliable) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = 0;
    }
  };
  loop();
  const interval = window.setInterval(() => {
    if (stopped) return;
    const snap = clock.estimate();
    if (!snap.playing) onTick(snap);
    else if (!raf && visible) loop();
  }, 250);

  return () => {
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    window.clearInterval(interval);
  };
}

/** Compat one-shot — préfère l'horloge partagée en production */
export function extrapolatePosition(selected, nowMs = Date.now()) {
  if (!selected) return { positionMs: null, durationMs: null, reliable: false };
  const durationMs = selected.durationMs ?? null;
  const basePos = selected.positionMs;
  if (basePos == null || durationMs == null || !selected.timelineReliable) {
    return { positionMs: basePos ?? null, durationMs, reliable: false };
  }
  if (selected.state !== 'playing') {
    return { positionMs: basePos, durationMs, reliable: true };
  }
  const updatedAt = Date.parse(selected._localReceivedAt || '') || nowMs;
  const elapsed = Math.max(0, nowMs - updatedAt);
  const rate = typeof selected.playbackRate === 'number' && selected.playbackRate > 0 ? selected.playbackRate : 1;
  return {
    positionMs: Math.min(durationMs, basePos + elapsed * rate),
    durationMs,
    reliable: true
  };
}

/**
 * Fixture signature Fournaise / DEADLINE : native lag ~3s puis rattrapage.
 * Sous l'ancien modèle (|err|>2800 → seek), produit des retours arrière.
 */
export function simulateLaggingNativeSequence(clock, {
  startMs = 181000,
  durationMs = 220000,
  steps = 12,
  stepMonoMs = 1000,
  nativeUpdateEvery = 4,
  nativeLagMs = 3000
} = {}) {
  const base = {
    title: 'Fournaise',
    artist: 'SCH',
    album: 'Test',
    sourceAppId: 'Spotify.exe',
    durationMs,
    timelineReliable: true,
    playbackRate: 1,
    state: 'playing'
  };
  let mono = 10_000;
  let lastNative = startMs;
  const displayed = [];
  clock.ingest({ ...base, positionMs: startMs }, { receivedMono: mono });
  for (let i = 0; i < steps; i += 1) {
    mono += stepMonoMs;
    // Estimate advances; native only updates every N steps, and reports lagged value
    if (i % nativeUpdateEvery === 0) {
      const theoretical = startMs + (mono - 10_000);
      lastNative = Math.max(startMs, theoretical - nativeLagMs);
      clock.ingest({ ...base, positionMs: lastNative }, { receivedMono: mono });
    }
    const snap = clock.estimate(mono);
    displayed.push({
      mono,
      displayedMs: snap.positionMs,
      native: lastNative,
      event: snap.lastEvent,
      reason: snap.lastReason
    });
  }
  return displayed;
}
