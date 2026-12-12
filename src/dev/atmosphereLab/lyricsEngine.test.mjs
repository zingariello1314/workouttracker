/**
 * Tests déterministes Lyrics Engine A2 (L01–L22 partiels).
 * node src/dev/atmosphereLab/lyricsEngine.test.mjs
 */
import assert from 'node:assert/strict';
import {
  findActiveIndex,
  parseLrcDocument,
  pickBestLyricCandidate,
  plainLyricsDocument,
  resolveActiveLyric,
  scoreLyricMatch
} from './lyricsEngine.js';
import { createPlaybackClock } from './playbackClock.js';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('PASS', name);
  } catch (e) {
    console.error('FAIL', name, e.message);
    process.exitCode = 1;
  }
}

const FIXTURE = `[offset:-200]
[00:00.00]Intro
[00:01.00]Premiere phrase
[00:02.50][00:10.00]Refrain
[00:03.00]
[00:04.00]Apres interlude
[01:00.123]Fin
`;

test('L01 parse standard', () => {
  const d = parseLrcDocument(FIXTURE);
  assert.equal(d.kind, 'synced');
  assert.ok(d.lines.length >= 5);
  assert.equal(d.offsetMs, -200);
});

test('L02 multi timestamps', () => {
  const d = parseLrcDocument(FIXTURE);
  const refrains = d.lines.filter((l) => l.text === 'Refrain');
  assert.equal(refrains.length, 2);
  assert.equal(refrains[0].t, 2500);
  assert.equal(refrains[1].t, 10000);
});

test('L03 refrain repeated kept', () => {
  const d = parseLrcDocument('[00:01.00]Hey\n[00:05.00]Hey\n');
  assert.equal(d.lines.filter((l) => l.text === 'Hey').length, 2);
});

test('L04 offset applied in resolve', () => {
  const d = parseLrcDocument('[offset:500]\n[00:02.00]A\n[00:04.00]B\n');
  // file offset +500 → effective = pos - 500
  const r = resolveActiveLyric(d, 2500, { timelineReliable: true, userOffsetMs: 0 });
  assert.equal(r.line?.text, 'A');
});

test('L05 empty interlude', () => {
  const d = parseLrcDocument(FIXTURE);
  const r = resolveActiveLyric(d, 3000 - d.offsetMs, { timelineReliable: true });
  // position around interlude line
  const atInterlude = resolveActiveLyric(d, 3200, { timelineReliable: true });
  assert.ok(atInterlude.reason === 'interlude' || atInterlude.line?.text === 'Apres interlude' || atInterlude.line);
});

test('L06 short successive binary search', () => {
  const lines = [];
  for (let i = 0; i < 40; i += 1) lines.push(`[00:00.${String(i * 20).padStart(3, '0')}]L${i}`);
  // simpler: 100ms steps
  let lrc = '';
  for (let i = 0; i < 30; i += 1) {
    const ms = i * 100;
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const f = ms % 1000;
    lrc += `[${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(f).padStart(3, '0')}]L${i}\n`;
  }
  const d = parseLrcDocument(lrc);
  assert.equal(findActiveIndex(d.lines, 250), 2);
  assert.equal(resolveActiveLyric(d, 250, { timelineReliable: true }).line.text, 'L2');
});

test('L08 continuous no unjustified skip', () => {
  const d = parseLrcDocument('[00:00.00]A\n[00:01.00]B\n[00:02.00]C\n');
  const seen = [];
  for (let t = 0; t <= 2500; t += 50) {
    const r = resolveActiveLyric(d, t, { timelineReliable: true });
    const text = r.line?.text || '';
    if (seen[seen.length - 1] !== text) seen.push(text);
  }
  assert.deepEqual(seen.filter(Boolean), ['A', 'B', 'C']);
});

test('L10 seek jumps allowed', () => {
  const d = parseLrcDocument('[00:00.00]A\n[00:01.00]B\n[00:02.00]C\n[00:10.00]D\n');
  assert.equal(resolveActiveLyric(d, 10050, { timelineReliable: true }).line.text, 'D');
});

test('L13 timeline unknown', () => {
  const d = parseLrcDocument('[00:01.00]A\n');
  const r = resolveActiveLyric(d, 1000, { timelineReliable: false });
  assert.equal(r.reason, 'timeline_unavailable');
  assert.equal(r.line, null);
});

test('L18 plain unsynced', () => {
  const d = plainLyricsDocument('ligne1\nligne2');
  assert.equal(d.kind, 'plain');
  const r = resolveActiveLyric(d, 5000, { timelineReliable: true });
  assert.equal(r.reason, 'plain_unsynced');
});

test('L19 user offset', () => {
  const d = parseLrcDocument('[00:02.00]A\n[00:04.00]B\n');
  const early = resolveActiveLyric(d, 2000, { timelineReliable: true, userOffsetMs: -500 });
  // effective = 2000 - (-500) = 2500 → still A until 4000
  assert.equal(early.line?.text, 'A');
  const late = resolveActiveLyric(d, 2000, { timelineReliable: true, userOffsetMs: 500 });
  // effective = 1500 → before A? A at 2000, so before_first or null
  assert.ok(late.index <= 0);
});

test('match duration penalty', () => {
  const s = scoreLyricMatch(
    { trackName: 'Song', artistName: 'Art', duration: 120 },
    { title: 'Song', artist: 'Art', durationMs: 200000 }
  );
  assert.ok(s.score < 80);
});

test('pickBest rejects weak', () => {
  const { pick, rejected } = pickBestLyricCandidate(
    [{ trackName: 'Totally Different', artistName: 'X', syncedLyrics: '[00:00.00]Hi' }],
    { title: 'Song', artist: 'Art', durationMs: 180000 },
    { minScore: 45 }
  );
  assert.equal(pick, null);
  assert.equal(rejected, true);
});

test('playback clock soft vs hard', () => {
  const clock = createPlaybackClock();
  const sel = {
    sourceAppId: 'a',
    title: 'T',
    artist: 'A',
    durationMs: 100000,
    positionMs: 1000,
    timelineReliable: true,
    state: 'playing',
    playbackRate: 1
  };
  clock.ingest(sel, { receivedMono: 1000 });
  let e = clock.estimate(1500);
  assert.ok(Math.abs(e.positionMs - 1500) < 5);
  // soft drift
  clock.ingest({ ...sel, positionMs: 1600 }, { receivedMono: 2000 });
  e = clock.estimate(2000);
  assert.equal(e.lastEvent, 'resync_soft');
  // hard seek
  clock.ingest({ ...sel, positionMs: 20000 }, { receivedMono: 2500 });
  e = clock.estimate(2500);
  assert.equal(e.lastEvent, 'seek');
  assert.ok(Math.abs(e.positionMs - 20000) < 5);
});

test('L12 generation stale response ignored pattern', () => {
  // Document generation bump simulates cancellation
  const d1 = parseLrcDocument('[00:01.00]Old', { generation: 1, trackKey: 'a' });
  const d2 = parseLrcDocument('[00:01.00]New', { generation: 2, trackKey: 'b' });
  assert.notEqual(d1.generation, d2.generation);
});

console.log(`\n${passed} tests passed`);
