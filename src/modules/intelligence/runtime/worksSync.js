/**
 * Réconciliation brouillons locaux ↔ travaux persistants (MA3 bis).
 * Idempotente : ne fusionne pas sur titre seul ; ignore propriétaire incertain.
 */

function toMs(ts) {
  if (ts == null) return Date.now();
  if (typeof ts === 'number' && ts < 1e12) return Math.round(ts * 1000);
  return Number(ts) || Date.now();
}

export function workToDraft(work) {
  return {
    id: `work-${work.id}`,
    workId: work.id,
    remoteConversationId: work.primaryConversationId || work.primary_conversation_id || null,
    title: work.title || 'Sans titre',
    kind: 'conversation',
    updatedAt: toMs(work.updatedAt ?? work.updated_at),
    messages: [],
    analysisMode: 'normal',
    pinned: Boolean(work.pinned),
    archived: Boolean(work.archived),
    persistent: true,
  };
}

export function mergeWorksIntoDrafts(localDrafts = [], works = []) {
  const byWork = new Map();
  const locals = [];
  for (const d of localDrafts || []) {
    if (d?.workId) byWork.set(d.workId, d);
    else locals.push(d);
  }
  const merged = [];
  for (const w of works || []) {
    const id = w.id;
    const existing = byWork.get(id);
    const base = workToDraft(w);
    if (existing) {
      merged.push({
        ...existing,
        ...base,
        messages: existing.messages?.length ? existing.messages : base.messages,
        title: w.title || existing.title,
      });
      byWork.delete(id);
    } else {
      merged.push(base);
    }
  }
  // Travaux locaux non encore liés + orphelins workId absents du serveur
  for (const orphan of byWork.values()) {
    if (!orphan.persistent) locals.push(orphan);
  }
  return [...merged, ...locals];
}

/**
 * Importe les brouillons locaux qui ont déjà un remoteConversationId
 * sans propriétaire douteux. Ne crée pas de doublon sur titre.
 */
export async function reconcileLocalDrafts(client, drafts = [], { durableOwnerBound = false } = {}) {
  if (!client || !durableOwnerBound) {
    return { drafts, imported: 0, skipped: (drafts || []).length };
  }
  let listed;
  try {
    listed = await client.listWorks();
  } catch {
    return { drafts, imported: 0, skipped: 0, error: 'list_failed' };
  }
  if (listed.status !== 200) {
    return { drafts, imported: 0, skipped: 0, error: 'list_status' };
  }
  const items = listed.json?.result?.items || [];
  const remoteConv = new Set(items.map((w) => w.primaryConversationId).filter(Boolean));
  const remoteWork = new Set(items.map((w) => w.id));
  let imported = 0;
  const next = [];
  for (const d of drafts || []) {
    if (d.workId && remoteWork.has(d.workId)) {
      next.push(d);
      continue;
    }
    if (d.remoteConversationId && remoteConv.has(d.remoteConversationId)) {
      const match = items.find((w) => w.primaryConversationId === d.remoteConversationId);
      next.push({
        ...d,
        workId: match?.id || d.workId,
        persistent: true,
        title: match?.title || d.title,
      });
      imported += 1;
      continue;
    }
    // Brouillon purement local : conserver, ne pas importer automatiquement
    next.push(d);
  }
  return {
    drafts: mergeWorksIntoDrafts(next, items),
    imported,
    skipped: 0,
  };
}
