import fs from 'node:fs';

const q05 = JSON.parse(
  fs.readFileSync(
    'diagnostics/qualite-convergence-2026-12-10/q05-charge-series-reps/ANALYTICAL_AUDIT.json',
    'utf8'
  )
);
const q02 = JSON.parse(
  fs.readFileSync(
    'diagnostics/qualite-convergence-2026-12-10/vague-q02/ANALYTICAL_AUDIT_END11.json',
    'utf8'
  )
);
const probe = JSON.parse(
  fs.readFileSync(
    'diagnostics/qualite-convergence-2026-12-10/q05-charge-series-reps/PRODUCT_PROBE.json',
    'utf8'
  )
);

const find = (a, p, title) =>
  Object.values(a.cardRegistry || {}).find((c) => c.period === p && c.title === title);

const title = "Curl Zottman s'installe dans ton entraînement";
const before = find(q02, '1y', title);
const after = find(q05, '1y', title);

const out = {
  schema: 'momentum.q05.exemplesAvantApres.v1',
  publishedCard: {
    period: '1y',
    title,
    bodyChanged: String(before?.body || '') !== String(after?.body || ''),
    beforeBody: before?.body || null,
    afterBody: after?.body || null
  },
  trajectoryProbeExamples: probe.sample.filter(
    (s) =>
      s.mayClaimGlobalProgress ||
      s.reading === 'not_comparable' ||
      s.reading === 'load_up_reps_stable'
  )
};

fs.writeFileSync(
  'diagnostics/qualite-convergence-2026-12-10/q05-charge-series-reps/EXEMPLES_AVANT_APRES.json',
  JSON.stringify(out, null, 2)
);
console.log(
  JSON.stringify(
    {
      bodyChanged: out.publishedCard.bodyChanged,
      afterHasQ05: /Charge reconstruite|Charge en hausse|charge comparable/i.test(
        out.publishedCard.afterBody || ''
      ),
      probeN: out.trajectoryProbeExamples.length
    },
    null,
    2
  )
);
