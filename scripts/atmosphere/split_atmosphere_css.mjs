/**
 * R026 MOD-01 — split atmosphereLab.css into domain modules (cascade-preserving).
 * Contiguous ranges only; entry point re-imports in historical order.
 */
import fs from 'fs';
import path from 'path';

const srcPath = 'src/dev/atmosphereLab/atmosphereLab.css';
const raw = fs.readFileSync(srcPath, 'utf8');
const lines = raw.split(/\r?\n/);
// Drop final empty slot from trailing newline so end=lineCount maps to last content line
const lineCount = raw.endsWith('\n') ? lines.length - 1 : lines.length;

const outDir = 'src/dev/atmosphereLab/styles';
fs.mkdirSync(outDir, { recursive: true });

const chunks = [
  { file: 'fonts.css', start: 1, end: 7, note: 'Font imports (@fontsource + CDN)' },
  { file: 'lab-shell.css', start: 9, end: 223, note: 'Lab root, bg, veil, edge, compositions, chrome, badges' },
  { file: 'clock-date.css', start: 225, end: 421, note: 'Stage-main, clock models, date face' },
  { file: 'player.css', start: 423, end: 690, note: 'Media player layouts / density' },
  { file: 'coverflow.css', start: 692, end: 793, note: 'Cover Flow artistic engine' },
  { file: 'panels.css', start: 795, end: 876, note: 'Legacy panel, fab, footer, exit' },
  { file: 'lyrics-base.css', start: 878, end: 939, note: 'Lyrics wrap + audio diag bars' },
  { file: 'stage-interactions.css', start: 941, end: 1059, note: 'Stage canvas, layers, handles, hit testing' },
  { file: 'sport-widgets.css', start: 1061, end: 1398, note: 'Sport widgets, session, challenges, GTG, day consult' },
  { file: 'calendar.css', start: 1400, end: 1693, note: 'Calendrier Sport layout / cells / ramp' },
  { file: 'media-studio.css', start: 1695, end: 1813, note: 'Media Connection Studio + player/clock empty patches' },
  {
    file: 'studio-edit.css',
    start: 1815,
    end: 2076,
    note: 'Edit mode, faithful/responsive preview, guides, CAL-30 markers (cascade position)'
  },
  { file: 'studio-controls.css', start: 2078, end: 2471, note: 'Studio shell, tabs, fields, layers list, lib tiles' },
  { file: 'wallpaper.css', start: 2473, end: 2582, note: 'Wallpaper studio + bg crossfade keyframes' },
  { file: 'studio-diag.css', start: 2584, end: 2685, note: 'Collision banner, user diag, preview bar' },
  { file: 'lyrics-engines.css', start: 2687, end: 3078, note: 'Lyrics styles, contrast, karaoke/typewriter keyframes' },
  { file: 'sport-context.css', start: 3080, end: 3156, note: 'Sport context banner + compact empty states' },
  { file: 'unlock.css', start: 3158, end: 3381, note: 'Unlock button, PIN, Unlock Studio' },
  { file: 'loading.css', start: 3383, end: 3509, note: 'Loading Studio + boot indeterminate' },
  { file: 'unlock-legacy.css', start: 3511, end: 3523, note: 'U10 legacy frame (after loading — cascade)' },
  { file: 'session-transversal.css', start: 3525, end: 3603, note: 'SESSION-DATE nav + transversal entry' }
];

function slice(start, end) {
  return lines.slice(start - 1, end).join('\n');
}

const covered = new Array(lineCount).fill(false);
for (const c of chunks) {
  if (c.end > lineCount) {
    console.error('chunk past EOF', c.file, c.end, 'EOF', lineCount);
    process.exit(1);
  }
  for (let i = c.start - 1; i < c.end; i++) covered[i] = true;
}
const uncovered = [];
for (let i = 0; i < lineCount; i++) {
  if (!covered[i] && String(lines[i]).trim() !== '') uncovered.push(i + 1);
}
if (uncovered.length) {
  console.error('UNCOVERED non-blank lines:', uncovered.slice(0, 40), 'count', uncovered.length);
  process.exit(1);
}

for (const c of chunks) {
  const body = slice(c.start, c.end);
  const header = `/* styles/${c.file} — L${c.start}–${c.end} monolithe historique\n * ${c.note}\n */\n`;
  fs.writeFileSync(path.join(outDir, c.file), `${header}${body}\n`, 'utf8');
  console.log('wrote', c.file, 'lines', c.end - c.start + 1);
}

const importLines = [
  '/* Atmosphere Lab — point d’entrée CSS (R026 MOD-01).',
  ' * Ordre d’import = ordre historique du monolithe → cascade / spécificité / @keyframes inchangés.',
  ' * Ne pas réordonner sans preuve visuelle multi-scènes.',
  ' */',
  ...chunks.map((c) => `@import './styles/${c.file}'; /* ${c.note} */`),
  ''
];

fs.copyFileSync(srcPath, `${srcPath}.monolith.bak`);
fs.writeFileSync(srcPath, importLines.join('\n'), 'utf8');
console.log('entry rewritten; backup .monolith.bak');
console.log(
  'chunks',
  chunks.length,
  'content lines',
  chunks.reduce((a, c) => a + (c.end - c.start + 1), 0),
  'EOF',
  lineCount
);
