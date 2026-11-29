import React from 'react';
import TrinitySpectre from '../components/TrinitySpectre';
import MiUnavailable from '../components/MiUnavailable';

const SECTIONS = [
  { id: 'appearance', label: 'Apparence' },
  { id: 'voice', label: 'Voix' },
  { id: 'personality', label: 'Personnalité' },
  { id: 'preview', label: 'Prévisualisation' },
];

const REPS = [
  { id: 'spectre', label: 'Spectre', hint: 'Volume irrégulier de points' },
  { id: 'flux', label: 'Flux', hint: 'Structure étirée, filaments' },
  { id: 'constellation', label: 'Constellation', hint: 'Nœuds ouverts' },
];

export default function LabSpace({ uiPrefs, onUiPrefsChange }) {
  const section = uiPrefs.labSection || 'appearance';

  const set = (patch) => onUiPrefsChange?.(patch);

  return (
    <div>
      <header className="mi-space-head">
        <p className="mi-kicker">Identité Trinity</p>
        <h1 className="mi-title" style={{ fontSize: '1.35rem' }}>
          Laboratoire
        </h1>
        <p className="mi-lead">
          Apparence abstraite, voix et personnalité — indépendantes. Pas de respiration
          permanente.
        </p>
      </header>

      <nav className="mi-lab-subnav" aria-label="Laboratoire">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`mi-btn ${section === s.id ? '' : 'mi-btn--ghost'}`}
            onClick={() => set({ labSection: s.id })}
            aria-current={section === s.id ? 'page' : undefined}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {(section === 'appearance' || section === 'preview') && (
        <div className="mi-lab-layout">
          <div className="mi-lab-preview mi-surface--viz">
            <TrinitySpectre
              variant={uiPrefs.labRepresentation}
              density={uiPrefs.labDensity}
              connections={uiPrefs.labConnections}
              size={uiPrefs.labSize}
              brightness={uiPrefs.labBrightness}
              width={380}
              height={380}
            />
          </div>
          <div className="mi-lab-controls mi-surface--module">
            <p className="mi-kicker">Représentation</p>
            <div className="mi-link-row" style={{ marginBottom: '0.75rem' }}>
              {REPS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`mi-btn ${uiPrefs.labRepresentation === r.id ? '' : 'mi-btn--ghost'}`}
                  onClick={() => set({ labRepresentation: r.id })}
                  title={r.hint}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <label htmlFor="mi-lab-density">Densité ({Math.round(uiPrefs.labDensity * 100)}%)</label>
            <input
              id="mi-lab-density"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={uiPrefs.labDensity}
              onChange={(e) => set({ labDensity: Number(e.target.value) })}
            />

            <label htmlFor="mi-lab-conn">Connexions ({Math.round(uiPrefs.labConnections * 100)}%)</label>
            <input
              id="mi-lab-conn"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={uiPrefs.labConnections}
              onChange={(e) => set({ labConnections: Number(e.target.value) })}
            />

            <label htmlFor="mi-lab-size">Taille ({Math.round(uiPrefs.labSize * 100)}%)</label>
            <input
              id="mi-lab-size"
              type="range"
              min="0.3"
              max="1"
              step="0.05"
              value={uiPrefs.labSize}
              onChange={(e) => set({ labSize: Number(e.target.value) })}
            />

            <label htmlFor="mi-lab-bright">Intensité ({Math.round(uiPrefs.labBrightness * 100)}%)</label>
            <input
              id="mi-lab-bright"
              type="range"
              min="0.2"
              max="1"
              step="0.05"
              value={uiPrefs.labBrightness}
              onChange={(e) => set({ labBrightness: Number(e.target.value) })}
            />

            <div className="mi-link-row" style={{ marginTop: '1rem' }}>
              <label className="mi-meta" style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={uiPrefs.trinityVisibleInWorkspace}
                  onChange={(e) => set({ trinityVisibleInWorkspace: e.target.checked })}
                />
                Afficher dans l’Espace de travail
              </label>
              <button
                type="button"
                className="mi-btn mi-btn--ghost"
                onClick={() =>
                  set({
                    labRepresentation: 'spectre',
                    labDensity: 0.55,
                    labConnections: 0.4,
                    labSize: 0.7,
                    labBrightness: 0.6,
                  })
                }
              >
                Réinitialiser
              </button>
            </div>
            <p className="mi-empty-quiet" style={{ marginTop: '0.75rem' }}>
              Prévisualisation locale immédiate. Ne modifie pas le fond Momentum.
            </p>
          </div>
        </div>
      )}

      {section === 'voice' && (
        <div>
          <MiUnavailable title="Laboratoire vocal" phase="MA6">
            <p>
              Interface préparée : moteur, voix, texte de test, vitesse, volume, tonalité,
              comparaison A/B. La voix Trinity (référence Laylow) n’est pas remplacée par une voix
              générique. Aucun clonage ni entraînement dans cette phase.
            </p>
          </MiUnavailable>
          <div className="mi-lab-controls" style={{ marginTop: '1rem', maxWidth: 420 }}>
            <label>Texte de test (préparé)</label>
            <input type="text" className="mi-select" style={{ width: '100%' }} disabled defaultValue="Trinity, initialisation du programme." />
            <div className="mi-link-row" style={{ marginTop: '0.75rem' }}>
              <button type="button" className="mi-btn" disabled>
                Lire l’aperçu
              </button>
            </div>
          </div>
        </div>
      )}

      {section === 'personality' && (
        <div>
          <MiUnavailable title="Profil Trinity" phase="MA2–MA3">
            <p>
              Dimensions envisagées : concision, formalité, franchise, chaleur, humour, niveau de
              langage, intensité des explications. Aucun réglage ne modifie faits, chiffres ni
              permissions tant qu’il n’est pas raccordé.
            </p>
          </MiUnavailable>
          <div className="mi-lab-controls" style={{ marginTop: '1rem', maxWidth: 420, opacity: 0.55 }}>
            {['Concision', 'Formalité', 'Franchise', 'Chaleur'].map((label) => (
              <div key={label}>
                <label>{label}</label>
                <input type="range" min="0" max="1" step="0.1" disabled defaultValue="0.5" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
