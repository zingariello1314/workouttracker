/**
 * Export diagnostic APE unifié (§18 / §22.2).
 * Inclut les valeurs sportives minimales nécessaires pour vérifier les calculs
 * (pseudonymisées / techniques — pas de noms personnels).
 */

import { APE_POLICY_VERSION, APE_SCHEMA_VERSION } from './apeConstants.js';
import { readApeDecisionMemory, APE_MEMORY_KEY } from './apeDecisionStore.js';
import { buildApeAnalyseEnrichment } from './apeAnalyseEnrichment.js';
import { resolveApePolicy, DEFAULT_APE_POLICY } from './apePolicy.js';
import { seriesTextFromSignature } from './apePrescriptionPatch.js';
import { structureFingerprint } from './apeFormatSignature.js';
import { buildEvidenceRowFromStorageKey } from './apeEvidenceFromWorkout.js';
import { hardExcludeEvidence } from './apeComparability.js';
import { resolveExerciseOccurrenceId } from './apeOccurrenceKeys.js';
import { convertToStableNumericId } from '../../workoutExerciseIdResolve.js';

/**
 * @param {object} opts
 * @param {object} [opts.workoutData]
 * @param {object} [opts.program]
 * @param {object} [opts.lastEvaluateResult]
 * @param {string} [opts.sessionDay]
 * @param {boolean} [opts.includeSportValues=true]
 */
export function buildApeDiagnosticExport({
  workoutData = null,
  program = null,
  lastEvaluateResult = null,
  sessionDay = null,
  includeSportValues = true
} = {}) {
  const memory = readApeDecisionMemory(workoutData || {});
  const enrichment = buildApeAnalyseEnrichment(workoutData || {}, {
    period: '30d',
    program,
    activeProgram: program
  });
  const policy = resolveApePolicy();

  const proposals = Object.values(memory.proposals || {}).map((p) => {
    const before = summarizeSignature(p.prescription || p.beforeSignature);
    const after = summarizeSignature(p.candidateSignature);
    return {
      id: p.id,
      kind: p.kind,
      status: p.status,
      maturity: p.maturity,
      intervention: p.intervention,
      reasons: p.reasons || [],
      coverage: p.coverage || {},
      targetCount: (p.targets || []).length,
      targets: (p.targets || []).map((t) => ({
        slotId: t.slotId,
        exerciseOccurrenceId: pseudonymizeOcc(t.exerciseOccurrenceId),
        programId: t.programId
      })),
      phenomenonId: p.phenomenonId,
      policyVersion: p.policyVersion,
      compared: includeSportValues
        ? {
            before,
            after,
            fingerprintBefore: before?.fingerprint || null,
            fingerprintAfter: after?.fingerprint || null
          }
        : null,
      impact: p.impact || null,
      arbitration: p.arbitration || null
    };
  });

  const facts = (enrichment.factBundle?.facts || []).map((f) => ({
    phenomenonId: f.phenomenonId,
    family: f.family,
    occurrenceIds: (f.occurrenceIds || []).map(pseudonymizeOcc),
    counts: f.counts || {},
    measures: sanitizeMeasures(f.measures),
    limitations: f.limitations || [],
    epistemic: f.epistemic || null,
    compared: includeSportValues
      ? {
          before: summarizeSignature(f.formatBefore?.signature || f.beforeSignature),
          after: summarizeSignature(f.formatAfter?.signature || f.afterSignature),
          evidenceAsOf: f.evidenceAsOf || null,
          window: f.window || null
        }
      : null,
    decisions: f.decisions || [],
    revisions: f.revisions || [],
    exclusions: f.counts?.excluded != null ? { excluded: f.counts.excluded } : null
  }));

  const analyseConsumption = (enrichment.candidates || []).map((c) => ({
    id: c.id,
    family: c.family,
    title: c.title,
    relevance: c.relevance,
    period: c.period,
    status: 'candidate',
    evidencePhenomenonId: c.evidence?.phenomenonId || null,
    textLength: (c.text || '').length
  }));

  const result = {
    schema: 'momentum.apeDiagnostic.v2',
    exportedAt: new Date().toISOString(),
    privacy:
      'Ids d’occurrence pseudonymisés ; séries/charges techniques pour audit des calculs ; pas de noms utilisateur.',
    versions: {
      apeSchema: APE_SCHEMA_VERSION,
      apePolicy: APE_POLICY_VERSION,
      resolvedPolicy: policy.version
    },
    thresholds: {
      reactiveWindowSize: DEFAULT_APE_POLICY.reactiveWindowSize,
      repeatedMinConcordant: DEFAULT_APE_POLICY.repeatedMinConcordant,
      consolidatedMinConcordantOf4: DEFAULT_APE_POLICY.consolidatedMinConcordantOf4,
      belowMinConcordantOf4: DEFAULT_APE_POLICY.belowMinConcordantOf4,
      largeJumpRelative: DEFAULT_APE_POLICY.largeJumpRelative
    },
    sessionDay: sessionDay || null,
    program: program?.id
      ? {
          id: String(program.id),
          dayKeys: Object.keys(program.schedule || {}),
          exerciseOccurrenceCount: countOccurrences(program)
        }
      : null,
    memorySummary: {
      proposals: proposals.length,
      decisions: Object.keys(memory.decisions || {}).length,
      trials: Object.keys(memory.trials || {}).length,
      locks: Object.keys(memory.locks || {}).length,
      followUps: Object.keys(memory.followUps || {}).length,
      operations: Object.keys(memory.operations || {}).length,
      preferences: Object.keys(memory.preferences || {}).length
    },
    mutationStates: Object.values(memory.operations || {}).map((op) => ({
      operationId: op.operationId || op.id,
      status: op.status,
      proposalId: op.proposalId || null
    })),
    evidenceAudit: buildEvidenceAudit(workoutData, program, resolvePolicyWindow(policy)),
    proposals,
    facts,
    lastEvaluate: lastEvaluateResult
      ? {
          proposalCount: lastEvaluateResult.proposals?.length || 0,
          skipped: (lastEvaluateResult.skipped || []).map((s) => ({
            reason: s.reason,
            occurrenceId: s.occurrenceId ? pseudonymizeOcc(s.occurrenceId) : null
          })),
          timing: lastEvaluateResult.timing || null,
          globalArbitration: lastEvaluateResult.globalArbitration || null
        }
      : null,
    analyse: {
      factCount: facts.length,
      publishedFamilies: enrichment.publishedFamilies || [],
      candidateCount: enrichment.candidates?.length || 0,
      silentFactCount: enrichment.silentFactCount || 0,
      consumption: analyseConsumption
    },
    snapshotWindow: {
      note: 'Export ponctuel — ne conserve pas de copie du journal complet',
      memoryKey: APE_MEMORY_KEY,
      limitedToDiagnosticContext: true
    }
  };
  return pseudonymizeDeep(result, collectProgramOccurrenceIds(program, workoutData));
}

