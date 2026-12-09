import React, { useEffect, useMemo, useState } from 'react';
import MiStatusPill from '../components/MiStatusPill';
import CapabilityGlyph from '../components/CapabilityGlyph';
import TrinityVisual from '../visuals/TrinityVisual';
import { MI_CAPABILITY_FAMILIES, MI_STARTERS } from '../miTheme';
import { useOptionalAssistantRuntime } from '../runtime/AssistantRuntimeContext';

function formatRelative(ts) {
  if (!ts) return '';
  const d = typeof ts === 'number' ? ts : Date.parse(ts);
  if (!Number.isFinite(d)) return '';
  const mins = Math.round((Date.now() - d) / 60000);
  if (mins < 1) return 'à l’instant';
  if (mins < 60) return `il y a ${mins} min`;
  const h = Math.round(mins / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.round(h / 24)} j`;
}

export default function AccueilSpace({
  onOpenWorkspace,
  onOpenDashboard,
  onOpenLab,
  onOpenMemory,
  onUiPrefsChange,
  assistantStatus = 'pending',
  assistantLabel = null,
  onOpenPairing,
  onStartAssistant,
  uiPrefs = {},
}) {
  const [draft, setDraft] = useState('');
  const [remoteWorks, setRemoteWorks] = useState([]);
  const runtime = useOptionalAssistantRuntime();
  const drafts = uiPrefs.drafts || [];

  useEffect(() => {
    let cancelled = false;
    const client = runtime?.client;
    if (!client?.listWorks || !runtime?.sessionPresent) {
      setRemoteWorks([]);
      return undefined;
    }
    client
      .listWorks()
      .then((out) => {
        if (cancelled) return;
        const items = out?.json?.result?.items || [];
        setRemoteWorks(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (!cancelled) setRemoteWorks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [runtime?.client, runtime?.sessionPresent, runtime?.hostStatus]);

  const recent = useMemo(() => {
    const fromWorks = (remoteWorks || []).map((w) => ({
      id: w.primaryConversationId || w.id,
      workId: w.id,
      title: w.title || 'Sans titre',
      updatedAt: typeof w.updatedAt === 'number' ? w.updatedAt * 1000 : w.updatedAt,
      messages: [{ role: 'assistant' }],
      persistent: true,
      pinned: Boolean(w.pinned),
    }));
    const local = (drafts || []).map((d) => ({ ...d, persistent: Boolean(d.remoteConversationId) }));
    const merged = [...fromWorks, ...local];
    const seen = new Set();
    return merged
      .filter((d) => {
        const key = d.workId || d.id;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 5);
  }, [drafts, remoteWorks]);

  const start = () => {
    const text = draft.trim();
    onOpenWorkspace?.(text || '');
    setDraft('');
  };

  const openFamily = (fam) => {
    if (fam.destination === 'dashboard') onOpenDashboard?.();
    else if (fam.destination === 'memory') onOpenMemory?.();
    else onOpenWorkspace?.(fam.seed || '');
  };

  const sceneH = Math.round(280 + (uiPrefs.labSize ?? 0.85) * 80);

  return (
    <div className="mi-accueil">
      <div className="mi-accueil-grid">
        {/* Colonne gauche */}
        <div className="mi-accueil-col mi-accueil-col--left">
          <aside className="mi-surface--module mi-panel mi-panel--stack">
            <p className="mi-kicker">Continuer</p>
            <h2 className="mi-title mi-title--panel">Travaux récents</h2>
            {recent.length === 0 ? (
              <div className="mi-empty-state">
                <p className="mi-empty-quiet">
                  Aucun travail local pour l’instant. Vos conversations et brouillons
                  apparaîtront ici.
                </p>
              </div>
            ) : (
              <ul className="mi-work-list">
                {recent.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      className="mi-work-item"
                      onClick={() => {
                        onUiPrefsChange?.({ activeDraftId: d.id });
                        onOpenWorkspace?.('');
                      }}
                    >
                      <span className="mi-work-item__title">{d.title || 'Sans titre'}</span>
                      <span className="mi-work-item__meta mi-mono">
                        {d.persistent
                          ? 'Travail'
                          : d.messages?.length
                            ? 'Conversation'
                            : 'Brouillon'}
                        {d.updatedAt ? ` · ${formatRelative(d.updatedAt)}` : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="mi-btn mi-btn--ghost mi-btn--block"
              onClick={() => onOpenWorkspace?.('')}
            >
              Nouvelle conversation
            </button>
          </aside>

          <aside className="mi-surface--module mi-panel">
            <p className="mi-kicker">Explorer</p>
            <h2 className="mi-title mi-title--panel">Points de départ</h2>
            <ul className="mi-starter-list">
              {MI_STARTERS.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className="mi-starter"
                    onClick={() => onOpenWorkspace?.(s.seed)}
                  >
                    <span className="mi-starter__label">{s.label}</span>
                    <span className="mi-starter__blurb">{s.blurb}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        </div>

        {/* Centre — rencontre */}
        <section className="mi-accueil-hero mi-surface--viz">
          <div className="mi-accueil-scene">
            {uiPrefs.trinityHidden ? (
              <div
                className="mi-trinity-hidden"
                style={{ height: sceneH }}
                role="img"
                aria-label="Représentation Trinity masquée"
              >
                <p className="mi-meta">Présence visuelle masquée — réglable dans le Laboratoire.</p>
              </div>
            ) : (
              <TrinityVisual
                representation={uiPrefs.labRepresentation || 'flux'}
                uiPrefs={uiPrefs}
                width="100%"
                height={sceneH}
                interactive={false}
                aria-label="Flux Trinity"
                className="mi-accueil-trinity"
              />
            )}
          </div>

          <div className="mi-accueil-identity">
            <p className="mi-identity-kicker">Momentum Intelligence</p>
            <h1 className="mi-brand-mark">Trinity</h1>
            <p className="mi-brand-question">Que souhaitez-vous comprendre aujourd’hui ?</p>
            <div className="mi-link-row mi-accueil-status">
              <MiStatusPill
                status={
                  assistantStatus === 'ready' || assistantStatus === 'ok'
                    ? 'ok'
                    : assistantStatus === 'error'
                      ? 'error'
                      : 'pending'
                }
                label={
                  assistantLabel ||
                  (assistantStatus === 'ready' || assistantStatus === 'ok'
                    ? 'Trinity disponible'
                    : assistantStatus === 'waiting'
                      ? 'Appairage requis'
                      : assistantStatus === 'offline'
                        ? 'Trinity arrêtée'
                        : 'En attente de connexion')
                }
              />
              {assistantStatus === 'offline' || assistantStatus === 'pending' ? (
                <button type="button" className="mi-btn mi-btn--ghost" onClick={() => onStartAssistant?.()}>
                  Démarrer
                </button>
              ) : null}
              {assistantStatus === 'waiting' || assistantStatus === 'offline' ? (
                <button type="button" className="mi-btn mi-btn--ghost" onClick={() => onOpenPairing?.()}>
                  Appairer
                </button>
              ) : null}
            </div>
          </div>

          <div className="mi-compose mi-compose--hero mi-compose--instrument">
            <div className="mi-compose__field">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    start();
                  }
                }}
                rows={2}
                placeholder="Écrivez votre question… (ouvre l’Espace de travail)"
                aria-label="Démarrer une conversation"
              />
              <div className="mi-compose__actions">
                <button
                  type="button"
                  className="mi-btn mi-btn--ghost mi-compose__mic"
                  disabled
                  title="Microphone — non raccordé"
                  aria-label="Microphone indisponible"
                >
                  Mic
                </button>
                <button type="button" className="mi-btn mi-btn--primary" onClick={start}>
                  Envoyer
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Colonne droite */}
        <div className="mi-accueil-col mi-accueil-col--right">
          <aside className="mi-surface--module mi-panel mi-panel--observe">
            <p className="mi-kicker">Observer</p>
            <h2 className="mi-title mi-title--panel">Centre d’observation</h2>
            <div className="mi-observe-art" aria-hidden>
              <svg viewBox="0 0 160 72" width="100%" height="72">
                <circle cx="80" cy="36" r="28" fill="none" stroke="rgba(150,120,255,0.22)" strokeWidth="1" />
                <circle cx="80" cy="36" r="18" fill="none" stroke="rgba(196,201,208,0.28)" strokeWidth="0.9" />
                <circle cx="80" cy="36" r="9" fill="none" stroke="rgba(255,171,97,0.4)" strokeWidth="1" />
                <circle cx="80" cy="36" r="2.2" fill="rgba(244,240,250,0.55)" />
                <path
                  d="M80 8 V14 M80 58 V64 M52 36 H58 M102 36 H108"
                  stroke="rgba(196,201,208,0.35)"
                  strokeWidth="0.85"
                />
                <path
                  d="M62 22 L70 30 M98 22 L90 30 M62 50 L70 42 M98 50 L90 42"
                  stroke="rgba(150,120,255,0.3)"
                  strokeWidth="0.75"
                />
              </svg>
            </div>
            <div className="mi-empty-state">
              <p className="mi-empty-quiet">
                Aucune observation pour le moment. Les signaux futurs apparaîtront ici
                pour consultation — Trinity ne démarre pas de conversation seule.
              </p>
            </div>
          </aside>

          <aside className="mi-surface--control mi-panel">
            <p className="mi-kicker">Environnement</p>
            <h2 className="mi-title mi-title--panel">Intelligent</h2>
            <ul className="mi-env-list">
              <li>
                <span className="mi-env-label">Assistant</span>
                <span className="mi-env-value">
                  {assistantLabel ||
                    (assistantStatus === 'ready' || assistantStatus === 'ok'
                      ? 'Joignable'
                      : assistantStatus === 'offline'
                        ? 'Arrêtée'
                        : 'En attente')}
                </span>
              </li>
              <li>
                <span className="mi-env-label">Représentation</span>
                <span className="mi-env-value mi-mono">
                  {(uiPrefs.labRepresentation || 'flux').toUpperCase()}
                </span>
              </li>
            </ul>
            <div className="mi-link-row" style={{ marginTop: '0.85rem', flexWrap: 'wrap' }}>
              <button type="button" className="mi-btn" onClick={() => onOpenDashboard?.()}>
                Tableau de bord
              </button>
              <button type="button" className="mi-btn mi-btn--ghost" onClick={() => onOpenLab?.()}>
                Laboratoire
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Capacités */}
      <section className="mi-accueil-caps" aria-label="Capacités">
        {MI_CAPABILITY_FAMILIES.map((fam) => (
          <button
            key={fam.id}
            type="button"
            className="mi-cap-card mi-surface--module"
            onClick={() => openFamily(fam)}
          >
            <span className="mi-cap-card__glyph">
              <CapabilityGlyph id={fam.id} />
            </span>
            <span className="mi-cap-card__body">
              <span className="mi-cap-card__title">{fam.label}</span>
              <span className="mi-cap-card__blurb">{fam.blurb}</span>
            </span>
          </button>
        ))}
      </section>
    </div>
  );
}
