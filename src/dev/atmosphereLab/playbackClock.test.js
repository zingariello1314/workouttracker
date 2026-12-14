import { describe, expect, it } from 'vitest';
import {
  createPlaybackClock,
  simulateLaggingNativeSequence,
  PLAYBACK_CLOCK_REVISION
} from './playbackClock';

function sel(partial) {
  return {
    title: 'PROMENADE',
    artist: 'Test',
    album: 'A',
    sourceAppId: 'Spotify.exe',
    durationMs: 220000,
    timelineReliable: true,
    playbackRate: 1,
    state: 'playing',
    positionMs: 0,
    ...partial
  };
}

describe('PlaybackClock A2C-runtime', () => {
  it('exposes runtime revision', () => {
    const clock = createPlaybackClock();
    expect(clock.revision).toBe(PLAYBACK_CLOCK_REVISION);
    expect(clock.instanceId).toBeTruthy();
  });

  it('HOLDs when native lags 3s (no false seek back) — A2C-01/03', () => {
    const clock = createPlaybackClock();
    const t0 = 1000;
    clock.ingest(sel({ positionMs: 187000 }), { receivedMono: t0 });
    // Advance estimate ~3s
    let snap = clock.estimate(t0 + 3000);
    expect(snap.positionMs).toBeGreaterThanOrEqual(189900);
    // Lagged native 184000 (aussi 3s sous prevNative) → ancien modèle seek ; doit HOLD
    snap = clock.ingest(sel({ positionMs: 184000 }), { receivedMono: t0 + 3000 });
    expect(snap.lastEvent).toBe('hold');
    expect(['seek_back', 'seek', 'resync_hard']).not.toContain(snap.lastEvent);
    expect(snap.positionMs).toBeGreaterThanOrEqual(189900);
    expect(snap.lastReason).toMatch(/native_lag/);
  });

  it('HOLDs when native lags 5s', () => {
    const clock = createPlaybackClock();
    const t0 = 2000;
    clock.ingest(sel({ positionMs: 100000 }), { receivedMono: t0 });
    clock.estimate(t0 + 5000);
    const snap = clock.ingest(sel({ positionMs: 100000 }), { receivedMono: t0 + 5000 });
    expect(snap.lastEvent).toBe('hold');
    expect(snap.positionMs).toBeGreaterThanOrEqual(104900);
  });

  it('repeated lagged snapshots do not create sawtooth', () => {
    const clock = createPlaybackClock();
    const t0 = 3000;
    clock.ingest(sel({ positionMs: 60000 }), { receivedMono: t0 });
    const positions = [];
    for (let i = 1; i <= 8; i += 1) {
      const mono = t0 + i * 1000;
      clock.ingest(sel({ positionMs: 60000 + Math.floor(i / 4) * 1000 }), { receivedMono: mono });
      positions.push(clock.estimate(mono).positionMs);
    }
    for (let i = 1; i < positions.length; i += 1) {
      expect(positions[i]).toBeGreaterThanOrEqual(positions[i - 1] - 50);
    }
  });

  it('duplicate native snapshots are tagged dup/hold', () => {
    const clock = createPlaybackClock();
    const t0 = 4000;
    clock.ingest(sel({ positionMs: 10000 }), { receivedMono: t0 });
    clock.ingest(sel({ positionMs: 10000 }), { receivedMono: t0 + 200 });
    const snap = clock.ingest(sel({ positionMs: 10000 }), { receivedMono: t0 + 400 });
    expect(['dup', 'hold']).toContain(snap.lastEvent);
  });

  it('true backward seek via large native jump (≥8s) is accepted', () => {
    const clock = createPlaybackClock();
    const t0 = 5000;
    clock.ingest(sel({ positionMs: 90000 }), { receivedMono: t0 });
    clock.estimate(t0 + 500);
    // Native itself jumps back 30s
    const snap = clock.ingest(sel({ positionMs: 60000 }), { receivedMono: t0 + 600 });
    expect(snap.lastEvent).toBe('seek_back');
    expect(snap.positionMs).toBe(60000);
  });

  it('small native drop (3s lag signature) is NOT seek_back', () => {
    const clock = createPlaybackClock();
    const t0 = 5100;
    clock.ingest(sel({ positionMs: 90000 }), { receivedMono: t0 });
    const snap = clock.ingest(sel({ positionMs: 87000 }), { receivedMono: t0 + 500 });
    expect(snap.lastEvent).toBe('hold');
    expect(snap.positionMs).toBeGreaterThan(87000);
  });

  it('true forward seek snaps', () => {
    const clock = createPlaybackClock();
    const t0 = 6000;
    clock.ingest(sel({ positionMs: 10000 }), { receivedMono: t0 });
    const snap = clock.ingest(sel({ positionMs: 50000 }), { receivedMono: t0 + 100 });
    expect(snap.lastEvent).toBe('seek_fwd');
    expect(snap.positionMs).toBe(50000);
  });

  it('seek intent correlates with reposition', () => {
    const clock = createPlaybackClock();
    const t0 = 7000;
    clock.ingest(sel({ positionMs: 20000 }), { receivedMono: t0 });
    clock.noteSeekIntent(80000, { nowMono: t0 + 100 });
    const snap = clock.ingest(sel({ positionMs: 80100 }), { receivedMono: t0 + 200 });
    expect(snap.lastEvent).toBe('seek_intent');
    expect(Math.abs(snap.positionMs - 80100)).toBeLessThan(5);
  });

  it('catch_up step is bounded (no 4–5s jump)', () => {
    const clock = createPlaybackClock();
    const t0 = 8000;
    clock.ingest(sel({ positionMs: 10000 }), { receivedMono: t0 });
    // Native jumps ahead by 2s (below hard) → catch_up but step capped
    const snap = clock.ingest(sel({ positionMs: 12000 }), { receivedMono: t0 + 50 });
    expect(snap.lastEvent).toBe('catch_up');
    expect(snap.positionMs - 10000).toBeLessThanOrEqual(900 + 50);
  });

  it('Fournaise/DEADLINE lag signature has zero unjustified backsteps', () => {
    const clock = createPlaybackClock();
    const rows = simulateLaggingNativeSequence(clock, {
      startMs: 181000,
      steps: 16,
      stepMonoMs: 1000,
      nativeUpdateEvery: 3,
      nativeLagMs: 3000
    });
    for (let i = 1; i < rows.length; i += 1) {
      const d = rows[i].displayedMs - rows[i - 1].displayedMs;
      // Continuous play: display must not jump back >200ms
      expect(d).toBeGreaterThanOrEqual(-200);
    }
    const summary = clock.exportTraceSummary();
    expect(summary.unjustifiedBacksteps).toBe(0);
  });

  it('DEADLINE early-track lag signature (~0:02 pattern)', () => {
    const clock = createPlaybackClock();
    const rows = simulateLaggingNativeSequence(clock, {
      startMs: 2000,
      durationMs: 180000,
      steps: 14,
      stepMonoMs: 1000,
      nativeUpdateEvery: 3,
      nativeLagMs: 3000
    });
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i].displayedMs).toBeGreaterThanOrEqual(rows[i - 1].displayedMs - 200);
    }
  });

  it('pause freezes then resume re-anchors', () => {
    const clock = createPlaybackClock();
    const t0 = 9000;
    clock.ingest(sel({ positionMs: 8000, state: 'playing' }), { receivedMono: t0 });
    let snap = clock.ingest(sel({ positionMs: 8200, state: 'paused' }), { receivedMono: t0 + 200 });
    expect(snap.playing).toBe(false);
    const frozen = snap.positionMs;
    snap = clock.estimate(t0 + 2000);
    expect(snap.positionMs).toBe(frozen);
    snap = clock.ingest(sel({ positionMs: 8200, state: 'playing' }), { receivedMono: t0 + 2100 });
    expect(snap.lastEvent).toBe('resume');
  });

  it('track change resets', () => {
    const clock = createPlaybackClock();
    clock.ingest(sel({ positionMs: 1000, title: 'A' }), { receivedMono: 1 });
    const snap = clock.ingest(sel({ positionMs: 0, title: 'B' }), { receivedMono: 50 });
    expect(snap.lastEvent).toBe('track_change');
  });

  it('CLOCK-SYNC same-track restart near zero recalibrates (<8s drop)', () => {
    const clock = createPlaybackClock();
    const t0 = 12000;
    clock.ingest(sel({ positionMs: 6000, title: 'Loeil' }), { receivedMono: t0 });
    clock.estimate(t0 + 400);
    // Spotify revient à 0:00 — chute 6s < NATIVE_BACK_JUMP 8s, mais restart détecté
    const snap = clock.ingest(sel({ positionMs: 200, title: 'Loeil' }), { receivedMono: t0 + 500 });
    expect(snap.lastEvent).toBe('seek_back');
    expect(snap.lastReason).toMatch(/same_track_restart/);
    expect(snap.positionMs).toBeLessThan(500);
  });

  it('CLOCK-SYNC 3s native drop still HOLD (not restart)', () => {
    const clock = createPlaybackClock();
    const t0 = 13000;
    clock.ingest(sel({ positionMs: 90000 }), { receivedMono: t0 });
    const snap = clock.ingest(sel({ positionMs: 87000 }), { receivedMono: t0 + 400 });
    expect(snap.lastEvent).toBe('hold');
  });

  it('CLOCK-SYNC measureAge projects anchor without later double count', () => {
    const clock = createPlaybackClock();
    const t0 = 14000;
    const measuredAt = new Date(Date.now() - 1500).toISOString();
    const snap = clock.ingest(sel({ positionMs: 10000, timelineLastUpdated: measuredAt }), {
      receivedMono: t0,
      measuredAt
    });
    expect(snap.positionMs).toBeGreaterThanOrEqual(11400);
    expect(snap.positionMs).toBeLessThanOrEqual(11600);
  });
});
