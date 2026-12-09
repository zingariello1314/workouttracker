/**
 * Dossier des 34 conclusion_absente_sans_justification (snapshots distincts).
 * Ne force aucune équivalence inventée.
 * Usage: npx vite-node scripts/m3-classify-34-diffs.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'diagnostics/m3-convergence-finale');
fs.mkdirSync(outDir, { recursive: true });

const comparePath = path.join(root, 'diagnostics/m3-p6-reassembly/semantic-compare.json');
const auditPath = path.join(root, 'diagnostics/m3-p6-reassembly/ANALYTICAL_AUDIT.json');
const summaryPath = path.join(root, 'diagnostics/m3-p6-reassembly/REASSEMBLY_SUMMARY.json');

if (!fs.existsSync(comparePath)) {
  console.error('Manque', comparePath);
  process.exit(1);
}

const compare = JSON.parse(fs.readFileSync(comparePath, 'utf8'));
const audit = fs.existsSync(auditPath)
  ? JSON.parse(fs.readFileSync(auditPath, 'utf8'))
  : null;
const summary = fs.existsSync(summaryPath)
  ? JSON.parse(fs.readFileSync(summaryPath, 'utf8'))
  : null;

const samples = Array.isArray(compare.samples) ? compare.samples : [];
const fromSamples = samples.filter(
  (s) => s.class === 'conclusion_absente_sans_justification'
);
let fullUnexplained =
  Array.isArray(compare.unexplainedRows) && compare.unexplainedRows.length
    ? compare.unexplainedRows
    : fromSamples;

const detailPath = path.join(root, 'diagnostics/m3-p6-reassembly/semantic-unexplained.json');
if (fs.existsSync(detailPath)) {
  const detail = JSON.parse(fs.readFileSync(detailPath, 'utf8'));
  if (Array.isArray(detail) && detail.length >= fullUnexplained.length) fullUnexplained = detail;
  else if (Array.isArray(detail?.rows) && detail.rows.length >= fullUnexplained.length) {
    fullUnexplained = detail.rows;
  }
}

// Compléter depuis REASSEMBLY_SUMMARY si le compare n’a exporté qu’un échantillon
if (fullUnexplained.length < (compare.classes?.conclusion_absente_sans_justification || 34)) {
  const summarySamples = Array.isArray(summary?.semanticCompare?.samples)
    ? summary.semanticCompare.samples
    : Array.isArray(summary?.samples)
      ? summary.samples
      : [];
  const extra = summarySamples.filter(
    (s) => s.class === 'conclusion_absente_sans_justification'
  );
  const seen = new Set(fullUnexplained.map((r) => r.key));
  extra.forEach((row) => {
    if (!seen.has(row.key)) fullUnexplained.push(row);
  });
}

const afterCards = audit?.cardRegistry ? Object.values(audit.cardRegistry) : [];
const afterByTitle = new Map();
const afterByKind = new Map();
afterCards.forEach((c) => {
  const t = String(c.title || '')
    .trim()
    .toLowerCase();
  if (t) afterByTitle.set(t, c);
  const k = String(c.kind || '');
  if (k) {
    const list = afterByKind.get(k) || [];
    list.push(c);
    afterByKind.set(k, list);
  }
});

function classifyCase(row) {
  const beforeTitle = row.beforeTitle || row.title || null;
  const key = row.key || '';
  const period = row.beforePeriod || row.period || null;
  const titleLc = String(beforeTitle || '')
    .trim()
    .toLowerCase();
  const sameTitle = titleLc ? afterByTitle.get(titleLc) : null;

  // Indices dans la clé
  const kindMatch = key.match(/\|([a-z0-9_]+)\|text:/i);
  const kindHint = kindMatch?.[1] || null;
  const sameKindPool = kindHint ? afterByKind.get(kindHint) || [] : [];

  let classification = 'impossible_a_determiner_snapshots_distincts';
  let note = 'Snapshots archive vs rejeu non bit-identiques (digest distinct).';
  let presenceUnderOtherId = null;

  if (sameTitle) {
    classification = 'meme_conclusion_sous_autre_cle';
    note = 'Titre identique retrouvé dans le registre après sous une autre identité.';
    presenceUnderOtherId = {
      id: sameTitle.id,
      kind: sameTitle.kind,
      disposition: sameTitle.disposition || sameTitle.role
    };
  } else if (row.afterTitle && row.afterTitle !== beforeTitle) {
    classification = 'texte_ou_identite_modifiee';
    note = 'Après présent avec un titre différent (remplacement / reformulation).';
  } else if (/pending_|plan_data_insufficient|aujourd.?hui/i.test(key + (beforeTitle || ''))) {
    classification = 'sortie_justifiee_par_les_donnees_ou_contexte_temporel';
    note =
      'Conclusion liée au contexte « aujourd’hui / pending / plan » — sensible à la date du rejeu et au digest.';
  } else if (sameKindPool.length > 0) {
    classification = 'possible_absorption_ou_relation_collective';
    note = `Même kind (${kindHint}) encore présent (${sameKindPool.length}) — identité exacte non prouvée.`;
    presenceUnderOtherId = {
      sampleIds: sameKindPool.slice(0, 3).map((c) => c.id)
    };
  } else if (!row.afterTitle && !sameTitle) {
    classification = 'perte_ou_incomparabilite_non_tranchee';
    note =
      'Absente du rejeu sous cette clé ; sans entrées LIVE_INPUTS bit-identiques, perte injustifiée non démontrable.';
  }

  return {
    horizon: period,
    oldIdentity: key,
    phenomenon: kindHint || row.beforeDisposition || null,
    centralConclusion: beforeTitle,
    sourceProofs: row.beforeEvidence || row.evidence || null,
    presenceUnderOtherId,
    dataDiff: summary?.fingerprint
      ? {
          beforeDigest: summary?.referenceDigest || compare.labelBefore,
          afterDigest: summary?.rejeuDigest || compare.labelAfter,
          note: 'digest archive ≠ rejeu — ne justifie pas automatiquement chaque disparition'
        }
      : {
          beforeLabel: compare.labelBefore,
          afterLabel: compare.labelAfter
        },
    editionDiff: {
      beforeDisposition: row.beforeDisposition || null,
      afterDisposition: row.afterDisposition || null
    },
    classificationDiff: row.class,
    collectiveAbsorption: Boolean(presenceUnderOtherId?.sampleIds),
    admissibility: row.beforeDisposition || null,
    correspondenceVerdict: classification,
    note
  };
}

const dossier = fullUnexplained.map(classifyCase);
const byClass = dossier.reduce((acc, row) => {
  acc[row.correspondenceVerdict] = (acc[row.correspondenceVerdict] || 0) + 1;
  return acc;
}, {});

const report = {
  schema: 'momentum.m3EditionDiffDossier.v1',
  source: path.relative(root, comparePath),
  expectedUnexplained: compare.classes?.conclusion_absente_sans_justification ?? 34,
  rowsAnalyzed: dossier.length,
  snapshotsDistinct: true,
  digestNote:
    'Le digest ecc502e6 de l’archive initiale n’est pas reproduit bit-à-bit depuis LIVE_INPUTS ; les deux snapshots restent explicitement distincts.',
  byClass,
  cases: dossier,
  limits: [
    'Pas d’équivalence inventée pour réduire le compteur.',
    'Une différence de digest n’est pas une justification automatique de toutes les disparitions.',
    'Contrôle des pertes éditoriales poursuivi uniquement sur données effectivement comparables.'
  ]
};

const outPath = path.join(outDir, 'edition-34-diffs-dossier.json');
fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
console.log(JSON.stringify({ outPath, rowsAnalyzed: dossier.length, byClass }, null, 2));
