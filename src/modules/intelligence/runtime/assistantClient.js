/**
 * Client HTTP/SSE Momentum Assistant — indépendant des composants visuels (MA3-A).
 * Ne stocke jamais le jeton maître. Session navigateur en mémoire (+ sessionStorage optionnel).
 */

import { createGenerationGuard } from './generationGuard';

const DEFAULT_BASE = 'http://127.0.0.1:8791';
const SESSION_KEY = 'mi.assistant.sessionToken';

function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `g${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
}

/**
 * @param {object} options
 * @param {string} [options.baseUrl]
 * @param {boolean} [options.persistSession=true]
 */
export function createAssistantClient(options = {}) {
  const baseUrl = (options.baseUrl || DEFAULT_BASE).replace(/\/$/, '');
  const persistSession = options.persistSession !== false;
  let sessionToken = null;
  if (persistSession && typeof sessionStorage !== 'undefined') {
    try {
      sessionToken = sessionStorage.getItem(SESSION_KEY);
    } catch {
      sessionToken = null;
    }
  }
  const guard = createGenerationGuard();
  let batchTimer = null;
  let batchBuf = '';
  let batchGen = null;

  function setSession(token) {
    sessionToken = token || null;
    if (!persistSession || typeof sessionStorage === 'undefined') return;
    try {
      if (token) sessionStorage.setItem(SESSION_KEY, token);
      else sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
  }

  function authHeaders() {
    const h = { Accept: 'application/json' };
    if (sessionToken) h.Authorization = `Bearer ${sessionToken}`;
    return h;
  }

  async function api(method, path, body) {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...authHeaders(),
        ...(body != null ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body != null ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  }

  return {
    getSessionTokenPresent: () => Boolean(sessionToken),
    clearSession: () => setSession(null),
    guard,

    async health() {
      return api('GET', '/v1/health');
    },

    async capabilities() {
      return api('GET', '/v1/capabilities');
    },

    async status() {
      return api('GET', '/v1/status');
    },

    async provider() {
      return api('GET', '/v1/provider');
    },

    async diagnostics() {
      return api('GET', '/v1/diagnostics');
    },

    async getConversation(conversationId) {
      return api('GET', `/v1/conversations/${conversationId}`);
    },

    async redeemPairCode(code) {
      const res = await fetch(`${baseUrl}/v1/pair/redeem`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: String(code || '').trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 200) {
        const token = json?.result?.sessionToken;
        if (token) setSession(token);
      }
      return { status: res.status, json };
    },

    async revokeSession(options = {}) {
      const body = {};
      if (options?.scope === 'owner') body.scope = 'owner';
      const out = await api('POST', '/v1/pair/revoke', body);
      setSession(null);
      return out;
    },

    async createConversation() {
      return api('POST', '/v1/conversations', {});
    },

    async listWorks() {
      return api('GET', '/v1/works');
    },

    async getWork(workId) {
      return api('GET', `/v1/works/${workId}`);
    },

    async searchWorks(q) {
      return api('POST', '/v1/works/search', { q: String(q || '') });
    },

    async updateWork(workId, patch) {
      return api('POST', `/v1/works/${workId}`, patch || {});
    },

    async deleteWork(workId) {
      return api('POST', `/v1/works/${workId}`, { action: 'delete' });
    },

    async exportWork(workId) {
      return api('GET', `/v1/works/${workId}/export`);
    },

    async listWorks() {
      return api('GET', '/v1/works');
    },

    async getWork(workId) {
      return api('GET', `/v1/works/${workId}`);
    },

    async searchWorks(q) {
      return api('POST', '/v1/works/search', { q: String(q || '') });
    },

    async updateWork(workId, patch) {
      return api('POST', `/v1/works/${workId}`, patch || {});
    },

    async deleteWork(workId) {
      return api('POST', `/v1/works/${workId}`, { action: 'delete' });
    },

    /**
     * Streaming SSE avec garde anti-fragments tardifs.
     * @param {string} conversationId
     * @param {string} text
     * @param {{ onDelta?: (p: {accepted:boolean, text?:string, fragment?:string, reason?:string}) => void, onTerminal?: (ev: object) => void, batchMs?: number, presentationStyle?: string, personalityRevision?: string }} handlers
     */
    async sendMessage(conversationId, text, handlers = {}) {
      const generationId = newId();
      guard.begin(generationId);
      const batchMs = handlers.batchMs ?? 32;

      const flushBatch = () => {
        if (!batchBuf || batchGen !== generationId) return;
        const frag = batchBuf;
        batchBuf = '';
        const applied = guard.applyDelta(generationId, frag);
        handlers.onDelta?.({ ...applied, fragment: frag, generationId });
      };

      const body = {
        text,
        requestId: generationId,
      };
      if (typeof handlers.presentationStyle === 'string' && handlers.presentationStyle.trim()) {
        body.presentationStyle = handlers.presentationStyle.slice(0, 2000);
      }
      if (typeof handlers.personalityRevision === 'string') {
        body.personalityRevision = handlers.personalityRevision.slice(0, 200);
      }

      const res = await fetch(`${baseUrl}/v1/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok || !res.body) {
        const err = { type: 'error', status: res.status };
        guard.complete(generationId, 'error');
        handlers.onTerminal?.(err);
        return { generationId, terminal: err };
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let terminal = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n');
        buffer = parts.pop() || '';
        for (const line of parts) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith(':')) continue;
          const payload = trimmed.startsWith('data:')
            ? trimmed.slice(5).trim()
            : trimmed;
          let ev;
          try {
            ev = JSON.parse(payload);
          } catch {
            continue;
          }
          const rid = ev.request_id || ev.requestId || generationId;
          if (ev.type === 'text.delta') {
            const piece = ev.result?.text || ev.text || '';
            if (guard.snapshot().activeGenerationId !== generationId) {
              // génération déjà annulée — ignorer
              continue;
            }
            batchGen = generationId;
            batchBuf += piece;
            if (batchTimer) clearTimeout(batchTimer);
            // Premier fragment : flush immédiat ; suivants batchés.
            const isFirst = !(guard.getBuffer(generationId)?.text);
            if (isFirst || batchMs <= 0) {
              flushBatch();
            } else {
              batchTimer = setTimeout(flushBatch, batchMs);
            }
          } else if (
            ev.type === 'text.done' ||
            ev.type === 'cancel' ||
            ev.type === 'error'
          ) {
            if (batchTimer) {
              clearTimeout(batchTimer);
              flushBatch();
            }
            if (ev.type === 'cancel') {
              guard.cancel(rid);
            } else {
              guard.complete(rid, ev.type === 'error' ? 'error' : 'done');
            }
            terminal = ev;
            handlers.onTerminal?.(ev);
          }
        }
      }

      if (batchTimer) {
        clearTimeout(batchTimer);
        flushBatch();
      }
      return { generationId, terminal };
    },

    async cancel(conversationId, generationId) {
      const result = guard.cancel(generationId);
      await api('POST', `/v1/conversations/${conversationId}/cancel`, {
        requestId: generationId,
      });
      return result;
    },
  };
}
