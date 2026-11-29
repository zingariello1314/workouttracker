import React, { useEffect, useMemo, useState } from 'react';
import MiUnavailable from '../components/MiUnavailable';
import MiStatusPill from '../components/MiStatusPill';
import TrinityVisual from '../visuals/TrinityVisual';
import MiDemoMessage from '../components/MiDemoMessage';
import {
  MiHypothesisBlock,
  MiLimitationBlock,
  MiRecommendationBlock,
  MiSourceBlock,
  MiTextBlock,
} from '../components/response/MiResponseBlocks';
import { createEmptyDraft } from '../contracts/miContracts';
import { DEMO_CONVERSATIONS } from '../demo/miDemoFixtures';

/**
 * Espace de travail hybride — historique + conversation + panneau contextuel.
 * Brouillons locaux uniquement. Mode démo graphique isolé (non persisté).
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
  const [demoId, setDemoId] = useState(null);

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
            <p className="mi-kicker">Historique local</p>
            {drafts.length === 0 ? (
              <p className="mi-empty-quiet">
                Aucun travail. Les brouillons restent sur cet appareil.
              </p>
            ) : (
              <ul className="mi-ws-draft-list">
                {drafts.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      className={`mi-ws-draft${d.id === activeId && !demoId ? ' is-active' : ''}`}
                      onClick={() => {
                        setDemoId(null);
                        selectDraft(d.id);
                      }}
                    >
                      <strong>{d.title}</strong>
                      <span className="mi-meta">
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
                        Épingler
                      </button>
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
            )}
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
            <MiStatusPill status="prepared" label="Réponses non branchées" />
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
              <select className="mi-select" disabled title="Non raccordé">
                <option>Non configuré</option>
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
                    key={`${m.at}-${i}`}
                    className={`mi-ws-msg ${
                      m.role === 'user' ? 'mi-ws-msg--user' : 'mi-ws-msg--assistant'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
            {!demo && (!active || active.messages.length === 0) && (
              <p className="mi-empty-quiet">
                Saisissez un message pour créer un brouillon local. Les réponses Trinity ne sont
                pas simulées ici — utilisez « Démo UI » pour valider les compositions.
              </p>
            )}
          </div>

          {!demo && (
            <MiUnavailable title="Envoi = brouillon local" phase="MA2">
              <p>
                Le bouton enregistre votre texte localement. Il n’envoie rien à un modèle tant que
                le moteur conversationnel n’est pas raccordé.
              </p>
            </MiUnavailable>
          )}

          <div className="mi-compose mi-compose--workspace">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  appendUserMessage();
                }
              }}
              placeholder="Écrire un message (brouillon local)…"
              aria-label="Message"
              disabled={!!demo}
            />
            <button type="button" className="mi-btn" onClick={appendUserMessage} disabled={!!demo}>
              Enregistrer
            </button>
            <button type="button" className="mi-btn mi-btn--ghost" disabled title="Non raccordé">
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
