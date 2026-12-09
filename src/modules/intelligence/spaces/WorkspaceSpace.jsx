import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MiUnavailable from '../components/MiUnavailable';
import MiStatusPill from '../components/MiStatusPill';
import TrinityVisual from '../visuals/TrinityVisual';
import MiDemoMessage from '../components/MiDemoMessage';
import SafeMarkdown from '../components/SafeMarkdown';
import {
  MiHypothesisBlock,
  MiLimitationBlock,
  MiRecommendationBlock,
  MiSourceBlock,
  MiTextBlock,
} from '../components/response/MiResponseBlocks';
import { createEmptyDraft } from '../contracts/miContracts';
import { DEMO_CONVERSATIONS } from '../demo/miDemoFixtures';
import { useOptionalAssistantRuntime } from '../runtime/AssistantRuntimeContext';
import {
  buildPresentationStyleOverlay,
  personalityRevision,
} from '../runtime/presentationStyle';
import { mergeWorksIntoDrafts, reconcileLocalDrafts } from '../runtime/worksSync';

/**
 * Espace de travail hybride — historique + conversation + panneau contextuel.
 * F0/F1 : brouillons locaux + travaux persistants (MA3 bis) + conversation moteur.
 * Mode démo graphique isolé (non persisté). Aucune refonte F3.
 */
