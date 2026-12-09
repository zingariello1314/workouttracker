import fs from 'fs';
import path from 'path';

const dest = path.resolve('diagnostics/m3-qual-audit-2026-12-09');
const live = JSON.parse(fs.readFileSync(path.join(dest, 'replay/LIVE_INPUTS.json'), 'utf8'));
const audit = JSON.parse(fs.readFileSync(path.join(dest, 'analytical-audit.json'), 'utf8'));

const reps = live.sources?.reps || {};
const logs = live.sources?.exerciseSetLogs || {};
const identities = live.identities || {};

const KNOWN = [
  { id: '304', name: 'Élévations latérales' },
  { id: '306', name: 'Face pull' },
  { id: '302', name: 'Pompes pseudo-planche' },
  { id: '703294235', name: 'Hyperextension' }
];

// Discover other Hyperextension ids from cards / identities
const cards = Object.values(audit.cardRegistry || {});
for (const c of cards) {
  if (/hyperextension/i.test(c.title || '') || /hyperextension/i.test(c.metrics?.exerciseName || '')) {
    const id = String(c.metrics?.exerciseId || c.metrics?.storageId || '');
    if (id && !KNOWN.some((k) => k.id === id)) {
      KNOWN.push({ id, name: c.metrics?.exerciseName || c.metrics?.name || 'Hyperextension' });
    }
  }
}
if (identities && typeof identities === 'object') {
  for (const [id, row] of Object.entries(identities)) {
    const nm = row?.name || row?.displayName || (typeof row === 'string' ? row : null);
    if (nm && /hyperextension|élévations lat|face pull|pseudo-planche|curl concentration|dips|curl marteau|pompes déclin/i.test(nm)) {
      if (!KNOWN.some((k) => k.id === String(id))) KNOWN.push({ id: String(id), name: nm });
    }
  }
}

function summarizeSets(log, expectedTotal) {
  if (!log || !Array.isArray(log.sets) || !log.sets.length) {
    return { level: 'A_total_only', sets: null, sum: null, method: null, scheme: null };
  }
  const sets = log.sets.map((s) => Math.floor(Number(s.reps) || 0)).filter((r) => r > 0);
  const sum = sets.reduce((a, b) => a + b, 0);
  const method = log.inference?.method || null;
  const scheme = sets.length
    ? `${sets.length}×${sets.every((r) => r === sets[0]) ? sets[0] : `(${sets.join(',')})`}`
    : null;
  if (expectedTotal != null && Math.abs(sum - expectedTotal) > 1) {
    return { level: 'D_contradiction', sets, sum, method, scheme };
  }
  if (!method || method === 'manual') {
    return { level: 'B_manual', sets, sum, method: method || 'manual_or_unset', scheme };
  }
  return { level: 'C_reconstructed', sets, sum, method, scheme };
}

function parseKey(key) {
  const m = String(key).match(/^(\d{4}-\d{2}-\d{2})_(.+)$/);
  if (!m) return null;
  return { date: m[1], exerciseId: m[2] };
}

const chronologies = {};
for (const { id, name } of KNOWN) {
  const rows = [];
  for (const [key, totalRaw] of Object.entries(reps)) {
    const parsed = parseKey(key);
    if (!parsed || String(parsed.exerciseId) !== String(id)) continue;
    const total = Math.floor(Number(totalRaw) || 0);
    if (total <= 0) continue;
    const log = logs[key];
    rows.push({ date: parsed.date, exerciseId: id, name, total, ...summarizeSets(log, total) });
  }
  rows.sort((a, b) => a.date.localeCompare(b.date));
  chronologies[`${name}::${id}`] = { exerciseId: id, name, sessionCount: rows.length, rows };
}

// Extract problem cards
function pickCards(re) {
  return cards
    .filter((c) => re.test(`${c.title || ''} ${c.body || ''}`))
    .map((c) => ({
      id: c.id || c.cardId,
      horizon: c.horizon || c.period,
      kind: c.kind,
      title: c.title,
      body: c.body,
      evidence: c.evidence,
      exerciseId: c.metrics?.exerciseId,
      dates: c.metrics?.dates,
      mechanism: c.metrics?.mechanism,
      setMechanism: c.metrics?.setMechanism || c.metrics?.decomposition,
      earlyMean: c.metrics?.arcEarlyMean,
      lateMean: c.metrics?.arcLateMean,
      priority: c.priority ?? c.rank ?? c.slot,
      disposition: c.disposition || c.selectionDisposition
    }));
}

const problemCards = {
  facePullFormat: pickCards(/Face pull.*format reste identique|Face pull: volume par séance en hausse/i),
  elevations: pickCards(/Élévations latérales.*(hausse|volume|format|5|15)/i),
  hyperextension: pickCards(/Hyperextension: moins de répétitions/i),
  pseudoPlanche: pickCards(/Pompes pseudo-planche reviennent/i),
  curlConcentration: pickCards(/Curl concentration : deux occurrences/i)
};

const out = {
  liveFingerprints: live.fingerprints || null,
  repsKeys: Object.keys(reps).length,
  setLogKeys: Object.keys(logs).length,
  chronologies,
  problemCards
};
fs.writeFileSync(path.join(dest, 'case-chronologies.json'), JSON.stringify(out, null, 2));

console.log(
  JSON.stringify(
    {
      fingerprints: live.fingerprints,
      cases: Object.fromEntries(Object.entries(chronologies).map(([k, v]) => [k, v.sessionCount])),
      problemCounts: Object.fromEntries(Object.entries(problemCards).map(([k, v]) => [k, v.length]))
    },
    null,
    2
  )
);

for (const [k, v] of Object.entries(chronologies)) {
  if (!/Élévations|Face pull|Hyperextension/i.test(k)) continue;
  console.log('\n##', k, 'n=', v.sessionCount);
  for (const r of v.rows.filter((x) => x.date >= '2026-07-01')) {
    console.log(`${r.date}\ttotal=${r.total}\t${r.scheme || '—'}\t${r.level}\t${r.method || '—'}`);
  }
}

console.log('\n## Face pull format claim sample');
for (const c of problemCards.facePullFormat.slice(0, 3)) {
  console.log(c.horizon, c.kind, c.title);
  console.log(String(c.body).slice(0, 420));
  console.log('mech', c.mechanism);
}
console.log('\n## Pseudo-planche 7d');
for (const c of problemCards.pseudoPlanche.filter((x) => x.horizon === '7d').slice(0, 2)) {
  console.log(c.title);
  console.log(String(c.body).slice(0, 350));
}
console.log('\n## Curl');
for (const c of problemCards.curlConcentration.slice(0, 2)) {
  console.log(c.horizon, c.title);
  console.log(String(c.body).slice(0, 350));
}
