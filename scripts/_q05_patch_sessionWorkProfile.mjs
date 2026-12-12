import fs from 'node:fs';

const p = 'src/utils/sport/sessionWorkProfile.js';
let s = fs.readFileSync(p, 'utf8');

if (s.includes("from './recordedLoad.js'") || s.includes("from './recordedLoad'")) {
  console.log('already patched');
  process.exit(0);
}

const nl = s.includes('\r\n') ? '\r\n' : '\n';
const importLine = `import { classifyExerciseStanding } from './historicalOrphanExercises';`;
if (!s.includes(importLine)) {
  console.error('import line missing');
  process.exit(1);
}

s = s.replace(
  importLine,
  `${importLine}${nl}import { readRecordedLoad } from './recordedLoad';${nl}${nl}export { readRecordedLoad };`
);

const start2 = s.indexOf('function readRecordedLoad');
const end2 = s.indexOf('function emptyDay');
if (start2 < 0 || end2 < 0) {
  console.error('markers not found', { start2, end2 });
  process.exit(1);
}
s = `${s.slice(0, start2)}${s.slice(end2)}`;

fs.writeFileSync(p, s);
console.log('patched sessionWorkProfile');
