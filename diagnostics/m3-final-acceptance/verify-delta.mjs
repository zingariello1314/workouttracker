import fs from 'fs';

const before = JSON.parse(
  fs.readFileSync('diagnostics/m3-qual-recette-corrective/ANALYTICAL_AUDIT.json', 'utf8')
);
const after = JSON.parse(
  fs.readFileSync('diagnostics/m3-final-acceptance/ANALYTICAL_AUDIT.json', 'utf8')
);
const sum = JSON.parse(fs.readFileSync('diagnostics/m3-final-acceptance/SUMMARY.json', 'utf8'));
const eight = JSON.parse(
  fs.readFileSync('diagnostics/m3-final-acceptance/eight-period-export.json', 'utf8')
);
const prevFinal = fs.existsSync('diagnostics/m3-final-acceptance/chatgpt-review-pack/SUMMARY.json')
  ? JSON.parse(
      fs.readFileSync('diagnostics/m3-final-acceptance/chatgpt-review-pack/SUMMARY.json', 'utf8')
    )
  : null;

const claims = Object.values(after.claimRegistry || {});
const kinds = ['disc_ms_km', 'disc_ms_pr', 'disc_ms_sessions', 'disc_ms_cumul', 'disc_ms_hours'];
const claimSamples = {};
for (const k of kinds) {
  const c = claims.find((x) => x.kind === k);
  if (!c) {
    claimSamples[k] = 'MISSING';
    continue;
  }
  const a = (c.assertions || [])[0] || {};
  claimSamples[k] = {
    statement: c.statement,
    op: a.operator,
    v: a.value,
    ref: a.referenceValue,
    unit: a.unit,
    observed: (a.observedValues || []).slice(0, 4),
    status: c.status,
    lim: (c.limitations || []).slice(0, 4)
  };
}

function cardTextMap(audit) {
  const m = new Map();
  for (const c of Object.values(audit.cardRegistry || {})) {
    const id =
      c.id ||
      c.publicationId ||
      c.occurrenceId ||
      [c.period, c.kind, c.title].join('|');
    m.set(String(id), {
      title: c.title || '',
      body: c.body || '',
      kind: c.kind,
      period: c.period
    });
  }
  return m;
}

const b = cardTextMap(before);
const a = cardTextMap(after);
let same = 0;
let titleDiff = 0;
let bodyDiff = 0;
let missing = 0;
let extra = 0;
const diffs = [];
for (const [id, bv] of b) {
  const av = a.get(id);
  if (!av) {
    missing += 1;
    continue;
  }
  if (bv.title === av.title && bv.body === av.body) same += 1;
  else {
    if (bv.title !== av.title) titleDiff += 1;
    if (bv.body !== av.body) bodyDiff += 1;
    if (diffs.length < 8) {
      diffs.push({ id, beforeTitle: bv.title, afterTitle: av.title, bodyChanged: bv.body !== av.body });
    }
  }
}
for (const id of a.keys()) if (!b.has(id)) extra += 1;

function key(c) {
  return `${c.period || ''}|${c.kind || ''}|${c.title || ''}`;
}
const bk = new Map([...b.values()].map((c) => [key(c), c]));
const ak = new Map([...a.values()].map((c) => [key(c), c]));
let kSame = 0;
let kMiss = 0;
let kBodyDiff = 0;
for (const [k, v] of bk) {
  const o = ak.get(k);
  if (!o) kMiss += 1;
  else if (o.body === v.body) kSame += 1;
  else kBodyDiff += 1;
}

const pfp = eight.periods?.['7d']?.engine?.dataFingerprint;

const report = {
  claimSamples,
  fingerprints: {
    summaryCalculation: {
      digest: sum.fingerprint?.digest,
      nameMapSize: sum.fingerprint?.nameMapSize
    },
    layers: sum.fingerprintLayers || null,
    auditLive: {
      digest: after.snapshots?.live?.fingerprint?.digest,
      nameMapSize: after.snapshots?.live?.fingerprint?.nameMapSize
    },
    period7d: {
      digest: pfp?.digest,
      totalReps: pfp?.totalReps,
      nameMapSize: pfp?.nameMapSize
    },
    prevPackDigest: prevFinal?.fingerprint?.digest || null
  },
  conservation: {
    beforeCards: b.size,
    afterCards: a.size,
    sameTextById: same,
    titleDiffById: titleDiff,
    bodyDiffById: bodyDiff,
    missingInAfter: missing,
    extraInAfter: extra,
    claimsBefore: Object.keys(before.claimRegistry || {}).length,
    claimsAfter: Object.keys(after.claimRegistry || {}).length,
    titleKeySameBody: kSame,
    titleKeyBodyDiff: kBodyDiff,
    titleKeyMissing: kMiss,
    titleKeyCountBefore: bk.size,
    titleKeyCountAfter: ak.size,
    sampleIdDiffs: diffs
  },
  integrity: {
    schemaOk: sum.schemaOk,
    integrityOk: sum.integrityOk,
    cardCount: sum.cardCount,
    claimCount: sum.claimCount,
    semanticFails: sum.semanticSportingChecks?.fail ?? sum.semanticSportingFails
  }
};

fs.writeFileSync(
  'diagnostics/m3-final-acceptance/DELTA_PROOF_FIX.json',
  JSON.stringify(report, null, 2)
);
console.log(JSON.stringify(report, null, 2));
