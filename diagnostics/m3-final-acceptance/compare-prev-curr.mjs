import { execSync } from 'child_process';
import fs from 'fs';

const prevRaw = execSync('git show HEAD:diagnostics/m3-final-acceptance/ANALYTICAL_AUDIT.json', {
  maxBuffer: 256 * 1024 * 1024,
  encoding: 'utf8'
});
const prev = JSON.parse(prevRaw);
const curr = JSON.parse(
  fs.readFileSync('diagnostics/m3-final-acceptance/ANALYTICAL_AUDIT.json', 'utf8')
);

const pk = Object.keys(prev.cardRegistry || {});
const ck = Object.keys(curr.cardRegistry || {});

let same = 0;
let title = 0;
let body = 0;
let miss = 0;
let extra = 0;
const samples = [];

for (const k of pk) {
  const v = prev.cardRegistry[k];
  const o = curr.cardRegistry[k];
  if (!o) {
    miss += 1;
    continue;
  }
  if ((v.title || '') === (o.title || '') && (v.body || '') === (o.body || '')) same += 1;
  else {
    if ((v.title || '') !== (o.title || '')) title += 1;
    if ((v.body || '') !== (o.body || '')) body += 1;
    if (samples.length < 12) {
      samples.push({
        k,
        prevTitle: v.title,
        currTitle: o.title,
        bodyChanged: (v.body || '') !== (o.body || '')
      });
    }
  }
}
for (const k of ck) if (!prev.cardRegistry[k]) extra += 1;

function bag(reg) {
  const m = new Map();
  for (const c of Object.values(reg || {})) {
    const key = [c.period, c.kind, c.title, c.body].join('\u0001');
    m.set(key, (m.get(key) || 0) + 1);
  }
  return m;
}
const pb = bag(prev.cardRegistry);
const cb = bag(curr.cardRegistry);
let bagSame = 0;
let bagOnlyPrev = 0;
let bagOnlyCurr = 0;
for (const [k, n] of pb) {
  const m = cb.get(k) || 0;
  bagSame += Math.min(n, m);
  if (n > m) bagOnlyPrev += n - m;
}
for (const [k, n] of cb) {
  const m = pb.get(k) || 0;
  if (n > m) bagOnlyCurr += n - m;
}

function claimSample(reg, kind) {
  const c = Object.values(reg || {}).find((x) => x.kind === kind);
  if (!c) return null;
  const a = (c.assertions || [])[0] || {};
  return { statement: c.statement, op: a.operator, v: a.value, ref: a.referenceValue, unit: a.unit };
}

const report = {
  prevCards: pk.length,
  currCards: ck.length,
  sameTextByKey: same,
  titleDiff: title,
  bodyDiff: body,
  missingKeys: miss,
  extraKeys: extra,
  bagSame,
  bagOnlyPrev,
  bagOnlyCurr,
  samples,
  claims: {
    prevKm: claimSample(prev.claimRegistry, 'disc_ms_km'),
    currKm: claimSample(curr.claimRegistry, 'disc_ms_km'),
    prevSessions: claimSample(prev.claimRegistry, 'disc_ms_sessions'),
    currSessions: claimSample(curr.claimRegistry, 'disc_ms_sessions'),
    prevPr: claimSample(prev.claimRegistry, 'disc_ms_pr'),
    currPr: claimSample(curr.claimRegistry, 'disc_ms_pr')
  }
};

fs.writeFileSync(
  'diagnostics/m3-final-acceptance/CONSERVATION_VS_HEAD.json',
  JSON.stringify(report, null, 2)
);
console.log(JSON.stringify(report, null, 2));
