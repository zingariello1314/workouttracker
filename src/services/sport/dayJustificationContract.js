/**
 * Contrat versionné des justifications de journée — CSC-1.
 * La date de journée, createdAt et importedAt sont distinctes.
 */

import {
  JUSTIFICATION_REASONS,
  isValidJustificationDate,
  isValidJustificationNote
} from '../../utils/dayJustificationUtils.js';

export const DAY_JUSTIFICATION_SCHEMA_VERSION = 1;
export const KNOWN_JUSTIFICATION_REASONS = Object.freeze(Object.values(JUSTIFICATION_REASONS));

const KNOWN_REASON_SET = new Set(KNOWN_JUSTIFICATION_REASONS);

export function isKnownJustificationReason(reason) {
  return KNOWN_REASON_SET.has(reason);
}

export function justificationRecordId(namespace, date) {
  return `${String(namespace || 'anonymous')}::${String(date || '')}`;
}

function asIsoOrNull(value) {
  if (value == null || value === '') return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function pickUnknownFields(source, reserved) {
  const extra = {};
  if (!source || typeof source !== 'object') return extra;
  for (const [key, value] of Object.entries(source)) {
    if (!reserved.has(key)) extra[key] = value;
  }
  return extra;
}

const RESERVED_LEGACY_FIELDS = new Set([
  'reason',
  'note',
  'createdAt',
  'updatedAt',
  'provenance',
  'importedAt',
  'revision',
  'createdAtKnown'
]);

/**
 * Classe un enregistrement legacy ou courant sans le supprimer.
 * @returns {{ status: string, record: object|null, raw: *, issues: string[] }}
 */
export function classifyJustificationEntry(dateStr, raw, { namespace = 'anonymous', nowIso = null } = {}) {
  const issues = [];
  if (!isValidJustificationDate(dateStr)) {
    return { status: 'unreadable', record: null, raw: { date: dateStr, value: raw }, issues: ['date-invalide'] };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { status: 'unreadable', record: null, raw: { date: dateStr, value: raw }, issues: ['structure-illisible'] };
  }
  const reason = typeof raw.reason === 'string' ? raw.reason : '';
  if (!reason) {
    return { status: 'quarantine', record: null, raw: { date: dateStr, value: raw }, issues: ['motif-absent'] };
  }

  const createdAtIso = asIsoOrNull(raw.createdAt);
  const createdAtKnown = Boolean(raw.createdAt) && Boolean(createdAtIso);
  if (!raw.createdAt) issues.push('createdAt-inconnu');
  else if (!createdAtIso) issues.push('createdAt-invalide');

  const updatedAtIso = asIsoOrNull(raw.updatedAt);
  if (raw.updatedAt && !updatedAtIso) issues.push('updatedAt-invalide');

  if (raw.note != null && !isValidJustificationNote(raw.note)) {
    issues.push('note-invalide');
  }

  const reasonKnown = isKnownJustificationReason(reason);
  if (!reasonKnown) issues.push('motif-inconnu');

  let status = 'valid';
  if (!createdAtKnown || !reasonKnown || issues.includes('note-invalide') || issues.includes('updatedAt-invalide')) {
    status = raw.createdAt || raw.updatedAt || !reasonKnown ? 'legacy' : 'incomplete';
  }
  if (!createdAtKnown && reason) status = status === 'valid' ? 'incomplete' : status;

  const record = {
    schemaVersion: DAY_JUSTIFICATION_SCHEMA_VERSION,
    id: justificationRecordId(namespace, dateStr),
    namespace,
    date: dateStr,
    reason,
    reasonKnown,
    note: typeof raw.note === 'string' ? raw.note : undefined,
    provenance: typeof raw.provenance === 'string' ? raw.provenance : 'legacy-aggregate',
    createdAt: createdAtKnown ? createdAtIso : null,
    createdAtKnown,
    importedAt: asIsoOrNull(raw.importedAt) || nowIso,
    updatedAt: updatedAtIso,
    revision: Number.isFinite(Number(raw.revision)) ? Number(raw.revision) : 1,
    deletedAt: null,
    deletedRevision: null,
    conflict: raw.conflict && typeof raw.conflict === 'object' ? raw.conflict : null,
    extra: pickUnknownFields(raw, RESERVED_LEGACY_FIELDS)
  };
  if (record.note === undefined) delete record.note;
  return { status, record, raw: { date: dateStr, value: raw }, issues };
}

export function projectRecordToLegacy(record) {
  if (!record || record.deletedAt) return null;
  const projected = {
    reason: record.reason,
    ...(record.note ? { note: record.note } : {}),
    ...(record.createdAtKnown && record.createdAt ? { createdAt: record.createdAt } : {}),
    ...(record.updatedAt ? { updatedAt: record.updatedAt } : {}),
    ...(record.provenance ? { provenance: record.provenance } : {}),
    createdAtKnown: Boolean(record.createdAtKnown),
    revision: record.revision || 1
  };
  if (record.extra && typeof record.extra === 'object') {
    for (const [key, value] of Object.entries(record.extra)) {
      if (projected[key] === undefined) projected[key] = value;
    }
  }
  if (record.conflict) projected.conflict = record.conflict;
  return projected;
}

export function projectRecordsToDayMap(records) {
  const map = {};
  for (const record of records || []) {
    const legacy = projectRecordToLegacy(record);
    if (legacy && record.date) map[record.date] = legacy;
  }
  return map;
}

export function fingerprintDayJustifications(dayJustifications) {
  const src = dayJustifications && typeof dayJustifications === 'object' ? dayJustifications : {};
  return Object.keys(src)
    .sort()
    .map((date) => {
      const row = src[date] || {};
      return `${date}:${row.reason || ''}:${row.note || ''}:${row.updatedAt || ''}:${row.revision || ''}:${row.createdAtKnown === false ? 'u' : 'k'}`;
    })
    .join('|');
}
