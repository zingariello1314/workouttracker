/**
 * Audit sportif des 8 enfants C-2 + accessibilité.
 * Usage: npx vite-node scripts/m3-c2-sport-audit.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'diagnostics/m3-qual-convergence-finale');
fs.mkdirSync(outDir, { recursive: true });

const auditPath = path.join(root, 'diagnostics/m3-qual-live-post-corrections/ANALYTICAL_AUDIT.json');
const c2Path = path.join(root, 'diagnostics/m3-p6-reassembly/c2-detail.json');
if (!fs.existsSync(auditPath)) {
  console.error('Manque', auditPath);
  process.exit(1);
}

const audit = JSON.parse(fs.readFileSync(auditPath, 'utf8'));
const c2Prev = fs.existsSync(c2Path) ? JSON.parse(fs.readFileSync(c2Path, 'utf8')) : null;
const parentId =
  c2Prev?.parentId || 'disc_format_consolidation|ex:1993865426|2026-12-07';

const cards = Object.values(audit.cardRegistry || {});
const claims = audit.claimRegistry || {};
const dispos = audit.publicationRuns?.dispositions || [];
const kids = dispos.filter((d) => d.collapsedInto === parentId);
const parentCard = cards.find((c) => c.id === parentId || c.claimId === parentId) || null;
const parentAccessible = cards.filter(
  (c) =>
    (c.id === parentId || String(c.id || '').includes('repertoire') || c.kind === 'disc_repertoire_stability') &&
    (c.disposition === 'priority' ||
      c.disposition === 'autonomous' ||
      c.role === 'priority' ||
      c.role === 'reserve')
);

const childRows = kids.map((d) => {
  const card = cards.find((c) => c.id === d.id || c.occurrenceId === d.id) || null;
  const claim = d.claimId ? claims[d.claimId] || claims[`claim:${d.claimId}`] : null;
  const proof = d.equivalence?.proof || d.equivalence || null;
  const sameMetricOnly =
    proof?.groupKey?.startsWith?.('stable:') || proof?.operator === 'stable';
  const movementSpecific =
    /traction|curl|hyperextension|pompe|développé/i.test(d.title || '') &&
    !/répertoire/i.test(d.title || '');
  return {
    id: d.id,
    title: d.title,
    kind: d.kind,
    disposition: d.disposition,
    reason: d.reason,
    equivalenceReason: d.equivalence?.reason || null,
    proof,
    subjectKey: d.subjectKey || proof?.subjectId || null,
    movementSpecific,
    sameMetricOnly,
    classification: movementSpecific
      ? sameMetricOnly
        ? 'collective_support_not_interchangeable'
        : 'distinct_conclusion'
      : 'possibly_redundant',
    accessibleAsCard: Boolean(
      card &&
        (card.role === 'reserve' ||
          card.role === 'priority' ||
          card.role === 'deepening' ||
          card.disposition === 'deepening_of_collective' ||
          card.disposition === 'deepening_accessible' ||
          d.disposition === 'deepening_accessible' ||
          d.disposition === 'deepening_of_collective')
    ),
    cardRole: card?.role || null,
    cardDisposition: card?.disposition || d.disposition || null,
    claimStatement: claim?.statement || null,
    canReachFromParent:
      Boolean(parentCard?.childIds?.includes?.(d.id)) ||
      Boolean(d.fusionLineage?.survivorId) ||
      Boolean(proof?.parentId === parentId)
  };
});

const summary = {
  parentId,
  parentTitle: parentCard?.title || kids[0]?.equivalence?.proof?.parentId || null,
  parentKind: parentCard?.kind || 'disc_repertoire_stability?',
  absorbedCount: kids.length,
  withProof: kids.filter((d) => d.equivalence?.proof).length,
  classifications: childRows.reduce((acc, row) => {
    acc[row.classification] = (acc[row.classification] || 0) + 1;
    return acc;
  }, {}),
  children: childRows,
  recommendation:
    childRows.every((r) => r.classification === 'collective_support_not_interchangeable')
      ? 'Le parent synthétise un phénomène collectif de stabilité de format ; les enfants restent des supports non interchangeables — préférer relation support/collective plutôt qu’équivalence stricte si le catalogue les masque.'
      : 'Voir classifications individuelles',
  note:
    'equivalence.proof actuelle = preuve de regroupement (même opérateur stable:format_level), pas preuve que les conclusions sportives sont interchangeables.'
};

fs.writeFileSync(path.join(outDir, 'c2-sport-audit.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));

