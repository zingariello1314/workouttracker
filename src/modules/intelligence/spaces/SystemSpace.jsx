import React, { useEffect, useState } from 'react';
import MiStatusPill from '../components/MiStatusPill';
import MiUnavailable from '../components/MiUnavailable';
import {
  readTrinityPreferences,
  writeTrinityPreferences,
  resetTrinityIntroDiscovery,
  TRINITY_PREFS_EVENT,
} from '../preferences/trinityPreferences';
import { MI_CAPABILITY_MATRIX, MI_SOURCE_NODES } from '../miTheme';

const SECTIONS = [
  { id: 'overview', label: 'Vue d’ensemble' },
  { id: 'models', label: 'Modèles' },
  { id: 'capabilities', label: 'Capacités' },
  { id: 'permissions', label: 'Autorisations' },
  { id: 'diagnostics', label: 'Diagnostics' },
  { id: 'logs', label: 'Journaux' },
  { id: 'general', label: 'Paramètres' },
];

const TECH_METRICS = [
  { id: 'service', label: 'Service Assistant', value: null, hint: 'Non interrogé depuis l’UI' },
  { id: 'model', label: 'Modèle conversationnel', value: null, hint: 'MA2' },
  { id: 'vram', label: 'VRAM', value: null, hint: 'Non mesuré' },
  { id: 'cpu', label: 'CPU', value: null, hint: 'Non mesuré' },
  { id: 'latency', label: 'Latence', value: null, hint: 'Non mesuré' },
  { id: 'mic', label: 'Microphone', value: null, hint: 'MA6' },
];

