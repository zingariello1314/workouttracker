import React from 'react';
import MiUnavailable from '../components/MiUnavailable';

const VIEWS = [
  { id: 'cards', label: 'Cartes' },
  { id: 'timeline', label: 'Chronologie' },
  { id: 'profile', label: 'Profil' },
  { id: 'map', label: 'Cartographie' },
];

/**
 * Mémoire — connaissances personnelles.
 * Aucun souvenir fictif. Vues préparées pour MA8.
 */
export default function MemorySpace({ uiPrefs, onUiPrefsChange }) {
  const view = uiPrefs.memoryView || 'cards';

  return (
    <div>
      <p className="mi-kicker">Mémoire</p>
      <h2 className="mi-title">Ce que Trinity connaît</h2>
      <p className="mi-lead" style={{ marginBottom: '1rem' }}>
        Préférences, objectifs, habitudes et découvertes — distincts des hypothèses. Contrôle
        utilisateur : consulter, corriger, confirmer, supprimer (lorsque le moteur existera).
      </p>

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
      </div>

      {view === 'cards' && (
        <div className="mi-memory-grid">
          {['Préférences', 'Objectifs', 'Habitudes', 'Contraintes', 'Contexte', 'Découvertes'].map(
            (cat) => (
              <div key={cat} className="mi-memory-card mi-module mi-module--bare">
                <p className="mi-kicker">{cat}</p>
                <h3>Aucun élément</h3>
                <p className="mi-empty-quiet">En attente du moteur mémoire (MA8).</p>
              </div>
            )
          )}
        </div>
      )}

      {view === 'timeline' && (
        <MiUnavailable title="Chronologie des connaissances" phase="MA8">
          <p>Apparition, modification et obsolescence des souvenirs dans le temps.</p>
        </MiUnavailable>
      )}

      {view === 'profile' && (
        <MiUnavailable title="Synthèse de profil" phase="MA8">
          <p>
            Présentation factuelle structurée — pas de portrait psychologique inventé.
          </p>
        </MiUnavailable>
      )}

      {view === 'map' && (
        <MiUnavailable title="Réseau de connaissances" phase="MA8">
          <p>
            Vue secondaire : nœuds et relations réelles uniquement. Aucune arête artificielle
            pour remplir le graphique.
          </p>
        </MiUnavailable>
      )}
    </div>
  );
}
