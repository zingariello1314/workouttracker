import React, { useMemo } from 'react';
import TrinityVisual from '../visuals/TrinityVisual';
import MiUnavailable from '../components/MiUnavailable';
import { listFluxShapes } from '../visuals/flux/field.js';
import { listFluxPresets, resolveFluxPreset, DEFAULT_FLUX_PRESET } from '../visuals/flux/presets.js';
import { QUALITY_PRESETS } from '../visuals/quality.js';
import { getMiUiDefaults } from '../preferences/miUiPreferences';

const SECTIONS = [
  { id: 'appearance', label: 'Apparence' },
  { id: 'voice', label: 'Voix' },
  { id: 'personality', label: 'Personnalité' },
  { id: 'preview', label: 'Prévisualisation' },
];

const REPS = [
  { id: 'flux', label: 'Flux', hint: 'Filaments organiques 3D' },
  { id: 'spectre', label: 'Spectre', hint: 'Volume de particules fines' },
  { id: 'constellation', label: 'Constellation', hint: 'Nœuds et connexions' },
];

const MATERIALS = [
  { id: 'obsidian', label: 'Obsidienne' },
  { id: 'silver', label: 'Argent' },
  { id: 'iridescent', label: 'Iridescent' },
  { id: 'incandescent', label: 'Incandescent' },
  { id: 'spectral', label: 'Spectral' },
];

