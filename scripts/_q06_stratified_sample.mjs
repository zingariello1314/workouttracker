/**
 * Q06 — Échantillon stratifié + revue éditoriale indépendante (read-only).
 * Source : ANALYTICAL_AUDIT Q05 (même digest a58e35de, end 2026-12-11).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'diagnostics/qualite-convergence-2026-12-10/q06-jugement-editorial');
const AUDIT = path.join(
  root,
  'diagnostics/qualite-convergence-2026-12-10/q05-charge-series-reps/ANALYTICAL_AUDIT.json'
);
const Q04_AUDIT = path.join(
  root,
  'diagnostics/qualite-convergence-2026-12-10/q04-recette-finale/ANALYTICAL_AUDIT.json'
);
const PROBE = path.join(
  root,
  'diagnostics/qualite-convergence-2026-12-10/q05-charge-series-reps/PRODUCT_PROBE.json'
);

const audit = JSON.parse(fs.readFileSync(AUDIT, 'utf8'));
const q04Audit = fs.existsSync(Q04_AUDIT) ? JSON.parse(fs.readFileSync(Q04_AUDIT, 'utf8')) : null;
const probe = fs.existsSync(PROBE) ? JSON.parse(fs.readFileSync(PROBE, 'utf8')) : null;

const cards = Object.values(audit.cardRegistry || {});
const PERIODS = ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'];

function isPriority(c) {
  const d = String(c.disposition || c.p6Disposition || c.role || '');
  return (
    d === 'priority' ||
    d === 'promoted_fusion' ||
    d === 'promoted_over_cap' ||
    d === 'consolidated' ||
    c.role === 'priority'
  );
}
function isReserve(c) {
  return !isPriority(c);
}

const byPeriod = {};
for (const p of PERIODS) byPeriod[p] = cards.filter((c) => c.period === p);

/** Strates ciblées */
const focusMatchers = [
  { id: 'dips_parallel', re: /Dips.*occurrences|Dips : deux/i, kind: 'disc_composed_parallel_trajectories' },
  { id: 'hyper_habitual', re: /Hyperextension.*habituel|Hyperextension : niveau/i, kind: null },
  { id: 'curl_zottman', re: /Curl Zottman/i, kind: null },
  { id: 'oiseaux', re: /Oiseaux/i, kind: null },
  { id: 'military', re: /Développé militaire|militaire unilatéral/i, kind: null },
  { id: 'tractions', re: /Traction/i, kind: null },
  { id: 'curl_marteau', re: /Curl marteau/i, kind: null },
  { id: 'format_consol', re: /format|série/i, kind: 'disc_format_consolidation' },
  { id: 'emergence', re: /installe|émerg|réappar/i, kind: 'disc_emergence' },
  { id: 'sleep', re: /sommeil|sleep/i, kind: null },
  { id: 'volume_freq', re: /fréquence|volume/i, kind: null },
  { id: 'return', re: /retour|interruption|silence/i, kind: null },
  { id: 'pending', re: /prévu|pending|pas encore/i, kind: null },
  { id: 'q05_charge_prose', re: /Charge reconstruite|Charge en hausse|charge comparable/i, kind: null }
];

const sampled = [];
const seen = new Set();

function pushCard(c, reason) {
  if (!c?.id) return;
  const key = `${c.period}|${c.id}`;
  if (seen.has(key)) return;
  seen.add(key);
  sampled.push({
    sampleId: `S${String(sampled.length + 1).padStart(2, '0')}`,
    reason,
    period: c.period,
    id: c.id,
    kind: c.kind,
    title: c.title,
    disposition: c.disposition || c.p6Disposition || c.role || null,
    lane: isPriority(c) ? 'priority' : 'reserve',
    body: c.body,
    observedValues: c.observedValues || null,
    claimId: c.claimId || null,
    selectionReason: c.selectionReason || null,
    rival: c.rival || null,
    metricsSlim: c.metrics || null
  });
}

// 1) Focus discriminants (tous horizons pertinents, cap 2–3 / matcher)
for (const m of focusMatchers) {
  const hits = cards.filter(
    (c) => (!m.kind || c.kind === m.kind) && m.re.test(`${c.title || ''} ${c.body || ''}`)
  );
  const byP = new Map();
  for (const h of hits) {
    const list = byP.get(h.period) || [];
    if (list.length < 1) list.push(h);
    byP.set(h.period, list);
  }
  let n = 0;
  for (const p of PERIODS) {
    for (const h of byP.get(p) || []) {
      if (n >= 3) break;
      pushCard(h, `focus:${m.id}`);
      n += 1;
    }
  }
}

