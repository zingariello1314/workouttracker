import React, { useMemo, useState } from 'react';
import MiUnavailable from '../components/MiUnavailable';
import { DEMO_ACTIVITY, MI_DEMO_DISCLAIMER } from '../demo/miDemoFixtures';

const FILTERS = [
  { id: 'all', label: 'Tout' },
  { id: 'signal', label: 'Observations' },
  { id: 'proposal', label: 'Découvertes' },
  { id: 'info', label: 'Événements' },
  { id: 'unread', label: 'Non lus' },
  { id: 'archived', label: 'Archivés' },
];

/**
 * Activité — observations & notifications.
 * Données réelles vides ; démo isolée optionnelle pour valider la composition.
 */
export default function ActivitySpace({ onOpenWorkspace }) {
  const [filter, setFilter] = useState('all');
  const [showDemo, setShowDemo] = useState(false);
  const [selected, setSelected] = useState(null);
  const realItems = useMemo(() => [], []);
  const items = showDemo ? DEMO_ACTIVITY : realItems;

  const visible = filter === 'all' ? items : items.filter((i) => i.level === filter);

  return (
    <div>
      <header className="mi-space-head">
        <p className="mi-kicker">Observations</p>
        <h1 className="mi-title" style={{ fontSize: '1.35rem' }}>
          Activité
        </h1>
        <p className="mi-lead">
          Ce que Trinity a remarqué. Aucune conversation spontanée — vous choisissez
          d’approfondir.
        </p>
      </header>

      <div className="mi-activity-layout">
        <div className="mi-surface--module">
          <div className="mi-link-row" style={{ marginBottom: '1rem' }}>
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`mi-btn ${filter === f.id ? '' : 'mi-btn--ghost'}`}
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
              >
                {f.label}
              </button>
            ))}
            <button
              type="button"
              className={`mi-btn ${showDemo ? '' : 'mi-btn--ghost'}`}
              onClick={() => {
                setShowDemo((v) => !v);
                setSelected(null);
              }}
            >
              {showDemo ? 'Masquer la démo' : 'Aperçu démo'}
            </button>
          </div>

          {showDemo && <p className="mi-demo-banner">{MI_DEMO_DISCLAIMER}</p>}

          {visible.length === 0 ? (
            <div className="mi-empty-state mi-empty-state--lg">
              <h2 className="mi-title">Fil d’activité vide</h2>
              <p className="mi-empty-quiet">
                Aucune observation réelle. Les futurs signaux apparaîtront ici avec filtres,
                lecture et ouverture vers l’Espace de travail.
              </p>
            </div>
          ) : (
            <div className="mi-timeline">
              {visible.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`mi-timeline-item mi-timeline-item--btn${
                    selected?.id === item.id ? ' is-active' : ''
                  }${!item.read ? ' is-unread' : ''}`}
                  onClick={() => setSelected(item)}
                >
                  <time className="mi-mono">
                    {new Date(item.createdAt).toLocaleString('fr-FR')}
                  </time>
                  <div>
                    <span className={`mi-importance mi-importance--${item.importance || 'low'}`}>
                      {item.level}
                    </span>
                    <strong style={{ color: 'var(--mi-mineral)', display: 'block' }}>
                      {item.title}
                    </strong>
                    <p className="mi-empty-quiet">{item.summary}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="mi-surface--float">
          <p className="mi-kicker">Détail</p>
          {selected ? (
            <>
              <h2 className="mi-title">{selected.title}</h2>
              <p className="mi-lead">{selected.summary}</p>
              <div className="mi-link-row" style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="mi-btn"
                  onClick={() => onOpenWorkspace?.('')}
                >
                  Ouvrir l’Espace de travail
                </button>
                <button
                  type="button"
                  className="mi-btn mi-btn--ghost"
                  onClick={() => setSelected(null)}
                >
                  Ignorer
                </button>
              </div>
            </>
          ) : (
            <MiUnavailable title="Aucune sélection">
              <p>Sélectionnez une observation pour afficher le contexte.</p>
            </MiUnavailable>
          )}
        </aside>
      </div>
    </div>
  );
}
