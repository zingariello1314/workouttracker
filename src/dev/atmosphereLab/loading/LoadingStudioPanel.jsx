import React, { useMemo, useState } from 'react';
import { LOADING_MODELS, resolveLoadingAppearance } from './loadingModels.js';
import { saveLoadingAppearance } from './loadingAppearanceStore.js';
import LoadingPreview from './LoadingPreview.jsx';

/**
 * Loading Studio — personnalisation du chargement (A4.2).
 * Aucune dépendance aux codes de sécurité.
 */
export default function LoadingStudioPanel({ appearance: appearanceIn, onChange }) {
  const appearance = useMemo(() => resolveLoadingAppearance(appearanceIn || {}), [appearanceIn]);
  const [simLayers, setSimLayers] = useState({
    immediate: 'ready',
    interactive: 'pending',
    media: 'pending',
    sport: 'pending'
  });

  const patch = (partial) => {
    const next = resolveLoadingAppearance({ ...appearance, ...partial });
    onChange?.(next);
    saveLoadingAppearance(next);
  };

  return (
    <div className="atm-loading-studio" data-testid="atm-loading-studio">
      <header>
        <strong>Loading Studio</strong>
        <p>Apparition progressive honnête — pas de faux pourcentage.</p>
      </header>

      <LoadingPreview appearance={appearance} layers={simLayers} />

      <div className="atm-unlock-models">
        {Object.values(LOADING_MODELS).map((m) => (
          <button
            key={m.id}
            type="button"
            className="atm-unlock-model-card"
            data-on={appearance.modelId === m.id ? '1' : '0'}
            onClick={() => patch({ modelId: m.id, ...m.defaults })}
          >
            <strong>
              {m.id} · {m.label}
            </strong>
            <span>{m.description}</span>
          </button>
        ))}
      </div>

      <label className="atm-field">
        <span className="atm-field-label">Simuler couches (aperçu)</span>
        <div className="atm-unlock-tabs">
          {Object.keys(simLayers).map((id) => (
            <button
              key={id}
              type="button"
              className="atm-chip"
              data-on={simLayers[id] === 'ready' ? '1' : '0'}
              onClick={() =>
                setSimLayers((prev) => ({
                  ...prev,
                  [id]: prev[id] === 'ready' ? 'pending' : 'ready'
                }))
              }
            >
              {id}
            </button>
          ))}
        </div>
      </label>

      <label className="atm-field">
        <span className="atm-field-label">
          <input
            type="checkbox"
            checked={Boolean(appearance.showBrand)}
            onChange={(e) => patch({ showBrand: e.target.checked })}
          />{' '}
          Identité Momentum
        </span>
      </label>
      <label className="atm-field">
        <span className="atm-field-label">
          <input
            type="checkbox"
            checked={Boolean(appearance.reducedMotion)}
            onChange={(e) => patch({ reducedMotion: e.target.checked })}
          />{' '}
          Réduire les mouvements
        </span>
      </label>
    </div>
  );
}
