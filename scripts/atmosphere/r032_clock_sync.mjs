/**
 * R032 CLOCK-SYNC — non-régression Playback Clock (déterministe + option live).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
mkdirSync(PROOF, { recursive: true });

// Vitest file is ESM-friendly via dynamic import from source
const {
  createPlaybackClock,
  simulateLaggingNativeSequence,
  PLAYBACK_CLOCK_REVISION
} = await import('../../src/dev/atmosphereLab/playbackClock.js');

function sel(partial) {
  return {
    title: 'Loeil',
    artist: 'Josman',
    album: 'A',
    sourceAppId: 'Spotify.exe',
    durationMs: 180000,
    timelineReliable: true,
    playbackRate: 1,
    state: 'playing',
    positionMs: 0,
    ...partial
  };
}

const report = {
  round: 'R032',
  ticket: 'CLOCK-SYNC-01/02',
  revision: PLAYBACK_CLOCK_REVISION,
  observationUser:
    'Vidéo 52.9s pendant mods R031 : décalages ~2s puis restart non suivi ; user dit timer OK maintenant',
  hypothesisVsDemonstrated: 'robustesse v3 + restart near-zero + ageCorrect ; pas de rewrite moteur',
  cases: [],
  ok: false
};

const push = (name, ok, detail = {}) => {
  report.cases.push({ name, ok, ...detail });
};

{
  const clock = createPlaybackClock();
  const t0 = 1000;
  clock.ingest(sel({ positionMs: 187000, durationMs: 220000 }), { receivedMono: t0 });
  clock.estimate(t0 + 3000);
  const snap = clock.ingest(sel({ positionMs: 184000, durationMs: 220000 }), {
    receivedMono: t0 + 3000
  });
  push('hold_lag_3s', snap.lastEvent === 'hold' && snap.positionMs >= 189900, {
    event: snap.lastEvent,
    pos: snap.positionMs
  });
}

{
  const clock = createPlaybackClock();
  const t0 = 2000;
  clock.ingest(sel({ positionMs: 6000 }), { receivedMono: t0 });
  const snap = clock.ingest(sel({ positionMs: 150 }), { receivedMono: t0 + 400 });
  push('same_track_restart', snap.lastEvent === 'seek_back' && /restart/.test(snap.lastReason || ''), {
    event: snap.lastEvent,
    reason: snap.lastReason,
    pos: snap.positionMs
  });
}

{
  const clock = createPlaybackClock();
  const rows = simulateLaggingNativeSequence(clock, { steps: 12, nativeLagMs: 3000 });
  let back = 0;
  for (let i = 1; i < rows.length; i += 1) {
    if (rows[i].displayedMs < rows[i - 1].displayedMs - 200) back += 1;
  }
  push('fournaise_no_sawtooth', back === 0, { unjustifiedBacksteps: back });
}

{
  const clock = createPlaybackClock();
  const t0 = 3000;
  clock.ingest(sel({ positionMs: 20000, durationMs: 220000 }), { receivedMono: t0 });
  clock.noteSeekIntent(5000, { nowMono: t0 + 50 });
  const snap = clock.ingest(sel({ positionMs: 5100, durationMs: 220000 }), {
    receivedMono: t0 + 100
  });
  push('seek_intent_back', snap.lastEvent === 'seek_intent', {
    event: snap.lastEvent,
    pos: snap.positionMs
  });
}

{
  const clock = createPlaybackClock();
  clock.ingest(sel({ positionMs: 1000, title: 'A' }), { receivedMono: 1 });
  const snap = clock.ingest(sel({ positionMs: 0, title: 'B' }), { receivedMono: 40 });
  push('track_change', snap.lastEvent === 'track_change');
}

report.ok = report.cases.every((c) => c.ok);
report.sharedClockContract = {
  singleClock: true,
  lyricsMustNotOwnCounter: true,
  mediaPlayerUsesTimelineProp: true,
  noDoubleExtrapolateWhenClockProvided: true
};

writeFileSync(join(PROOF, 'r032_clock_sync.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
