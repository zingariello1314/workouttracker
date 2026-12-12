import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  APE_MEMORY_KEY,
  emptyApeDecisionMemory,
  getAdaptationFacts,
  buildApeDiagnosticExport,
  APE_SCHEMA_VERSION
} from '../index.js';

/**
 * Contrat de lecture versionné pour Momentum Intelligence / Trinity —
 * consommateur purement lecture, sans LLM.
 */
describe('APE Trinity / Intelligence consumer contract', () => {
  it('expose un paquet versionné lisible sans dépendance LLM', () => {
    const mem = emptyApeDecisionMemory();
    mem.decisions.d1 = {
      id: 'd1',
      action: 'accept_revision',
      proposalId: 'p1',
      decidedAt: '2026-12-10T12:00:00.000Z',
      persistStatus: 'committed',
      resultingRevisionId: 'rev-1'
    };
    const packet = getAdaptationFacts({ [APE_MEMORY_KEY]: mem });
    expect(packet.schemaVersion).toBe(APE_SCHEMA_VERSION);
    expect(Array.isArray(packet.facts)).toBe(true);
    expect(packet.facts.length).toBeGreaterThan(0);
    expect(packet.facts[0].epistemic.isRecommendation).toBe(false);
    expect(packet.families.length).toBeGreaterThanOrEqual(10);
  });

  it('export diagnostic versionné sans PII de séance', () => {
    const exportDiag = buildApeDiagnosticExport({
      workoutData: { [APE_MEMORY_KEY]: emptyApeDecisionMemory() },
      program: { id: 'p1', schedule: { lundi: { exercises: [{ id: 'ex1' }] } } },
      sessionDay: '2026-12-10'
    });
    expect(exportDiag.schema).toBe('momentum.apeDiagnostic.v2');
    expect(exportDiag.privacy).toMatch(/pseudonym|audit|calcul/i);
    expect(exportDiag.program.exerciseOccurrenceCount).toBe(1);
    expect(exportDiag.thresholds).toBeTruthy();
    expect(exportDiag.analyse).toHaveProperty('silentFactCount');
    expect(JSON.stringify(exportDiag)).not.toMatch(/password|token|email/i);
  });

  it('lecture seule : getAdaptationFacts ne mute pas une mémoire gelée en profondeur', () => {
    const mem = emptyApeDecisionMemory();
    mem.decisions.d1 = {
      id: 'd1',
      action: 'accept_revision',
      proposalId: 'p1',
      decidedAt: '2026-12-10T12:00:00.000Z',
      persistStatus: 'committed'
    };
    const deepFreeze = (o) => {
      Object.values(o).forEach((v) => v && typeof v === 'object' && deepFreeze(v));
      return Object.freeze(o);
    };
    expect(() => getAdaptationFacts(deepFreeze({ [APE_MEMORY_KEY]: mem }))).not.toThrow();
  });

  it('Trinity / modules Intelligence : aucun import APE ni écriture programme (lecture seule)', () => {
    const files = [];
    const walk = (dir) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(jsx?|mjs)$/.test(name) && !/__tests__/.test(p)) files.push(p);
      }
    };
    walk(join(process.cwd(), 'src/modules/intelligence'));
    expect(files.length).toBeGreaterThan(10);
    const offenders = files.filter((p) =>
      /sport\/ape|apeDecisionStore|commitApe|updateProgram/.test(readFileSync(p, 'utf8'))
    );
    expect(offenders).toEqual([]);
  });
});
