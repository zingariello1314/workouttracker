/**
 * Décision réactive APE — pure, sans effet de bord (§5.2).
 * Entrée : prescription + fenêtre d'évidences déjà filtrées / ordonnées (plus récent en dernier).
 */

import {
  APE_INTERVENTION,
  APE_KIND,
  APE_MATURITY,
  APE_REASON,
  APE_SCHEMA_VERSION
} from './apeConstants.js';
import { hardExcludeEvidence, partitionEvidenceWindow } from './apeComparability.js';
import {
  formatFingerprint,
  formatsConcordant,
  relativeVolumeJump,
  signatureFromPrescriptionSeries
} from './apeFormatSignature.js';
import { resolveApePolicy } from './apePolicy.js';

/**
 * @typedef {object} ApeReactiveTarget
 * @property {string} slotId
 * @property {string} exerciseOccurrenceId
 * @property {string} [programId]
 */

/**
 * Décide pour une cible (occurrence) ou un groupe de cibles couvertes.
 *
 * @param {object} args
 * @param {string} args.prescriptionSeries — ex. "4×5"
 * @param {import('./apeComparability.js').ApeEvidenceRow[]} args.evidence — plus ancien → plus récent
 * @param {ApeReactiveTarget[]} args.targets
 * @param {object} [args.candidateSignature] — si omis, déduit du dernier format concordant dominant
 * @param {object|null} [args.candidateLoad]
 * @param {object} [args.policy]
 * @param {boolean} [args.locked]
 */
