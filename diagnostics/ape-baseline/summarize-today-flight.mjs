/**
 * Résume un export Flight Recorder Aujourd’hui pour comparaison avant/après APE.
 * Usage: node diagnostics/ape-baseline/summarize-today-flight.mjs <path.json>
 */
import fs from 'node:fs';
import path from 'node:path';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node diagnostics/ape-baseline/summarize-today-flight.mjs <flight.json>');
  process.exit(1);
}

const raw = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
const events = raw?.analysis?.snapshot?.events || raw?.events || [];
const longTasks = events.filter((e) => e.type === 'longtask');
const interactions = events.filter((e) => e.type === 'interaction');
const dur = (list) => list.map((e) => Number(e.dur || e.duration || 0)).filter((n) => n > 0);
const p = (arr, q) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const i = Math.min(s.length - 1, Math.floor((q / 100) * (s.length - 1)));
  return Math.round(s[i] * 100) / 100;
};

const longDurs = dur(longTasks);
const interDurs = dur(interactions);

const summary = {
  source: path.basename(file),
  generatedAt: new Date().toISOString(),
  counts: {
    events: events.length,
    longTasks: longTasks.length,
    interactions: interactions.length,
    longTasksOver50ms: longDurs.filter((d) => d > 50).length
  },
  longTaskMs: {
    sum: Math.round(longDurs.reduce((a, b) => a + b, 0) * 100) / 100,
    p50: p(longDurs, 50),
    p95: p(longDurs, 95),
    max: longDurs.length ? Math.max(...longDurs) : null
  },
  interactionMs: {
    p50: p(interDurs, 50),
    p95: p(interDurs, 95),
    max: interDurs.length ? Math.max(...interDurs) : null
  },
  counters: raw?.lite?.counters || raw?.counters || null,
  note: 'Somme des long tasks ≠ wall-clock ; comparer même scénario / même machine.'
};

const outDir = path.join(path.dirname(file), 'summaries');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, `${path.basename(file, '.json')}.summary.json`);
fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
console.log('wrote', outPath);
