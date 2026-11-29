import React, { useState } from 'react';
import MiUnavailable from '../components/MiUnavailable';
import { DEMO_MEMORY, MI_DEMO_DISCLAIMER } from '../demo/miDemoFixtures';

const VIEWS = [
  { id: 'cards', label: 'Cartes' },
  { id: 'timeline', label: 'Chronologie' },
  { id: 'profile', label: 'Profil' },
  { id: 'map', label: 'Cartographie' },
];

/**
 * Mémoire — connaissances personnelles.
 * Aucun souvenir fictif dans l’état réel ; démo isolée pour valider les cartes.
 */
export default function MemorySpace({ uiPrefs, onUiPrefsChange }) {
  const view = uiPrefs.memoryView || 'cards';
  const [showDemo, setShowDemo] = useState(false);
  const items = showDemo ? DEMO_MEMORY : [];

  return (
    <div>
      <header className="mi-space-head">
        <p className="mi-kicker">Connaissances</p>
        <h1 className="mi-title" style={{ fontSize: '1.35rem' }}>
          Mémoire
        </h1>
        <p className="mi-lead">
          Préférences, objectifs, habitudes et découvertes — distincts des hypothèses.
        </p>
      </header>

      <div className="mi-memory-views">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={`mi-btn ${view === v.id ? '' : 'mi-btn--ghost'}`}
            onClick={() => onUiPrefsChange?.({ memoryView: v.id })}
            aria-pressed={view === v.id}
          >
            {v.label}
          </button>
        ))}
        <button
          type="button"
          className={`mi-btn ${showDemo ? '' : 'mi-btn--ghost'}`}
          onClick={() => setShowDemo((v) => !v)}
        >
          {showDemo ? 'Masquer la démo' : 'Aperçu démo'}
        </button>
      </div>

      {showDemo && <p className="mi-demo-banner">{MI_DEMO_DISCLAIMER}</p>}

      {view === 'cards' && (
        <div className="mi-memory-grid">
          {items.length === 0
            ? ['Préférence', 'Objectif', 'Habitude', 'Contrainte', 'Contexte', 'Découverte'].map(
                (cat) => (
                  <div key={cat} className="mi-memory-card mi-surface--module">
                    <p className="mi-kicker">{cat}</p>
                    <h3>Aucun élément</h3>
                    <p className="mi-empty-quiet">En attente du moteur mémoire.</p>
                  </div>
                )
              )
            : items.map((item) => (
                <article key={item.id} className="mi-memory-card mi-surface--module">
                  <p className="mi-kicker">{item.categoryLabel}</p>
                  <h3>{item.title}</h3>
                  <p className="mi-lead">{item.content}</p>
                  <div className="mi-memory-card__meta">
                    <span className="mi-meta">Source · {item.source}</span>
                    <span className="mi-meta">
                      {new Date(item.updatedAt).toLocaleDateString('fr-FR')}
                    </span>
                    <span className={`mi-pill mi-pill--${item.status === 'confirmed' ? 'ok' : 'warn'}`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="mi-link-row" style={{ marginTop: '0.65rem' }}>
                    <button type="button" className="mi-btn mi-btn--ghost" disabled>
                      Consulter
                    </button>
                    <button type="button" className="mi-btn mi-btn--ghost" disabled>
                      Corriger
                    </button>
                  </div>
                </article>
              ))}
        </div>
      )}

      {view === 'timeline' &&
        (items.length === 0 ? (
          <MiUnavailable title="Chronologie des connaissances">
            <p>Apparition, modification et obsolescence des souvenirs dans le temps.</p>
          </MiUnavailable>
        ) : (
          <div className="mi-timeline mi-surface--module">
            {[...items]
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .map((item) => (
                <div key={item.id} className="mi-timeline-item">
                  <time className="mi-mono">
                    {new Date(item.updatedAt).toLocaleDateString('fr-FR')}
                  </time>
                  <div>
                    <strong style={{ color: 'var(--mi-mineral)' }}>{item.title}</strong>
                    <p className="mi-empty-quiet">{item.content}</p>
                  </div>
                </div>
              ))}
          </div>
        ))}

      {view === 'profile' && (
        <div className="mi-surface--read mi-memory-profile">
          <p className="mi-kicker">Profil éditorial</p>
          {items.length === 0 ? (
            <MiUnavailable title="Synthèse de profil">
              <p>Présentation factuelle structurée — pas de portrait psychologique inventé.</p>
            </MiUnavailable>
          ) : (
            items.map((item) => (
              <section key={item.id} style={{ marginBottom: '1rem' }}>
                <h3>{item.categoryLabel}</h3>
                <p className="mi-lead">
                  <strong>{item.title}</strong> — {item.content}
                </p>
              </section>
            ))
          )}
        </div>
      )}

      {view === 'map' && (
        <MiUnavailable title="Réseau de connaissances">
          <p>
            Vue secondaire distincte de la cartographie des sources Momentum. Relations réelles
            uniquement — aucune arête artificielle.
          </p>
        </MiUnavailable>
      )}
    </div>
  );
}