function summarizeSignature(sig) {
  if (!sig || typeof sig !== 'object') return null;
  const series = seriesTextFromSignature(sig);
  return {
    kind: sig.kind || null,
    sets: sig.sets ?? null,
    repsPerSet: sig.repsPerSet ?? null,
    total: sig.total ?? null,
    volumeMode: sig.volumeMode || null,
    display: series?.ok ? series.series : sig.display || null,
    fingerprint: structureFingerprint(sig) || null,
    vector: Array.isArray(sig.vector) ? sig.vector : null
  };
}

function sanitizeMeasures(measures) {
  if (!measures || typeof measures !== 'object') return {};
  const out = { ...measures };
  if (out.byOccurrence && typeof out.byOccurrence === 'object') {
    const next = {};
    for (const [k, v] of Object.entries(out.byOccurrence)) {
      next[pseudonymizeOcc(k)] = v;
    }
    out.byOccurrence = next;
  }
  return out;
}

function pseudonymizeOcc(id) {
  if (id == null) return null;
  const s = String(id);
  if (/^\d+$/.test(s)) return `occ:${s.slice(0, 2)}…${s.slice(-2)}`;
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return `occ:${(h % 1e6).toString(36)}`;
}

function countOccurrences(program) {
  let n = 0;
  for (const day of Object.values(program?.schedule || {})) {
    for (const list of [
      day?.exercises,
      day?.salleVariants?.semaineA?.exercises,
      day?.salleVariants?.semaineB?.exercises
    ]) {
      if (Array.isArray(list)) n += list.length;
    }
  }
  return n;
}

