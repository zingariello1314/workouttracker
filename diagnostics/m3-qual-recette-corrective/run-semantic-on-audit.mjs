/**
 * Recalcule la couverture sémantique sur l’audit post-corrections existant
 * (mesure avant rejeu P6 complet — transmission champs).
 */
import fs from 'fs';
import path from 'path';
import { runSemanticSportingChecks } from '../../src/utils/sport/evaluation/semanticSportingChecks.js';

const ROOT = 'diagnostics/m3-qual-live-post-corrections';
const OUT = 'diagnostics/m3-qual-recette-corrective';
fs.mkdirSync(OUT, { recursive: true });

const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'ANALYTICAL_AUDIT.json'), 'utf8'));
const cards = Object.values(audit.cardRegistry || {}).map((c) => ({
  ...c,
  metrics: c.metrics || {},
  claim: c.claim || null
}));

const semantic = runSemanticSportingChecks(cards);
const before = JSON.parse(
  fs.readFileSync('diagnostics/m3-qual-convergence-finale/chatgpt-pack/semantic-coverage.json', 'utf8')
);

const delta = {
  before: before.counts,
  after: semantic.counts,
  deltaExecuted: (semantic.counts.executed || 0) - (before.counts.executed || 0),
  deltaMissing: (semantic.counts.missing_fields || 0) - (before.counts.missing_fields || 0),
  deltaApplicable: (semantic.counts.applicable || 0) - (before.counts.applicable || 0),
  deltaPass: (semantic.counts.pass || 0) - (before.counts.pass || 0),
  deltaFail: (semantic.counts.fail || 0) - (before.counts.fail || 0)
};

fs.writeFileSync(path.join(OUT, 'semantic-coverage-before-after.json'), JSON.stringify({ delta, coverageByRule: semantic.coverageByRule, fails: semantic.fails?.slice?.(0, 40) || semantic.fails }, null, 2));
fs.writeFileSync(path.join(OUT, 'semantic-coverage.json'), JSON.stringify(semantic, null, 2));
console.log(JSON.stringify(delta, null, 2));
