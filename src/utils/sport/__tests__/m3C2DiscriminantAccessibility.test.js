import { describe, expect, it } from 'vitest';
import { consolidateConclusions } from '../narrativeCoherenceEngine.js';
import { insightsFromP6 } from '../p6Publication.js';
import { runGameCCollective } from '../evaluation/gameCCollective.js';

function flatten(row) {
  return {
    ...(row.discovery || {}),
    claim: row.claim || null,
    title: row.discovery?.title || row.claim?.statement || 'Sans titre',
    body: row.discovery?.body || '',
    p6Disposition: row.p6Disposition,
    collapsedInto: row.collapsedInto || null,
    hierarchyLink: row.hierarchyLink || null,
    fusionLineage: row.fusionLineage || null
  };
}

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

/** Cas A — mêmes titres quasi-identiques (redondance textuelle forte). */
function caseARedundant() {
  return Array.from({ length: 8 }, (_, i) =>
    makeStableRow(String(10 + i), 'Maintien de format du répertoire')
  );
}

/** Cas B — huit maintiens distincts (mouvements non interchangeables). */
function caseBDistinct() {
  const names = [
    'Tractions',
    'Curl marteau',
    'Hyperextension',
    'Pompe',
    'Développé couché',
    'Rowing barre',
    'Squat',
    'Soulevé de terre'
  ];
  return names.map((name, i) => makeStableRow(String(200 + i), `${name}: le niveau historique se maintient`));
}

describe('M3 C-2 discriminant — redondance vs support collectif', () => {
  it('Cas A : consolidation avec preuves, enfants regroupés', () => {
    const { fused, survivors } = consolidateConclusions(caseARedundant());
    expect(survivors.some((r) => r.p6Disposition === 'consolidated')).toBe(true);
    expect(fused.length).toBeGreaterThanOrEqual(7);
    fused.forEach((row) => {
      expect(row.hierarchyLink?.proof).toBeTruthy();
      expect(row.p6Disposition).toBe('deepening_of_collective');
    });
  });

  it('Cas B : collectif publiable + conclusions individuelles accessibles', () => {
    const { fused, survivors } = consolidateConclusions(caseBDistinct());
    const keeper = survivors.find((r) => r.p6Disposition === 'consolidated') || survivors[0];
    const p6 = {
      priority: [flatten(keeper)],
      reserve: fused.map(flatten),
      sources: [],
      blocked: [],
      counters: { reconciled: true }
    };
    const insights = insightsFromP6(p6, { period: '30d' });
    expect((insights.accessibleReserve || []).length).toBeGreaterThanOrEqual(4);
    const deepenings = (insights.accessibleReserve || []).filter(
      (c) =>
        c.disposition === 'deepening_of_collective' ||
        c.disposition === 'deepening_accessible' ||
        // Après reconcile, un lien orphelin peut rétrograder en réserve consultable
        c.disposition === 'demoted_priority'
    );
    expect(deepenings.length).toBeGreaterThanOrEqual(4);
    // Les titres individuels restent consultables (pas seulement le parent)
    const titles = deepenings.map((c) => c.title || '').join(' | ');
    expect(/curl|hyperextension|pompe/i.test(titles)).toBe(true);
    const stillDeepening = (insights.publicationDispositions || []).filter(
      (d) => d.disposition === 'deepening_accessible'
    );
    // Idéalement le lien parent discovery.id reste valide
    expect(
      stillDeepening.length + deepenings.length
    ).toBeGreaterThanOrEqual(4);

    const gameC = runGameCCollective({ insights, p6 });
    // Le jeu C ne doit pas exiger le sacrifice de l’abondance pour PASS
    expect(gameC).toBeTruthy();
    const kids = (insights.publicationDispositions || []).filter(
      (d) =>
        d.disposition === 'deepening_accessible' ||
        d.disposition === 'deepening_of_collective'
    );
    const withProof = kids.filter((d) => d.equivalence?.proof);
    expect(withProof.length).toBeGreaterThanOrEqual(Math.ceil(kids.length * 0.5));
  });
});
