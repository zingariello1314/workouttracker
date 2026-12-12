/**
 * Adaptive Progression Engine — point d'entrée Lot 1/2 (moteur pur).
 * Aucun accès direct à updateProgram depuis ce module.
 */

export * from './apeConstants.js';
export { DEFAULT_APE_POLICY, resolveApePolicy } from './apePolicy.js';
export {
  signatureFromPrescriptionSeries,
  signatureFromRealization,
  normalizeLoadContext,
  structureFingerprint,
  formatFingerprint,
  formatsConcordant,
  relativeVolumeJump
} from './apeFormatSignature.js';
export {
  hardExcludeEvidence,
  compareExecutionContexts,
  partitionEvidenceWindow
} from './apeComparability.js';
export {
  buildPrescriptionTargetKey,
  buildPhenomenonId,
  buildBasisSignature,
  resolveExerciseOccurrenceId,
  buildSlotId
} from './apeOccurrenceKeys.js';
export { decideReactiveAdaptation } from './apeReactiveDecide.js';
export { decideAnticipativeTrial, buildSmallestRepStep } from './apeAnticipativeDecide.js';
export { arbitrateApeDecision, arbitrateApeDecisions } from './apeArbitrate.js';
export {
  calculateApeImpact,
  computeApeImpact,
  calculateCumulativeImpact
} from './apeImpact.js';
export {
  seriesTextFromSignature,
  applyPrescriptionPatchToProgram,
  parseSlotId
} from './apePrescriptionPatch.js';
export {
  makeEvidence,
  makeUniformSets,
  bodyweightLoad,
  addedLoad
} from './apeFixtures.js';
export {
  storageKeysForOccurrence,
  buildEvidenceRowFromStorageKey,
  collectEvidenceForOccurrence,
  findProgramTargetsForOccurrence,
  evaluateApeForOccurrence
} from './apeEvidenceFromWorkout.js';
export {
  APE_MEMORY_KEY,
  emptyApeDecisionMemory,
  readApeDecisionMemory,
  withApeDecisionMemory,
  isOccurrenceLocked,
  shouldSuppressProposal,
  upsertProposal,
  recordDecision,
  beginFollowUp,
  registerOperation,
  invalidateProposalsForProgramChange,
  buildProposalRecord
} from './apeDecisionStore.js';
export {
  resolveApePlanProof,
  resolveHistoricalPrescriptionSeries,
  attachPlanProofToEvidence
} from './apeHistoricalPlan.js';
export {
  APE_SESSION_PROVENANCE_KEY,
  readSessionProvenance,
  buildSessionProvenanceEntry,
  mergeSessionProvenance,
  resolveProvenanceForMutation
} from './apeSessionProvenance.js';
export {
  prepareApeProgramMutation,
  finalizeApeMutationMemory,
  interpretPersistOutcome
} from './apeConfirmMutation.js';
export {
  commitApeAcceptedRevision,
  commitApeAcceptedTrial
} from './apeApplyAcceptedMutation.js';
export { applyMultiSlotPrescriptionPatches } from './apeMultiSlotPatch.js';
export {
  createProposalDraft,
  editorToSignature,
  buildDraftSlotPatches,
  previewDraftDiff,
  previewDraftImpact,
  estimateFirstAffectedOccurrence,
  addUserChosenTarget
} from './apeProposalDraft.js';
export {
  verifyDurableProgramMatchesIntent,
  verifyUntouchedSlotsPreserved,
  interpretDurablePersistOutcome,
  readSeriesAtSlot
} from './apeVerifyDurableProgram.js';
export { arbitrateProposalSet } from './apeGlobalArbitrate.js';
export { evaluateFollowUp } from './apeFollowUp.js';
export { evaluateApeAfterConfirmedSave } from './apeEvaluateAfterSave.js';
export { scheduleApeEvaluateAfterSave } from './apeScheduleAfterSave.js';
export {
  APE_FACT_FAMILIES,
  buildAdaptationFactPacket,
  getAdaptationFactsFromMemory,
  getAdaptationFacts,
  getFormatEpisodes,
  getRevisionOutcomes
} from './apeAnalyticalFacts.js';
export {
  collectApeAnalyticalFacts,
  apeFactsToInterpretationCandidates,
  buildApeAnalyseEnrichment
} from './apeAnalyseEnrichment.js';
export { buildApeDiagnosticExport } from './apeDiagnosticExport.js';
export { collectSilentApeObservations } from './apeSilentObservations.js';
export { collectRevisionAndPlanningFacts } from './apeRevisionAndPlanningFacts.js';
export {
  buildFormatEpisodeTimeline,
  annotateEpisodeLifecycle,
  buildEmergenceConsolidationFacts,
  detectObservedProgressionStrategies
} from './apeHistoricalEpisodes.js';
export {
  buildApeProgressionContext,
  enrichProgressionInsightsWithApe,
  shouldSuppressRepRegression,
  explainLocalResistanceStep,
  explainTrendResistanceContext
} from './apeProgressionContext.js';
