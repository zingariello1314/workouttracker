/** Diagnostic vitesses d'écriture simulation.mp3 */
import sim from '../src/modules/intelligence/trinity/timelines/simulation.json' with { type: 'json' };

const rows = [];
for (const line of sim.lines || []) {
  for (const w of line.words || []) {
    const dur = w.endMs - w.startMs;
    const chars = [...(w.t || '')].length || 1;
    const msPerChar = dur / chars;
    rows.push({
      phrase: line.text.slice(0, 40),
      word: JSON.stringify(w.t),
      startMs: w.startMs,
      endMs: w.endMs,
      dur,
      chars,
      msPerChar: Math.round(msPerChar),
      flag:
        msPerChar < 15
          ? 'TOO_FAST'
          : msPerChar > 400
            ? 'TOO_SLOW'
            : dur > 3000 && chars < 8
              ? 'STRETCHED'
              : '',
    });
  }
}
console.table(rows.filter((r) => r.flag));
console.log('total words', rows.length);
console.log(
  'flags',
  rows.filter((r) => r.flag).length,
  'TOO_FAST',
  rows.filter((r) => r.flag === 'TOO_FAST').length,
  'TOO_SLOW',
  rows.filter((r) => r.flag === 'TOO_SLOW').length,
  'STRETCHED',
  rows.filter((r) => r.flag === 'STRETCHED').length
);
