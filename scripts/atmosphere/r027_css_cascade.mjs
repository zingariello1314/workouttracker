/**
 * R027 — cascade CSS : sélecteurs, déclarations, @media / @keyframes, ordre d'imports.
 */
import fs from 'fs';
import path from 'path';

const bak = fs.readFileSync('src/dev/atmosphereLab/atmosphereLab.css.monolith.bak', 'utf8');
const entry = fs.readFileSync('src/dev/atmosphereLab/atmosphereLab.css', 'utf8');
const imports = [...entry.matchAll(/@import\s+'(\.\/styles\/[^']+)'/g)].map((m) => m[1]);
const EXPECTED = [
  './styles/fonts.css',
  './styles/lab-shell.css',
  './styles/clock-date.css',
  './styles/player.css',
  './styles/coverflow.css',
  './styles/panels.css',
  './styles/lyrics-base.css',
  './styles/stage-interactions.css',
  './styles/sport-widgets.css',
  './styles/calendar.css',
  './styles/media-studio.css',
  './styles/studio-edit.css',
  './styles/studio-controls.css',
  './styles/wallpaper.css',
  './styles/studio-diag.css',
  './styles/lyrics-engines.css',
  './styles/sport-context.css',
  './styles/unlock.css',
  './styles/loading.css',
  './styles/unlock-legacy.css',
  './styles/session-transversal.css'
];
const concat = imports
  .map((rel) => {
    const p = path.join('src/dev/atmosphereLab', rel.replace(/^\.\//, ''));
    let t = fs.readFileSync(p, 'utf8');
    t = t.replace(/^\/\* styles\/[\s\S]*?\*\/\n/, '');
    return t;
  })
  .join('\n');

function selectors(css) {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  let depth = 0;
  let buf = '';
  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped[i];
    if (ch === '{') {
      if (depth === 0) {
        const sel = buf.replace(/\s+/g, ' ').trim();
        if (sel && !sel.startsWith('@')) out.push(sel);
        buf = '';
      }
      depth += 1;
    } else if (ch === '}') {
      depth = Math.max(0, depth - 1);
      if (depth === 0) buf = '';
    } else if (depth === 0) {
      buf += ch;
    }
  }
  return out;
}

function atRules(css) {
  const media = [...css.matchAll(/@media[^{]+/g)].map((m) => m[0].replace(/\s+/g, ' ').trim());
  const keyframes = [...css.matchAll(/@keyframes\s+[\w-]+/g)].map((m) => m[0]);
  const supports = [...css.matchAll(/@supports[^{]+/g)].map((m) => m[0].replace(/\s+/g, ' ').trim());
  return { media, keyframes, supports };
}

function declCount(css) {
  let n = 0;
  const re = /[{;]\s*([a-zA-Z-]+)\s*:/g;
  let m;
  while ((m = re.exec(css))) n += 1;
  return n;
}

const a = selectors(bak);
const b = selectors(concat);
const atA = atRules(bak);
const atB = atRules(concat);
const n = Math.min(a.length, b.length);
let mismatch = 0;
const samples = [];
for (let i = 0; i < n; i++) {
  if (a[i] !== b[i]) {
    mismatch += 1;
    if (samples.length < 8) samples.push({ i, bak: a[i], mod: b[i] });
  }
}

const orderOk = JSON.stringify(imports) === JSON.stringify(EXPECTED);

function lcsShift(aList, bList) {
  let i = 0;
  let j = 0;
  const extra = [];
  const missing = [];
  while (i < aList.length && j < bList.length) {
    if (aList[i] === bList[j]) {
      i += 1;
      j += 1;
    } else if (bList[j] && !aList.slice(i, i + 3).includes(bList[j])) {
      extra.push({ j, sel: bList[j] });
      j += 1;
    } else if (aList[i] && !bList.slice(j, j + 3).includes(aList[i])) {
      missing.push({ i, sel: aList[i] });
      i += 1;
    } else {
      extra.push({ j, sel: bList[j], note: 'reorder-or-edit' });
      j += 1;
      i += 1;
    }
  }
  return { extra, missing, remainingA: aList.length - i, remainingB: bList.length - j };
}
const shift = lcsShift(a, b);
const knownExtra =
  shift.extra.length > 0 && shift.extra.every((e) => /atm-cal-month-sport-stats/.test(e.sel));
const report = {
  round: 'R027',
  imports: imports.length,
  importOrderOk: orderOk,
  imports,
  bakSelectors: a.length,
  modSelectors: b.length,
  compared: n,
  mismatch,
  bakDecls: declCount(bak),
  modDecls: declCount(concat),
  declDelta: declCount(concat) - declCount(bak),
  bakMedia: atA.media.length,
  modMedia: atB.media.length,
  bakKeyframes: atA.keyframes.length,
  modKeyframes: atB.keyframes.length,
  samples,
  extraSelectors: shift.extra.slice(0, 12),
  missingSelectors: shift.missing.slice(0, 12),
  knownCal34Insert: knownExtra,
  ok:
    orderOk &&
    atA.media.length === atB.media.length &&
    atA.keyframes.length === atB.keyframes.length &&
    shift.missing.length === 0 &&
    (mismatch === 0 || (knownExtra && shift.extra.length <= 3))
};

fs.mkdirSync('diagnostics/momentum-atmosphere/proof', { recursive: true });
fs.writeFileSync(
  'diagnostics/momentum-atmosphere/proof/r027_mod01_css_cascade.json',
  JSON.stringify(report, null, 2)
);
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
