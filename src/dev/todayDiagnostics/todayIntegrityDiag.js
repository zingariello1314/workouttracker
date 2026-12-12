/**
 * Instrumentation ciblée intégrité séance (Today).
 * Réutilise todayDiag ; désactivée hors DEV / hors capture.
 * Aucune donnée personnelle : ids techniques, totaux, comptes de séries.
 */

import { isTodayDiagCapturing, noteTodayDiag } from './todayDiag.js';

const DEV = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV === true;

const ring = [];
const RING_MAX = 80;

function pushLocal(event) {
  ring.push(event);
  if (ring.length > RING_MAX) ring.shift();
}

/**
 * @param {string} phase
 * @param {object} detail
 */
export function noteTodayIntegrity(phase, detail = {}) {
  if (!DEV) return;
  const safe = {
    phase: String(phase || ''),
    t: typeof performance !== 'undefined' ? performance.now() : Date.now(),
    dateStr: detail.dateStr != null ? String(detail.dateStr) : undefined,
    storageKey: detail.storageKey != null ? String(detail.storageKey) : undefined,
    exerciseId: detail.exerciseId != null ? String(detail.exerciseId) : undefined,
    origin: detail.origin != null ? String(detail.origin) : undefined,
    repsBefore: detail.repsBefore != null ? String(detail.repsBefore) : undefined,
    repsAfter: detail.repsAfter != null ? String(detail.repsAfter) : undefined,
    setsSum: detail.setsSum != null ? Number(detail.setsSum) : undefined,
    setCount: detail.setCount != null ? Number(detail.setCount) : undefined,
    draftRev: detail.draftRev != null ? Number(detail.draftRev) : undefined,
    readKey: detail.readKey != null ? String(detail.readKey) : undefined,
    primaryKey: detail.primaryKey != null ? String(detail.primaryKey) : undefined,
    notify: detail.notify != null ? String(detail.notify) : undefined,
    persistResult: detail.persistResult != null ? String(detail.persistResult) : undefined,
    sampleKeys: Array.isArray(detail.sampleKeys)
      ? detail.sampleKeys.slice(0, 8).map(String)
      : undefined
  };
  Object.keys(safe).forEach((k) => {
    if (safe[k] === undefined) delete safe[k];
  });
  pushLocal(safe);
  if (isTodayDiagCapturing()) {
    noteTodayDiag('integrity', phase, safe);
  }
}

export function snapshotTodayIntegrityRing() {
  return ring.slice();
}

export function resetTodayIntegrityRing() {
  ring.length = 0;
}

/**
 * Résumé compact pour export restitution.
 * @param {object} data
 * @param {string[]} keys
 */
export function summarizeRepsForKeys(data, keys) {
  const out = {};
  (keys || []).forEach((key) => {
    const sets = data?.exerciseSetLogs?.[key]?.sets;
    const sum = Array.isArray(sets)
      ? sets.reduce((s, x) => s + Math.max(0, Math.floor(Number(x?.reps) || 0)), 0)
      : null;
    out[key] = {
      reps: data?.reps?.[key] != null ? String(data.reps[key]) : null,
      setCount: Array.isArray(sets) ? sets.length : 0,
      setsSum: sum
    };
  });
  return out;
}
