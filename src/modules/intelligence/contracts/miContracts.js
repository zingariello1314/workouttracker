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

export const MI_CONTRACT_VERSION = 1;

export const MI_WIRE_STATUS = Object.freeze({
  assistantService: 'ma1_ready_not_ui_wired',
  conversation: 'ma2_pending',
  dataAccess: 'ma4_pending',
  analytics: 'ma5_pending',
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
