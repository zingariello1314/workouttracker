/**
 * Corpus d’évaluation qualitative (textes complets + métadonnées).
 * Ne déclare PAS une évaluation humaine.
 * Usage: npx vite-node scripts/m3-qualitative-corpus.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analysisEditionKey } from '../src/utils/sport/analysisEdition.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'diagnostics/m3-convergence-finale');
fs.mkdirSync(outDir, { recursive: true });

const auditPath = path.join(root, 'diagnostics/m3-p6-reassembly/ANALYTICAL_AUDIT.json');
const eightPath = path.join(root, 'diagnostics/m3-p6-reassembly/eight-period-export.json');
const summaryPath = path.join(root, 'diagnostics/m3-p6-reassembly/REASSEMBLY_SUMMARY.json');

if (!fs.existsSync(auditPath)) {
  console.error('Manque', auditPath);
  process.exit(1);
}

const audit = JSON.parse(fs.readFileSync(auditPath, 'utf8'));
const eight = fs.existsSync(eightPath)
  ? JSON.parse(fs.readFileSync(eightPath, 'utf8'))
  : null;
const summary = fs.existsSync(summaryPath)
  ? JSON.parse(fs.readFileSync(summaryPath, 'utf8'))
  : null;

const cards = Object.values(audit.cardRegistry || {});
const PERIODS = ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'];

function scoreHeuristic(card) {
  const title = `${card.title || ''} ${card.body || ''}`;
  let s = 0;
  if (card.claim) s += 2;
  if ((card.body || '').length > 180) s += 2;
  if (/parce que|alors que|sans que|ce n’est pas|limites?/i.test(title)) s += 2;
  if (/ahp_|resistance|format|repertoire|return|hyperextension|charge/i.test(card.kind || ''))
    s += 2;
  if (/^\s*\d/.test(card.title || '')) s -= 1;
  if ((card.body || '').length < 40) s -= 2;
  return s;
}

function packCard(card, tag) {
  return {
    sampleTag: tag,
    id: card.id,
    occurrenceId: card.occurrenceId || null,
    phenomenonId: card.phenomenonId || null,
    publicationId: card.publicationId || null,
    period: card.period || null,
    kind: card.kind || null,
    category: card.family || card.nature || card.category || null,
    editorialLevel: card.disposition || card.role || null,
    title: card.title || null,
    body: card.body || card.text || null,
    evidence: typeof card.evidence === 'string' ? card.evidence : null,
    claimStatement: card.claim?.statement || null,
    assertions: card.claim?.assertions || null,
    limitations: card.limitations || card.metrics?.limitations || null,
    parentId: card.parentId || card.collapsedInto || null,
    hierarchyLink: card.hierarchyLink || null,
    admission: card.admission || card.selectionReason || null,
    heuristicScore: scoreHeuristic(card),
    snapshotRevision: summary?.fingerprint?.digest || null
  };
}

const byPeriod = {};
for (const p of PERIODS) {
  const list = cards.filter((c) => c.period === p);
  const priority = list.filter((c) => c.role === 'priority' || c.disposition === 'priority');
  const reserve = list.filter((c) => c.role === 'reserve' || c.disposition === 'demoted_priority');
  const deepenings = list.filter(
    (c) =>
      c.disposition === 'deepening_of_collective' ||
      c.disposition === 'deepening_accessible' ||
      c.role === 'deepening'
  );
  const ahp = list.filter((c) => /ahp_/i.test(c.kind || ''));
  const scored = [...list].sort((a, b) => scoreHeuristic(b) - scoreHeuristic(a));
  const weak = [...list].sort((a, b) => scoreHeuristic(a) - scoreHeuristic(b));
  const independent = list.filter((_, i) => i % Math.max(1, Math.floor(list.length / 5)) === 0);

  byPeriod[p] = {
    total: list.length,
    priorityCount: priority.length,
    reserveCount: reserve.length,
    deepeningCount: deepenings.length,
    ahpCount: ahp.length,
    samples: [
      ...scored.slice(0, 3).map((c) => packCard(c, 'best_heuristic')),
      ...weak.slice(0, 2).map((c) => packCard(c, 'weak_heuristic')),
      ...priority.slice(0, 2).map((c) => packCard(c, 'priority')),
      ...reserve.slice(0, 2).map((c) => packCard(c, 'complementary')),
      ...deepenings.slice(0, 2).map((c) => packCard(c, 'deepening')),
      ...ahp.slice(0, 2).map((c) => packCard(c, 'ahp')),
      ...independent.slice(0, 3).map((c) => packCard(c, 'independent_stride'))
    ]
  };
}

// 7d : conserver jusqu’à 46 textes si disponibles
const seven = cards.filter((c) => c.period === '7d');
const sevenFull = seven.slice(0, 46).map((c) => packCard(c, 'seven_day_full_set'));

// Cas sportifs obligatoires
const requiredQueries = [
  { id: 'hyperextension', re: /hyperextension/i },
  { id: 'collective_return', re: /revient après|réinstallation|reprise/i },
  { id: 'ahp_load', re: /charge en hausse|ahp_resistance/i },
  { id: 'format_shift', re: /5\s*[×x]\s*20|4\s*[×x]\s*25|format/i },
  { id: 'sleep_garmin', re: /sommeil|garmin|pas\b/i },
  { id: 'volume_frequency', re: /volume|fréquence|rythme/i },
  { id: 'program_vs_realized', re: /programme|prescription|réalis/i }
];
const requiredCases = requiredQueries.map((q) => {
  const hits = cards.filter(
    (c) => q.re.test(`${c.title || ''} ${c.body || ''} ${c.kind || ''}`)
  );
  return {
    id: q.id,
    hitCount: hits.length,
    samples: hits.slice(0, 4).map((c) => packCard(c, `required:${q.id}`))
  };
});

const corpus = {
  schema: 'momentum.m3QualitativeCorpus.v1',
  note: 'Corpus documentaire pour évaluation externe — ne constitue pas une évaluation humaine.',
  generatedAt: new Date().toISOString(),
  analysisEdition: analysisEditionKey(),
  fingerprintDigest: summary?.fingerprint?.digest || null,
  cardCount: cards.length,
  claimCount: Object.keys(audit.claimRegistry || {}).length,
  byPeriod,
  sevenDayFullTexts: {
    available: seven.length,
    exported: sevenFull.length,
    note:
      seven.length >= 46
        ? '46 cartes 7d exportées (plafond demandé)'
        : `Population 7d = ${seven.length} (≠ 46 historiques) — changements documentés`,
    cards: sevenFull
  },
  requiredSportCases: requiredCases,
  evaluationDimensions: [
    'exactitude',
    'pertinence',
    'profondeur',
    'comprehension_sportive',
    'pertinence_temporelle',
    'valeur_informative_marginale',
    'qualite_redaction',
    'calibration'
  ],
  missedDiscoveryProtocol: {
    status: 'prepared_not_human_judged',
    steps: [
      'examiner données période',
      'formuler questions sportives indépendantes',
      'croiser avec cartes produites',
      'classer manques (impossible / non transmis / détecteur / absorbé / non prioritaire)'
    ]
  }
};

const outPath = path.join(outDir, 'qualitative-corpus.json');
fs.writeFileSync(outPath, JSON.stringify(corpus, null, 2));

// Export compact lisible (markdown index)
const md = [];
md.push('# Corpus qualitatif M3 — index');
md.push('');
md.push(`Édition: \`${corpus.analysisEdition.slice(0, 80)}…\``);
md.push(`Fingerprint: \`${corpus.fingerprintDigest || 'n/a'}\``);
md.push(`Cartes: ${corpus.cardCount} · Claims: ${corpus.claimCount}`);
md.push('');
md.push('> Ne constitue **pas** une évaluation humaine indépendante.');
md.push('');
for (const p of PERIODS) {
  const row = byPeriod[p];
  md.push(`## ${p} — ${row.total} cartes (prio ${row.priorityCount} / réserve ${row.reserveCount})`);
  row.samples.slice(0, 5).forEach((s) => {
    md.push(`- **[${s.sampleTag}]** ${s.title || s.id}`);
  });
  md.push('');
}
fs.writeFileSync(path.join(outDir, 'qualitative-corpus-index.md'), md.join('\n'));

console.log(
  JSON.stringify(
    {
      outPath,
      cardCount: corpus.cardCount,
      seven: seven.length,
      required: requiredCases.map((r) => ({ id: r.id, hits: r.hitCount }))
    },
    null,
    2
  )
);
