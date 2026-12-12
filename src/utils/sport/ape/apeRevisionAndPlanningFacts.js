/**
 * Faits §13.3 — révision, adoption, expérimentation, trajectoires,
 * interaction de contenu, qualité de planification.
 * Décisions = information supplémentaire ; réalisations = base factuelle.
 */

import { APE_FACT_FAMILIES, buildAdaptationFactPacket } from './apeAnalyticalFacts.js';
import { readApeDecisionMemory } from './apeDecisionStore.js';
import { collectEvidenceForOccurrence } from './apeEvidenceFromWorkout.js';
import {
  formatsConcordant,
  signatureFromPrescriptionSeries,
  structureFingerprint
} from './apeFormatSignature.js';
import { hardExcludeEvidence } from './apeComparability.js';
import { getProgramRevisionLog } from '../../programRevisionJournalP34.js';

/**
 * Collecte les familles encore trop liées aux décisions seules.
 */
export function collectRevisionAndPlanningFacts({
  workoutData,
  program = null,
  window = null
} = {}) {
  if (!workoutData) return [];
  const memory = readApeDecisionMemory(workoutData);
  const journal = getProgramRevisionLog(workoutData);
  const facts = [];

  facts.push(...buildExperimentationFacts(memory, workoutData, window));
  facts.push(...buildEffectiveRevisionFacts(memory, journal, window));
  facts.push(...buildAdoptionAfterRevisionFacts(memory, workoutData, window));
  facts.push(...buildProgramTrajectoryFacts(journal, window));
  if (program) {
    facts.push(...buildPlanningQualityFacts({ workoutData, program, journal, window }));
    facts.push(...buildSessionContentInteractionFacts({ workoutData, program, journal, window }));
  }
  return facts;
}

/** 2.6 — distingue essai proposé / accepté / réalisé / autonome */
function buildExperimentationFacts(memory, workoutData, window) {
  const facts = [];
  for (const p of Object.values(memory.proposals || {})) {
    if (!(p.kind === 'anticipative' || p.proposeTrial)) continue;
    facts.push(
      packet({
        phenomenonId: `exp:proposed:${p.id}`,
        family: APE_FACT_FAMILIES.EXPERIMENTATION,
        window,
        measures: {
          stage: 'proposed',
          proposalId: p.id,
          realized: false
        },
        limitations: ['proposal_is_not_realization']
      })
    );
  }
  for (const d of Object.values(memory.decisions || {})) {
    if (d.action !== 'accept_trial') continue;
    const realization = findTrialRealization(workoutData, d);
    facts.push(
      packet({
        phenomenonId: `exp:accepted:${d.id}`,
        family: APE_FACT_FAMILIES.EXPERIMENTATION,
        window,
        decisions: [{ id: d.id, action: d.action, decidedAt: d.decidedAt }],
        measures: {
          stage: realization.found ? 'accepted_and_realized' : 'accepted_not_realized',
          realized: realization.found,
          partial: realization.partial,
          autonomous: false
        },
        counts: realization.counts,
        limitations: realization.found
          ? ['decision_plus_realization']
          : ['accept_trial_is_not_realization']
      })
    );
  }
  return facts;
}

function findTrialRealization(workoutData, decision) {
  const targets = decision.selectedTargets || [];
  const occ = targets[0]?.exerciseOccurrenceId;
  if (!occ) return { found: false, partial: false, counts: {} };
  const rows = collectEvidenceForOccurrence({
    workoutData,
    exerciseOccurrenceId: occ,
    bodyweightKnown: true
  });
  const after = decision.decidedAt ? String(decision.decidedAt).slice(0, 10) : null;
  const later = rows.filter((r) => !after || String(r.date) >= after);
  const eligible = later.filter((r) => !hardExcludeEvidence(r).excluded);
  if (!eligible.length) return { found: false, partial: false, counts: { eligible: 0 } };
  const candidate = decision.basisSignature || null;
  let full = 0;
  let partial = 0;
  for (const row of eligible) {
    if (candidate && formatsConcordant(row.signature, row.load, candidate, row.load)) full += 1;
    else if (row.signature?.sets) partial += 1;
  }
  return {
    found: full > 0 || partial > 0,
    partial: full === 0 && partial > 0,
    counts: { eligible: eligible.length, full, partial }
  };
}

