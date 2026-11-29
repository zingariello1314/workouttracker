import React, { useState } from 'react';
import MiStatusPill from '../components/MiStatusPill';
import TrinitySpectre from '../components/TrinitySpectre';
import { MI_CAPABILITY_MATRIX } from '../miTheme';

export default function AccueilSpace({
  onOpenWorkspace,
  onOpenDashboard,
  assistantStatus = 'pending',
}) {
  const [draft, setDraft] = useState('');

  const start = () => {
    const text = draft.trim();
    onOpenWorkspace?.(text || '');
    setDraft('');
  };

  const families = [
    { label: 'Comprendre', count: 3 },
    { label: 'Analyser', count: 2 },
    { label: 'Agir', count: 2 },
    { label: 'Mémoriser', count: 1 },
  ];

  return (
    <div>
      <header className="mi-space-head">
        <p className="mi-kicker">Rencontre</p>
        <h1 className="mi-title" style={{ fontSize: '1.35rem' }}>
          Accueil
        </h1>
      </header>

      <div className="mi-accueil-grid">
        <aside className="mi-surface--module mi-accueil-side">
          <p className="mi-kicker">Reprise</p>
          <h2 className="mi-title">Travaux récents</h2>
          <div className="mi-empty-state">
            <p className="mi-empty-quiet">
              Aucune conversation enregistrée. Les échanges apparaîtront ici dès que le moteur
              conversationnel sera raccordé.
            </p>
          </div>
          <div style={{ marginTop: '1.1rem' }}>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={() => onOpenWorkspace?.('')}
            >
              Nouvelle conversation
            </button>
          </div>
        </aside>

        <section className="mi-accueil-hero mi-surface--viz">
          <div className="mi-accueil-presence">
            <div className="mi-accueil-sig" aria-hidden>
              <TrinitySpectre
                variant="spectre"
                density={0.62}
                connections={0.45}
                size={0.78}
                brightness={0.7}
                width={220}
                height={220}
              />
            </div>
            <div className="mi-accueil-hero-copy">
              <p className="mi-kicker">Momentum Intelligence</p>
              <h1 className="mi-brand-mark">Trinity</h1>
              <p className="mi-brand-sub">
                Couche intelligente de Momentum — conversation, analyse et mémoire, construite
                pour comprendre votre environnement sans le remplacer.
              </p>
              <div className="mi-link-row">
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
          </div>

          <div className="mi-compose mi-compose--hero">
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
              title="Microphone — non raccordé"
              aria-label="Microphone indisponible"
            >
              Mic
            </button>
          </div>
        </section>

        <aside className="mi-surface--module mi-accueil-side">
          <p className="mi-kicker">Observations</p>
          <h2 className="mi-title">Signaux</h2>
          <div className="mi-empty-state">
            <p className="mi-empty-quiet">
              Aucune observation. Trinity ne démarre pas de conversation seule — les signaux
              futurs apparaîtront ici pour consultation.
            </p>
          </div>
        </aside>
      </div>

      <section className="mi-accueil-foot mi-surface--module">
        <div className="mi-accueil-foot-art" aria-hidden>
          <svg viewBox="0 0 120 36" width="120" height="36">
            <path
              d="M4 28 C20 8, 40 8, 56 22 S90 34, 116 10"
              fill="none"
              stroke="rgba(126,182,214,0.55)"
              strokeWidth="1.2"
            />
            {[16, 40, 64, 88, 108].map((x, i) => (
              <circle key={x} cx={x} cy={12 + (i % 3) * 6} r="2.2" fill="rgba(215,224,234,0.7)" />
            ))}
          </svg>
        </div>
        <div className="mi-accueil-foot-caps">
          {families.map((f) => (
            <div key={f.label} className="mi-cap-chip">
              <span>{f.label}</span>
              <strong>{f.count}</strong>
            </div>
          ))}
          <span className="mi-meta">
            {MI_CAPABILITY_MATRIX.length} capacités préparées
          </span>
        </div>
        <button type="button" className="mi-btn" onClick={() => onOpenDashboard?.()}>
          Tableau de bord
        </button>
      </section>
    </div>
  );
}
