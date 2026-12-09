/**
 * Rejoue uniquement compareSemanticEditions sur les audits déjà présents
 * pour exporter les 34 absences complètes (sans rebuild P6).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareSemanticEditions } from '../src/utils/sport/evaluation/semanticEditionCompare.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'diagnostics/m3-p6-reassembly');
const afterPath = path.join(outDir, 'ANALYTICAL_AUDIT.json');
const beforePath = path.join(
  root,
  'diagnostics/l1d-audit-2026-12-09-ro/ANALYTICAL_AUDIT.json'
);

if (!fs.existsSync(afterPath)) {
  console.error('Manque', afterPath);
  process.exit(1);
}
if (!fs.existsSync(beforePath)) {
  console.error('Archive audit introuvable', beforePath);
  process.exit(2);
}

const before = JSON.parse(fs.readFileSync(beforePath, 'utf8'));
const after = JSON.parse(fs.readFileSync(afterPath, 'utf8'));
const semantic = compareSemanticEditions({
  before,
  after,
  labelBefore: 'archive-l1d-ecc502e6',
  labelAfter: 'm3-rejeu'
});

fs.writeFileSync(path.join(outDir, 'semantic-compare.json'), JSON.stringify(semantic, null, 2));
fs.writeFileSync(
  path.join(outDir, 'semantic-unexplained.json'),
  JSON.stringify(semantic.unexplainedRows || [], null, 2)
);
console.log(
  JSON.stringify(
    {
      beforePath,
      unexplained: semantic.unexplainedRows?.length,
      classes: semantic.classes
    },
    null,
    2
  )
);
