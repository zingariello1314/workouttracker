import React, { useMemo } from 'react';
import { HistoricalStepsView } from '../../../components/ui/MomentumWelcomeGateSteps.jsx';
import { mapLayersToHistoricalSteps } from './loadingBootHost.js';
import { computeHonestLoadingProgress, resolveLoadingAppearance } from './loadingModels.js';

/**
 * Aperçu Loading — ne redémarre pas l’app (LOAD-05 / LOAD-06).
 */
export default function LoadingPreview({
  appearance: appearanceIn,
  layers = {
    immediate: 'ready',
    interactive: 'pending',
    media: 'pending',
    sport: 'pending'
  },
  /** R024 : false en boot réel (pas un aperçu). */
  footnote = true
}) {
  const appearance = useMemo(() => resolveLoadingAppearance(appearanceIn || {}), [appearanceIn]);
  const progress = useMemo(() => computeHonestLoadingProgress({ layers }), [layers]);
  const historical = appearance.modelId === 'L07' || appearance.indicator === 'legacy';

  if (historical) {
    const statuses = mapLayersToHistoricalSteps(layers);
    const syncMessage = layers.media === 'pending' ? 'Synchronisation des contenus…' : '';
    return (
      <div
        className="atm-loading-legacy"
        data-model="L07"
        data-indicator="legacy"
        data-testid="atm-loading-preview"
        data-boot="1"
        data-boot-immediate={layers.immediate}
        data-boot-interactive={layers.interactive}
        data-boot-media={layers.media}
        data-boot-sport={layers.sport}
      >
        <div className="atm-loading-legacy-card">
          <p className="atm-loading-legacy-kicker">Momentum</p>
          <HistoricalStepsView statusesById={statuses} syncMessage={syncMessage} />
        </div>
        {footnote ? (
          <small>L07 — étapes historiques pilotées par les signaux réels, sans pourcentage inventé.</small>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className="atm-loading-preview"
      data-model={appearance.modelId}
      data-indicator={appearance.indicator}
      data-testid="atm-loading-preview"
      data-boot="1"
      data-boot-immediate={layers.immediate}
      data-boot-interactive={layers.interactive}
      data-boot-media={layers.media}
      data-boot-sport={layers.sport}
    >
      <div className="atm-loading-preview-stage">
        {appearance.showBrand ? <div className="atm-loading-brand">Momentum</div> : null}
        {appearance.showClock ? <div className="atm-loading-clock">12:00</div> : null}
        {appearance.showDate ? <div className="atm-loading-date">Samedi 12 décembre</div> : null}

        {appearance.indicator === 'line' ? (
          <div className="atm-loading-line" aria-hidden="true">
            <span
              style={{
                width:
                  progress.kind === 'determined' && progress.ratio != null
                    ? `${Math.round(progress.ratio * 100)}%`
                    : '40%',
                animation: progress.kind === 'indeterminate' ? 'atm-load-indeterminate 1.2s ease infinite' : 'none'
              }}
            />
          </div>
        ) : null}

        {appearance.indicator === 'glow' || appearance.indicator === 'ambient' ? (
          <div className="atm-loading-glow" style={{ opacity: appearance.intensity }} />
        ) : null}

        {appearance.indicator === 'veil' ? <div className="atm-loading-veil" /> : null}

        {appearance.indicator === 'text' || appearance.indicator === 'legacy' ? (
          <p className="atm-loading-label">{progress.label}</p>
        ) : (
          <p className="atm-loading-label is-subtle">{progress.label}</p>
        )}

        {appearance.showSteps ? (
          <ul className="atm-loading-steps">
            {Object.entries(progress.layers).map(([id, st]) => (
              <li key={id} data-status={st}>
                {id} · {st}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {footnote ? (
        <small>Aperçu — progression honnête, aucun délai artificiel, aucun redémarrage.</small>
      ) : null}
    </div>
  );
}
