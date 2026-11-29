import React from 'react';
import MiStatusPill from './MiStatusPill';
import { MI_SOURCE_STATUS_META } from '../miTheme';

/**
 * Panneau d’information contextualisé pour un nœud source.
 * N’invente pas d’accès opérationnel — états honnêtes.
 */
export default function MiSourceDetail({ node, onClose }) {
  if (!node) {
    return (
      <aside className="mi-surface--module mi-source-detail">
        <p className="mi-kicker">Détail source</p>
        <h2 className="mi-title">Sélectionnez un domaine</h2>
        <p className="mi-lead">
          Explorez le réseau ou la liste pour consulter la nature des données, l’utilité
          potentielle pour Trinity et l’état réel du raccordement.
        </p>
      </aside>
    );
  }

  const meta = MI_SOURCE_STATUS_META[node.status] || MI_SOURCE_STATUS_META.unavailable;

  return (
    <aside className="mi-surface--float mi-source-detail" aria-live="polite">
      <div className="mi-link-row" style={{ justifyContent: 'space-between' }}>
        <p className="mi-kicker" style={{ margin: 0 }}>
          Source Momentum
        </p>
        {onClose && (
          <button type="button" className="mi-btn mi-btn--ghost" onClick={onClose}>
            Fermer
          </button>
        )}
      </div>
      <h2 className="mi-title" style={{ marginTop: '0.35rem' }}>
        {node.label}
      </h2>
      <div className="mi-link-row" style={{ margin: '0.45rem 0 0.85rem' }}>
        <MiStatusPill status={node.status} label={meta.label} />
        {node.phase && <span className="mi-meta mi-mono">{node.phase}</span>}
      </div>
      <p className="mi-lead">{node.description}</p>

      {Array.isArray(node.dataKinds) && node.dataKinds.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <p className="mi-kicker">Informations présentes</p>
          <ul className="mi-detail-list">
            {node.dataKinds.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
        </div>
      )}

      {node.trinityUse && (
        <div style={{ marginTop: '0.85rem' }}>
          <p className="mi-kicker">Utilité pour Trinity</p>
          <p className="mi-lead">{node.trinityUse}</p>
        </div>
      )}

      {node.authNeeded && (
        <div style={{ marginTop: '0.85rem' }}>
          <p className="mi-kicker">Autorisations</p>
          <p className="mi-lead">{node.authNeeded}</p>
        </div>
      )}

      <p className="mi-meta" style={{ marginTop: '1rem' }}>
        Cartographie des domaines et capacités — pas un graphe de connaissances opérationnel.
        Aucune relation inventée entre modules.
      </p>
    </aside>
  );
}
