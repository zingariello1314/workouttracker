import React, { useState } from 'react';
import MiSourceMap from '../components/MiSourceMap';
import MiSourceDetail from '../components/MiSourceDetail';
import MiStatusPill from '../components/MiStatusPill';
import MiMaturityBadge from '../components/MiMaturityBadge';
import MiEmptyState from '../components/MiEmptyState';
import { LOCAL_CAPABILITY_CATALOG } from '../runtime/capabilityCatalog';
import { MI_CAPABILITY_FAMILIES } from '../miTheme';

/**
 * Centre de commandement — pas une copie du Dashboard sportif.
 * Synthèses analytiques réelles = MA4/MA5/MA9.
 */
export default function DashboardSpace({
  drafts = [],
  onOpenWorkspace,
  onOpenActivity,
  assistantAvailability = null,
}) {
  const [selected, setSelected] = useState(null);

  return (
    <div>
      <header className="mi-space-head">
        <p className="mi-kicker">Commandement</p>
        <h1 className="mi-title" style={{ fontSize: '1.35rem' }}>
          Tableau de bord
        </h1>
        <p className="mi-lead">
          Environnement informationnel de Trinity — relations entre domaines, capacités
          honnêtes, travaux locaux. Aucune fausse découverte personnelle.
        </p>
      </header>

      <div className="mi-dash mi-dash--v2">
        <section className="mi-dash-map mi-surface--viz">
          <p className="mi-kicker">Cartographie</p>
          <h2 className="mi-title mi-title--panel">Réseau des domaines</h2>
          <MiSourceMap
            height={420}
            selectedId={selected?.id || null}
            onSelect={setSelected}
          />
        </section>

        <MiSourceDetail node={selected} onClose={() => setSelected(null)} />

        <aside className="mi-surface--module mi-dash-activity">
          <p className="mi-kicker">Observations</p>
          <h2 className="mi-title mi-title--panel">Centre d’activité</h2>
          <MiEmptyState title="Aucune observation" phase="MA9">
            <p>
              Les signaux proactifs apparaîtront ici. Trinity n’ouvre pas de conversation seule.
            </p>
          </MiEmptyState>
          <button
            type="button"
            className="mi-btn mi-btn--ghost mi-btn--block"
            onClick={() => onOpenActivity?.()}
          >
            Ouvrir Activité
          </button>
        </aside>

        <aside className="mi-surface--control mi-dash-service">
          <p className="mi-kicker">État</p>
          <h2 className="mi-title mi-title--panel">Trinity / Assistant</h2>
          <div className="mi-link-row" style={{ margin: '0.6rem 0' }}>
            <MiStatusPill
              status={
                assistantAvailability?.status === 'ready'
                  ? 'ok'
                  : assistantAvailability?.status === 'error'
                    ? 'error'
                    : 'pending'
              }
              label={assistantAvailability?.label || 'Service non interrogé en boucle'}
            />
          </div>
          <p className="mi-empty-quiet">
            Identité Trinity indépendante du modèle LLM. Cette page ne démarre pas Ollama.
          </p>
        </aside>

        <section className="mi-surface--module mi-dash-caps">
          <p className="mi-kicker">Capacités</p>
          <h2 className="mi-title mi-title--panel">Maturité réelle</h2>
          <div className="mi-cap-grid">
            {LOCAL_CAPABILITY_CATALOG.capabilities.map((c) => (
              <div key={c.id} className="mi-cap-card mi-cap-card--sys">
                <span className="mi-cap-card__title mi-mono">{c.id}</span>
                <MiMaturityBadge level={c.maturity} compact />
                <span className="mi-cap-card__blurb">{c.availability}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mi-surface--module mi-dash-recent">
          <p className="mi-kicker">Travaux</p>
          <h2 className="mi-title mi-title--panel">Reprendre</h2>
          {drafts.length === 0 ? (
            <MiEmptyState title="Aucun brouillon local">
              <p>Créez un travail depuis l’Accueil ou l’Espace de travail. Les conversations restent temporaires pour l’instant.</p>
            </MiEmptyState>
          ) : (
            <div className="mi-link-row" style={{ marginTop: '0.75rem', flexWrap: 'wrap' }}>
              {drafts.slice(0, 8).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className="mi-btn mi-btn--ghost"
                  onClick={() => onOpenWorkspace?.(d.id)}
                >
                  {d.title || 'Sans titre'}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="mi-surface--module" style={{ gridColumn: '1 / -1' }}>
          <p className="mi-kicker">Orientation</p>
          <h2 className="mi-title mi-title--panel">Familles de capacités</h2>
          <div className="mi-accueil-caps" style={{ marginTop: '0.5rem' }}>
            {MI_CAPABILITY_FAMILIES.map((f) => (
              <div key={f.id} className="mi-cap-card">
                <span className="mi-cap-card__title">{f.label}</span>
                <span className="mi-cap-card__blurb">{f.blurb}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