export default function WorkspaceSpace({
  uiPrefs,
  onUiPrefsChange,
  seedText = '',
  seedKey = 0,
  openDraftId = null,
}) {
  const runtime = useOptionalAssistantRuntime();
  const drafts = uiPrefs.drafts || [];
  const [historyOpen, setHistoryOpen] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [input, setInput] = useState('');
  const [analysisMode, setAnalysisMode] = useState(uiPrefs.analysisModeDefault || 'normal');
  const [demoId, setDemoId] = useState(null);
  const [sending, setSending] = useState(false);
  const [streamError, setStreamError] = useState(null);
  const [workQuery, setWorkQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [storageInfo, setStorageInfo] = useState(null);
  const genRef = useRef({ conversationId: null, generationId: null, draftId: null });
  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;
  const syncingRef = useRef(false);

  const refreshWorks = useCallback(async () => {
    if (!runtime?.sessionPresent || !runtime?.client || syncingRef.current) return;
    syncingRef.current = true;
    try {
      const listed = await runtime.client.listWorks();
      if (listed.status !== 200) return;
      const items = listed.json?.result?.items || [];
      setStorageInfo(listed.json?.result?.storage || null);
      const merged = mergeWorksIntoDrafts(draftsRef.current, items);
      draftsRef.current = merged;
      onUiPrefsChange?.({ drafts: merged });
    } catch {
      /* ignore sync errors — brouillons locaux restent */
    } finally {
      syncingRef.current = false;
    }
  }, [runtime?.sessionPresent, runtime?.client, onUiPrefsChange]);

  useEffect(() => {
    refreshWorks();
  }, [refreshWorks]);

  useEffect(() => {
    if (!runtime?.sessionPresent || !runtime?.client) return;
    let cancelled = false;
    (async () => {
      const out = await reconcileLocalDrafts(runtime.client, draftsRef.current, {
        durableOwnerBound: true,
      });
      if (cancelled || !out.drafts) return;
      if (out.imported > 0) {
        draftsRef.current = out.drafts;
        onUiPrefsChange?.({ drafts: out.drafts });
        refreshWorks();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [runtime?.sessionPresent, runtime?.client, onUiPrefsChange, refreshWorks]);

  const activeId = openDraftId || uiPrefs.activeDraftId || drafts[0]?.id || null;
  const active = useMemo(
    () => drafts.find((d) => d.id === activeId) || null,
    [drafts, activeId]
  );

  useEffect(() => {
    if (!seedKey || !seedText) return;
    const draft = createEmptyDraft(seedText);
    const nextDrafts = [draft, ...(uiPrefs.drafts || [])];
    onUiPrefsChange?.({ drafts: nextDrafts, activeDraftId: draft.id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedKey]);

  useEffect(() => {
    if (openDraftId) onUiPrefsChange?.({ activeDraftId: openDraftId });
  }, [openDraftId, onUiPrefsChange]);

  const createDraft = () => {
    const draft = createEmptyDraft('');
    onUiPrefsChange?.({
      drafts: [draft, ...drafts],
      activeDraftId: draft.id,
    });
  };

  const patchDraft = (draftId, updater) => {
    const list = draftsRef.current || [];
    const next = list.map((d) => (d.id === draftId ? updater(d) : d));
    draftsRef.current = next;
    onUiPrefsChange?.({
      drafts: next,
      activeDraftId: draftId,
    });
  };

  const selectDraft = async (id) => {
    onUiPrefsChange?.({ activeDraftId: id });
    const draft = (draftsRef.current || []).find((d) => d.id === id);
    if (!draft?.remoteConversationId || !runtime?.client || !runtime?.sessionPresent) return;
    if ((draft.messages || []).length > 0 && draft.source !== 'server') return;
    try {
      const got = await runtime.client.getConversation(draft.remoteConversationId);
      if (got.status !== 200) return;
      const msgs = (got.json?.result?.messages || []).map((m) => ({
        role: m.role,
        text: m.content || m.text || '',
        at: Math.round((m.createdAt || Date.now() / 1000) * (m.createdAt > 1e12 ? 1 : 1000)),
        status: m.status || 'complete',
        generationId: m.requestId || null,
      }));
      patchDraft(id, (d) => ({
        ...d,
        messages: msgs,
        workId: got.json?.result?.workId || d.workId,
        persistent: true,
      }));
    } catch {
      /* ignore */
    }
  };

  const renameDraft = async (id) => {
    const target = drafts.find((d) => d.id === id);
    const title = window.prompt('Nom du travail', target?.title || '');
    if (title == null) return;
    const nextTitle = title.trim() || target?.title;
    onUiPrefsChange?.({
      drafts: drafts.map((d) => (d.id === id ? { ...d, title: nextTitle } : d)),
    });
    if (target?.workId && runtime?.client) {
      await runtime.client.updateWork(target.workId, { title: nextTitle });
    }
  };

  const deleteDraft = async (id) => {
    const target = drafts.find((d) => d.id === id);
    const label = target?.persistent ? 'Supprimer définitivement ce travail persistant ?' : 'Supprimer ce travail local ?';
    if (!window.confirm(label)) return;
    if (target?.workId && runtime?.client) {
      await runtime.client.deleteWork(target.workId);
    }
    const next = drafts.filter((d) => d.id !== id);
    onUiPrefsChange?.({
      drafts: next,
      activeDraftId: uiPrefs.activeDraftId === id ? next[0]?.id || null : uiPrefs.activeDraftId,
    });
  };

  const pinDraft = async (id) => {
    const target = drafts.find((d) => d.id === id);
    if (!target) return;
    const pinned = !target.pinned;
    onUiPrefsChange?.({
      drafts: drafts
        .map((d) => (d.id === id ? { ...d, pinned } : d))
        .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0)),
    });
    if (target.workId && runtime?.client) {
      await runtime.client.updateWork(target.workId, { pinned });
    }
  };

  const archiveDraft = async (id) => {
    const target = drafts.find((d) => d.id === id);
    if (!target?.workId || !runtime?.client) return;
    const archived = !target.archived;
    await runtime.client.updateWork(target.workId, { archived });
    patchDraft(id, (d) => ({ ...d, archived }));
  };

  const cancelGeneration = async () => {
    const { conversationId, generationId } = genRef.current;
    if (!runtime?.client || !conversationId || !generationId) return;
    const result = await runtime.client.cancel(conversationId, generationId);
    const draftId = genRef.current.draftId;
    if (draftId) {
      patchDraft(draftId, (d) => ({
        ...d,
        updatedAt: Date.now(),
        messages: d.messages.map((m) =>
          m.generationId === generationId
            ? {
                ...m,
                status: 'cancelled',
                text: result.partialText || m.text,
                inferenceAbortProven: false,
              }
            : m
        ),
      }));
    }
    setSending(false);
  };

  const sendToAssistant = async () => {
    const text = input.trim();
    if (!text || sending || demoId) return;
    setStreamError(null);

    if (analysisMode === 'deep') {
      setStreamError('Mode approfondi non disponible (MA10). Message non envoyé — texte conservé.');
      return;
    }

    if (!runtime?.sessionPresent) {
      setStreamError('Appairage requis. Votre texte est conservé dans le champ.');
      runtime?.setPairOpen?.(true);
      return;
    }

    let list = drafts;
    let id = activeId;
    let draft = active;
    if (!id || !draft) {
      draft = createEmptyDraft('');
      list = [draft, ...drafts];
      id = draft.id;
      // Garder draftsRef aligné avant patchDraft — sinon map() ignore le nouveau brouillon.
      draftsRef.current = list;
      onUiPrefsChange?.({ drafts: list, activeDraftId: id });
    }

    const userMsg = { role: 'user', text, at: Date.now(), status: 'complete' };
    const assistantMsg = {
      role: 'assistant',
      text: '',
      at: Date.now(),
      status: 'streaming',
      generationId: null,
      personalityRevision: personalityRevision(uiPrefs.personality),
    };

    patchDraft(id, (d) => ({
      ...d,
      title: d.title === 'Sans titre' && text ? text.slice(0, 48) : d.title,
      updatedAt: Date.now(),
      messages: [...(d.messages || []), userMsg, assistantMsg],
      analysisMode,
    }));
    setInput('');
    setSending(true);

    try {
      let conversationId = draft.remoteConversationId;
      if (!conversationId) {
        const created = await runtime.client.createConversation();
        conversationId = created.json?.result?.id || created.json?.result?.conversationId;
        const workId = created.json?.result?.workId;
        if ((created.status !== 200 && created.status !== 201) || !conversationId) {
          throw new Error(created.json?.error?.message || 'Création de conversation impossible');
        }
        patchDraft(id, (d) => ({
          ...d,
          remoteConversationId: conversationId,
          workId: workId || d.workId,
          persistent: Boolean(workId),
          id: workId ? `work:${workId}` : d.id,
        }));
        if (workId) {
          onUiPrefsChange?.({ activeDraftId: `work:${workId}` });
        }
        refreshWorks();
      }

      const style = buildPresentationStyleOverlay(uiPrefs.personality);
      const rev = personalityRevision(uiPrefs.personality);

      await runtime.client.sendMessage(conversationId, text, {
        presentationStyle: style,
        personalityRevision: rev,
        onDelta: (p) => {
          if (!p.accepted) return;
          const gid = p.generationId;
          genRef.current = { conversationId, generationId: gid, draftId: id };
          patchDraft(id, (d) => ({
            ...d,
            updatedAt: Date.now(),
            messages: d.messages.map((m, idx, arr) => {
              const lastAssistant = [...arr].reverse().find((x) => x.role === 'assistant');
              if (m !== lastAssistant) return m;
              return {
                ...m,
                text: p.text || m.text,
                status: 'streaming',
                generationId: gid,
              };
            }),
          }));
        },
        onTerminal: (ev) => {
          const terminalType = ev?.type;
          const finalText =
            ev?.result?.text ||
            runtime.client.guard.getBuffer(genRef.current.generationId)?.text ||
            '';
          patchDraft(id, (d) => ({
            ...d,
            updatedAt: Date.now(),
            messages: d.messages.map((m, idx, arr) => {
              const lastAssistant = [...arr].reverse().find((x) => x.role === 'assistant');
              if (m !== lastAssistant) return m;
              return {
                ...m,
                text: finalText || m.text,
                status:
                  terminalType === 'cancel'
                    ? 'cancelled'
                    : terminalType === 'error'
                      ? 'error'
                      : 'complete',
                terminalType,
              };
            }),
          }));
          if (terminalType === 'error') {
            setStreamError(ev?.error?.message || 'Génération interrompue');
          }
          setSending(false);
        },
      });
    } catch (e) {
      setStreamError(String(e?.message || e));
      setInput(text);
      setSending(false);
    }
  };

  const demo = DEMO_CONVERSATIONS.find((d) => d.id === demoId) || null;

  return (
    <div>
      <header className="mi-space-head">
        <p className="mi-kicker">Conversation & analyse</p>
        <h1 className="mi-title" style={{ fontSize: '1.35rem' }}>
          Espace de travail
        </h1>
      </header>

      <div className={`mi-workspace${panelOpen ? ' mi-workspace--panel' : ''}`}>
        {historyOpen && (
          <aside className="mi-ws-history mi-surface--module">
            <div className="mi-link-row" style={{ marginBottom: '0.75rem' }}>
              <button type="button" className="mi-btn" onClick={createDraft}>
                Nouveau
              </button>
              <button
                type="button"
                className="mi-btn mi-btn--ghost"
                onClick={() => setHistoryOpen(false)}
              >
                Replier
              </button>
            </div>
            <input
              className="mi-select"
              style={{ width: '100%', marginBottom: '0.65rem' }}
              placeholder="Rechercher un travail…"
              value={workQuery}
              onChange={(e) => setWorkQuery(e.target.value)}
              aria-label="Recherche travaux"
            />
            <p className="mi-kicker">
              {runtime?.sessionPresent ? 'Travaux' : 'Historique local'}
              {storageInfo?.schemaVersion != null ? ` · v${storageInfo.schemaVersion}` : ''}
            </p>
            {(() => {
              const q = workQuery.trim().toLocaleLowerCase('fr');
              const visible = drafts.filter((d) => {
                if (!showArchived && d.archived) return false;
                if (!q) return true;
                if ((d.title || '').toLocaleLowerCase('fr').includes(q)) return true;
                return (d.messages || []).some((m) =>
                  String(m.text || '')
                    .toLocaleLowerCase('fr')
                    .includes(q),
                );
              });
              if (visible.length === 0) {
                return (
                  <p className="mi-empty-quiet">
                    {runtime?.sessionPresent
                      ? 'Aucun travail. Nouvelle conversation crée un travail persistant à l’envoi.'
                      : 'Aucun travail. Les brouillons restent sur cet appareil.'}
                  </p>
                );
              }
              return (
                <ul className="mi-ws-draft-list">
                  {visible.map((d) => (
                    <li key={d.id}>
                      <button
                        type="button"
                        className={`mi-ws-draft${d.id === activeId && !demoId ? ' is-active' : ''}`}
                        onClick={() => {
                          setDemoId(null);
                          selectDraft(d.id);
                        }}
                      >
                        <strong>
                          {d.pinned ? '· ' : ''}
                          {d.title}
                        </strong>
                        <span className="mi-meta">
                          {d.persistent ? 'Persistant' : 'Local'}
                          {d.archived ? ' · Archivé' : ''}
                          {' · '}
                          {new Date(d.updatedAt).toLocaleDateString('fr-FR')}
                        </span>
                      </button>
                      <div className="mi-link-row" style={{ marginTop: '0.25rem' }}>
                        <button
                          type="button"
                          className="mi-btn mi-btn--ghost"
                          onClick={() => renameDraft(d.id)}
                        >
                          Renommer
                        </button>
                        <button
                          type="button"
                          className="mi-btn mi-btn--ghost"
                          onClick={() => pinDraft(d.id)}
                        >
                          {d.pinned ? 'Désépingler' : 'Épingler'}
                        </button>
                        {d.workId ? (
                          <button
                            type="button"
                            className="mi-btn mi-btn--ghost"
                            onClick={() => archiveDraft(d.id)}
                          >
                            {d.archived ? 'Désarchiver' : 'Archiver'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="mi-btn mi-btn--ghost"
                          onClick={() => deleteDraft(d.id)}
                        >
                          Suppr.
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              );
            })()}
            <button
              type="button"
              className="mi-btn mi-btn--ghost mi-btn--block"
              style={{ marginTop: '0.5rem' }}
              onClick={() => setShowArchived((v) => !v)}
            >
              {showArchived ? 'Masquer archivés' : 'Voir archivés'}
            </button>
          </aside>
        )}

        <section className="mi-ws-thread mi-surface--read">
          {!historyOpen && (
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={() => setHistoryOpen(true)}
            >
              Historique
            </button>
          )}

          <div className="mi-ws-toolbar">
            <MiStatusPill
              status={
                runtime?.availability?.status === 'ready'
                  ? 'ok'
                  : runtime?.sessionPresent
                    ? 'pending'
                    : 'prepared'
              }
              label={
                runtime?.availability?.label ||
                (runtime?.sessionPresent ? 'Session présente' : 'Appairage requis')
              }
            />
            <label className="mi-meta">
              Mode{' '}
              <select
                className="mi-select"
                value={analysisMode}
                onChange={(e) => {
                  setAnalysisMode(e.target.value);
                  onUiPrefsChange?.({ analysisModeDefault: e.target.value });
                }}
              >
                <option value="normal">Conversation normale</option>
                <option value="deep">Analyse approfondie (future)</option>
              </select>
            </label>
            <label className="mi-meta">
              Modèle{' '}
              <select className="mi-select" disabled title="Sélecteur — modèles installés uniquement">
                <option>
                  {runtime?.provider?.json?.result?.model ||
                    runtime?.health?.json?.result?.model ||
                    'qwen3.5:4b (réf.)'}
                </option>
              </select>
            </label>
            <label className="mi-meta">
              Démo UI{' '}
              <select
                className="mi-select"
                value={demoId || ''}
                onChange={(e) => setDemoId(e.target.value || null)}
              >
                <option value="">— (brouillons réels)</option>
                {DEMO_CONVERSATIONS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={() => setPanelOpen((v) => !v)}
            >
              {panelOpen ? 'Fermer le panneau' : 'Panneau de travail'}
            </button>
          </div>

          {uiPrefs.trinityVisibleInWorkspace && !uiPrefs.trinityHidden && (
            <div className="mi-ws-trinity-mini">
              <TrinityVisual
                representation={uiPrefs.labRepresentation}
                uiPrefs={uiPrefs}
                width={160}
                height={120}
                interactive={false}
                aria-label="Trinity"
              />
            </div>
          )}

          <div className="mi-ws-read-column">
            {demo
              ? demo.messages.map((m, i) => <MiDemoMessage key={`${demo.id}-${i}`} msg={m} />)
              : (active?.messages || []).map((m, i) => (
                  <div
                    key={`${m.at}-${i}-${m.generationId || ''}`}
                    className={`mi-ws-msg ${
                      m.role === 'user' ? 'mi-ws-msg--user' : 'mi-ws-msg--assistant'
                    }${m.status === 'streaming' ? ' is-streaming' : ''}`}
                  >
                    {m.role === 'assistant' ? (
                      <SafeMarkdown text={m.text || (m.status === 'streaming' ? '…' : '')} />
                    ) : (
                      m.text
                    )}
                    {m.status === 'cancelled' ? (
                      <p className="mi-meta">Réponse partielle — affichage arrêté (abort runner non prouvé).</p>
                    ) : null}
                    {m.status === 'error' ? (
                      <p className="mi-meta">Erreur de génération — contenu précédent conservé.</p>
                    ) : null}
                  </div>
                ))}
            {!demo && (!active || active.messages.length === 0) && (
              <p className="mi-empty-quiet">
                Saisissez un message pour parler à Trinity. Les brouillons restent locaux ; la
                Cette conversation est temporaire.
              </p>
            )}
          </div>

          {!demo && !runtime?.sessionPresent && (
            <MiUnavailable title="Appairage requis" phase="MA3-C">
              <p>
                Démarrez le service puis validez un code d’appairage. Votre texte dans le champ
                n’est pas effacé en cas d’erreur.
              </p>
              <button type="button" className="mi-btn" onClick={() => runtime?.setPairOpen?.(true)}>
                Appairer
              </button>
            </MiUnavailable>
          )}

          {streamError ? (
            <p className="mi-empty-quiet" role="alert">
              {streamError}
            </p>
          ) : null}

          <div className="mi-compose mi-compose--workspace">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendToAssistant();
                }
              }}
              placeholder="Écrire à Trinity…"
              aria-label="Message"
              disabled={!!demo}
            />
            {sending ? (
              <button type="button" className="mi-btn" onClick={cancelGeneration}>
                Interrompre
              </button>
            ) : (
              <button type="button" className="mi-btn" onClick={sendToAssistant} disabled={!!demo}>
                Envoyer
              </button>
            )}
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={createDraft}
              title="Nouvelle conversation"
            >
              Nouveau
            </button>
            <button type="button" className="mi-btn mi-btn--ghost" disabled title="Voix — MA6">
              Mic
            </button>
          </div>
        </section>

        {panelOpen && (
          <aside className="mi-ws-panel mi-surface--module">
            <p className="mi-kicker">Panneau contextuel</p>
            <h2 className="mi-title">Travail</h2>
            {demo?.id === 'demo-chart' || demo?.id === 'demo-program' ? (
              <MiDemoMessage msg={demo.messages.find((m) => m.role === 'assistant')} />
            ) : (
              <div className="mi-ws-panel-prep">
                <MiTextBlock>
                  Emplacement pour graphiques, rapports, simulations et propositions. La
                  composition intelligente relève de MA5 bis.
                </MiTextBlock>
                <MiSourceBlock label="Aucune source métier raccordée" phase="MA4" />
                <MiHypothesisBlock>
                  Les hypothèses seront clairement séparées des faits mesurés.
                </MiHypothesisBlock>
                <MiLimitationBlock>
                  Aucune donnée sportive n’est lue depuis ce panneau en MA3-B.
                </MiLimitationBlock>
                <MiRecommendationBlock>
                  Les recommandations actionnables arriveront avec MA7.
                </MiRecommendationBlock>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