export default function SystemSpace({
  userId,
  uiPrefs,
  onUiPrefsChange,
  onReplayIntro,
  onOpenSyncLab,
}) {
  const section = uiPrefs.systemSection || 'overview';
  const [trinityPrefs, setTrinityPrefs] = useState(() => readTrinityPreferences(userId));
  const hidden = new Set(uiPrefs.hiddenTechMetrics || []);

  useEffect(() => {
    setTrinityPrefs(readTrinityPreferences(userId));
  }, [userId]);

  useEffect(() => {
    const onUpd = (e) => {
      const detail = e.detail;
      setTrinityPrefs(detail?.prefs || readTrinityPreferences(userId));
    };
    window.addEventListener(TRINITY_PREFS_EVENT, onUpd);
    return () => window.removeEventListener(TRINITY_PREFS_EVENT, onUpd);
  }, [userId]);

  const toggleMetric = (id) => {
    const next = new Set(hidden);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onUiPrefsChange?.({ hiddenTechMetrics: [...next] });
  };

  return (
    <div>
      <p className="mi-kicker">Système</p>
      <h2 className="mi-title">Centre de contrôle</h2>
      <p className="mi-lead" style={{ marginBottom: '1rem' }}>
        Administration technique de Momentum Intelligence — sans terminal caricatural, sans
        métriques inventées.
      </p>

      <nav className="mi-lab-subnav" aria-label="Système">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`mi-btn ${section === s.id ? '' : 'mi-btn--ghost'}`}
            onClick={() => onUiPrefsChange?.({ systemSection: s.id })}
            aria-current={section === s.id ? 'page' : undefined}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {section === 'overview' && (
        <div>
          <div className="mi-sys-grid">
            {TECH_METRICS.filter((m) => !hidden.has(m.id)).map((m) => (
              <div key={m.id} className="mi-metric">
                <div className="mi-metric-label">{m.label}</div>
                <div className={`mi-metric-value ${m.value == null ? 'is-na' : 'mi-mono'}`}>
                  {m.value == null ? '—' : m.value}
                </div>
                <div className="mi-meta">{m.hint}</div>
              </div>
            ))}
          </div>
          <p className="mi-kicker" style={{ marginTop: '1.5rem' }}>
            Affichage
          </p>
          <div className="mi-link-row">
            {TECH_METRICS.map((m) => (
              <label key={m.id} className="mi-meta" style={{ display: 'flex', gap: '0.35rem' }}>
                <input
                  type="checkbox"
                  checked={!hidden.has(m.id)}
                  onChange={() => toggleMetric(m.id)}
                />
                {m.label}
              </label>
            ))}
          </div>
          <p className="mi-empty-quiet" style={{ marginTop: '0.75rem' }}>
            Une mesure indisponible n’est jamais affichée comme zéro.
          </p>
        </div>
      )}

      {section === 'models' && (
        <MiUnavailable title="Gestion des modèles" phase="MA2">
          <p>
            Locaux / cloud, état, capacités, sélection rapide aussi depuis l’Espace de travail.
            Aucune installation automatique depuis cette UI.
          </p>
        </MiUnavailable>
      )}

      {section === 'capabilities' && (
        <div>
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
          <p className="mi-kicker" style={{ marginTop: '1.25rem' }}>
            Domaines
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--mi-silver)' }}>
            {MI_SOURCE_NODES.map((n) => (
              <li key={n.id} style={{ marginBottom: '0.35rem' }}>
                {n.label} — <MiStatusPill status={n.status} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {section === 'permissions' && (
        <MiUnavailable title="Autorisations" phase="MA4–MA7">
          <p>
            Lecture, historique, outils analytiques, navigation, préparation / application de
            modifications, mémoire, micro, notifications, cloud. Un interrupteur purement visuel
            ne sera jamais présenté comme protection effective.
          </p>
        </MiUnavailable>
      )}

      {section === 'diagnostics' && (
        <MiUnavailable title="Diagnostics" phase="MA1+">
          <p>
            Temps de démarrage, latence, mémoire, erreurs, annulations — uniquement lorsque
            mesurés. Pas de polling coûteux hors de cet écran.
          </p>
        </MiUnavailable>
      )}

      {section === 'logs' && (
        <MiUnavailable title="Journaux & exports" phase="MA1+">
          <p>
            Journal d’opérations réelles, filtres, export JSON versionné sans secrets. Aucun
            journal inventé pour une capacité absente.
          </p>
        </MiUnavailable>
      )}

      {section === 'general' && (
        <div className="mi-module mi-module--bare">
          <p className="mi-kicker">Didacticiel TRINITY</p>
          <p className="mi-lead" style={{ marginBottom: '1rem' }}>
            Configuration existante réutilisée — pas de second store concurrent.
          </p>

          <label className="mi-meta" style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
            <input
              type="checkbox"
              checked={trinityPrefs.enabled}
              onChange={(e) =>
                setTrinityPrefs(writeTrinityPreferences({ enabled: e.target.checked }, userId))
              }
            />
            Activer le didacticiel TRINITY
          </label>

          <label className="mi-meta" htmlFor="mi-trinity-freq">
            Fréquence
          </label>
          <select
            id="mi-trinity-freq"
            className="mi-select"
            value={trinityPrefs.frequency}
            onChange={(e) =>
              setTrinityPrefs(writeTrinityPreferences({ frequency: e.target.value }, userId))
            }
          >
            <option value="first_open">Première ouverture</option>
            <option value="every_open">Chaque ouverture</option>
            <option value="on_demand">Sur demande</option>
            <option value="never">Jamais</option>
          </select>

          <label className="mi-meta" style={{ display: 'flex', gap: '0.5rem', margin: '0.75rem 0' }}>
            <input
              type="checkbox"
              checked={trinityPrefs.autoPlay}
              onChange={(e) =>
                setTrinityPrefs(writeTrinityPreferences({ autoPlay: e.target.checked }, userId))
              }
            />
            Mode automatique (Entraînement / Déconnexion)
          </label>

          <label className="mi-meta" style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
            <input
              type="checkbox"
              checked={trinityPrefs.audioEnabled}
              onChange={(e) =>
                setTrinityPrefs(writeTrinityPreferences({ audioEnabled: e.target.checked }, userId))
              }
            />
            Audios du didacticiel
          </label>

          <label className="mi-meta" htmlFor="mi-trinity-vol">
            Volume ({Math.round((trinityPrefs.volume ?? 1) * 100)}%)
          </label>
          <input
            id="mi-trinity-vol"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={trinityPrefs.volume ?? 1}
            onChange={(e) =>
              setTrinityPrefs(
                writeTrinityPreferences({ volume: Number(e.target.value) }, userId)
              )
            }
            style={{ width: 'min(280px, 100%)' }}
          />

          <label className="mi-meta" style={{ display: 'flex', gap: '0.5rem', margin: '0.75rem 0' }}>
            <input
              type="checkbox"
              checked={trinityPrefs.reduceMotion}
              onChange={(e) =>
                setTrinityPrefs(
                  writeTrinityPreferences({ reduceMotion: e.target.checked }, userId)
                )
              }
            />
            Réduire les animations du didacticiel
          </label>

          <p className="mi-kicker" style={{ marginTop: '1.25rem' }}>
            Synchronisation audiovisuelle
          </p>
          <p className="mi-empty-quiet" style={{ marginBottom: '0.5rem' }}>
            Réglage rapide — compensation globale. Pour les phrases et les mots, ouvrir
            l’éditeur avancé.
          </p>

          <label className="mi-meta" htmlFor="mi-trinity-sync">
            Compensation sync visuelle ({trinityPrefs.syncOffsetMs ?? 0} ms)
          </label>
          <p className="mi-empty-quiet">
            Positif = retarde l’affichage · Négatif = avance l’affichage · Plage −1500…+1500 ms.
            Ne remplace pas une timeline mal calibrée.
          </p>
          <input
            id="mi-trinity-sync"
            type="range"
            min="-1500"
            max="1500"
            step="25"
            value={trinityPrefs.syncOffsetMs ?? 0}
            onChange={(e) =>
              setTrinityPrefs(
                writeTrinityPreferences({ syncOffsetMs: Number(e.target.value) }, userId)
              )
            }
            style={{ width: 'min(320px, 100%)' }}
          />
          <div className="mi-link-row" style={{ marginBottom: '0.75rem' }}>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={() =>
                setTrinityPrefs(writeTrinityPreferences({ syncOffsetMs: 0 }, userId))
              }
            >
              Réinitialiser sync
            </button>
          </div>

          <p className="mi-kicker">Synchronisation avancée</p>
          <p className="mi-empty-quiet" style={{ marginBottom: '0.65rem' }}>
            Éditeur SyncLab : forme d’onde réelle, réglage mot / phrase / événements
            graphiques, export JSON et corrections locales persistantes.
          </p>
          <div className="mi-link-row" style={{ marginBottom: '1rem' }}>
            <button
              type="button"
              className="mi-btn"
              onClick={() => onOpenSyncLab?.()}
            >
              Ouvrir l’éditeur de synchronisation
            </button>
          </div>

          <p className="mi-meta" style={{ marginBottom: '0.75rem' }}>
            Statut : {trinityPrefs.hasSeenIntro ? 'déjà présenté' : 'pas encore présenté'}
            {' · '}
            Passer l’intro ne désactive pas le didacticiel.
          </p>

          <div className="mi-link-row" style={{ marginTop: '1rem' }}>
            <button type="button" className="mi-btn" onClick={() => onReplayIntro?.()}>
              Rejouer l’introduction
            </button>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={() => onReplayIntro?.('training')}
            >
              Rejouer Entraînement
            </button>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={() => onReplayIntro?.('discuss')}
            >
              Rejouer Discuter
            </button>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={() => setTrinityPrefs(resetTrinityIntroDiscovery(userId))}
            >
              Réinitialiser la découverte
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