function resolvePolicyWindow(policy) {
  return Number(policy?.reactiveWindowSize ?? DEFAULT_APE_POLICY.reactiveWindowSize ?? 4);
}

/**
 * Audit ligne à ligne des preuves : valeurs comparées, inclusion/exclusion + raison,
 * fenêtre retenue (N dernières incluses). Lecture seule, ids pseudonymisés.
 */
function buildEvidenceAudit(workoutData, program, windowSize) {
  if (!workoutData || !program?.schedule) return [];
  const occurrences = new Map();
  for (const [dayKey, day] of Object.entries(program.schedule)) {
    for (const [variant, list] of [
      ['main', day?.exercises],
      ['semaineA', day?.salleVariants?.semaineA?.exercises],
      ['semaineB', day?.salleVariants?.semaineB?.exercises]
    ]) {
      if (!Array.isArray(list)) continue;
      for (const ex of list) {
        const occ = resolveExerciseOccurrenceId(ex);
        if (!occ) continue;
        if (!occurrences.has(occ)) occurrences.set(occ, { prescriptions: [] });
        occurrences.get(occ).prescriptions.push({ slotId: `slot:${dayKey}|${variant}`, series: ex.series || null });
      }
    }
  }
  const keys = new Set([
    ...Object.keys(workoutData.checkedExercises || {}),
    ...Object.keys(workoutData.exerciseSetLogs || {}),
    ...Object.keys(workoutData.reps || {})
  ]);
  const audit = [];
  for (const [occ, info] of occurrences) {
    const numeric = /^\d+$/.test(occ) ? occ : String(convertToStableNumericId(occ));
    const rows = [];
    for (const key of [...keys].sort()) {
      const rest = String(key).slice(11).replace(/_semaine[AB]$/, '');
      if (rest !== numeric) continue;
      const row = buildEvidenceRowFromStorageKey(workoutData, key, { requireChecked: false, bodyweightKnown: true });
      if (!row) continue;
      const hard = hardExcludeEvidence(row);
      rows.push({
        date: row.date,
        variant: row.variant,
        confirmed: row.confirmed,
        structureProof: row.structureProof,
        signature: summarizeSignature(row.signature),
        load: row.load || null,
        included: !hard.excluded,
        exclusionReason: hard.reason
      });
    }
    const included = rows.filter((r) => r.included);
    const inWindow = new Set(included.slice(-windowSize).map((r) => r.date + r.variant));
    audit.push({
      exerciseOccurrenceId: pseudonymizeOcc(occ),
      prescriptions: info.prescriptions,
      windowSize,
      rows: rows.map((r) => ({ ...r, inWindow: inWindow.has(r.date + r.variant) }))
    });
  }
  return audit;
}

/** Ids d'occurrence bruts (programme + mémoire) à masquer dans toute chaîne de l'export. */
function collectProgramOccurrenceIds(program, workoutData) {
  const ids = new Set();
  for (const day of Object.values(program?.schedule || {})) {
    for (const list of [day?.exercises, day?.salleVariants?.semaineA?.exercises, day?.salleVariants?.semaineB?.exercises]) {
      for (const ex of Array.isArray(list) ? list : []) {
        const occ = resolveExerciseOccurrenceId(ex);
        if (occ) ids.add(String(occ));
      }
    }
  }
  const mem = readApeDecisionMemory(workoutData || {});
  for (const p of Object.values(mem.proposals || {})) {
    for (const t of p.targets || []) if (t.exerciseOccurrenceId != null) ids.add(String(t.exerciseOccurrenceId));
  }
  return [...ids].filter((id) => id.length >= 3 && !/^occ:/.test(id)).sort((a, b) => b.length - a.length);
}

function pseudonymizeDeep(value, ids) {
  if (!ids.length) return value;
  const swap = (s) => ids.reduce((acc, id) => (acc.includes(id) ? acc.split(id).join(pseudonymizeOcc(id)) : acc), s);
  const walk = (v) => {
    if (typeof v === 'string') return swap(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [swap(k), walk(x)]));
    return v;
  };
  return walk(value);
}