/** 2.7 — révision durable traçable (pas seulement accept) */
function buildEffectiveRevisionFacts(memory, journal, window) {
  const facts = [];
  // P3.4 canonique : structure + applicableFrom (pas « effectiveFrom » legacy).
  const durableRevisions = (journal.revisions || []).filter(
    (r) => r && (r.structure || r.after || r.afterStructure || r.structureAfter)
  );
  for (const rev of durableRevisions) {
    const before = rev.before || rev.beforeStructure || rev.structureBefore || null;
    const after = rev.structure || rev.after || rev.afterStructure || rev.structureAfter || null;
    const applicable =
      rev.applicableFrom || rev.applicableFromYmd || rev.effectiveFrom || rev.applicabilityDate || null;
    facts.push(
      packet({
        phenomenonId: `rev:effective:${rev.revisionId || rev.id || rev.at}`,
        family: APE_FACT_FAMILIES.EFFECTIVE_REVISION,
        window,
        revisions: [
          {
            revisionId: rev.revisionId || rev.id,
            at: rev.recordedAt || rev.at || applicable,
            effectiveFrom: applicable,
            applicableFrom: applicable,
            applicableFromYmd: rev.applicableFromYmd || null,
            origin: rev.origin || rev.source || rev.mutationKind || null,
            scope: rev.scope || rev.targets || null
          }
        ],
        measures: {
          hasBefore: Boolean(before),
          hasAfter: Boolean(after),
          durable: true,
          decisionAlone: false,
          structureFingerprint: rev.structureFingerprint || null
        },
        limitations: after ? [] : ['partial_structure_trace']
      })
    );
  }

  // Décision acceptée SANS révision journal → ne pas conclure « révision effective »
  for (const d of Object.values(memory.decisions || {})) {
    if (d.action !== 'accept_revision' && d.action !== 'accept') continue;
    if (d.resultingRevisionId) continue;
    if (d.persistStatus === 'committed' && d.resultingRevisionId) continue;
    facts.push(
      packet({
        phenomenonId: `rev:decision-only:${d.id}`,
        family: APE_FACT_FAMILIES.EFFECTIVE_REVISION,
        window,
        decisions: [{ id: d.id, action: d.action, decidedAt: d.decidedAt }],
        measures: {
          durable: false,
          decisionAlone: true,
          persistStatus: d.persistStatus || null
        },
        limitations: ['decision_is_not_durable_revision']
      })
    );
  }
  return facts;
}

/** 2.8 — adoption sous révision applicable */
function buildAdoptionAfterRevisionFacts(memory, workoutData, window) {
  const facts = [];
  for (const fu of Object.values(memory.followUps || {})) {
    const occIds = (fu.targets || []).map((t) => t.exerciseOccurrenceId).filter(Boolean);
    const afterSig = fu.afterSignature || null;
    let eligible = 0;
    let full = 0;
    let partial = 0;
    let missing = 0;
    const bySlot = {};
    for (const occ of occIds) {
      const rows = collectEvidenceForOccurrence({
        workoutData,
        exerciseOccurrenceId: occ,
        bodyweightKnown: true
      }).filter((r) => {
        if (fu.effectiveFrom && String(r.date) < String(fu.effectiveFrom)) return false;
        return !hardExcludeEvidence(r).excluded;
      });
      if (!rows.length) {
        missing += 1;
        continue;
      }
      for (const row of rows) {
        eligible += 1;
        const slot = row.slotId || 'unknown';
        bySlot[slot] = bySlot[slot] || { eligible: 0, full: 0, partial: 0 };
        bySlot[slot].eligible += 1;
        if (afterSig && formatsConcordant(row.signature, row.load, afterSig, row.load)) {
          full += 1;
          bySlot[slot].full += 1;
        } else if (row.signature?.sets) {
          partial += 1;
          bySlot[slot].partial += 1;
        }
      }
    }
    facts.push(
      packet({
        phenomenonId: `adoption:${fu.id}`,
        family: APE_FACT_FAMILIES.ADOPTION_AFTER_REVISION,
        window,
        occurrenceIds: occIds,
        beforeSignature: fu.beforeSignature || null,
        afterSignature: afterSig,
        revisions: fu.revisionId ? [{ revisionId: fu.revisionId }] : [],
        counts: {
          eligible,
          full,
          partial,
          missingSlotsOrDates: missing,
          coverageBySlot: bySlot
        },
        measures: {
          followUpStatus: fu.status,
          missingIsNotFailure: true
        },
        limitations: missing && !eligible ? ['no_post_revision_data'] : []
      })
    );
  }
  return facts;
}

