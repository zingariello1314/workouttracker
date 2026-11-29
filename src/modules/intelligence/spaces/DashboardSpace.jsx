import React from 'react';
import MiSourceMap from '../components/MiSourceMap';
import MiStatusPill from '../components/MiStatusPill';
import MiUnavailable from '../components/MiUnavailable';
import { MI_CAPABILITY_MATRIX } from '../miTheme';

export default function DashboardSpace({ drafts = [], onOpenWorkspace }) {
  return (
    <div className="mi-dash">
      <section className="mi-dash-main mi-module mi-module--bare">
        <p className="mi-kicker">Environnement intelligent</p>
        <h2 className="mi-title">Vue d’ensemble</h2>
        <p className="mi-lead" style={{ marginBottom: '1rem' }}>
          Synthèse de ce que Momentum Intelligence connaît, voit et pourra faire. Les moteurs
          analytiques conversationnels ne sont pas encore branchés — aucune fausse synthèse.
        </p>
        <MiUnavailable title="Synthèse intelligente" phase="MA5">
          <p>
            Dès que les contrats MA4/MA5 seront raccordés, ce module présentera des observations
            réellement calculées à partir de vos données Momentum.
          </p>
        </MiUnavailable>
        <div style={{ marginTop: '1.5rem' }}>
          <p className="mi-kicker">Cartographie des sources</p>
          <MiSourceMap />
        </div>
      </section>

      <aside className="mi-dash-activity mi-module mi-module--bare">
        <p className="mi-kicker">Activité</p>
        <h2 className="mi-title">Récent</h2>
        <p className="mi-empty-quiet">
          Pas d’observation ni de notification. Le centre d’activité restera vide tant que MA9
          n’est pas actif.
        </p>
      </aside>

      <aside className="mi-dash-sources mi-module mi-module--line">
        <p className="mi-kicker">Service</p>
        <h2 className="mi-title">Momentum Assistant</h2>
        <div className="mi-link-row" style={{ margin: '0.6rem 0' }}>
          <MiStatusPill status="pending" label="MA1 prêt — UI non branchée" />
        </div>
        <p className="mi-empty-quiet">
          Le service HTTP local existe (`assistant/`). Cette interface ne le démarre pas et ne
          prétend pas qu’il est connecté.
        </p>
      </aside>

      <section className="mi-dash-caps mi-module mi-module--line">
        <p className="mi-kicker">Capacités</p>
        <h2 className="mi-title">Matrice de disponibilité</h2>
        <table className="mi-table">
          <thead>
            <tr>
              <th>Capacité</th>
              <th>Phase</th>
              <th>État</th>
            </tr>
          </thead>
          <tbody>
            {MI_CAPABILITY_MATRIX.map((c) => (
              <tr key={c.id}>
                <td>{c.label}</td>
                <td className="mi-mono">{c.phase}</td>
                <td>
                  <MiStatusPill status={c.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mi-dash-recent mi-module mi-module--line">
        <p className="mi-kicker">Travaux</p>
        <h2 className="mi-title">Reprendre</h2>
        {drafts.length === 0 ? (
          <p className="mi-empty-quiet">Aucun brouillon local. Créez-en un depuis l’Accueil ou l’Espace de travail.</p>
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
  );
}
