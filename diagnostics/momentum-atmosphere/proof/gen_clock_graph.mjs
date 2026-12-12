import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createPlaybackClock,
  simulateLaggingNativeSequence,
  PLAYBACK_CLOCK_REVISION
} from '../../../src/dev/atmosphereLab/playbackClock.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = __dirname;

const clock = createPlaybackClock();
const rows = simulateLaggingNativeSequence(clock, {
  startMs: 181000,
  steps: 20,
  stepMonoMs: 1000,
  nativeUpdateEvery: 3,
  nativeLagMs: 3000
});
const summary = clock.exportTraceSummary();
const payload = {
  revision: PLAYBACK_CLOCK_REVISION,
  scenario: 'Fournaise-lag-3s-controlled',
  hypothesis2800ms: {
    status: 'CONFIRMED_as_root_cause_then_FIXED',
    detail:
      'Ancien modèle: |err|>2800ms → seek même si native derrière estimate. Nouveau: HOLD si native derrière; seek_back seulement si saut natif ≥8s ou intent.'
  },
  rows,
  summary,
  generatedAt: new Date().toISOString()
};
fs.writeFileSync(path.join(dir, 'a2c_clock_position_graph.json'), JSON.stringify(payload, null, 2));

const W = 720;
const H = 280;
const pad = 40;
const xs = rows.map((r) => r.mono);
const ys = [...rows.map((r) => r.displayedMs), ...rows.map((r) => r.native)];
const minX = Math.min(...xs);
const maxX = Math.max(...xs);
const minY = Math.min(...ys);
const maxY = Math.max(...ys);
const sx = (x) => pad + ((x - minX) / (maxX - minX)) * (W - 2 * pad);
const sy = (y) => H - pad - ((y - minY) / (maxY - minY)) * (H - 2 * pad);
const line = (key) =>
  rows
    .map((r, i) => `${i ? 'L' : 'M'}${sx(r.mono).toFixed(1)},${sy(r[key]).toFixed(1)}`)
    .join(' ');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<rect width="100%" height="100%" fill="#111"/>
<text x="12" y="18" fill="#aaa" font-size="12">PlaybackClock ${PLAYBACK_CLOCK_REVISION} — native (orange) vs displayed (lime)</text>
<path d="${line('native')}" stroke="#f59e0b" fill="none" stroke-width="2"/>
<path d="${line('displayedMs')}" stroke="#84cc16" fill="none" stroke-width="2"/>
<text x="12" y="${H - 10}" fill="#666" font-size="11">unjustifiedBack=${summary.unjustifiedBacksteps} maxBack=${summary.maxUnjustifiedBackMs}ms catchUps=${summary.catchUpEvents}</text>
</svg>`;
fs.writeFileSync(path.join(dir, 'a2c_clock_position_graph.svg'), svg);
console.log(JSON.stringify(summary));
