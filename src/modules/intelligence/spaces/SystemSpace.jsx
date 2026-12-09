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
import { useOptionalAssistantRuntime } from '../runtime/AssistantRuntimeContext';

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
  const runtime = useOptionalAssistantRuntime();
  const section = uiPrefs.systemSection || 'overview';
  const [trinityPrefs, setTrinityPrefs] = useState(() => readTrinityPreferences(userId));
  const [life, setLife] = useState(() => readLifecyclePreferences());
  const hidden = new Set(uiPrefs.hiddenTechMetrics || []);
  const providerResult = runtime?.provider?.json?.result || {};
  const modelLabel =
    providerResult.modelConfigured ||
    providerResult.model ||
    runtime?.health?.json?.result?.model ||
    null;
  const assistantAlive = Boolean(runtime?.hostStatus?.assistant?.result?.alive);
  const ollamaAlive = Boolean(runtime?.hostStatus?.ollama?.result?.alive);
  const measuredAt = runtime?.hostStatus ? new Date().toISOString() : null;

  const techMetrics = [
    {
      id: 'service',
      label: 'Service Assistant',
      value: assistantAlive ? 'disponible' : runtime?.hostStatus ? 'arrêté' : null,
      hint: 'Source · pont hôte / superviseur · unité état',
    },
    {
      id: 'ollama',
      label: 'Ollama portable',
      value: ollamaAlive ? 'écoute :11434' : runtime?.hostStatus ? 'arrêté' : null,
      hint: 'Source · ollama_portable status · pas un modèle chargé',
    },
    {
      id: 'model',
      label: 'Modèle',
      value: modelLabel || (providerResult.available === false ? 'configuré / indisponible' : null),
      hint: 'Installé ≠ chargé en VRAM · source /v1/provider',
    },
    {
      id: 'provider',
      label: 'Provider',
      value:
        providerResult.available === true
          ? 'disponible'
          : providerResult.available === false
            ? 'indisponible'
            : null,
      hint: 'Source · /v1/provider · horodatage à l’interrogation',
    },
    {
      id: 'vram',
      label: 'VRAM',
      value: null,
      hint: 'Non mesuré ici (pas de polling nvidia-smi)',
    },
    {
      id: 'cpu',
      label: 'CPU',
      value: null,
      hint: 'Non mesuré ici',
    },
    {
      id: 'gpu',
      label: 'GPU',
      value: null,
      hint: 'Partagé fonds Momentum + Ollama — non attribué',
    },
    {
      id: 'latency',
      label: 'Latence',
      value:
        providerResult.metrics?.lastGeneration?.elapsedMs != null
          ? `${providerResult.metrics.lastGeneration.elapsedMs} ms`
          : null,
      hint: 'Source · /v1/provider metrics.lastGeneration.elapsedMs · dernière génération serveur',
    },
    {
      id: 'generations',
      label: 'Générations',
      value:
        providerResult.metrics?.generations != null
          ? String(providerResult.metrics.generations)
          : null,
      hint: 'Source · compteur moteur depuis démarrage processus',
    },
    {
      id: 'cancellations',
      label: 'Annulations',
      value:
        providerResult.metrics?.cancellations != null
          ? String(providerResult.metrics.cancellations)
          : null,
      hint: 'Source · compteur moteur · abort runner Ollama non prouvé',
    },
  ];

  const exportDiagnostic = () => {
    const payload = {
      kind: 'ma3c-system-diagnostic-export',
      exportedAt: new Date().toISOString(),
      representation: uiPrefs.labRepresentation || null,
      availability: runtime?.availability || null,
      assistantAlive,
      ollamaAlive,
      provider: {
        available: providerResult.available ?? null,
        modelConfigured: providerResult.modelConfigured ?? null,
        models: providerResult.capabilities?.models || [],
      },
      hostDiagnosis: runtime?.hostStatus?.diagnosis || null,
      fluxRebuild: typeof window !== 'undefined' ? window.__MI_FLUX_REBUILD_STATS__ || null : null,
      softDebug: typeof window !== 'undefined' ? window.__MI_SOFT_PARTICLE_DEBUG__ || null : null,
      activeRepDiag: typeof window !== 'undefined' ? window.__MI_ACTIVE_REP_DIAG__ || null : null,
      excluded: ['masterToken', 'sessionToken', 'pairCode', 'conversations', 'personalData'],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ma3c-diagnostic-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
            {techMetrics.filter((m) => !hidden.has(m.id)).map((m) => (
              <div key={m.id} className="mi-metric">
                <div className="mi-metric-label">{m.label}</div>
                <div className={`mi-metric-value ${m.value == null ? 'is-na' : 'mi-mono'}`}>
                  {m.value == null ? '—' : m.value}
                </div>
                <div className="mi-meta">{m.hint}</div>
                {measuredAt && m.value != null ? (
                  <div className="mi-meta mi-mono">fresheur · interrogation runtime</div>
                ) : null}
              </div>
            ))}
          </div>
          <p className="mi-kicker" style={{ marginTop: '1.25rem' }}>
            Affichage des cases
          </p>
          <div className="mi-link-row">
            {techMetrics.map((m) => (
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
            <MiStatusPill
              status={
                runtime?.availability?.status === 'ready'
                  ? 'ok'
                  : runtime?.availability?.status === 'error'
                    ? 'error'
                    : 'pending'
              }
              label={runtime?.availability?.label || 'Service — état non interrogé'}
            />
          </div>
        </div>
      )}

      {section === 'lifecycle' && (
        <div className="mi-sys-stack">
          <p className="mi-lead">
            Préférences locales et actions via le pont hôte Momentum (loopback, opérations
            prédéfinies). Le navigateur ne reçoit jamais le jeton maître.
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
          <PrepControl label="Démarrage" hint="with_windows toujours refusé sans autorisation">
            <select
              className="mi-select"
              value={life.startMode || 'manual'}
              onChange={(e) => {
                const v = e.target.value;
                if (v === 'with_windows') return;
                patchLife({ startMode: v });
              }}
            >
              <option value="manual">Manuel</option>
              <option value="on_open">À l’ouverture de Momentum</option>
              <option value="with_windows" disabled>
                Avec Windows (non autorisé)
              </option>
            </select>
          </PrepControl>
          <PrepControl label="Résidence" hint={runtime?.availability?.label || 'État hôte'}>
            <button
              type="button"
              className="mi-btn"
              disabled={!!runtime?.busy}
              onClick={() => runtime?.startService()}
            >
              Démarrer le service
            </button>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              disabled={!!runtime?.busy}
              onClick={() => runtime?.stopService()}
            >
              Arrêter le service
            </button>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              disabled={!!runtime?.busy}
              onClick={() => runtime?.refresh()}
            >
              Actualiser
            </button>
          </PrepControl>
          {runtime?.lastError ? (
            <p className="mi-empty-quiet" role="alert">
              {String(runtime.lastError)}
            </p>
          ) : null}
        </div>
      )}

      {section === 'models' && (
        <div className="mi-sys-stack">
          <div className="mi-surface--module mi-panel">
            <p className="mi-kicker">Distinction</p>
            <ul className="mi-env-list">
              <li>
                <span className="mi-env-label">Installé / sélectionné</span>
                <span className="mi-env-value mi-mono">{modelLabel || '—'}</span>
              </li>
              <li>
                <span className="mi-env-label">Chargé</span>
                <span className="mi-env-value">
                  {runtime?.sessionPresent && runtime?.availability?.status === 'ready'
                    ? 'Service prêt (résidence selon keep_alive Ollama)'
                    : 'Non confirmé'}
                </span>
              </li>
              <li>
                <span className="mi-env-label">Disponible</span>
                <span className="mi-env-value">
                  {runtime?.sessionPresent ? 'session navigateur' : 'connexion Trinity requise'}
                </span>
              </li>
            </ul>
            <p className="mi-empty-quiet" style={{ marginTop: '0.75rem' }}>
              Aucun téléchargement de modèle depuis cette interface. Référence : Qwen 3.5 4B.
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
          <MiEmptyState title="Connexions" phase="MA3-C">
            <p>
              Session navigateur {runtime?.sessionPresent ? 'présente' : 'absente'}. Aucun jeton
              maître n’est affiché ici.
            </p>
          </MiEmptyState>
          <button
            type="button"
            className="mi-btn"
            onClick={() => runtime?.setPairOpen(true)}
            disabled={!!runtime?.busy}
          >
            Lancer un appairage
          </button>
          {runtime?.sessionPresent ? (
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={() => runtime?.revokeSession()}
            >
              Révoquer la session
            </button>
          ) : null}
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
        <div className="mi-sys-stack">
          <MiEmptyState title="Ressources matérielles" phase="MA3-C">
            <p>
              CPU / RAM / GPU / VRAM / température : non collectés en continu ici (évite
              nvidia-smi permanent). États assistant/Ollama via pont hôte.
            </p>
          </MiEmptyState>
          <ul className="mi-env-list">
            <li>
              <span className="mi-env-label">Assistant PID</span>
              <span className="mi-env-value mi-mono">
                {runtime?.hostStatus?.assistant?.result?.pid ?? '—'}
              </span>
            </li>
            <li>
              <span className="mi-env-label">Ollama PID</span>
              <span className="mi-env-value mi-mono">
                {runtime?.hostStatus?.ollama?.result?.pid ?? '—'}
              </span>
            </li>
            <li>
              <span className="mi-env-label">Provider</span>
              <span className="mi-env-value">
                {providerResult.available === true
                  ? 'disponible'
                  : providerResult.available === false
                    ? 'indisponible'
                    : '—'}
              </span>
            </li>
          </ul>
        </div>
      )}

      {section === 'audio' && (
        <MiUnavailable title="Audio système" phase="MA6">
          <p>Microphone, synthèse et moteurs vocaux — interface réservée. Aucun micro ouvert.</p>
        </MiUnavailable>
      )}

      {section === 'logs' && (
        <div className="mi-sys-stack">
          <MiEmptyState title="Journaux" phase="MA3-C">
            <p>Événements observés (sans secrets ni raisonnement modèle).</p>
          </MiEmptyState>
          <ul className="mi-empty-quiet" style={{ paddingLeft: '1.1rem' }}>
            <li>Assistant · {assistantAlive ? 'démarré' : 'arrêté'}</li>
            <li>Ollama · {ollamaAlive ? 'démarré' : 'arrêté'}</li>
            <li>Session navigateur · {runtime?.sessionPresent ? 'présente' : 'absente'}</li>
            <li>Disponibilité UI · {runtime?.availability?.label || '—'}</li>
          </ul>
        </div>
      )}

      {section === 'diagnostics' && (
        <div className="mi-sys-stack">
          <div className="mi-surface--module mi-panel">
            <p className="mi-kicker">Graphiques MI-ART</p>
            <p className="mi-meta">
              Rep active ·{' '}
              <span className="mi-mono">
                {typeof window !== 'undefined' ? window.__MI_ACTIVE_REP_DIAG__ || '—' : '—'}
              </span>
            </p>
            <button
              type="button"
              className="mi-btn mi-btn--ghost"
              onClick={() => runtime?.refresh?.()}
            >
              Actualiser états hôte
            </button>
          </div>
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
        <div className="mi-sys-stack">
          <MiEmptyState title="Exports" phase="MA3-C">
            <p>
              Export technique expurgé : pas de jeton maître, session, code d’appairage ni
              conversations.
            </p>
          </MiEmptyState>
          <button type="button" className="mi-btn" onClick={exportDiagnostic}>
            Exporter un diagnostic
          </button>
        </div>
      )}

      {section === 'privacy' && (
        <div className="mi-surface--module mi-panel">
          <p className="mi-kicker">Confidentialité</p>
          <ul className="mi-empty-quiet" style={{ paddingLeft: '1.1rem' }}>
            <li>Préférences MI locales (localStorage scopé utilisateur).</li>
            <li>Travaux persistants : SQLite dédié Momentum Assistant, contenus protégés DPAPI Windows.</li>
            <li>Jeton maître hors navigateur ; sessions appairées révocables.</li>
            <li>Pas de sync cloud des préférences artistiques sans décision explicite.</li>
            <li>Pas d’accès aux données sportives depuis MA3 bis.</li>
            <li>Didacticiel indépendant du moteur.</li>
          </ul>
        </div>
      )}
    </div>
  );
}
