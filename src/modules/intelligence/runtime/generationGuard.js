/**
 * Garde d'affichage des fragments — MA3-A.
 * Bloque les deltas d'une génération annulée ou obsolète.
 * N'affirme PAS inferenceStopped (non démontré côté Ollama).
 */

/**
 * @typedef {object} GenerationGuardState
 * @property {string|null} activeGenerationId
 * @property {Set<string>} cancelledIds
 * @property {Map<string, { text: string, status: 'streaming'|'cancelled'|'done'|'error' }>} buffers
 */

export function createGenerationGuard() {
  /** @type {GenerationGuardState} */
  const state = {
    activeGenerationId: null,
    cancelledIds: new Set(),
    buffers: new Map(),
  };

  return {
    begin(generationId) {
      state.activeGenerationId = generationId;
      state.buffers.set(generationId, { text: '', status: 'streaming' });
      return generationId;
    },

    /**
     * @returns {{ accepted: boolean, text?: string, reason?: string }}
     */
    applyDelta(generationId, fragment) {
      if (!generationId) {
        return { accepted: false, reason: 'missing_generation_id' };
      }
      if (state.cancelledIds.has(generationId)) {
        return { accepted: false, reason: 'cancelled_generation' };
      }
      if (state.activeGenerationId && generationId !== state.activeGenerationId) {
        return { accepted: false, reason: 'stale_generation' };
      }
      const buf = state.buffers.get(generationId) || { text: '', status: 'streaming' };
      if (buf.status === 'cancelled' || buf.status === 'done' || buf.status === 'error') {
        return { accepted: false, reason: `terminal_${buf.status}` };
      }
      buf.text += fragment || '';
      state.buffers.set(generationId, buf);
      return { accepted: true, text: buf.text };
    },

    cancel(generationId) {
      const id = generationId || state.activeGenerationId;
      if (!id) return { cancelled: false, reason: 'none' };
      state.cancelledIds.add(id);
      const buf = state.buffers.get(id) || { text: '', status: 'streaming' };
      buf.status = 'cancelled';
      state.buffers.set(id, buf);
      if (state.activeGenerationId === id) {
        state.activeGenerationId = null;
      }
      return {
        cancelled: true,
        generationId: id,
        partialText: buf.text,
        displayStopped: true,
        inferenceAbortProven: false,
      };
    },

    complete(generationId, status = 'done') {
      const buf = state.buffers.get(generationId);
      if (!buf) return;
      if (buf.status === 'cancelled') return;
      buf.status = status;
      state.buffers.set(generationId, buf);
      if (state.activeGenerationId === generationId) {
        state.activeGenerationId = null;
      }
    },

    getBuffer(generationId) {
      return state.buffers.get(generationId) || null;
    },

    snapshot() {
      return {
        activeGenerationId: state.activeGenerationId,
        cancelledCount: state.cancelledIds.size,
      };
    },
  };
}
