import React, { useEffect, useState } from 'react';
import MiStatusPill from '../components/MiStatusPill';
import MiUnavailable from '../components/MiUnavailable';
import MiMaturityBadge from '../components/MiMaturityBadge';
import MiEmptyState from '../components/MiEmptyState';
import {
  readTrinityPreferences,
  writeTrinityPreferences,
  resetTrinityIntroDiscovery,
  TRINITY_PREFS_EVENT,
} from '../preferences/trinityPreferences';
import { LOCAL_CAPABILITY_CATALOG } from '../runtime/capabilityCatalog';
import { MI_SOURCE_NODES } from '../miTheme';
import {
  readLifecyclePreferences,
  writeLifecyclePreferences,
} from '../runtime/lifecyclePreferences';

const SECTIONS = [
  { id: 'overview', label: 'Général' },
  { id: 'lifecycle', label: 'Cycle de vie' },
  { id: 'models', label: 'Modèles' },
  { id: 'capabilities', label: 'Capacités' },
  { id: 'connections', label: 'Connexions' },
  { id: 'permissions', label: 'Permissions' },
  { id: 'resources', label: 'Ressources' },
  { id: 'audio', label: 'Audio' },
  { id: 'logs', label: 'Journaux' },
  { id: 'diagnostics', label: 'Diagnostics' },
  { id: 'exports', label: 'Exports' },
  { id: 'privacy', label: 'Confidentialité' },
];

const TECH_METRICS = [
  { id: 'service', label: 'Service Assistant', value: null, hint: 'Non interrogé en continu' },
  { id: 'model', label: 'Modèle', value: null, hint: 'Installé ≠ chargé' },
  { id: 'vram', label: 'VRAM', value: null, hint: 'Non mesuré ici' },
  { id: 'cpu', label: 'CPU', value: null, hint: 'Non mesuré ici' },
  { id: 'gpu', label: 'GPU', value: null, hint: 'Partagé fonds + Ollama' },
  { id: 'latency', label: 'Latence', value: null, hint: 'Non mesuré' },
];

function PrepControl({ label, hint, children }) {
  return (
    <div className="mi-sys-prep">
      <div className="mi-sys-prep__head">
        <span>{label}</span>
        <MiMaturityBadge level={1} compact />
      </div>
      {hint ? <p className="mi-meta">{hint}</p> : null}
      <div className="mi-sys-prep__body">{children}</div>
    </div>
  );
}

