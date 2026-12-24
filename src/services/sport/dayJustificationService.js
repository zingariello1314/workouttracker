/**
 * Service propriétaire des justifications — CSC-1.
 * Source de vérité : MomentumDayJustificationDB.
 * La projection dayJustifications est dérivée et non autoritaire.
 */

import {
  classifyJustificationEntry,
  justificationRecordId,
  projectRecordsToDayMap
} from './dayJustificationContract.js';
import {
  DAY_JUSTIFICATION_META_STORE,
  DAY_JUSTIFICATION_QUARANTINE_STORE,
  DAY_JUSTIFICATION_STORE,
  requestToPromise,
  withJustificationStore
} from './dayJustificationDb.js';

const listeners = new Set();
let revision = 0;

function nowIso() {
  return new Date().toISOString();
}

function emit(event) {
  revision += 1;
  const payload = { ...event, revision, at: nowIso() };
  for (const listener of listeners) {
    try {
      listener(payload);
    } catch {
      /* ignore */
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('csc:day-justifications', { detail: payload }));
  }
  return payload;
}

export function getDayJustificationRevision() {
  return revision;
}

export function subscribeDayJustifications(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function readNamespaceRecords(namespace) {
  return withJustificationStore([DAY_JUSTIFICATION_STORE], 'readonly', async (store) => {
    const index = store.index('namespace');
    return requestToPromise(index.getAll(namespace));
  });
}

export async function loadDayJustificationRecords(namespace) {
  const rows = await readNamespaceRecords(namespace);
  return Array.isArray(rows) ? rows : [];
}

export async function projectDayJustifications(namespace) {
  const records = await loadDayJustificationRecords(namespace);
  return projectRecordsToDayMap(records);
}

export async function getDayJustificationRecord(namespace, date) {
  return withJustificationStore([DAY_JUSTIFICATION_STORE], 'readonly', async (store) => {
    return requestToPromise(store.get(justificationRecordId(namespace, date)));
  });
}

async function putRecord(record) {
  await withJustificationStore([DAY_JUSTIFICATION_STORE], 'readwrite', async (store) => {
    await requestToPromise(store.put(record));
  });
  return record;
}

export async function upsertDayJustification(namespace, date, input, options = {}) {
  const classified = classifyJustificationEntry(date, input, { namespace, nowIso: nowIso() });
  if (!classified.record) {
    const err = new Error('JUSTIFICATION_UNREADABLE');
    err.classified = classified;
    throw err;
  }
  const current = await getDayJustificationRecord(namespace, date);
  if (options.expectedRevision != null && current && current.revision !== options.expectedRevision) {
    const err = new Error('JUSTIFICATION_REVISION_CONFLICT');
    err.current = current;
    throw err;
  }
  if (current?.deletedAt && options.allowResurrection !== true && options.fromLegacyImport) {
    return { skipped: true, reason: 'tombstone', record: current };
  }
  const next = {
    ...classified.record,
    provenance: input.provenance || classified.record.provenance || 'user',
    createdAt: current?.createdAtKnown ? current.createdAt : classified.record.createdAt,
    createdAtKnown: current?.createdAtKnown || classified.record.createdAtKnown,
    importedAt: current?.importedAt || classified.record.importedAt,
    revision: (current?.revision || 0) + 1,
    deletedAt: null,
    deletedRevision: null,
    updatedAt: input.updatedAt || nowIso(),
    extra: { ...(current?.extra || {}), ...(classified.record.extra || {}) }
  };
  if (!next.createdAtKnown) {
    next.createdAt = null;
  }
  await putRecord(next);
  emit({ type: current && !current.deletedAt ? 'update' : 'create', namespace, date, record: next });
  return { skipped: false, record: next };
}

export async function deleteDayJustification(namespace, date, options = {}) {
  const current = await getDayJustificationRecord(namespace, date);
  if (options.expectedRevision != null && current && current.revision !== options.expectedRevision) {
    const err = new Error('JUSTIFICATION_REVISION_CONFLICT');
    err.current = current;
    throw err;
  }
  const nextRevision = (current?.revision || 0) + 1;
  const tombstone = {
    schemaVersion: 1,
    id: justificationRecordId(namespace, date),
    namespace,
    date,
    reason: current?.reason || '',
    reasonKnown: current?.reasonKnown !== false,
    note: current?.note,
    provenance: current?.provenance || 'user',
    createdAt: current?.createdAt || null,
    createdAtKnown: Boolean(current?.createdAtKnown),
    importedAt: current?.importedAt || nowIso(),
    updatedAt: nowIso(),
    revision: nextRevision,
    deletedAt: nowIso(),
    deletedRevision: nextRevision,
    conflict: null,
    extra: current?.extra || {}
  };
  await putRecord(tombstone);
  emit({ type: 'delete', namespace, date, record: tombstone });
  return tombstone;
}

async function putQuarantine(namespace, item) {
  const id = `${namespace}::q::${item?.raw?.date || 'unknown'}::${Date.now()}`;
  await withJustificationStore([DAY_JUSTIFICATION_QUARANTINE_STORE], 'readwrite', async (store) => {
    await requestToPromise(store.put({ id, namespace, ...item, quarantinedAt: nowIso() }));
  });
}

async function readMeta(id) {
  return withJustificationStore([DAY_JUSTIFICATION_META_STORE], 'readonly', async (store) => {
    return requestToPromise(store.get(id));
  });
}

async function writeMeta(row) {
  await withJustificationStore([DAY_JUSTIFICATION_META_STORE], 'readwrite', async (store) => {
    await requestToPromise(store.put(row));
  });
}

/**
 * Import idempotent depuis l'agrégat legacy.
 * Un agrégat vide ou obsolète ne vide pas le store et ne ressuscite pas un tombstone.
 */
export async function migrateAggregateJustifications(namespace, aggregateMap, options = {}) {
  const report = {
    imported: [],
    skippedExisting: [],
    skippedTombstone: [],
    quarantined: [],
    conflicts: [],
    emptyAggregate: false
  };
  const source = aggregateMap && typeof aggregateMap === 'object' ? aggregateMap : {};
  const dates = Object.keys(source);
  if (dates.length === 0) {
    report.emptyAggregate = true;
    await writeMeta({
      id: `${namespace}::migration`,
      namespace,
      lastRunAt: nowIso(),
      report
    });
    return report;
  }

  for (const date of dates) {
    const current = await getDayJustificationRecord(namespace, date);
    if (current?.deletedAt) {
      report.skippedTombstone.push(date);
      continue;
    }
    if (current && !options.overwriteExisting) {
      const incoming = classifyJustificationEntry(date, source[date], { namespace });
      if (incoming.record && incoming.record.reason !== current.reason) {
        report.conflicts.push({ date, current: current.reason, incoming: incoming.record.reason });
      } else {
        report.skippedExisting.push(date);
      }
      continue;
    }
    const classified = classifyJustificationEntry(date, source[date], { namespace, nowIso: nowIso() });
    if (!classified.record) {
      await putQuarantine(namespace, classified);
      report.quarantined.push(date);
      continue;
    }
    await upsertDayJustification(namespace, date, {
      ...source[date],
      provenance: source[date]?.provenance || 'legacy-aggregate',
      importedAt: nowIso()
    }, { fromLegacyImport: true });
    report.imported.push(date);
  }

  await writeMeta({
    id: `${namespace}::migration`,
    namespace,
    lastRunAt: nowIso(),
    report
  });
  emit({ type: 'import', namespace, report });
  return report;
}

export async function hydrateDayJustificationsForNamespace(namespace, aggregateData = {}) {
  const existing = await loadDayJustificationRecords(namespace);
  const live = existing.filter((r) => !r.deletedAt);
  if (live.length === 0) {
    await migrateAggregateJustifications(namespace, aggregateData?.dayJustifications || {});
  } else if (aggregateData?.dayJustifications && Object.keys(aggregateData.dayJustifications).length > 0) {
    await migrateAggregateJustifications(namespace, aggregateData.dayJustifications, { overwriteExisting: false });
  }
  const projection = await projectDayJustifications(namespace);
  return {
    ...(aggregateData || {}),
    dayJustifications: projection,
    dayJustificationsVersion: '2.0',
    dayJustificationRevision: getDayJustificationRevision()
  };
}

export async function exportDayJustificationNamespace(namespace) {
  const records = await loadDayJustificationRecords(namespace);
  const meta = await readMeta(`${namespace}::migration`);
  return {
    schemaVersion: 1,
    namespace,
    exportedAt: nowIso(),
    records,
    migration: meta || null
  };
}

export async function importDayJustificationNamespace(namespace, payload) {
  const report = { imported: [], skippedTombstone: [], conflicts: [] };
  const records = Array.isArray(payload?.records) ? payload.records : [];
  for (const row of records) {
    if (!row?.date) continue;
    const current = await getDayJustificationRecord(namespace, row.date);
    if (current?.deletedAt && !row.deletedAt) {
      report.skippedTombstone.push(row.date);
      continue;
    }
    if (row.deletedAt) {
      await putRecord({
        ...row,
        id: justificationRecordId(namespace, row.date),
        namespace
      });
      report.imported.push(row.date);
      continue;
    }
    if (current && !current.deletedAt && current.revision >= (row.revision || 0) && current.reason !== row.reason) {
      report.conflicts.push(row.date);
      continue;
    }
    await putRecord({
      ...row,
      id: justificationRecordId(namespace, row.date),
      namespace
    });
    report.imported.push(row.date);
  }
  emit({ type: 'import', namespace, report });
  return report;
}

export async function readDayJustificationLoadState(namespace) {
  try {
    const records = await loadDayJustificationRecords(namespace);
    return { status: 'ready', records, projection: projectRecordsToDayMap(records) };
  } catch (error) {
    return { status: 'error', error: String(error?.message || error), records: [], projection: null };
  }
}
