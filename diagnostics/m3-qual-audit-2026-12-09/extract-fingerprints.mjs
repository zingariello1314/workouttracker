import fs from 'fs';
import path from 'path';

const dest = path.resolve('diagnostics/m3-qual-audit-2026-12-09');

function dig(obj, depth = 0, acc = {}) {
  if (!obj || typeof obj !== 'object' || depth > 5) return acc;
  for (const [k, v] of Object.entries(obj)) {
    if (
      /fingerprint|digest|revision|edition|runId|nameMap|garminSleep|cardCount|claimCount|schema|integrity|published|cardsPublished|periodCount|analyticalEdition|dataRevision/i.test(
        k
      ) &&
      (typeof v !== 'object' || v === null)
    ) {
      acc[k] = v;
    } else if (
      typeof v === 'object' &&
      v &&
      depth < 4 &&
      /meta|export|fingerprint|sources|coverage|header|environment|provenance|validation|dossier|summary|input|live|audit|counts/i.test(
        k
      )
    ) {
      dig(v, depth + 1, acc);
    }
  }
  return acc;
}

for (const f of [
  'p7-dossier.json',
  'analytical-audit.json',
  'MANIFEST.json',
  'ANALYTICAL_AUDIT.validation.json',
  'source-data/data-coverage.json',
  'evaluation/live/game-C.json'
]) {
  const p = path.join(dest, f);
  if (!fs.existsSync(p)) {
    console.log('MISS', f);
    continue;
  }
  const o = JSON.parse(fs.readFileSync(p, 'utf8'));
  console.log('\n====', f, 'topKeys', Object.keys(o).slice(0, 35));
  console.log(JSON.stringify(dig(o), null, 2).slice(0, 4000));
  if (f === 'analytical-audit.json') {
    const cards = o.cards || o.cardRegistry || o.periods || null;
    const diag = o.diagnostics || {};
    console.log('audit.diagnostics.keys', Object.keys(diag).slice(0, 40));
    if (diag.populationMetricChecks) {
      console.log('popChecks', JSON.stringify(diag.populationMetricChecks.counts || diag.populationMetricChecks, null, 2).slice(0, 800));
    }
    // count cards across periods if nested
    if (Array.isArray(o.periods)) {
      const n = o.periods.reduce((s, p) => s + (p.cards?.length || p.conclusions?.length || 0), 0);
      console.log('periods', o.periods.length, 'approxCards', n);
    }
  }
  if (f === 'p7-dossier.json') {
    const periods = o.periods || o.eightPeriods || o.horizons || [];
    console.log('period-like keys', Object.keys(o).filter((k) => /period|horizon|dossier|pub|status/i.test(k)));
    if (Array.isArray(periods)) console.log('periods.len', periods.length);
  }
}
