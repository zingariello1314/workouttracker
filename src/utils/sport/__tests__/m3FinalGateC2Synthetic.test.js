/**
 * FINAL GATE — C-2 synthétique positif / négatif / mixte (hors données personnelles).
 */
import { describe, expect, it } from 'vitest';
import { consolidateConclusions } from '../narrativeCoherenceEngine.js';
import { insightsFromP6 } from '../p6Publication.js';
import { runGameCCollective } from '../evaluation/gameCCollective.js';
import { structureGameCReport } from '../evaluation/structuredEvalReports.js';

function makeStableRow(exerciseId, title) {
  return {
    discovery: {
      id: `disc_format_consolidation|ex:${exerciseId}|gap:2026-12-01|null|historical_maintenance`,
      title,
      body: `${title} — niveau historique`,
      kind: 'disc_format_consolidation',
      evidence: 'historique'
    },
    claim: {
      id: `claim|ex:${exerciseId}|stable|format`,
      statement: 'le niveau historique se maintient',
      assertions: [
        {
          subjectId: `ex:${exerciseId}`,
          metricId: 'format_level',
          operator: 'stable',
          value: 1
        }
      ],
      evidenceIds: [`ev-${exerciseId}`],
      layer: 'conclusion'
    },
    wasPriority: true
  };
}

function flatten(row) {
  return {
    ...(row.discovery || {}),
    claim: row.claim || row.discovery?.claim || null,
    title: row.discovery?.title || row.title || row.claim?.statement || 'Sans titre',
    body: row.discovery?.body || row.body || '',
    p6Disposition: row.p6Disposition,
    collapsedInto: row.collapsedInto || null,
    hierarchyLink: row.hierarchyLink || null,
    fusionLineage: row.fusionLineage || null
  };
}

describe('M3 final gate — C-2 synthétique', () => {
  it('positif : ≥8 deepenings avec preuves → pas de parent_absorbs_many_without_proofs', () => {
    const rows = Array.from({ length: 9 }, (_, i) =>
      makeStableRow(String(200 + i), `Mouvement + ${i}`)
    );
    const { fused, survivors } = consolidateConclusions(rows);
    const keeper = survivors.find((r) => r.p6Disposition === 'consolidated') || survivors[0];
    const parentFlat = flatten(keeper);
    const p6 = {
      priority: [parentFlat],
      reserve: fused.map(flatten),
      sources: [],
      blocked: [],
      counters: { reconciled: true }
    };
    const insights = insightsFromP6(p6, { period: '7d' });
    const gameC = runGameCCollective({ insights, p6 });
    expect(
      (gameC.cases || []).find((c) => c.issue === 'parent_absorbs_many_without_proofs')
    ).toBeFalsy();
    expect((insights.accessibleReserve || []).length).toBeGreaterThanOrEqual(1);
  });

  it('négatif : absorption ≥8 sans preuves → détecté par le jeu C', () => {
    const parentId = 'parent-collective-synthetic';
    const kids = Array.from({ length: 10 }, (_, i) => ({
      id: `child-${i}`,
      title: `Enfant ${i}`,
      kind: 'disc_exercise_progress',
      disposition: 'source_retained',
      collapsedInto: parentId,
      // volontairement sans equivalence.proof / verified_parent_child
      reason: 'absorbed_without_proof'
    }));
    const insights = {
      shortTerm: [{ id: parentId, title: 'Parent collectif', kind: 'disc_collective' }],
      mediumTerm: [],
      longTerm: [],
      accessibleReserve: [],
      publicationDispositions: [
        { id: parentId, disposition: 'priority', title: 'Parent collectif' },
        ...kids
      ]
    };
    const p6 = {
      priority: insights.shortTerm,
      reserve: [],
      counters: { reconciled: true }
    };
    const gameC = runGameCCollective({ insights, p6 });
    const absorbFail = (gameC.cases || []).find(
      (c) => c.issue === 'parent_absorbs_many_without_proofs'
    );
    expect(absorbFail).toBeTruthy();
    expect(absorbFail.absorbedCount).toBeGreaterThanOrEqual(8);
    expect(absorbFail.withProof).toBeLessThan(Math.ceil(absorbFail.absorbedCount * 0.5));
    expect(gameC.pass).toBe(false);
    const structured = structureGameCReport(gameC);
    const cNeg = (structured.cases || []).find(
      (c) => c.obtained?.issue === 'parent_absorbs_many_without_proofs'
    );
    expect(cNeg?.status).toBe('fail');
  });

  it('mixte : majorité avec preuves → pas de signal négatif C-2', () => {
    const parentId = 'parent-mixed';
    const kids = Array.from({ length: 10 }, (_, i) => ({
      id: `mix-${i}`,
      title: `Mix ${i}`,
      disposition: i < 7 ? 'deepening_of_collective' : 'source_retained',
      collapsedInto: parentId,
      reason: i < 7 ? 'verified_parent_child' : 'weak_link',
      equivalence:
        i < 7
          ? { proof: { groupingKind: 'collective_support_not_interchangeable' }, reason: 'verified_parent_child' }
          : null
    }));
    const insights = {
      shortTerm: [{ id: parentId, title: 'Parent mixte' }],
      mediumTerm: [],
      longTerm: [],
      accessibleReserve: kids.filter((k) => k.disposition === 'deepening_of_collective'),
      publicationDispositions: [{ id: parentId, disposition: 'priority' }, ...kids]
    };
    const gameC = runGameCCollective({
      insights,
      p6: { priority: insights.shortTerm, reserve: insights.accessibleReserve, counters: { reconciled: true } }
    });
    expect(
      (gameC.cases || []).find((c) => c.issue === 'parent_absorbs_many_without_proofs')
    ).toBeFalsy();
  });
});
