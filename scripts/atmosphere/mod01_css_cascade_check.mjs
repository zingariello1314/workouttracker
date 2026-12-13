/**
 * Compare monolithe.bak vs concat styles/* — mêmes sélecteurs dans le même ordre.
 */
import fs from 'fs';
import path from 'path';

const bak = fs.readFileSync('src/dev/atmosphereLab/atmosphereLab.css.monolith.bak', 'utf8');
const entry = fs.readFileSync('src/dev/atmosphereLab/atmosphereLab.css', 'utf8');
const imports = [...entry.matchAll(/@import\s+'(\.\/styles\/[^']+)'/g)].map((m) => m[1]);
const concat = imports
  .map((rel) => {
    const p = path.join('src/dev/atmosphereLab', rel.replace(/^\.\//, ''));
    let t = fs.readFileSync(p, 'utf8');
    // drop our 3-line headers
    t = t.replace(/^\/\* styles\/[\s\S]*?\*\/\n/, '');
    return t;
  })
  .join('\n');

function selectors(css) {
  const out = [];
  const re = /(^|\n)([^{}@/\n][^{]*)\{/g;
  let m;
  while ((m = re.exec(css))) {
    const sel = m[2].replace(/\s+/g, ' ').trim();
    if (sel && !sel.startsWith('/*')) out.push(sel);
  }
  return out;
}

const a = selectors(bak);
const b = selectors(concat);
const n = Math.min(a.length, b.length);
let mismatch = 0;
const samples = [];
for (let i = 0; i < n; i++) {
  if (a[i] !== b[i]) {
    mismatch += 1;
    if (samples.length < 8) samples.push({ i, bak: a[i], mod: b[i] });
  }
}

const report = {
  imports: imports.length,
  bakSelectors: a.length,
  modSelectors: b.length,
  compared: n,
  mismatch,
  lengthDelta: b.length - a.length,
  samples,
  ok: mismatch === 0 && Math.abs(a.length - b.length) <= 2
};

fs.mkdirSync('diagnostics/momentum-atmosphere/proof', { recursive: true });
fs.writeFileSync(
  'diagnostics/momentum-atmosphere/proof/r026_mod01_css_cascade.json',
  JSON.stringify(report, null, 2)
);
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
