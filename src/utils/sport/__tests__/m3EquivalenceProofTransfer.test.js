import { describe, expect, it } from 'vitest';
import { consolidateConclusions } from '../narrativeCoherenceEngine.js';
import { insightsFromP6 } from '../p6Publication.js';
import { runGameCCollective } from '../evaluation/gameCCollective.js';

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

describe('M3 — transmission preuve équivalence (C-2)', () => {
  it('consolidateConclusions attache hierarchyLink.proof aux sources fused', () => {
    const rows = [
      makeStableRow('1', 'Curl A'),
      makeStableRow('2', 'Curl B'),
      makeStableRow('3', 'Curl C'),
      makeStableRow('4', 'Curl D')
    ];
    const { fused, survivors } = consolidateConclusions(rows);
    expect(survivors.length).toBeGreaterThanOrEqual(1);
    expect(fused.length).toBe(3);
    fused.forEach((row) => {
      // Maintiens distincts (stable:) → approfondissements accessibles, pas absorption silencieuse
      expect(row.p6Disposition).toBe('deepening_of_collective');
      expect(row.collapsedInto).toBeTruthy();
      expect(row.hierarchyLink?.ok).toBe(true);
      expect(row.hierarchyLink?.relation).toBe('repertoire_stability_support');
      expect(row.hierarchyLink?.proof?.groupingKind).toBe(
        'collective_support_not_interchangeable'
      );
      expect(row.hierarchyLink?.proof?.via).toBe('narrative_coherence_consolidate');
      expect(row.hierarchyLink?.proof?.groupKey).toMatch(/^stable:/);
    });
  });

  it('insightsFromP6 expose equivalence.proof lisible par le jeu C', () => {
    const rows = Array.from({ length: 9 }, (_, i) =>
      makeStableRow(String(100 + i), `Mouvement ${i}`)
    );
    const { fused, survivors } = consolidateConclusions(rows);
    const keeper = survivors.find((r) => r.p6Disposition === 'consolidated') || survivors[0];
    // Comme applyP6.publishDiscovery : aplatir discovery + claim + disposition
    const flatten = (row) => ({
      ...(row.discovery || {}),
      claim: row.claim || row.discovery?.claim || null,
      title: row.discovery?.title || row.title || row.claim?.statement || 'Sans titre',
      body: row.discovery?.body || row.body || '',
      p6Disposition: row.p6Disposition,
      collapsedInto: row.collapsedInto || null,
      hierarchyLink: row.hierarchyLink || null,
      fusionLineage: row.fusionLineage || null
    });
    const parentFlat = flatten(keeper);
    const p6 = {
      priority: [parentFlat],
      reserve: fused.map(flatten),
      sources: [],
      blocked: [],
      counters: { reconciled: true }
    };
    const insights = insightsFromP6(p6, { period: '7d' });
    const parentId = parentFlat.id || keeper.claim.id;
    const kids = (insights.publicationDispositions || []).filter(
      (d) =>
        (d.collapsedInto === parentId ||
          d.collapsedInto === keeper.claim.id ||
          d.equivalence?.proof?.parentId === keeper.claim.id) &&
        (d.disposition === 'deepening_accessible' ||
          d.disposition === 'deepening_of_collective' ||
          d.disposition === 'source_retained')
    );
    expect(kids.length).toBeGreaterThanOrEqual(8);
    const withProof = kids.filter(
      (d) =>
        d.equivalence?.proof ||
        d.equivalence?.reason === 'verified_parent_child' ||
        d.reason === 'verified_parent_child'
    );
    expect(withProof.length).toBeGreaterThanOrEqual(Math.ceil(kids.length * 0.5));
    // Les deepenings doivent rester consultables (pas seulement absorbés)
    expect((insights.accessibleReserve || []).length).toBeGreaterThanOrEqual(1);

    const gameC = runGameCCollective({ insights, p6 });
    const absorbFail = (gameC.cases || []).find(
      (c) => c.issue === 'parent_absorbs_many_without_proofs'
    );
    expect(absorbFail).toBeFalsy();
  });
});
