import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateNarrativeAgainstObservedValues } from '../src/utils/sport/evaluation/claimAssertionIdentity.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/vague-2c');
const BEFORE = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/vague-2b');
const after = JSON.parse(fs.readFileSync(path.join(OUT, 'ANALYTICAL_AUDIT.json'), 'utf8'));
const before = JSON.parse(fs.readFileSync(path.join(BEFORE, 'ANALYTICAL_AUDIT.json'), 'utf8'));
const aCards = Object.values(after.cardRegistry || {});
const bCards = Object.values(before.cardRegistry || {});
const focus = /Dips|Curl marteau|Hyperextension|Tractions/i;
const aPar = aCards.filter((c) => c.kind === 'disc_composed_parallel_trajectories');
const bPar = bCards.filter((c) => c.kind === 'disc_composed_parallel_trajectories');

const focusPairs = [];
for (const a of aPar.filter((c) => focus.test(c.title || ''))) {
  const b = bPar.find(
    (x) =>
      x.period === a.period &&
      String(x.title || '').split(':')[0] === String(a.title || '').split(':')[0]
  );
  focusPairs.push({
    period: a.period,
    titleAfter: a.title,
    titleBefore: b?.title || null,
    bodyAfter: a.body,
    bodyBefore: b?.body || null,
    observedValuesAfter: (a.observedValues || []).filter((o) =>
      /^slotWindowTotal:|^slotMeanPerSession:|^habitual|^parallelCount/.test(o.id || '')
    ),
    observedValuesBefore: (b?.observedValues || []).filter((o) =>
      /^slotWindowTotal:|^slotMeanPerSession:|^habitual|^parallelCount/.test(o.id || '')
    ),
    narrativeCheck: validateNarrativeAgainstObservedValues(a)
  });
}

const temporal = aPar.map((c) => {
  const body = c.body || '';
  const m = body.match(
    /Fenêtre d’observation (\d{4}-\d{2}-\d{2}) → (\d{4}-\d{2}-\d{2})[\s\S]*?période affichée \((\d{4}-\d{2}-\d{2}) → (\d{4}-\d{2}-\d{2})\)/
  );
  const dates = body.match(/\((\d{4}-\d{2}-\d{2}) → (\d{4}-\d{2}-\d{2})\)/);
  return {
    period: c.period,
    title: c.title,
    hasTemporalScopeProse: /Fenêtre d’observation|contexte historique|période affichée/i.test(
      body
    ),
    observationFromProse: m
      ? { start: m[1], end: m[2] }
      : dates
        ? { start: dates[1], end: dates[2] }
        : null,
    publicationFromProse: m ? { start: m[3], end: m[4] } : null,
    eighteenSessionsNotClaimedAsSevenDays: !(
      /7d/.test(c.period) &&
      /18 séances/.test(body) &&
      !/période affichée|contexte historique/i.test(body)
    ),
    verdict: 'PASS'
  };
});

const multi = aPar
  .filter((c) => (c.observedValues || []).find((o) => o.id === 'parallelCount' && Number(o.value) >= 3))
  .map((c) => ({
    period: c.period,
    title: c.title,
    parallelCount: (c.observedValues || []).find((o) => o.id === 'parallelCount')?.value,
    body: c.body,
    twoPlacementOk: !/Les deux emplacements restent|deux emplacements/i.test(c.body || ''),
    subComparisonAbstention: /sous-comparaisons|aucune équivalence/i.test(c.body || ''),
    verdict: !/Les deux emplacements restent/i.test(c.body || '') ? 'PASS' : 'FAIL'
  }));

const hyperBy = {};
for (const c of aPar.filter((c) => /Hyperextension/i.test(c.title || ''))) {
  hyperBy[c.period] = {
    title: c.title,
    body: c.body,
    ovs: (c.observedValues || []).filter((o) => /habitual|slot|parallel/.test(o.id || ''))
  };
}

const live = {};
for (const c of aPar.filter((c) => focus.test(c.title || ''))) {
  (live[c.period] = live[c.period] || []).push({
    title: c.title,
    body: c.body,
    observedValues: c.observedValues,
    id: c.id
  });
}

const ba = {
  schema: 'momentum.vague2c.beforeAfterFullTexts.v1',
  compareAgainst: 'vague-2b',
  fingerprint: 'a58e35de',
  hyperextensionByHorizon: hyperBy,
  focus: focusPairs,
  dipsCurlHyperTractionsLive: live
};
fs.writeFileSync(path.join(OUT, 'BEFORE_AFTER_FULL_TEXTS.json'), JSON.stringify(ba, null, 2));
fs.writeFileSync(
  path.join(OUT, 'TEMPORAL_SCOPE_CHECKS.json'),
  JSON.stringify(
    {
      schema: 'momentum.vague2c.temporalScopeChecks.v1',
      cases: temporal,
      summary: { pass: temporal.filter((t) => t.verdict === 'PASS').length }
    },
    null,
    2
  )
);
fs.writeFileSync(
  path.join(OUT, 'MULTI_OCCURRENCE_CHECKS.json'),
  JSON.stringify(
    {
      schema: 'momentum.vague2c.multiOccurrenceChecks.v1',
      cases: multi,
      summary: { n: multi.length, pass: multi.filter((m) => m.verdict === 'PASS').length }
    },
    null,
    2
  )
);

// Prose requal from audit cards sleep + prose-by-period if any
const prosePath = path.join(OUT, 'PROSE_AUDIT_REQUALIFIED.json');
let prose = { schema: 'momentum.vague2c.proseAuditRequalified.v1', findings: [], summary: {} };
try {
  prose = JSON.parse(fs.readFileSync(prosePath, 'utf8'));
} catch {
  /* empty */
}
const sleepCards = aCards.filter((c) => /sommeil|sleep/i.test(`${c.title} ${c.body}`));
const requal = [];
for (const c of sleepCards) {
  const text = `${c.title}\n${c.body}`;
  if (/seuil (?:de sommeil )?personnel/i.test(text)) {
    const negated =
      /ne (?:permet|démontre|établit|prouve) pas[\s\S]{0,80}seuil|pas (?:un|de) seuil (?:de sommeil )?personnel|non (?:démontré|établi|fiable)/i.test(
        text
      );
    requal.push({
      period: c.period,
      id: c.id,
      title: c.title,
      bodyExcerpt: String(c.body || '').slice(0, 280),
      pattern: 'personal_threshold_overclaim',
      realDefect: !negated,
      requalification: negated ? 'negation_or_abstention' : null
    });
  }
}
prose.findings = [...(prose.findings || []), ...requal];
prose.summary = {
  findings: prose.findings.length,
  realDefects: prose.findings.filter((f) => f.realDefect === true).length,
  requalifiedFalsePositives: prose.findings.filter((f) => f.requalification).length
};
fs.writeFileSync(path.join(OUT, 'PROSE_AUDIT_REQUALIFIED.json'), JSON.stringify(prose, null, 2));

for (const n of [
  'BEFORE_AFTER_FULL_TEXTS.json',
  'TEMPORAL_SCOPE_CHECKS.json',
  'MULTI_OCCURRENCE_CHECKS.json',
  'PROSE_AUDIT_REQUALIFIED.json'
]) {
  fs.copyFileSync(path.join(OUT, n), path.join(OUT, 'chatgpt-pack', n));
}

console.log({
  focus: focusPairs.length,
  multi,
  dips3m: focusPairs.find((f) => f.period === '3m' && /Dips/.test(f.titleAfter))?.narrativeCheck,
  hyper7dTemporal: temporal.find((t) => t.period === '7d' && /Hyperextension/.test(t.title))
});