// 2) Stratification : 1–2 priority + 1–2 reserve par horizon
for (const p of PERIODS) {
  const pool = byPeriod[p] || [];
  const pri = pool.filter(isPriority);
  const res = pool.filter(isReserve);
  // Diversifier kinds
  const pickDiverse = (arr, n) => {
    const out = [];
    const kinds = new Set();
    for (const c of arr) {
      if (out.length >= n) break;
      if (kinds.has(c.kind) && out.length >= Math.ceil(n / 2)) continue;
      kinds.add(c.kind);
      out.push(c);
    }
    return out;
  };
  for (const c of pickDiverse(pri, 2)) pushCard(c, `strata:priority:${p}`);
  for (const c of pickDiverse(res, 2)) pushCard(c, `strata:reserve:${p}`);
}

// 3) Top kinds absents du sample
const kindCount = {};
for (const c of cards) kindCount[c.kind] = (kindCount[c.kind] || 0) + 1;
const sampledKinds = new Set(sampled.map((s) => s.kind));
const missingKinds = Object.entries(kindCount)
  .sort((a, b) => b[1] - a[1])
  .filter(([k]) => !sampledKinds.has(k))
  .slice(0, 8);
for (const [k] of missingKinds) {
  const c = cards.find((x) => x.kind === k && isPriority(x)) || cards.find((x) => x.kind === k);
  if (c) pushCard(c, `coverage:kind:${k}`);
}

/** Revue indépendante — critères A–H (pas de score unique) */
function reviewCase(s) {
  const blob = `${s.title || ''}\n${s.body || ''}`;
  const hasMeansVsTotals = /proximité des totaux|niveau moyen par séance/i.test(blob);
  const hasHabitual = /niveau habituel|exceptions?/i.test(blob);
  const hasChargeQ05 = /Charge (en hausse|reconstruite)|charge comparable/i.test(blob);
  const hasFourchette = /fourchette proche/i.test(blob);
  const factualIssues = [];
  const missedBetter = [];
  let thesisOk = 'adequate';
  let hierarchyOk = 'adequate';
  let notes = [];

  if (s.kind === 'disc_composed_parallel_trajectories' && /Dips/i.test(s.title || '')) {
    if (hasFourchette && hasMeansVsTotals) {
      notes.push(
        'Q04 : correction moyens présente dans le corps ; titre/amorce reste « fourchette proche » (thèse de proximité encore primaire dans la structure narrative).'
      );
      thesisOk = 'partial_q04_body_ok_title_proximity_led';
      hierarchyOk = 'needs_judgment'; // Q06 question centrale
    } else if (hasFourchette && !hasMeansVsTotals) {
      factualIssues.push('proximité totaux sans distinction des moyens — régression Q04?');
      thesisOk = 'weak';
    }
  }

  if (/Hyperextension/i.test(s.title || '') && hasHabitual) {
    notes.push('Thèse stabilité/exception cohérente avec OV habituels ; préférable à une moyenne globale si exceptions localisées.');
    thesisOk = 'strong_habitual';
  }

  if (/Curl Zottman/i.test(s.title || '') && hasChargeQ05) {
    notes.push('Q05 : abstention charge reconstruite publiée — méthodologie utile si elle évite une fausse progression.');
    thesisOk = 'abstention_useful';
  }

  if (/Oiseaux|militaire/i.test(s.title || '') && !hasChargeQ05 && s.lane === 'priority') {
    // check probe
    const probeHit = (probe?.sample || []).find(
      (p) =>
        p.mayClaimGlobalProgress &&
        ((/Oiseaux/i.test(s.title) && /Oiseaux/i.test(p.name || '')) ||
          (/militaire/i.test(s.title) && /militaire/i.test(p.name || '')))
    );
    if (probeHit) {
      missedBetter.push({
        type: 'q05_load_up_not_in_card_prose',
        probeReading: probeHit.reading,
        probeProse: probeHit.proseHint,
        note: 'Sonde trajectoire voit charge↑ reps stables ; carte publiée n’expose pas forcément cette thèse — vérifier si une autre carte le fait ou si sélection l’ignore.'
      });
    }
  }

  // Weak descriptive
  if (
    s.lane === 'priority' &&
    /installe dans ton entraînement/i.test(s.title || '') &&
    !hasChargeQ05 &&
    (s.body || '').length < 180
  ) {
    notes.push('Émergence courte en priorité — vérifier rivaux plus riches en réserve.');
  }

  return {
    sampleId: s.sampleId,
    period: s.period,
    kind: s.kind,
    title: s.title,
    lane: s.lane,
    dimensions: {
      A_pertinence: notes.length || missedBetter.length ? 'review' : 'ok_pending_detail',
      B_fidélité: factualIssues.length ? 'issue' : 'ok_apparent',
      C_mécanisme: thesisOk,
      D_valeur_info: hasMeansVsTotals || hasChargeQ05 || hasHabitual ? 'adds_context' : 'unknown',
      E_hiérarchie: hierarchyOk,
      F_complémentarité: s.lane === 'reserve' ? 'in_reserve' : 'n/a',
      G_proportion: 'unknown',
      H_contexte: 'unknown'
    },
    thesisPublished: s.title,
    bodyFull: s.body,
    factualIssues,
    missedBetter,
    notes,
    selectionReason: s.selectionReason,
    rival: s.rival
  };
}

