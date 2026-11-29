import React, { useMemo, useState } from 'react';
import MiUnavailable from '../components/MiUnavailable';

const FILTERS = [
  { id: 'all', label: 'Tout' },
  { id: 'signal', label: 'Signaux' },
  { id: 'proposal', label: 'Propositions' },
  { id: 'info', label: 'Info' },
];

/**
 * Activité — observations & notifications.
 * Trinity ne démarre pas de conversation seule ; dépôt d'observations seulement (futur MA9).
 */
export default function ActivitySpace() {
  const [filter, setFilter] = useState('all');
  const items = useMemo(() => [], []);

  const visible = filter === 'all' ? items : items.filter((i) => i.level === filter);

  return (
    <div>
      <p className="mi-kicker">Centre d’activité</p>
      <h2 className="mi-title">Observations</h2>
      <p className="mi-lead" style={{ marginBottom: '1.25rem' }}>
        Ce que Trinity a remarqué ou exécuté. Aucune conversation spontanée — vous choisissez
        d’approfondir.
      </p>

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
      </div>

      {visible.length === 0 ? (
        <MiUnavailable title="Fil d’activité vide" phase="MA9">
          <p>
            Aucune observation réelle. Les futurs signaux (ruptures d’habitude, propositions en
            attente) apparaîtront ici avec filtres, lecture et ouverture contextualisée vers
            l’Espace de travail.
          </p>
        </MiUnavailable>
      ) : (
        <div className="mi-timeline">
          {visible.map((item) => (
            <div key={item.id} className="mi-timeline-item">
              <time className="mi-mono">{new Date(item.createdAt).toLocaleString('fr-FR')}</time>
              <div>
                <strong style={{ color: 'var(--mi-mineral)' }}>{item.title}</strong>
                <p className="mi-empty-quiet">{item.summary}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