export function decideReactiveAdaptation(args = {}) {
  const policy = resolveApePolicy(args.policy);
  const prescription = signatureFromPrescriptionSeries(args.prescriptionSeries);
  const targets = Array.isArray(args.targets) ? args.targets : [];
  const reasons = [];

  if (args.locked) {
    return abstainDecision({
      reasons: [APE_REASON.LOCKED],
      prescription,
      targets,
      policy
    });
  }

  if (!prescription || prescription.kind === 'empty' || prescription.kind === 'uniform_range') {
    // plage non tranchée : observation seulement, pas de révision précise auto
    if (prescription?.kind === 'uniform_range') {
      reasons.push(APE_REASON.UNSUPPORTED_PRESCRIPTION);
    }
  }

  const windowRows = takeDecisionWindow(args.evidence || [], policy);
  if (!windowRows.length) {
    return abstainDecision({
      reasons: [APE_REASON.INSUFFICIENT_EVIDENCE],
      prescription,
      targets,
      policy
    });
  }

  const candidate = resolveCandidate(args, windowRows, prescription);
  if (!candidate.signature || !candidate.fingerprint) {
    return {
      schemaVersion: APE_SCHEMA_VERSION,
      policyVersion: policy.version,
      kind: APE_KIND.REACTIVE,
      maturity: APE_MATURITY.OBSERVED,
      intervention: APE_INTERVENTION.SILENT,
      reasons: [...reasons, ...(candidate.reasons || [APE_REASON.UNKNOWN_SET_STRUCTURE])],
      prescription,
      candidateSignature: candidate.signature,
      targets: [],
      coverage: { comparable: 0, concordant: 0, perTarget: {} },
      excludedCounts: {},
      proposeRevision: false
    };
  }

  // Même format que la prescription → rien à adapter
  if (
    formatsConcordant(prescription, candidate.load, candidate.signature, candidate.load)
  ) {
    return abstainDecision({
      reasons: [...reasons, 'already_matches_prescription'],
      prescription,
      targets,
      policy,
      candidateSignature: candidate.signature
    });
  }

  const partition = partitionEvidenceWindow(windowRows, candidate.signature, candidate.load);
  const last =
    [...windowRows].reverse().find((row) => !hardExcludeEvidence(row).excluded) ||
    windowRows[windowRows.length - 1];
  const lastConcordant = formatsConcordant(
    last?.signature,
    last?.load,
    candidate.signature,
    candidate.load
  );

  const perTarget = coverageByTarget(partition.concordant, targets);
  const coveredTargets = targets.filter((t) => (perTarget[t.slotId]?.concordant || 0) > 0);
  const stronglyCovered = targets.filter((t) => (perTarget[t.slotId]?.concordant || 0) >= 2);

  const jump = relativeVolumeJump(prescription, candidate.signature);
  const largeJump = jump != null && jump >= policy.largeJumpRelative;

  const concordant = partition.counts.concordant;
  const eligible = partition.counts.eligible;
  const n = Math.min(policy.reactiveWindowSize, Math.max(eligible, concordant));

  // Retour au plan après dépassement
  if (last && last.relation === 'returns_to_plan') {
    return {
      schemaVersion: APE_SCHEMA_VERSION,
      policyVersion: policy.version,
      kind: APE_KIND.REACTIVE,
      maturity: APE_MATURITY.OBSERVED,
      intervention: APE_INTERVENTION.OBSERVE,
      reasons: [...reasons, APE_REASON.RETURN_TO_PLAN],
      prescription,
      candidateSignature: candidate.signature,
      targets: [],
      coverage: {
        comparable: eligible,
        concordant,
        perTarget
      },
      excludedCounts: countExcluded(partition.excluded),
      proposeRevision: false
    };
  }

  // Écart inférieur répété
  if (isPersistentBelow(partition, prescription, policy)) {
    return {
      schemaVersion: APE_SCHEMA_VERSION,
      policyVersion: policy.version,
      kind: APE_KIND.REVIEW,
      maturity: APE_MATURITY.BELOW,
      intervention: APE_INTERVENTION.REVIEW,
      reasons: [...reasons, APE_REASON.BELOW_PRESCRIPTION],
      prescription,
      candidateSignature: candidate.signature,
      targets: coveredTargets,
      coverage: { comparable: eligible, concordant, perTarget },
      excludedCounts: countExcluded(partition.excluded),
      proposeRevision: false,
      proposeReview: true
    };
  }

  // Variabilité sans dominance
  if (eligible >= 2 && concordant > 0 && concordant < Math.ceil(eligible / 2) && !lastConcordant) {
    return {
      schemaVersion: APE_SCHEMA_VERSION,
      policyVersion: policy.version,
      kind: APE_KIND.REACTIVE,
      maturity: APE_MATURITY.VARIABLE,
      intervention: APE_INTERVENTION.OBSERVE,
      reasons: [...reasons, APE_REASON.VARIABLE_SIGNATURES],
      prescription,
      candidateSignature: candidate.signature,
      targets: [],
      coverage: { comparable: eligible, concordant, perTarget },
      excludedCounts: countExcluded(partition.excluded),
      proposeRevision: false
    };
  }

  let maturity = APE_MATURITY.OBSERVED;
  let intervention = APE_INTERVENTION.SILENT;
  let proposeRevision = false;
  const decisionReasons = [...reasons];

  if (concordant <= 0) {
    maturity = APE_MATURITY.ABSTAIN;
    intervention = APE_INTERVENTION.NONE;
    decisionReasons.push(APE_REASON.INSUFFICIENT_EVIDENCE);
  } else if (concordant === 1) {
    maturity = APE_MATURITY.OBSERVED;
    intervention = APE_INTERVENTION.SILENT;
    decisionReasons.push(APE_REASON.SINGLE_VARIATION);
  } else if (concordant === 2 && lastConcordant) {
    if (largeJump) {
      maturity = APE_MATURITY.EMERGING;
      intervention = APE_INTERVENTION.TRIAL_OPTIONAL;
      decisionReasons.push(APE_REASON.LARGE_JUMP_NEEDS_MORE);
      proposeRevision = false;
    } else {
      maturity = APE_MATURITY.REPEATED;
      intervention = APE_INTERVENTION.REVISION_PRUDENT;
      proposeRevision = true;
      if (coveredTargets.length < targets.length) {
        decisionReasons.push(APE_REASON.SLOT_UNCOVERED);
      }
    }
  } else if (
    concordant >= policy.consolidatedMinConcordantOf4 &&
    (!policy.consolidatedRequireLastConcordant || lastConcordant)
  ) {
    if (largeJump && concordant < policy.largeJumpMinConcordant) {
      maturity = APE_MATURITY.EMERGING;
      intervention = APE_INTERVENTION.TRIAL_OPTIONAL;
      decisionReasons.push(APE_REASON.LARGE_JUMP_NEEDS_MORE);
    } else {
      maturity = APE_MATURITY.CONSOLIDATED;
      intervention = APE_INTERVENTION.REVISION_PRIORITY;
      proposeRevision = true;
    }
  } else if (concordant >= 2 && lastConcordant) {
    maturity = APE_MATURITY.REPEATED;
    intervention = APE_INTERVENTION.REVISION_PRUDENT;
    proposeRevision = true;
  } else if (concordant >= 2 && !lastConcordant) {
    // Alternance / spécialisation (R05) : un slot peut avoir 2 cycles concordants
    // même si la dernière séance globale (autre slot) diverge.
    const differentiatedSlots = targets.filter((t) => (perTarget[t.slotId]?.concordant || 0) >= 2);
    if (differentiatedSlots.length > 0) {
      maturity = APE_MATURITY.DIFFERENTIATED;
      intervention = APE_INTERVENTION.REVISION_PRUDENT;
      proposeRevision = true;
      decisionReasons.push(APE_REASON.SLOT_UNCOVERED);
    } else {
      maturity = APE_MATURITY.VARIABLE;
      intervention = APE_INTERVENTION.OBSERVE;
      decisionReasons.push(APE_REASON.RECENT_DIVERGENCE);
    }
  } else {
    maturity = APE_MATURITY.EMERGING;
    intervention = APE_INTERVENTION.OBSERVE;
  }

  // Portée : ne cocher que les slots étayés
  let selectedTargets = [];
  if (proposeRevision) {
    if (maturity === APE_MATURITY.DIFFERENTIATED) {
      selectedTargets = stronglyCovered;
    } else if (maturity === APE_MATURITY.CONSOLIDATED) {
      // consolidation multi-slot : chaque slot ≥ 2 confirmations
      selectedTargets =
        targets.length > 1
          ? stronglyCovered.length === targets.length
            ? targets
            : stronglyCovered.length
              ? stronglyCovered
              : coveredTargets.filter((t) => (perTarget[t.slotId]?.concordant || 0) >= 1)
          : coveredTargets;
      if (targets.length > 1 && stronglyCovered.length < targets.length) {
        decisionReasons.push(APE_REASON.SLOT_UNCOVERED);
        if (stronglyCovered.length === 0 && coveredTargets.length === 1) {
          selectedTargets = coveredTargets;
          maturity = APE_MATURITY.REPEATED;
          intervention = APE_INTERVENTION.REVISION_PRUDENT;
        }
      }
    } else {
      // répété prudent : slots avec au moins 1–2 preuves selon couverture
      selectedTargets =
        targets.length > 1 && stronglyCovered.length >= 2
          ? stronglyCovered
          : coveredTargets;
      if (targets.length > 1 && stronglyCovered.length < targets.length) {
        decisionReasons.push(APE_REASON.SLOT_UNCOVERED);
      }
    }
    if (!selectedTargets.length) {
      proposeRevision = false;
      intervention = APE_INTERVENTION.OBSERVE;
      decisionReasons.push(APE_REASON.SLOT_UNCOVERED);
    }
  }

  return {
    schemaVersion: APE_SCHEMA_VERSION,
    policyVersion: policy.version,
    kind: APE_KIND.REACTIVE,
    maturity,
    intervention,
    reasons: unique(decisionReasons),
    prescription,
    candidateSignature: candidate.signature,
    candidateFingerprint: candidate.fingerprint,
    candidateLoad: candidate.load,
    targets: selectedTargets,
    coverage: {
      comparable: eligible,
      concordant,
      windowSize: n,
      perTarget,
      lastConcordant
    },
    excludedCounts: countExcluded(partition.excluded),
    volumeJump: jump,
    proposeRevision,
    proposeReview: false
  };
}