export default function SystemSpace({
  userId,
  uiPrefs,
  onUiPrefsChange,
  onReplayIntro,
  onOpenSyncLab,
}) {
  const section = uiPrefs.systemSection || 'overview';
  const [trinityPrefs, setTrinityPrefs] = useState(() => readTrinityPreferences(userId));
  const [life, setLife] = useState(() => readLifecyclePreferences());
  const hidden = new Set(uiPrefs.hiddenTechMetrics || []);

  useEffect(() => {
    setTrinityPrefs(readTrinityPreferences(userId));
    setLife(readLifecyclePreferences());
  }, [userId]);

  useEffect(() => {
    const onUpd = (e) => {
      setTrinityPrefs(e.detail?.prefs || readTrinityPreferences(userId));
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

  const patchLife = (patch) => {
    setLife(writeLifecyclePreferences(patch));
  };

  return (
    <div>
      <header className="mi-space-head">
        <p className="mi-kicker">Administration</p>
        <h1 className="mi-title" style={{ fontSize: '1.35rem' }}>
          Système
        </h1>
        <p className="mi-lead">
          Centre de contrôle subdivisé — métriques absentes = non inventées. Contrôles non
          raccordés restent honnêtement indisponibles.
        </p>
      </header>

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
          <p className="mi-kicker" style={{ marginTop: '1.25rem' }}>
            Affichage des cases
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
          <div style={{ marginTop: '1.25rem' }}>
            <MiStatusPill status="pending" label="Service — non interrogé en boucle depuis l’UI" />
          </div>
        </div>
      )}

      {section === 'lifecycle' && (
        <div className="mi-sys-stack">
          <p className="mi-lead">
            Préférences locales de cycle de vie. Les actions start/stop depuis l’UI restent
            non opérationnelles tant que MA3-C ne les raccorde pas.
          </p>
          <PrepControl label="Activation générale" hint="Préférence locale enregistrée">
            <label className="mi-meta" style={{ display: 'flex', gap: '0.4rem' }}>
              <input
                type="checkbox"
                checked={!!life.enabled}
                onChange={(e) => patchLife({ enabled: e.target.checked })}
              />
              Assistant activé (préférence)
            </label>
          </PrepControl>
          <PrepControl label="Démarrage" hint="UI préparée — pas d’exécution automatique">
            <select
              className="mi-select"
              value={life.startMode || 'manual'}
              onChange={(e) => patchLife({ startMode: e.target.value })}
              disabled
              title="Raccordement MA3-C"
            >
              <option value="manual">Manuel</option>
              <option value="on_open">À l’ouverture de Momentum</option>
              <option value="with_windows">Avec Windows</option>
            </select>
            <p className="mi-meta">Contrôle désactivé volontairement (non raccordé).</p>
          </PrepControl>
          <PrepControl label="Résidence / préchargement" hint="Non opérationnel">
            <button type="button" className="mi-btn" disabled>
              Démarrer le service
            </button>
            <button type="button" className="mi-btn mi-btn--ghost" disabled>
              Arrêter le service
            </button>
          </PrepControl>
        </div>
      )}

      {section === 'models' && (
        <div className="mi-sys-stack">
          <div className="mi-surface--module mi-panel">
            <p className="mi-kicker">Distinction</p>
            <ul className="mi-env-list">
              <li>
                <span className="mi-env-label">Installé</span>
                <span className="mi-env-value">— (non interrogé)</span>
              </li>
              <li>
                <span className="mi-env-label">Sélectionné</span>
                <span className="mi-env-value">—</span>
              </li>
              <li>
                <span className="mi-env-label">Chargé</span>
                <span className="mi-env-value">—</span>
              </li>
              <li>
                <span className="mi-env-label">Disponible</span>
                <span className="mi-env-value">dépend du service</span>
              </li>
            </ul>
            <p className="mi-empty-quiet" style={{ marginTop: '0.75rem' }}>
              Aucun téléchargement de modèle depuis cette interface.
            </p>
          </div>
        </div>
      )}

      {section === 'capabilities' && (
        <div className="mi-cap-grid mi-cap-grid--sys">
          {LOCAL_CAPABILITY_CATALOG.capabilities.map((c) => (
            <div key={c.id} className="mi-surface--module mi-panel">
              <div className="mi-link-row" style={{ justifyContent: 'space-between' }}>
                <strong className="mi-mono">{c.id}</strong>
                <MiMaturityBadge level={c.maturity} compact />
              </div>
              <p className="mi-meta">Dispo · {c.availability}</p>
              <p className="mi-meta">Suite · {c.phase}</p>
              {c.note ? <p className="mi-empty-quiet">{c.note}</p> : null}
            </div>
          ))}
        </div>
      )}

      {section === 'connections' && (
        <div className="mi-sys-stack">
          <MiEmptyState title="Connexions" phase="MA3-A / MA3-C">
            <p>
              Appairage navigateur préparé côté moteur. Cette vue n’affiche pas de jeton et ne
              lance pas de pairing automatique.
            </p>
          </MiEmptyState>
          <button type="button" className="mi-btn" disabled>
            Lancer un appairage
          </button>
        </div>
      )}

      {section === 'permissions' && (
        <div>
          <p className="mi-lead">Domaines Momentum — accès Trinity futur (MA4).</p>
          <div className="mi-cap-grid mi-cap-grid--sys">
            {MI_SOURCE_NODES.map((n) => (
              <div key={n.id} className="mi-surface--module mi-panel">
                <strong>{n.label}</strong>
                <p className="mi-meta">{n.status}</p>
                <p className="mi-empty-quiet">{n.phase}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'resources' && (
        <MiEmptyState title="Ressources matérielles" phase="MA3-C">
          <p>
            CPU, RAM, GPU, VRAM, latence et température ne sont pas inventés. Aucune collecte
            permanente depuis cette page.
          </p>
        </MiEmptyState>
      )}

      {section === 'audio' && (
        <MiUnavailable title="Audio système" phase="MA6">
          <p>Microphone, synthèse et moteurs vocaux — interface réservée. Aucun micro ouvert.</p>
        </MiUnavailable>
      )}

      {section === 'logs' && (
        <MiEmptyState title="Journaux" phase="MA3-C">
          <p>Les journaux techniques seront consultables ici sans secrets ni données personnelles.</p>
        </MiEmptyState>
      )}

      {section === 'diagnostics' && (
        <div className="mi-sys-stack">
          <div className="mi-surface--module mi-panel">
            <p className="mi-kicker">Didacticiel TRINITY</p>
            <div className="mi-link-row">
              <button type="button" className="mi-btn" onClick={() => onReplayIntro?.()}>
                Rejouer l’introduction
              </button>
              <button
                type="button"
                className="mi-btn mi-btn--ghost"
                onClick={() => setTrinityPrefs(resetTrinityIntroDiscovery(userId))}
              >
                Réinitialiser découverte
              </button>
              <button type="button" className="mi-btn mi-btn--ghost" onClick={() => onOpenSyncLab?.()}>
                SyncLab
              </button>
            </div>
            <p className="mi-meta" style={{ marginTop: '0.65rem' }}>
              Intro vue · {trinityPrefs.hasSeenIntro ? 'oui' : 'non'} · fréquence ·{' '}
              {trinityPrefs.frequency}
            </p>
          </div>
          <label className="mi-meta" style={{ display: 'flex', gap: '0.4rem' }}>
            <input
              type="checkbox"
              checked={trinityPrefs.enabled}
              onChange={(e) =>
                setTrinityPrefs(writeTrinityPreferences({ enabled: e.target.checked }, userId))
              }
            />
            Didacticiel activé
          </label>
        </div>
      )}

      {section === 'exports' && (
        <MiEmptyState title="Exports" phase="MA3-C">
          <p>
            Exports diagnostic sans secrets. Bouton désactivé tant que le pipeline d’export n’est
            pas raccordé.
          </p>
          <button type="button" className="mi-btn" disabled style={{ marginTop: '0.75rem' }}>
            Exporter un diagnostic
          </button>
        </MiEmptyState>
      )}

      {section === 'privacy' && (
        <div className="mi-surface--module mi-panel">
          <p className="mi-kicker">Confidentialité</p>
          <ul className="mi-empty-quiet" style={{ paddingLeft: '1.1rem' }}>
            <li>Préférences MI locales (localStorage scopé utilisateur).</li>
            <li>Pas de sync cloud des préférences artistiques sans décision explicite.</li>
            <li>Pas d’accès aux données sportives depuis MA3-B.</li>
            <li>Didacticiel indépendant du moteur.</li>
          </ul>
        </div>
      )}
    </div>
  );
}
