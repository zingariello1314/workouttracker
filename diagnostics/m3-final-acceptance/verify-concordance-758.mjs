import fs from 'fs';

const audit = JSON.parse(
  fs.readFileSync('diagnostics/m3-final-acceptance/ANALYTICAL_AUDIT.json', 'utf8')
);
const eight = JSON.parse(
  fs.readFileSync('diagnostics/m3-final-acceptance/eight-period-export.json', 'utf8')
);

function collectEightCards(exportObj) {
  const out = [];
  const periods = exportObj?.periods || {};
  for (const [period, dossier] of Object.entries(periods)) {
    const buckets = [
      ...(dossier?.userAccessible?.priority || []),
      ...(dossier?.userAccessible?.reserve || []),
      ...(dossier?.userAccessible?.accessible || [])
    ];
    for (const c of buckets) {
      out.push({
        period,
        id: c.id || c.publicationId || null,
        kind: c.kind || null,
        title: c.title || '',
        body: c.body || ''
      });
    }
  }
  return out;
}

const auditCards = Object.values(audit.cardRegistry || {}).map((c) => ({
  period: c.period || c.horizon || null,
  id: c.id || c.publicationId || null,
  kind: c.kind || null,
  title: c.title || '',
  body: c.body || ''
}));

const eightCards = collectEightCards(eight);

function identity(c) {
  return c.id || `${c.period}|${c.kind}|${c.title}`;
}

const eightById = new Map();
for (const c of eightCards) {
  const k = identity(c);
  if (!eightById.has(k)) eightById.set(k, c);
}

let same = 0;
let titleDiv = 0;
let bodyDiv = 0;
let missing = 0;
for (const c of auditCards) {
  const o = eightById.get(identity(c));
  if (!o) {
    missing += 1;
    continue;
  }
  if (o.title === c.title && o.body === c.body) same += 1;
  else {
    if (o.title !== c.title) titleDiv += 1;
    if (o.body !== c.body) bodyDiv += 1;
  }
}

// claims vs cards milestone check
const claims = Object.values(audit.claimRegistry || {});
const badMilestone = claims
  .filter((c) => /^disc_ms_(km|pr|sessions|cumul|hours)$/.test(String(c.kind || '')))
  .filter((c) => {
    const a = (c.assertions || [])[0] || {};
    if (a.value === 0 && (a.unit === 'reps' || a.unit == null) && c.kind === 'disc_ms_km') return true;
    if (c.kind === 'disc_ms_km' && a.unit === 'reps') return true;
    if (c.kind === 'disc_ms_sessions' && (a.observedValues || []).some((r) => r.id === 'threshold' && r.unit === 'hours'))
      return true;
    if (a.value === 0 && a.operator === 'present' && /^disc_ms_/.test(c.kind)) return true;
    return false;
  })
  .map((c) => ({
    kind: c.kind,
    statement: c.statement,
    assertion: (c.assertions || [])[0]
  }));

const report = {
  auditCards: auditCards.length,
  eightAccessibleUnique: eightById.size,
  eightAccessibleRaw: eightCards.length,
  concordance: { same, titleDiv, bodyDiv, missingInEight: missing },
  badMilestoneClaims: badMilestone.length,
  badMilestoneSample: badMilestone.slice(0, 5),
  claimCount: claims.length
};

fs.writeFileSync(
  'diagnostics/m3-final-acceptance/CONCORDANCE_758.json',
  JSON.stringify(report, null, 2)
);
console.log(JSON.stringify(report, null, 2));