function takeDecisionWindow(evidence, policy) {
  const sorted = [...(evidence || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  // La fenêtre compte des PREUVES : une ligne exclue (non confirmée, total seul, autofill…)
  // ne doit pas évincer une preuve valide. On garde les exclues postérieures au début de fenêtre
  // pour que excludedCounts reste traçable.
  const usable = sorted.filter((row) => !hardExcludeEvidence(row).excluded);
  const kept = usable.slice(-policy.reactiveWindowSize);
  if (!kept.length) return sorted.slice(-policy.reactiveWindowSize);
  const startDate = String(kept[0].date);
  return sorted.filter(
    (row) => String(row.date) >= startDate && (kept.includes(row) || hardExcludeEvidence(row).excluded)
  );
}

function resolveCandidate(args, windowRows, prescription) {
  if (args.candidateSignature) {
    const fingerprint = formatFingerprint(args.candidateSignature, args.candidateLoad);
    return {
      signature: args.candidateSignature,
      load: args.candidateLoad || null,
      fingerprint,
      reasons: fingerprint ? [] : [APE_REASON.UNKNOWN_SET_STRUCTURE]
    };
  }

  // Dernière réalisation avec structure confirmée, différente du plan
  for (let i = windowRows.length - 1; i >= 0; i -= 1) {
    const row = windowRows[i];
    // Le candidat ne peut venir que d'une preuve non exclue (autofill reconstruit, total seul, etc.).
    if (row.confirmed === false || hardExcludeEvidence(row).excluded) continue;
    if (!row.signature || row.signature.kind === 'total_only' || row.signature.kind === 'contradictory') {
      continue;
    }
    const fp = formatFingerprint(row.signature, row.load);
    if (!fp) continue;
    if (formatsConcordant(row.signature, row.load, prescription, row.load)) continue;
    return { signature: row.signature, load: row.load || null, fingerprint: fp, reasons: [] };
  }

  const last = windowRows[windowRows.length - 1];
  if (last?.signature?.kind === 'total_only') {
    return {
      signature: last.signature,
      load: last.load || null,
      fingerprint: null,
      reasons: [APE_REASON.TOTAL_WITHOUT_SETS]
    };
  }
  if (last?.signature?.kind === 'heterogeneous_vector') {
    return {
      signature: last.signature,
      load: last.load || null,
      fingerprint: formatFingerprint(last.signature, last.load),
      reasons: [APE_REASON.HETEROGENEOUS_VECTOR]
    };
  }
  return { signature: null, load: null, fingerprint: null, reasons: [APE_REASON.INSUFFICIENT_EVIDENCE] };
}

function coverageByTarget(concordantRows, targets) {
  const map = {};
  for (const t of targets || []) {
    map[t.slotId] = { concordant: 0, dates: [] };
  }
  for (const row of concordantRows || []) {
    const slotId = row.slotId;
    if (!slotId) continue;
    if (!map[slotId]) map[slotId] = { concordant: 0, dates: [] };
    map[slotId].concordant += 1;
    map[slotId].dates.push(row.date);
  }
  return map;
}

function isPersistentBelow(partition, prescription, policy) {
  if (!prescription?.total || !Number.isFinite(prescription.total)) return false;
  const eligible = partition.eligible || [];
  if (eligible.length < policy.belowMinConcordantOf4) return false;
  const below = eligible.filter((row) => {
    const total = row.signature?.total;
    return Number.isFinite(total) && total < prescription.total;
  });
  if (below.length < policy.belowMinConcordantOf4) return false;
  const last = eligible[eligible.length - 1];
  const lastBelow = Number.isFinite(last?.signature?.total) && last.signature.total < prescription.total;
  const lastMatchesPrescription = formatsConcordant(
    last?.signature,
    last?.load,
    prescription,
    last?.load
  );
  return lastBelow && !lastMatchesPrescription;
}

function countExcluded(excluded) {
  const counts = {};
  for (const item of excluded || []) {
    const r = item.reason || 'excluded';
    counts[r] = (counts[r] || 0) + 1;
  }
  return counts;
}

function abstainDecision({ reasons, prescription, targets, policy, candidateSignature = null }) {
  return {
    schemaVersion: APE_SCHEMA_VERSION,
    policyVersion: policy.version,
    kind: APE_KIND.REACTIVE,
    maturity: APE_MATURITY.ABSTAIN,
    intervention: APE_INTERVENTION.NONE,
    reasons: unique(reasons),
    prescription,
    candidateSignature,
    targets: [],
    coverage: { comparable: 0, concordant: 0, perTarget: {} },
    excludedCounts: {},
    proposeRevision: false,
    proposeReview: false
  };
}

function unique(arr) {
  return [...new Set((arr || []).filter(Boolean))];
}

