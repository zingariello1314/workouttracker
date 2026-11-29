import React, { useEffect, useMemo, useState } from 'react';
import MiUnavailable from '../components/MiUnavailable';
import MiStatusPill from '../components/MiStatusPill';
import TrinitySpectre from '../components/TrinitySpectre';
import { createEmptyDraft } from '../contracts/miContracts';

/**
 * Espace de travail hybride — historique + conversation + panneau contextuel.
 * Pas de réponses IA simulées. Brouillons locaux uniquement.
 */
export default function WorkspaceSpace({
  uiPrefs,
  onUiPrefsChange,
  seedText = '',
  seedKey = 0,
  openDraftId = null,
}) {
  const drafts = uiPrefs.drafts || [];
  const [historyOpen, setHistoryOpen] = useState(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [input, setInput] = useState('');
  const [analysisMode, setAnalysisMode] = useState(uiPrefs.analysisModeDefault || 'normal');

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

  const selectDraft = (id) => onUiPrefsChange?.({ activeDraftId: id });

  const renameDraft = (id) => {
    const title = window.prompt('Nom du travail', drafts.find((d) => d.id === id)?.title || '');
    if (title == null) return;
    onUiPrefsChange?.({
      drafts: drafts.map((d) => (d.id === id ? { ...d, title: title.trim() || d.title } : d)),
    });
  };

  const deleteDraft = (id) => {
    if (!window.confirm('Supprimer ce travail local ?')) return;
    const next = drafts.filter((d) => d.id !== id);
    onUiPrefsChange?.({
      drafts: next,
      activeDraftId: uiPrefs.activeDraftId === id ? next[0]?.id || null : uiPrefs.activeDraftId,
    });
  };

  const pinDraft = (id) => {
    const target = drafts.find((d) => d.id === id);
    if (!target) return;
    onUiPrefsChange?.({
      drafts: [target, ...drafts.filter((d) => d.id !== id)],
    });
  };

  const appendUserMessage = () => {
    const text = input.trim();
    if (!text) return;
    let list = drafts;
    let id = activeId;
    if (!id) {
      const draft = createEmptyDraft(text);
      list = [draft, ...drafts];
      id = draft.id;
      onUiPrefsChange?.({ drafts: list, activeDraftId: id });
      setInput('');
      return;
    }
    onUiPrefsChange?.({
      drafts: list.map((d) =>
        d.id === id
          ? {
              ...d,
              updatedAt: Date.now(),
              messages: [...d.messages, { role: 'user', text, at: Date.now() }],
              analysisMode,
            }
          : d
      ),
      activeDraftId: id,
    });
    setInput('');
  };

  return (
    <div className={`mi-workspace${panelOpen ? ' mi-workspace--panel' : ''}`}>
      {historyOpen && (
        <aside className="mi-ws-history mi-module mi-module--bare">
          <div className="mi-link-row" style={{ marginBottom: '0.75rem' }}>
            <button type="button" className="mi-btn" onClick={createDraft}>
              Nouveau
            </button>
            <button type="button" className="mi-btn mi-btn--ghost" onClick={() => setHistoryOpen(false)}>
              Replier
            </button>
          </div>
          <p className="mi-kicker">Historique local</p>
          {drafts.length === 0 ? (
            <p className="mi-empty-quiet">Aucun travail. Les brouillons restent sur cet appareil.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: '0.5rem 0 0' }}>
              {drafts.map((d) => (
                <li key={d.id} style={{ marginBottom: '0.55rem' }}>
                  <button
                    type="button"
                    className="mi-btn mi-btn--ghost"
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      borderColor: d.id === activeId ? 'var(--mi-glacial)' : undefined,
                    }}
                    onClick={() => selectDraft(d.id)}
                  >
                    {d.title}
                  </button>
                  <div className="mi-link-row" style={{ marginTop: '0.25rem' }}>
                    <button type="button" className="mi-btn mi-btn--ghost" onClick={() => renameDraft(d.id)}>
                      Renommer
                    </button>
                    <button type="button" className="mi-btn mi-btn--ghost" onClick={() => pinDraft(d.id)}>
                      Épingler
                    </button>
                    <button type="button" className="mi-btn mi-btn--ghost" onClick={() => deleteDraft(d.id)}>
                      Suppr.
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      )}

      <section className="mi-ws-thread">
        {!historyOpen && (
          <button type="button" className="mi-btn mi-btn--ghost" onClick={() => setHistoryOpen(true)}>
            Historique
          </button>
        )}

        <div className="mi-ws-toolbar">
          <MiStatusPill status="prepared" label="Conversation — MA2 non branché" />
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
              <option value="deep">Analyse approfondie (préparée)</option>
            </select>
          </label>
          <label className="mi-meta">
            Modèle{' '}
            <select className="mi-select" disabled title="MA2">
              <option>Non configuré</option>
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

        {uiPrefs.trinityVisibleInWorkspace && (
          <div style={{ maxWidth: 180, opacity: 0.85 }}>
            <TrinitySpectre
              variant={uiPrefs.labRepresentation}
              density={uiPrefs.labDensity}
              connections={uiPrefs.labConnections}
              size={uiPrefs.labSize * 0.85}
              brightness={uiPrefs.labBrightness}
              width={160}
              height={120}
            />
          </div>
        )}

        <div>
          {(active?.messages || []).map((m, i) => (
            <div
              key={`${m.at}-${i}`}
              className={`mi-ws-msg ${m.role === 'user' ? 'mi-ws-msg--user' : 'mi-ws-msg--assistant'}`}
              style={{ marginBottom: '0.85rem' }}
            >
              {m.text}
            </div>
          ))}
          {(!active || active.messages.length === 0) && (
            <p className="mi-empty-quiet">
              Saisissez un message pour créer un brouillon local. Trinity ne répondra pas tant que
              MA2 n’est pas raccordé — aucune réponse fictive.
            </p>
          )}
        </div>

        <MiUnavailable title="Réponses Trinity" phase="MA2">
          <p>
            L’infrastructure visuelle est prête (Markdown, graphiques, blocs analytiques). Le
            moteur conversationnel n’est pas connecté à cette interface.
          </p>
        </MiUnavailable>

        <div className="mi-compose" style={{ marginTop: '0.75rem', maxWidth: '100%' }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') appendUserMessage();
            }}
            placeholder="Écrire un message (brouillon local)…"
            aria-label="Message"
          />
          <button type="button" className="mi-btn" onClick={appendUserMessage}>
            Envoyer
          </button>
          <button type="button" className="mi-btn mi-btn--ghost" disabled title="MA6">
            Mic
          </button>
        </div>
      </section>

      {panelOpen && (
        <aside className="mi-ws-panel mi-module mi-module--bare">
          <p className="mi-kicker">Panneau contextuel</p>
          <h2 className="mi-title">Travail</h2>
          <MiUnavailable title="Graphiques & rapports" phase="MA5">
            <p>
              Ce panneau accueillera graphiques, tableaux, simulations et propositions de
              programme. Fermez-le pour élargir la conversation.
            </p>
          </MiUnavailable>
          <div style={{ marginTop: '1rem' }}>
            <p className="mi-kicker">Validation de programme</p>
            <MiUnavailable title="Avant / après" phase="MA7">
              <p>
                Socle prévu : diff séries/répétitions/charge, justification, acceptation
                progressive, confirmation explicite — sans modification silencieuse.
              </p>
            </MiUnavailable>
          </div>
        </aside>
      )}
    </div>
  );
}
