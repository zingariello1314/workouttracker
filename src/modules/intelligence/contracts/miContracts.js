/**
 * Contrats de raccordement futurs — documentation vivante, pas de faux backends.
 * MA1 = service HTTP local prêt. MA2+ = conversation / données / voix (non branchés UI).
 */

/** @typedef {'operational'|'prepared'|'unavailable'|'pending'} MiCapabilityStatus */

/**
 * @typedef {object} MiConversationDraft
 * @property {string} id
 * @property {string} title
 * @property {'conversation'|'investigation'} kind
 * @property {number} updatedAt
 * @property {{ role: 'user'|'assistant', text: string, at: number }[]} messages
 * @property {'normal'|'deep'} analysisMode
 */

/**
 * @typedef {object} MiObservation
 * @property {string} id
 * @property {string} title
 * @property {string} summary
 * @property {'info'|'signal'|'proposal'} level
 * @property {number} createdAt
 * @property {boolean} read
 * @property {string=} sourceDomain
 */

/**
 * @typedef {object} MiMemoryItem
 * @property {string} id
 * @property {string} content
 * @property {'preference'|'goal'|'habit'|'constraint'|'context'|'observation'} category
 * @property {'confirmed'|'needs_confirm'|'hypothesis'} validity
 * @property {number} updatedAt
 * @property {string=} source
 */

export const MI_CONTRACT_VERSION = 2;

/**
 * Entités futures (MA3 bis / MA5 bis) — noms indicatifs, pas de stockage durable ici.
 * @typedef {'WorkItem'|'Conversation'|'Message'|'Investigation'|'Artifact'|'EvidenceReference'|'Proposal'|'Decision'|'Execution'|'OperationEvent'} MiFutureEntity
 */

export const MI_FUTURE_ENTITIES = Object.freeze([
  'WorkItem',
  'Conversation',
  'Message',
  'Investigation',
  'Artifact',
  'EvidenceReference',
  'Proposal',
  'Decision',
  'Execution',
  'OperationEvent',
]);

export const MI_WIRE_STATUS = Object.freeze({
  assistantService: 'ma3a_pairing_supervisor_ready',
  conversation: 'ma2_local_chat_available',
  browserClient: 'ma3a_runtime_client',
  dataAccess: 'ma4_pending',
  analytics: 'ma5_pending',
  enrichedResponses: 'ma5bis_pending',
  persistentWorks: 'ma3bis_pending',
  voice: 'ma6_pending',
  actions: 'ma7_pending',
  memory: 'ma8_pending',
  proactive: 'ma9_pending',
});

export function createEmptyDraft(seedText = '') {
  const id = `draft-${Date.now()}`;
  const messages = seedText
    ? [{ role: 'user', text: seedText, at: Date.now() }]
    : [];
  return {
    id,
    title: seedText ? seedText.slice(0, 48) : 'Nouvelle conversation',
    kind: 'conversation',
    updatedAt: Date.now(),
    messages,
    analysisMode: 'normal',
  };
}