/** 2.12 — trajectoires via révisions multiples */
function buildProgramTrajectoryFacts(journal, window) {
  const revs = [...(journal.revisions || [])].sort((a, b) =>
    String(a.effectiveFrom || a.at || '').localeCompare(String(b.effectiveFrom || b.at || ''))
  );
  if (revs.length < 2) {
    if (revs.length === 1) {
      return [
        packet({
          phenomenonId: `traj:single:${revs[0].id || 'r0'}`,
          family: APE_FACT_FAMILIES.PROGRAM_TRAJECTORIES,
          window,
          counts: { revisions: 1 },
          measures: { richEnough: false },
          limitations: ['single_revision_insufficient_for_rich_trajectory', 'p34_limits']
        })
      ];
    }
    return [
      packet({
        phenomenonId: 'traj:empty',
        family: APE_FACT_FAMILIES.PROGRAM_TRAJECTORIES,
        window,
        counts: { revisions: 0 },
        measures: { richEnough: false },
        limitations: ['non_reconstructible_or_empty', 'p34_limits']
      })
    ];
  }
  return [
    packet({
      phenomenonId: `traj:chain:${revs.length}`,
      family: APE_FACT_FAMILIES.PROGRAM_TRAJECTORIES,
      window,
      revisions: revs.map((r) => ({
        revisionId: r.id || r.revisionId,
        at: r.at,
        effectiveFrom: r.effectiveFrom || r.applicabilityDate || null,
        origin: r.origin || r.source || null
      })),
      counts: { revisions: revs.length },
      measures: {
        richEnough: revs.length >= 2,
        spanStart: revs[0].effectiveFrom || revs[0].at || null,
        spanEnd: revs[revs.length - 1].effectiveFrom || revs[revs.length - 1].at || null
      },
      limitations: ['p34_limits']
    })
  ];
}

/**
 * 2.13 — qualité de planification = adéquation prévu/réalisé avant vs après,
 * pas qualité des preuves historiques.
 */
function buildPlanningQualityFacts({ workoutData, program, journal, window }) {
  const revs = journal.revisions || [];
  if (!revs.length || !program?.schedule) {
    return [
      packet({
        phenomenonId: 'planqual:abstain',
        family: APE_FACT_FAMILIES.PLANNING_QUALITY,
        window,
        measures: { abstain: true, reason: 'insufficient_revision_anchor' },
        limitations: ['plan_proof_insufficient_is_abstention_not_family_result']
      })
    ];
  }
  const last = [...revs].sort((a, b) =>
    String(a.effectiveFrom || a.at || '').localeCompare(String(b.effectiveFrom || b.at || ''))
  )[revs.length - 1];
  const cut = String(last.effectiveFrom || last.at || '').slice(0, 10);
  if (!cut) {
    return [
      packet({
        phenomenonId: 'planqual:abstain-nodate',
        family: APE_FACT_FAMILIES.PLANNING_QUALITY,
        window,
        measures: { abstain: true, reason: 'no_applicability_date' },
        limitations: ['plan_proof_insufficient_is_abstention_not_family_result']
      })
    ];
  }

  const occIds = collectIds(program);
  let beforeGap = [];
  let afterGap = [];
  for (const occ of occIds) {
    const targets = findSeries(program, occ);
    const prescription = signatureFromPrescriptionSeries(targets[0] || '');
    if (!prescription || !Number.isFinite(prescription.total)) continue;
    const rows = collectEvidenceForOccurrence({
      workoutData,
      exerciseOccurrenceId: occ,
      bodyweightKnown: true
    }).filter((r) => !hardExcludeEvidence(r).excluded && Number.isFinite(r.signature?.total));
    for (const row of rows) {
      const gap = Math.abs(row.signature.total - prescription.total);
      if (String(row.date) < cut) beforeGap.push(gap);
      else afterGap.push(gap);
    }
  }
  if (!beforeGap.length || !afterGap.length) {
    return [
      packet({
        phenomenonId: 'planqual:abstain-coverage',
        family: APE_FACT_FAMILIES.PLANNING_QUALITY,
        window,
        counts: { beforeN: beforeGap.length, afterN: afterGap.length },
        measures: { abstain: true, reason: 'incomparable_windows' },
        limitations: ['insufficient_comparable_before_after']
      })
    ];
  }
  const mean = (arr) => arr.reduce((s, n) => s + n, 0) / arr.length;
  const beforeMean = mean(beforeGap);
  const afterMean = mean(afterGap);
  return [
    packet({
      phenomenonId: `planqual:${cut}`,
      family: APE_FACT_FAMILIES.PLANNING_QUALITY,
      window,
      counts: {
        beforeN: beforeGap.length,
        afterN: afterGap.length,
        beforeMeanGap: round2(beforeMean),
        afterMeanGap: round2(afterMean),
        beforeDispersion: round2(stdev(beforeGap)),
        afterDispersion: round2(stdev(afterGap))
      },
      measures: {
        programMoreRepresentative: afterMean < beforeMean,
        notSportProgressionClaim: true,
        dimension: 'total_reps_when_comparable'
      },
      limitations: ['dimension_limited_to_comparable_units']
    })
  ];
}

