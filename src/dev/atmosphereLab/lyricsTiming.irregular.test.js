import { describe, expect, it } from 'vitest';
import { parseLrcDocument, resolveActiveLyric } from './lyricsEngine';

/** Fixture originale — intervalles irréguliers, silences, phrases courtes/longues */
export const IRREGULAR_LRC = `[ti:R032 Irregular]
[ar:Atmosphere Test]
[offset:0]
[00:00.00]Go
[00:00.40]
[00:02.00]Silence puis longue phrase qui s'étire volontairement
[00:08.50]Hop
[00:09.00]Encore une ligne un peu plus longue que la précédente
[00:15.00]
[00:18.00]Retour après silence instrumental
[00:22.50]Fin
`;

describe('LYR-TIMING irregular LRC fixture', () => {
  const doc = parseLrcDocument(IRREGULAR_LRC, { source: 'fixture', trackKey: 'r032-irregular' });

  it('parses irregular intervals and empty interludes', () => {
    expect(doc.kind).toBe('synced');
    expect(doc.lines.length).toBeGreaterThan(5);
    const empty = doc.lines.filter((l) => !l.text);
    expect(empty.length).toBeGreaterThanOrEqual(1);
  });

  it('active line follows real timestamps not constant cadence', () => {
    const at = (ms) => resolveActiveLyric(doc, ms, { timelineReliable: true, userOffsetMs: 0 });
    expect(at(100).line?.text).toBe('Go');
    expect(at(1000).reason).toBe('interlude');
    expect(at(3000).line?.text).toMatch(/Silence puis longue/);
    expect(at(8600).line?.text).toBe('Hop');
    expect(at(16000).reason).toBe('interlude');
    expect(at(19000).line?.text).toMatch(/Retour/);
  });

  it('seek jumps cancel cadence — land on correct line', () => {
    const late = resolveActiveLyric(doc, 23000, { timelineReliable: true });
    expect(late.line?.text).toBe('Fin');
    const back = resolveActiveLyric(doc, 100, { timelineReliable: true });
    expect(back.line?.text).toBe('Go');
  });

  it('user offset sign: positive delays lyrics', () => {
    const mid = 3000;
    const base = resolveActiveLyric(doc, mid, { timelineReliable: true, userOffsetMs: 0 });
    const delayed = resolveActiveLyric(doc, mid, { timelineReliable: true, userOffsetMs: 500 });
    // +500 → effectivePos plus petit → ligne plus précoce ou même
    expect(delayed.effectivePos).toBe(base.effectivePos - 500);
  });
});
