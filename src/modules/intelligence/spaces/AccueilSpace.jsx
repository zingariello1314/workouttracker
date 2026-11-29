import React, { useState } from 'react';
import MiStatusPill from '../components/MiStatusPill';
import MiUnavailable from '../components/MiUnavailable';

/**
 * Accueil — rencontre avec l'intelligence.
 * Composition asymétrique 3/6/3 + bandeau inférieur.
 */
export default function AccueilSpace({ onOpenWorkspace, onOpenDashboard, assistantStatus = 'pending' }) {
  const [draft, setDraft] = useState('');

  const start = () => {
    const text = draft.trim();
    onOpenWorkspace?.(text || '');
    setDraft('');
  };

  return (
    <div>
      <div className="mi-accueil-grid">
        <aside className="mi-side-block mi-module mi-module--bare">
          <p className="mi-kicker">Reprise</p>
          <h2 className="mi-title">Travaux récents</h2>
          <p className="mi-empty-quiet">
            Aucune conversation enregistrée. Les échanges apparaîtront ici dès que le moteur
            conversationnel (MA2) sera raccordé.
          </p>
          <div className="mi-side-block">
            <p className="mi-kicker">Accès rapides</p>
            <div className="mi-link-row" style={{ marginTop: '0.6rem' }}>
              <button type="button" className="mi-btn mi-btn--ghost" onClick={() => onOpenWorkspace?.('')}>
                Nouvelle conversation
              </button>
            </div>
          </div>
        </aside>

        <section className="mi-accueil-hero mi-module mi-module--bare">
          <div>
            <p className="mi-kicker">Momentum Intelligence</p>
            <h1 className="mi-brand-mark">Trinity</h1>
            <p className="mi-brand-sub">
              Couche intelligente de Momentum — conversation, analyse et mémoire, construite
              pour comprendre votre environnement sans le remplacer.
            </p>
          </div>

          <div className="mi-link-row">
            <MiStatusPill
              status={assistantStatus === 'ok' ? 'ok' : 'pending'}
              label={
                assistantStatus === 'ok'
                  ? 'Service Assistant joignable'
                  : 'Assistant préparé — conversation non branchée'
              }
            />
          </div>

          <div className="mi-compose">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') start();
              }}
              placeholder="Posez une question… (ouvre l’Espace de travail)"
              aria-label="Démarrer une conversation"
            />
            <button type="button" className="mi-btn" onClick={start}>
              Ouvrir
            </button>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              disabled
              title="Microphone — MA6"
              aria-label="Microphone indisponible"
            >
              Mic
            </button>
          </div>

          <div className="mi-link-row">
            <button type="button" className="mi-btn mi-btn--ghost" onClick={() => onOpenWorkspace?.('')}>
              Espace de travail
            </button>
          </div>
        </section>

        <aside className="mi-side-block mi-module mi-module--bare">
          <p className="mi-kicker">Observations</p>
          <h2 className="mi-title">Signaux</h2>
          <MiUnavailable
            title="Aucune observation"
            phase="MA9"
          >
            <p>
              Trinity ne déposera des observations ici que lorsque la détection proactive sera
              autorisée et raccordée. Aucun événement fictif n’est affiché.
            </p>
          </MiUnavailable>
        </aside>
      </div>

      <div className="mi-accueil-foot">
        <div>
          <p className="mi-kicker">Centre de commandement</p>
          <p className="mi-lead" style={{ maxWidth: '28rem' }}>
            Vue d’ensemble des sources, capacités et travaux — sans dupliquer le dashboard sportif.
          </p>
        </div>
        <button type="button" className="mi-btn" onClick={() => onOpenDashboard?.()}>
          Ouvrir le Tableau de bord
        </button>
      </div>
    </div>
  );
}
