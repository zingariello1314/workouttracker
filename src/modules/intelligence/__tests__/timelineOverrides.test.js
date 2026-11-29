import { describe, it, expect, beforeEach } from 'vitest';
import {
  applyOverridesToLines,
  clearAllOverrides,
  saveSequenceOverride,
  validateOverridePayload,
} from '../trinity/timelineOverrides';
import sim from '../trinity/timelines/simulation.json';

describe('timelineOverrides', () => {
  beforeEach(() => {
    clearAllOverrides();
  });

  it('valide un payload cohérent', () => {
    const r = validateOverridePayload({
      version: 1,
      sequences: {
        simulation: {
          id: 'simulation',
          lines: [
            {
              text: 'x',
              words: [{ t: 'x', startMs: 10, endMs: 40 }],
            },
          ],
        },
      },
    });
    expect(r.ok).toBe(true);
  });

  it('refuse une durée négative', () => {
    const r = validateOverridePayload({
      version: 1,
      sequences: {
        simulation: {
          lines: [{ text: 'x', words: [{ t: 'x', startMs: 50, endMs: 10 }] }],
        },
      },
    });
    expect(r.ok).toBe(false);
  });

  it('applique une correction locale sur une ligne', () => {
    saveSequenceOverride('simulation', {
      lines: [
        {
          text: 'Tous vos taux sont au minimum',
          words: [
            { t: 'Tous ', startMs: 4100, endMs: 4500 },
            { t: 'vos ', startMs: 4500, endMs: 4700 },
            { t: 'taux ', startMs: 4700, endMs: 4900 },
            { t: 'sont ', startMs: 4900, endMs: 5100 },
            { t: 'au ', startMs: 5100, endMs: 5200 },
            { t: 'minimum', startMs: 5200, endMs: 5600 },
          ],
        },
      ],
    });
    const base = [
      {
        text: 'Tous vos taux sont au minimum',
        words: sim.lines[0].words,
        atMs: sim.lines[0].atMs,
      },
    ];
    const merged = applyOverridesToLines(base, 'simulation');
    expect(merged[0].words[0].startMs).toBe(4100);
  });
});

describe('simulation timeline v3.2', () => {
  it('est marquée comme alignement lexical', () => {
    expect(sim.quality.lexicalAlignment).toBe(true);
    expect(sim.method).toMatch(/whisper/i);
  });

  it('ne commence plus la parole à 590 ms (défaut énergie)', () => {
    expect(sim.lines[0].atMs).toBeGreaterThan(3000);
  });

  it('ne dilate plus « Tir au sniper » sur ~7 s de silence', () => {
    const line = sim.lines.find((l) => l.text.startsWith('Tir au sniper'));
    expect(line).toBeTruthy();
    const span = line.endMs - line.atMs;
    expect(span).toBeLessThan(2500);
  });

  it('ne dilate plus la réplique utilisateur sur ~17 s', () => {
    const line = sim.lines.find((l) => l.text.startsWith('Arrête de parler'));
    expect(line).toBeTruthy();
    const span = line.endMs - line.atMs;
    expect(span).toBeLessThan(8000);
  });
});
