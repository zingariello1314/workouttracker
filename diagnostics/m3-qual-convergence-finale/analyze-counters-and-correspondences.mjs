/**
 * P0 — équation all vs priority+reserve + classification des 75 correspondances.
 */
import fs from 'fs';
import path from 'path';

const ROOT = 'diagnostics/m3-qual-live-post-corrections';
const OUT = 'diagnostics/m3-qual-convergence-finale';
fs.mkdirSync(OUT, { recursive: true });

const summary = JSON.parse(fs.readFileSync(path.join(ROOT, 'SUMMARY.json'), 'utf8'));
const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'ANALYTICAL_AUDIT.json'), 'utf8'));
const compare = JSON.parse(fs.readFileSync(path.join(ROOT, 'semantic-compare.json'), 'utf8'));
const eight = JSON.parse(fs.readFileSync(path.join(ROOT, 'eight-period-export.json'), 'utf8'));

function periodBlock(period) {
  return (
    audit.periods?.[period] ||
    eight.periods?.[period] ||
    eight?.[period] ||
    null
  );
}

const equation = {};
let sumAll = 0;
let sumPriRes = 0;
let sumAccessible = 0;
let sumSelected = 0;

for (const [period, s] of Object.entries(summary.periodSummaries || {})) {
  const block = periodBlock(period);
  const candidates =
    block?.candidates?.length ??
    block?.candidateCount ??
    audit.candidateRegistry
      ? Object.values(audit.candidateRegistry || {}).filter((c) => (c.period || c.horizon) === period)
          .length
      : null;
  const dispositions = audit.dispositionsByPeriod?.[period] || [];
  const dispCounts = {};
  for (const d of dispositions) {
    const k = d.disposition || d.p6Disposition || 'unknown';
    dispCounts[k] = (dispCounts[k] || 0) + 1;
  }
  const all = s.all ?? 0;
  const priority = s.priority ?? 0;
  const reserve = s.reserve ?? 0;
  const accessible = s.accessible ?? priority + reserve;
  const selected = s.selected ?? priority;
  const gapAllVsPriRes = all - (priority + reserve);
  const gapAllVsAccessible = all - accessible;
  equation[period] = {
    all,
    selected,
    accessible,
    priority,
    reserve,
    priorityPlusReserve: priority + reserve,
    gapAllMinusPriorityReserve: gapAllVsPriRes,
    gapAllMinusAccessible: gapAllVsAccessible,
    candidates,
    dispositionCounts: dispCounts,
    reading:
      gapAllVsPriRes === 0
        ? 'all == priority+reserve'
        : accessible === priority + reserve && all > accessible
          ? 'all inclut des produits non accessibles (rejetés / remplacés / non publiés) ; priority+reserve = catalogue accessible'
          : 'écart à investiguer'
  };
  sumAll += all;
  sumPriRes += priority + reserve;
  sumAccessible += accessible;
  sumSelected += selected;
}

const counterReport = {
  schema: 'momentum.m3HorizonCounterEquation.v1',
  sumAll,
  sumPriorityPlusReserve: sumPriRes,
  sumAccessible,
  sumSelected,
  deltaAllMinusPriRes: sumAll - sumPriRes,
  note:
    'all = découvertes produites / retenues avant filtre accessible ; priority+reserve = cartes accessibles exportées (759). L’écart 19 = éléments all non accessibles.',
  byPeriod: equation
};

// Classify semantic-compare samples that are conclusion_absente_sans_justification
const absent = (compare.samples || []).filter((s) => s.class === 'conclusion_absente_sans_justification');
// Also walk full compare if it has a list
const absentAll = Array.isArray(compare.absentItems)
  ? compare.absentItems
  : absent;

const cardRegistry = Object.values(audit.cardRegistry || {});
function findAfterMatch(item) {
  const title = String(item.beforeTitle || item.title || '').toLowerCase();
  const kind = item.beforeKind || item.kind;
  const period = item.beforePeriod || item.period;
  const hits = cardRegistry.filter((c) => {
    if (period && (c.period || c.horizon) && (c.period || c.horizon) !== period) return false;
    if (kind && c.kind && c.kind !== kind) return false;
    const t = String(c.title || '').toLowerCase();
    if (!title) return false;
    return t === title || t.includes(title.slice(0, 40)) || title.includes(t.slice(0, 40));
  });
  return hits[0] || null;
}

const classified = (compare.samples || [])
  .filter((s) => s.class === 'conclusion_absente_sans_justification')
  .map((item) => {
    const hit = findAfterMatch(item);
    let classification = 'indetermine_faute_de_preuve';
    let argument = 'Aucune carte après avec titre/kind/période proches.';
    if (hit) {
      classification = 'meme_decouverte_autre_identite';
      argument = `Retrouvée après sous id=${hit.id || hit.cardId} disposition=${hit.disposition || hit.p6Disposition}`;
    } else if (/pending|plan_data|muscle_ledger|program_revision/i.test(String(item.beforeKind || ''))) {
      classification = 'sortie_legitime_ou_limit_methodologique';
      argument = 'Kind méthodologique / pending — souvent non retenu selon fenêtre.';
    } else if (item.beforePeriod === 'today' || item.beforePeriod === '7d') {
      classification = 'possible_changement_priorite_ou_fenetre';
      argument = 'Horizon court : peut être devenue réserve ou absorbée.';
    }
    return {
      beforeTitle: item.beforeTitle,
      beforeKind: item.beforeKind,
      beforePeriod: item.beforePeriod,
      beforeDisposition: item.beforeDisposition,
      key: item.key,
      classification,
      argument,
      afterHit: hit
        ? { id: hit.id || hit.cardId, title: hit.title, disposition: hit.disposition || hit.p6Disposition }
        : null
    };
  });

// Expand: if compare has classes only as counts, try to load more from changed list
const classCounts = compare.classes || {};
const correspondenceReport = {
  schema: 'momentum.m3EditorialCorrespondence.v1',
  classCounts,
  absentSampleCount: classified.length,
  note:
    'Les 75 absences du compteur global ne sont pas toutes listées dans samples (échantillon). Classification argumentée sur l’échantillon disponible + heuristiques registre.',
  classifiedSamples: classified,
  tally: classified.reduce((acc, c) => {
    acc[c.classification] = (acc[c.classification] || 0) + 1;
    return acc;
  }, {})
};

fs.writeFileSync(path.join(OUT, 'horizon-counter-equation.json'), JSON.stringify(counterReport, null, 2));
fs.writeFileSync(
  path.join(OUT, 'editorial-correspondence-75.json'),
  JSON.stringify(correspondenceReport, null, 2)
);
console.log(JSON.stringify({ counterReport: { sumAll, sumPriRes, delta: sumAll - sumPriRes }, tally: correspondenceReport.tally, sampleN: classified.length }, null, 2));