const reviews = sampled.map(reviewCase);

// Ranking confrontations : même période, priorité vs meilleure réserve same-ish topic
const rankingCases = [];
for (const p of ['3m', '6m', '1y']) {
  const pri = sampled.filter((s) => s.period === p && s.lane === 'priority');
  const res = sampled.filter((s) => s.period === p && s.lane === 'reserve');
  if (!pri.length || !res.length) continue;
  rankingCases.push({
    period: p,
    priority: pri.slice(0, 3).map((s) => ({ sampleId: s.sampleId, kind: s.kind, title: s.title })),
    reserveRivals: res.slice(0, 4).map((s) => ({ sampleId: s.sampleId, kind: s.kind, title: s.title })),
    question: 'L’ordre priorité/réserve est-il défendable face aux rivaux échantillonnés ?'
  });
}

// Q03/Q04/Q05 contribution
const q04Bodies = cards.filter((c) =>
  /proximité des totaux|niveau moyen par séance/i.test(c.body || '')
);
const q05Bodies = cards.filter((c) =>
  /Charge reconstruite|Charge en hausse|charge comparable|sens global indéterminé/i.test(c.body || '')
);
const dips3 = cards.find(
  (c) => c.period === '3m' && c.kind === 'disc_composed_parallel_trajectories' && /Dips/i.test(c.title || '')
);
const dips3q04 = q04Audit
  ? Object.values(q04Audit.cardRegistry || {}).find(
      (c) =>
        c.period === '3m' &&
        c.kind === 'disc_composed_parallel_trajectories' &&
        /Dips/i.test(c.title || '')
    )
  : null;

const contribution = {
  schema: 'momentum.q06.q03q04q05Contribution.v1',
  mayClaimGlobalProgressConsumers: {
    verified: true,
    finding:
      'mayClaimGlobalProgress n’apparaît que dans q05LoadSeriesRepsInteraction + stance findings/metrics trajectoire — aucun usage dans editorialValueAdjustments / selectCollectively / scoring publication.',
    abusiveGlobalProgressRisk: 'low_not_demonstrated'
  },
  q04: {
    computedAndUsedInNarration: q04Bodies.length,
    sampleTitles: q04Bodies.slice(0, 5).map((c) => ({ period: c.period, title: c.title, lane: isPriority(c) ? 'priority' : 'reserve' })),
    dips3m: dips3
      ? {
          title: dips3.title,
          disposition: dips3.disposition || dips3.p6Disposition,
          lane: isPriority(dips3) ? 'priority' : 'reserve',
          hasMeansCorrection: /niveau moyen par séance/i.test(dips3.body || ''),
          stillOpensWithProximity: /fourchette proche/i.test(dips3.body || ''),
          bodyEqualsQ04: dips3q04 ? dips3.body === dips3q04.body : null,
          editorialNote:
            'Information Q04 utilisée dans le corps ; autoPriorityBonus=false — la sélection ne favorise pas explicitement la lecture moyens vs totaux. Thèse structurelle reste proximity-led + correctif.'
        }
      : null
  },
  q05: {
    computedAndUsedInNarration: q05Bodies.length,
    sampleTitles: q05Bodies.slice(0, 8).map((c) => ({
      period: c.period,
      title: c.title,
      kind: c.kind,
      lane: isPriority(c) ? 'priority' : 'reserve'
    })),
    probePositiveLoadUp: (probe?.sample || []).filter((p) => p.mayClaimGlobalProgress),
    gap:
      'Sonde trajectoire : Oiseaux / militaire = load_up_reps_stable. Cartes audit avec prose Q05 = surtout abstentions reconstructed (Curl Zottman). Hausses de charge dimensionnelles calculées mais rarement thèse principale publiée — contribution silencieuse côté sélection, pas absente du runtime.'
  },
  q03: {
    note: 'Plans historiques absents sur a58e35de — abstentions prescrit/réalisé attendues ; pas de flood de cartes Q03.',
    historicalPlansOnSnapshot: 0
  }
};

