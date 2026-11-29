import React, { useMemo, useState } from 'react';
import MiStatusPill from '../components/MiStatusPill';
import CapabilityGlyph from '../components/CapabilityGlyph';
import TrinityVisual from '../visuals/TrinityVisual';
import { MI_CAPABILITY_FAMILIES, MI_STARTERS } from '../miTheme';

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
  uiPrefs = {},
}) {
  const [draft, setDraft] = useState('');
  const drafts = uiPrefs.drafts || [];

  const recent = useMemo(() => {
    return [...drafts]
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .slice(0, 5);
  }, [drafts]);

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
                        {d.messages?.length ? 'Conversation' : 'Brouillon'}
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
                status={assistantStatus === 'ok' ? 'ok' : 'pending'}
                label={
                  assistantStatus === 'ok'
                    ? 'Service Assistant joignable'
                    : 'En attente de connexion'
                }
              />
            </div>
          </div>

          <div className="mi-compose mi-compose--hero">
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
              <button type="button" className="mi-btn mi-btn--primary" onClick={start}>
                Envoyer
              </button>
              <button
                type="button"
                className="mi-btn mi-btn--ghost"
                disabled
                title="Microphone — non raccordé"
                aria-label="Microphone indisponible"
              >
                Mic
              </button>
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
                <rect x="4" y="8" width="152" height="56" rx="2" fill="none" stroke="rgba(150,120,255,0.25)" />
                <path
                  d="M12 52 L36 28 L58 40 L82 18 L108 44 L148 22"
                  fill="none"
                  stroke="rgba(196,201,208,0.45)"
                  strokeWidth="1.1"
                />
                <circle cx="82" cy="18" r="2.5" fill="rgba(255,171,97,0.7)" />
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
                  {assistantStatus === 'ok' ? 'Joignable' : 'En attente'}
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