/**
 * 2.9 — séances réelles avant/après (pas impact cumulé des propositions).
 */
function buildSessionContentInteractionFacts({ workoutData, program, journal, window }) {
  const revs = journal.revisions || [];
  if (!revs.length) return [];
  const cut = String(revs[revs.length - 1].effectiveFrom || revs[revs.length - 1].at || '').slice(
    0,
    10
  );
  if (!cut) return [];

  const byOcc = {};
  for (const occ of collectIds(program)) {
    const rows = collectEvidenceForOccurrence({
      workoutData,
      exerciseOccurrenceId: occ,
      bodyweightKnown: true
    }).filter((r) => !hardExcludeEvidence(r).excluded);
    const before = rows.filter((r) => String(r.date) < cut);
    const after = rows.filter((r) => String(r.date) >= cut);
    if (!before.length || !after.length) {
      byOcc[occ] = { comparable: false };
      continue;
    }
    const meanTotal = (arr) => {
      const vals = arr.map((r) => r.signature?.total).filter((n) => Number.isFinite(n));
      return vals.length ? vals.reduce((s, n) => s + n, 0) / vals.length : null;
    };
    byOcc[occ] = {
      comparable: true,
      beforeMeanTotal: meanTotal(before),
      afterMeanTotal: meanTotal(after),
      beforeN: before.length,
      afterN: after.length
    };
  }
  const comparable = Object.values(byOcc).filter((v) => v.comparable);
  if (comparable.length < 2) {
    return [
      packet({
        phenomenonId: `sessionix:${cut}`,
        family: APE_FACT_FAMILIES.SESSION_CONTENT_INTERACTION,
        window,
        measures: { abstain: true, reason: 'insufficient_multi_exercise_comparability' },
        limitations: ['no_physiological_causality']
      })
    ];
  }
  const ups = comparable.filter(
    (v) => v.afterMeanTotal != null && v.beforeMeanTotal != null && v.afterMeanTotal > v.beforeMeanTotal
  );
  const downs = comparable.filter(
    (v) => v.afterMeanTotal != null && v.beforeMeanTotal != null && v.afterMeanTotal < v.beforeMeanTotal
  );
  let pattern = 'inconclusive';
  if (ups.length && downs.length) pattern = 'redistribution_possible';
  else if (ups.length && !downs.length) pattern = 'added_to_usual_work';
  else if (downs.length && !ups.length) pattern = 'overall_reduction';

  return [
    packet({
      phenomenonId: `sessionix:${cut}`,
      family: APE_FACT_FAMILIES.SESSION_CONTENT_INTERACTION,
      window,
      counts: {
        exercisesCompared: comparable.length,
        ups: ups.length,
        downs: downs.length
      },
      measures: {
        pattern,
        byOccurrence: byOcc,
        noPhysiologicalCausality: true
      },
      limitations: ['observational_only', 'no_physiological_causality']
    })
  ];
}

function packet(args) {
  const base = buildAdaptationFactPacket(args);
  return {
    ...base,
    epistemic: {
      ...(base.epistemic || {}),
      isRecommendation: false,
      isSilentObservation: true,
      isRealization: Boolean(args.measures?.realized),
      isDecision: (args.decisions || []).length > 0,
      isRevision: (args.revisions || []).length > 0
    }
  };
}

function collectIds(program) {
  const ids = new Set();
  for (const day of Object.values(program.schedule || {})) {
    for (const list of [
      day?.exercises,
      day?.salleVariants?.semaineA?.exercises,
      day?.salleVariants?.semaineB?.exercises
    ]) {
      if (!Array.isArray(list)) continue;
      for (const ex of list) {
        if (ex?.id != null) ids.add(String(ex.id));
      }
    }
  }
  return [...ids];
}

function findSeries(program, occurrenceId) {
  const out = [];
  for (const day of Object.values(program.schedule || {})) {
    for (const list of [
      day?.exercises,
      day?.salleVariants?.semaineA?.exercises,
      day?.salleVariants?.semaineB?.exercises
    ]) {
      if (!Array.isArray(list)) continue;
      for (const ex of list) {
        if (String(ex?.id) === String(occurrenceId) && ex.series) out.push(ex.series);
      }
    }
  }
  return out;
}

function stdev(arr) {
  if (arr.length < 2) return 0;
  const m = arr.reduce((s, n) => s + n, 0) / arr.length;
  const v = arr.reduce((s, n) => s + (n - m) ** 2, 0) / (arr.length - 1);
  return Math.sqrt(v);
}

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

export { structureFingerprint };