export default function LabSpace({ uiPrefs, onUiPrefsChange }) {
  const section = uiPrefs.labSection || 'appearance';
  const set = (patch) => onUiPrefsChange?.(patch);
  const presets = useMemo(() => listFluxPresets(), []);
  const shapes = useMemo(() => listFluxShapes(), []);
  const sizePx = Math.round(300 + (uiPrefs.labSize ?? 0.85) * 120);

  const applyPreset = (id) => {
    const p = resolveFluxPreset(id);
    set({
      fluxPreset: p.id,
      fluxShape: p.shape,
      fluxMaterial: p.material,
      fluxTwist: p.twist,
      fluxTurbulence: p.turbulence,
      fluxElongation: p.elongation,
      fluxAsymmetry: p.asymmetry,
      labDensity: p.density,
      labBrightness: p.brightness,
      fluxSeed: p.seed,
      labRepresentation: 'flux',
    });
  };

  const resetAll = () => {
    const d = getMiUiDefaults();
    set({
      labRepresentation: d.labRepresentation,
      labDensity: d.labDensity,
      labConnections: d.labConnections,
      labSize: d.labSize,
      labBrightness: d.labBrightness,
      fluxPreset: d.fluxPreset,
      fluxShape: d.fluxShape,
      fluxMaterial: d.fluxMaterial,
      fluxTwist: d.fluxTwist,
      fluxTurbulence: d.fluxTurbulence,
      fluxElongation: d.fluxElongation,
      fluxAsymmetry: d.fluxAsymmetry,
      fluxQuality: d.fluxQuality,
      fluxSeed: d.fluxSeed,
    });
  };

  return (
    <div>
      <header className="mi-space-head">
        <p className="mi-kicker">Identité Trinity</p>
        <h1 className="mi-title" style={{ fontSize: '1.35rem' }}>
          Laboratoire
        </h1>
        <p className="mi-lead">
          Géométries Flux, matières et préréglages — sans respiration permanente.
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
            <TrinityVisual
              representation={uiPrefs.labRepresentation}
              uiPrefs={uiPrefs}
              width={Math.min(420, sizePx + 40)}
              height={sizePx}
              interactive
              aria-label="Prévisualisation Trinity interactive"
            />
            <p className="mi-meta" style={{ marginTop: '0.65rem', textAlign: 'center' }}>
              Rotation souris · molette pour zoom (sur la scène uniquement)
            </p>
          </div>

          <div className="mi-lab-controls mi-surface--module">
            <p className="mi-kicker">Représentation</p>
            <div className="mi-link-row" style={{ marginBottom: '0.85rem' }}>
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

            {uiPrefs.labRepresentation === 'flux' && (
              <>
                <p className="mi-kicker">Préréglages</p>
                <div className="mi-preset-grid">
                  {presets.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`mi-preset ${uiPrefs.fluxPreset === p.id ? 'mi-preset--active' : ''}`}
                      onClick={() => applyPreset(p.id)}
                      title={p.hint}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <p className="mi-kicker" style={{ marginTop: '1rem' }}>
                  Géométrie
                </p>
                <div className="mi-link-row" style={{ marginBottom: '0.75rem' }}>
                  {shapes.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`mi-btn ${uiPrefs.fluxShape === s.id ? '' : 'mi-btn--ghost'}`}
                      onClick={() => set({ fluxShape: s.id, fluxPreset: 'custom' })}
                      title={s.hint}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <label htmlFor="mi-lab-twist">
                  Torsion ({Math.round((uiPrefs.fluxTwist ?? 1.2) * 100)}%)
                </label>
                <input
                  id="mi-lab-twist"
                  type="range"
                  min="0.4"
                  max="2"
                  step="0.05"
                  value={uiPrefs.fluxTwist ?? 1.2}
                  onChange={(e) => set({ fluxTwist: Number(e.target.value), fluxPreset: 'custom' })}
                />

                <label htmlFor="mi-lab-turb">
                  Turbulence ({Math.round((uiPrefs.fluxTurbulence ?? 0.4) * 100)}%)
                </label>
                <input
                  id="mi-lab-turb"
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={uiPrefs.fluxTurbulence ?? 0.4}
                  onChange={(e) =>
                    set({ fluxTurbulence: Number(e.target.value), fluxPreset: 'custom' })
                  }
                />

                <label htmlFor="mi-lab-elong">
                  Allongement ({Math.round((uiPrefs.fluxElongation ?? 1.1) * 100)}%)
                </label>
                <input
                  id="mi-lab-elong"
                  type="range"
                  min="0.8"
                  max="1.6"
                  step="0.05"
                  value={uiPrefs.fluxElongation ?? 1.1}
                  onChange={(e) =>
                    set({ fluxElongation: Number(e.target.value), fluxPreset: 'custom' })
                  }
                />

                <p className="mi-kicker" style={{ marginTop: '0.85rem' }}>
                  Matière
                </p>
                <div className="mi-link-row" style={{ marginBottom: '0.75rem' }}>
                  {MATERIALS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`mi-btn ${uiPrefs.fluxMaterial === m.id ? '' : 'mi-btn--ghost'}`}
                      onClick={() => set({ fluxMaterial: m.id, fluxPreset: 'custom' })}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <p className="mi-kicker">Qualité</p>
                <div className="mi-link-row" style={{ marginBottom: '0.75rem' }}>
                  {Object.values(QUALITY_PRESETS).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      className={`mi-btn ${uiPrefs.fluxQuality === q.id ? '' : 'mi-btn--ghost'}`}
                      onClick={() => set({ fluxQuality: q.id })}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            <label htmlFor="mi-lab-density">
              Densité ({Math.round((uiPrefs.labDensity ?? 0.7) * 100)}%)
            </label>
            <input
              id="mi-lab-density"
              type="range"
              min="0.2"
              max="1"
              step="0.05"
              value={uiPrefs.labDensity}
              onChange={(e) => set({ labDensity: Number(e.target.value) })}
            />

            {uiPrefs.labRepresentation === 'constellation' && (
              <>
                <label htmlFor="mi-lab-conn">
                  Connexions ({Math.round(uiPrefs.labConnections * 100)}%)
                </label>
                <input
                  id="mi-lab-conn"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={uiPrefs.labConnections}
                  onChange={(e) => set({ labConnections: Number(e.target.value) })}
                />
              </>
            )}

            <label htmlFor="mi-lab-size">
              Taille ({Math.round(uiPrefs.labSize * 100)}%)
            </label>
            <input
              id="mi-lab-size"
              type="range"
              min="0.3"
              max="1"
              step="0.05"
              value={uiPrefs.labSize}
              onChange={(e) => set({ labSize: Number(e.target.value) })}
            />

            <label htmlFor="mi-lab-bright">
              Intensité ({Math.round(uiPrefs.labBrightness * 100)}%)
            </label>
            <input
              id="mi-lab-bright"
              type="range"
              min="0.2"
              max="1"
              step="0.05"
              value={uiPrefs.labBrightness}
              onChange={(e) => set({ labBrightness: Number(e.target.value) })}
            />

            <div className="mi-link-row" style={{ marginTop: '1rem', flexWrap: 'wrap' }}>
              <label
                className="mi-meta"
                style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}
              >
                <input
                  type="checkbox"
                  checked={uiPrefs.trinityVisibleInWorkspace}
                  onChange={(e) => set({ trinityVisibleInWorkspace: e.target.checked })}
                />
                Afficher dans l’Espace de travail
              </label>
              <label
                className="mi-meta"
                style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}
              >
                <input
                  type="checkbox"
                  checked={!!uiPrefs.trinityHidden}
                  onChange={(e) => set({ trinityHidden: e.target.checked })}
                />
                Masquer Trinity (Arrêt du rendu Accueil)
              </label>
              <button type="button" className="mi-btn mi-btn--ghost" onClick={resetAll}>
                Réinitialiser
              </button>
            </div>
            <p className="mi-empty-quiet" style={{ marginTop: '0.75rem' }}>
              Prévisualisation locale. Ne modifie pas le fond Momentum. Objet immobile au repos
              (rendu à la demande hors interaction).
            </p>
          </div>
        </div>
      )}

      {section === 'voice' && (
        <div className="mi-lab-voice mi-surface--module mi-panel">
          <MiUnavailable title="Synthèse vocale" phase="MA6">
            <p>
              Aucune lecture sonore, aucun micro, aucune forme d’onde fictive présentée comme
              génération réelle.
            </p>
          </MiUnavailable>
          <p className="mi-kicker" style={{ marginTop: '1rem' }}>
            Interface préparée
          </p>
          <label>Moteur vocal</label>
          <select className="mi-select" disabled defaultValue="none">
            <option value="none">Non installé</option>
          </select>
          <label>Voix</label>
          <select className="mi-select" disabled defaultValue="trinity">
            <option value="trinity">Trinity (référence artistique — non synthétisée)</option>
          </select>
          <label>Phrase de test</label>
          <input
            type="text"
            className="mi-select"
            style={{ width: '100%' }}
            disabled
            defaultValue="Trinity, initialisation du programme."
          />
          <label>Vitesse</label>
          <input type="range" min="0.5" max="1.5" step="0.1" disabled defaultValue="1" />
          <div className="mi-link-row" style={{ marginTop: '0.75rem' }}>
            <button type="button" className="mi-btn" disabled>
              Prévisualiser A
            </button>
            <button type="button" className="mi-btn mi-btn--ghost" disabled>
              Prévisualiser B
            </button>
            <button type="button" className="mi-btn mi-btn--ghost" disabled>
              Sauvegarder
            </button>
          </div>
        </div>
      )}

      {section === 'personality' && (
        <div className="mi-lab-personality mi-surface--module mi-panel">
          <p className="mi-kicker">Profil Trinity</p>
          <p className="mi-lead">
            Configuration locale réelle. Non appliquée au moteur conversationnel tant que MA3-C
            n’est pas autorisé. Ne modifie ni faits, ni permissions.
          </p>
          {(
            [
              ['franchise', 'Franchise', 'Directivité du ton, sans altérer la vérité des données'],
              ['formalite', 'Formalité', 'Registre de langue'],
              ['chaleur', 'Chaleur', 'Proximité relationnelle'],
              ['humour', 'Humour', 'Légèreté ponctuelle'],
              ['concision', 'Concision', 'Longueur des réponses'],
              ['profondeur', 'Profondeur', 'Niveau d’explication'],
            ]
          ).map(([key, label, hint]) => (
            <div key={key} style={{ marginBottom: '0.75rem' }}>
              <label htmlFor={`mi-pers-${key}`}>
                {label} ({Math.round((uiPrefs.personality?.[key] ?? 0.5) * 100)}%)
              </label>
              <p className="mi-meta">{hint}</p>
              <input
                id={`mi-pers-${key}`}
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={uiPrefs.personality?.[key] ?? 0.5}
                onChange={(e) =>
                  set({
                    personality: {
                      ...(uiPrefs.personality || {}),
                      [key]: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
          ))}
          <p className="mi-empty-quiet">{uiPrefs.personalityAppliedNote}</p>
        </div>
      )}
    </div>
  );
}
