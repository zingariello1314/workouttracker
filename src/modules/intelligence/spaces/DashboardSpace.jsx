import React, { useState } from 'react';
import MiSourceMap from '../components/MiSourceMap';
import MiSourceDetail from '../components/MiSourceDetail';
import MiStatusPill from '../components/MiStatusPill';
import { MI_CAPABILITY_MATRIX } from '../miTheme';

export default function DashboardSpace({ drafts = [], onOpenWorkspace }) {
  const [selected, setSelected] = useState(null);

  return (
    <div>
      <header className="mi-space-head">
        <p className="mi-kicker">Synthèse</p>
        <h1 className="mi-title" style={{ fontSize: '1.35rem' }}>
          Tableau de bord
        </h1>
        <p className="mi-lead">
          Explorez l’environnement informationnel accessible à Trinity. Aucune fausse synthèse
          analytique.
        </p>
      </header>

      <div className="mi-dash mi-dash--v2">
        <section className="mi-dash-map">
          <p className="mi-kicker">Cartographie</p>
          <h2 className="mi-title">Réseau des domaines</h2>
          <MiSourceMap
            height={460}
            selectedId={selected?.id || null}
            onSelect={setSelected}
          />
        </section>

        <MiSourceDetail node={selected} onClose={() => setSelected(null)} />

        <aside className="mi-surface--module mi-dash-activity">
          <p className="mi-kicker">Observations</p>
          <h2 className="mi-title">Récent</h2>
          <p className="mi-empty-quiet">
            Centre d’activité vide — les observations arriveront lorsque le moteur proactif sera
            raccordé.
          </p>
        </aside>

        <aside className="mi-surface--module mi-dash-service">
          <p className="mi-kicker">Service</p>
          <h2 className="mi-title">Momentum Assistant</h2>
          <div className="mi-link-row" style={{ margin: '0.6rem 0' }}>
            <MiStatusPill status="pending" label="Prêt côté service — UI non branchée" />
          </div>
          <p className="mi-empty-quiet">
            Le service HTTP local existe. Cette interface ne le démarre pas.
          </p>
        </aside>

        <section className="mi-surface--module mi-dash-caps">
          <p className="mi-kicker">Capacités</p>
          <h2 className="mi-title">Disponibilité</h2>
          <div className="mi-cap-grid">
            {MI_CAPABILITY_MATRIX.map((c) => (
              <div key={c.id} className="mi-cap-card">
                <span className="mi-cap-card__label">{c.label}</span>
                <MiStatusPill status={c.status} />
              </div>
            ))}
          </div>
        </section>

        <section className="mi-surface--module mi-dash-recent">
          <p className="mi-kicker">Travaux</p>
          <h2 className="mi-title">Reprendre</h2>
          {drafts.length === 0 ? (
            <p className="mi-empty-quiet">
              Aucun brouillon local. Créez-en un depuis l’Accueil ou l’Espace de travail.
            </p>
          ) : (
            <div className="mi-link-row" style={{ marginTop: '0.75rem' }}>
              {drafts.slice(0, 6).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className="mi-btn mi-btn--ghost"
                  onClick={() => onOpenWorkspace?.(d.id)}
                >
                  {d.title}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