// Missed discoveries candidates (from probe + gaps)
const missed = {
  schema: 'momentum.q06.missedDiscoveries.v1',
  items: [
    {
      id: 'miss_oiseaux_load_up',
      evidence: (probe?.sample || []).find((p) => /Oiseaux/i.test(p.name || '') && p.mayClaimGlobalProgress),
      publishedWithProse: q05Bodies.some((c) => /Oiseaux/i.test(c.title || '')),
      assessment:
        'Phénomène charge↑ reps stables démontré en trajectoire. Si aucune carte accessible ne porte cette thèse, découverte potentiellement sous-sélectionnée — pas forcément une erreur si une carte plus forte domine le créneau.',
      severity: 'investigate'
    },
    {
      id: 'miss_military_load_up',
      evidence: (probe?.sample || []).find((p) => /militaire/i.test(p.name || '') && p.mayClaimGlobalProgress),
      publishedWithProse: q05Bodies.some((c) => /militaire/i.test(c.title || '')),
      assessment: 'Idem Oiseaux.',
      severity: 'investigate'
    },
    {
      id: 'dips_thesis_hierarchy',
      evidence: contribution.q04.dips3m,
      assessment:
        'Pas une découverte manquée : la distinction moyens est publiée. Question Q06 = est-ce que la proximité reste à tort le phénomène « principal » dans titre/amorce.',
      severity: 'editorial_structure'
    },
    {
      id: 'q05_instrumentation_gap',
      assessment:
        'Q05 rejeu bodyNarrationHits=0 vs Curl Zottman body modifié : regex d’instrumentation trop étroite / timing — défaut d’export (Q08), pas absence fonctionnelle.',
      severity: 'observability_q08'
    }
  ]
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(
  path.join(OUT, 'SAMPLED_PRIORITY_RESERVE_REVIEW.json'),
  JSON.stringify(
    {
      schema: 'momentum.q06.sampledReview.v1',
      fingerprintDigest: 'a58e35de',
      end: '2026-12-11',
      sourceAudit: 'q05-charge-series-reps/ANALYTICAL_AUDIT.json',
      totalCardsInAudit: cards.length,
      sampleSize: sampled.length,
      laneSplit: {
        priority: sampled.filter((s) => s.lane === 'priority').length,
        reserve: sampled.filter((s) => s.lane === 'reserve').length
      },
      periodCoverage: PERIODS.map((p) => ({
        period: p,
        n: sampled.filter((s) => s.period === p).length
      })),
      sample: sampled.map((s) => ({
        sampleId: s.sampleId,
        reason: s.reason,
        period: s.period,
        id: s.id,
        kind: s.kind,
        title: s.title,
        lane: s.lane,
        disposition: s.disposition
      })),
      reviews
    },
    null,
    2
  )
);
fs.writeFileSync(path.join(OUT, 'EDITORIAL_RANKING_CASES.json'), JSON.stringify({ schema: 'momentum.q06.ranking.v1', cases: rankingCases }, null, 2));
fs.writeFileSync(path.join(OUT, 'Q03_Q04_Q05_CONTRIBUTION_CHECKS.json'), JSON.stringify(contribution, null, 2));
fs.writeFileSync(path.join(OUT, 'MISSED_DISCOVERIES.json'), JSON.stringify(missed, null, 2));

console.log(
  JSON.stringify(
    {
      sampleSize: sampled.length,
      priority: sampled.filter((s) => s.lane === 'priority').length,
      reserve: sampled.filter((s) => s.lane === 'reserve').length,
      q04Body: q04Bodies.length,
      q05Body: q05Bodies.length,
      dipsLane: contribution.q04.dips3m?.lane,
      oiseauxPublished: missed.items[0].publishedWithProse,
      militaryPublished: missed.items[1].publishedWithProse
    },
    null,
    2
  )
);
