import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { cleanJustifications, hasJustificationHeritage } from '../../../utils/dayJustificationUtils.js';
import { hasWorkoutContent } from '../../../utils/workoutPersistence.js';
import { fingerprintDayJustifications } from '../dayJustificationContract.js';
import { deleteDayJustificationDbForTests } from '../dayJustificationDb.js';
import {
  deleteDayJustification,
  exportDayJustificationNamespace,
  hydrateDayJustificationsForNamespace,
  importDayJustificationNamespace,
  migrateAggregateJustifications,
  projectDayJustifications,
  upsertDayJustification
} from '../dayJustificationService.js';

const NS = 'user-csc1-fixture';

describe('CSC-1 justifications store', () => {
  beforeEach(async () => {
    await deleteDayJustificationDbForTests();
  });

  it('conserve une justification sans createdAt', () => {
    const { cleaned } = cleanJustifications({ '2026-12-10': { reason: 'flemme' } });
    expect(cleaned['2026-12-10'].reason).toBe('flemme');
    expect(cleaned['2026-12-10'].createdAtKnown).toBe(false);
    expect(cleaned['2026-12-10'].createdAt).toBeUndefined();
  });

  it('ne change pas hasWorkoutContent pour un patrimoine justifications seules', () => {
    const data = { dayJustifications: { '2026-12-10': { reason: 'maladie' } } };
    expect(hasWorkoutContent(data)).toBe(false);
    expect(hasJustificationHeritage(data)).toBe(true);
  });

  it('écrit, projette, recharge et survit à une projection vide', async () => {
    await upsertDayJustification(NS, '2026-12-10', {
      reason: 'maladie',
      note: 'n1',
      createdAt: '2026-12-10T08:00:00.000Z',
      provenance: 'user'
    });
    const projection = await projectDayJustifications(NS);
    expect(projection['2026-12-10'].reason).toBe('maladie');
    const emptyMigrate = await migrateAggregateJustifications(NS, {});
    expect(emptyMigrate.emptyAggregate).toBe(true);
    const afterEmpty = await projectDayJustifications(NS);
    expect(afterEmpty['2026-12-10'].note).toBe('n1');
  });

  it('empêche la résurrection après suppression volontaire', async () => {
    await upsertDayJustification(NS, '2026-12-11', {
      reason: 'repos',
      createdAt: '2026-12-11T08:00:00.000Z'
    });
    await deleteDayJustification(NS, '2026-12-11');
    const report = await migrateAggregateJustifications(NS, {
      '2026-12-11': { reason: 'repos', createdAt: '2026-12-11T08:00:00.000Z' }
    });
    expect(report.skippedTombstone).toContain('2026-12-11');
    const projection = await projectDayJustifications(NS);
    expect(projection['2026-12-11']).toBeUndefined();
  });

  it('hydrate depuis un agrégat legacy puis ignore un agrégat obsolète', async () => {
    const hydrated = await hydrateDayJustificationsForNamespace(NS, {
      dayJustifications: {
        '2026-12-12': { reason: 'pas_le_temps', note: 'legacy' }
      }
    });
    expect(hydrated.dayJustifications['2026-12-12'].reason).toBe('pas_le_temps');
    expect(hydrated.dayJustifications['2026-12-12'].createdAtKnown).toBe(false);
    await upsertDayJustification(NS, '2026-12-12', {
      reason: 'maladie',
      createdAt: '2026-12-12T10:00:00.000Z'
    });
    const again = await migrateAggregateJustifications(NS, {
      '2026-12-12': { reason: 'pas_le_temps', note: 'legacy' }
    });
    expect(again.conflicts.concat(again.skippedExisting).length).toBeGreaterThan(0);
    const projection = await projectDayJustifications(NS);
    expect(projection['2026-12-12'].reason).toBe('maladie');
  });

  it('exporte et réimporte sans duplication', async () => {
    await upsertDayJustification(NS, '2026-12-13', {
      reason: 'autre',
      note: 'export',
      createdAt: '2026-12-13T08:00:00.000Z'
    });
    const dumped = await exportDayJustificationNamespace(NS);
    const other = 'user-csc1-import';
    const report = await importDayJustificationNamespace(other, dumped);
    expect(report.imported).toContain('2026-12-13');
    const again = await importDayJustificationNamespace(other, dumped);
    const projection = await projectDayJustifications(other);
    expect(Object.keys(projection)).toHaveLength(1);
    expect(again.imported.length + again.conflicts.length).toBeGreaterThan(0);
  });

  it('change l empreinte Recap quand seule une justification change', () => {
    const a = fingerprintDayJustifications({});
    const b = fingerprintDayJustifications({
      '2026-12-10': { reason: 'maladie', updatedAt: '2026-12-10T08:00:00.000Z' }
    });
    expect(a).not.toBe(b);
  });
});
