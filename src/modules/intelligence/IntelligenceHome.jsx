import React, { useEffect, useState } from 'react';
import {
  readTrinityPreferences,
  writeTrinityPreferences,
  resetTrinityIntroDiscovery,
  TRINITY_PREFS_EVENT,
} from './preferences/trinityPreferences';

const FUTURE_SLOTS = [
  { id: 'conversation', label: 'Conversation', hint: 'Échanges écrits et vocaux' },
  { id: 'presence', label: 'Présence Trinity', hint: 'Représentation visuelle' },
  { id: 'models', label: 'Modèles', hint: 'Configuration des modèles IA' },
  { id: 'memory', label: 'Mémoire', hint: 'Contexte et souvenirs' },
  { id: 'tools', label: 'Outils', hint: 'Capacités et accès Momentum' },
  { id: 'voice-lab', label: 'Laboratoire vocal', hint: 'Expérimentations audio' },
  { id: 'sound-lib', label: 'Bibliothèque sonore', hint: 'Ressources audio' },
  { id: 'personality', label: 'Personnalité', hint: 'Réglages de ton' },
  { id: 'diagnostics', label: 'Diagnostics', hint: 'État technique' },
];

/**
 * Premier socle graphique de Momentum Intelligence (hors didacticiel).
 * Aucune fonctionnalité IA simulée comme opérationnelle.
 */
export default function IntelligenceHome({ userId = null, onReplayIntro }) {
  const [prefs, setPrefs] = useState(() => readTrinityPreferences(userId));
  const [section, setSection] = useState('home');

  useEffect(() => {
    setPrefs(readTrinityPreferences(userId));
  }, [userId]);

  useEffect(() => {
    const onUpd = (e) => {
      const detail = e.detail;
      const next = detail?.prefs || detail || readTrinityPreferences(userId);
      setPrefs(next);
    };
    window.addEventListener(TRINITY_PREFS_EVENT, onUpd);
    return () => window.removeEventListener(TRINITY_PREFS_EVENT, onUpd);
  }, [userId]);

  return (
    <div className="mi-root">
      <style>{`
        .mi-root {
          max-width: 960px;
          margin: 0 auto;
          padding: 1.5rem 1.25rem 3rem;
          color: #e2e8f0;
        }
        .mi-brand {
          font-size: 1.75rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          margin: 0 0 0.35rem;
        }
        .mi-lead {
          margin: 0 0 1.75rem;
          color: #94a3b8;
          font-size: 0.95rem;
          max-width: 36rem;
        }
        .mi-nav {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }
        .mi-nav button {
          background: transparent;
          border: 1px solid #334155;
          color: #cbd5e1;
          border-radius: 6px;
          padding: 0.4rem 0.75rem;
          font-size: 0.8rem;
          cursor: pointer;
        }
        .mi-nav button[aria-current="page"] {
          border-color: #64748b;
          color: #f8fafc;
        }
        .mi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 0.75rem;
        }
        .mi-slot {
          border: 1px dashed #334155;
          border-radius: 8px;
          padding: 0.9rem;
          background: rgba(15, 23, 42, 0.35);
        }
        .mi-slot h3 {
          margin: 0 0 0.25rem;
          font-size: 0.9rem;
          font-weight: 600;
        }
        .mi-slot p {
          margin: 0;
          font-size: 0.75rem;
          color: #64748b;
        }
        .mi-slot span {
          display: inline-block;
          margin-top: 0.5rem;
          font-size: 0.65rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #475569;
        }
        .mi-settings label {
          display: block;
          margin: 0.75rem 0 0.25rem;
          font-size: 0.8rem;
          color: #94a3b8;
        }
        .mi-settings select,
        .mi-settings input[type="range"] {
          width: min(280px, 100%);
        }
        .mi-settings .row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin: 0.5rem 0;
          font-size: 0.85rem;
        }
        .mi-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-top: 1rem;
        }
        .mi-actions button {
          border: 1px solid #475569;
          background: #0f172a;
          color: #e2e8f0;
          border-radius: 6px;
          padding: 0.45rem 0.8rem;
          font-size: 0.8rem;
          cursor: pointer;
        }
      `}</style>

      <h1 className="mi-brand">Momentum Intelligence</h1>
      <p className="mi-lead">
        Environnement dédié à l&apos;intelligence artificielle Momentum.
        Les sections ci-dessous sont des emplacements prêts pour les prochaines
        expérimentations — aucune n&apos;est présentée comme opérationnelle.
      </p>

      <nav className="mi-nav" aria-label="Sections Momentum Intelligence">
        <button
          type="button"
          aria-current={section === 'home' ? 'page' : undefined}
          onClick={() => setSection('home')}
        >
          Accueil
        </button>
        <button
          type="button"
          aria-current={section === 'settings' ? 'page' : undefined}
          onClick={() => setSection('settings')}
        >
          Paramètres TRINITY
        </button>
      </nav>

      {section === 'home' && (
        <div className="mi-grid">
          {FUTURE_SLOTS.map((slot) => (
            <div key={slot.id} className="mi-slot">
              <h3>{slot.label}</h3>
              <p>{slot.hint}</p>
              <span>Bientôt</span>
            </div>
          ))}
        </div>
      )}

      {section === 'settings' && (
        <div className="mi-settings">
          <h2 style={{ fontSize: '1.1rem', marginTop: 0 }}>Didacticiel TRINITY</h2>
          <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
            Expérience introductive facultative. Distincte du moteur IA.
          </p>

          <div className="row">
            <input
              id="trinity-enabled"
              type="checkbox"
              checked={prefs.enabled}
              onChange={(e) =>
                setPrefs(writeTrinityPreferences({ enabled: e.target.checked }, userId))
              }
            />
            <label htmlFor="trinity-enabled" style={{ margin: 0 }}>
              Activer le didacticiel TRINITY
            </label>
          </div>

          <label htmlFor="trinity-freq">Fréquence d&apos;affichage</label>
          <select
            id="trinity-freq"
            value={prefs.frequency}
            onChange={(e) =>
              setPrefs(writeTrinityPreferences({ frequency: e.target.value }, userId))
            }
          >
            <option value="first_open">Uniquement lors de la première ouverture</option>
            <option value="every_open">À chaque ouverture</option>
            <option value="on_demand">Uniquement sur demande</option>
            <option value="never">Jamais</option>
          </select>

          <div className="row">
            <input
              id="trinity-audio"
              type="checkbox"
              checked={prefs.audioEnabled}
              onChange={(e) =>
                setPrefs(writeTrinityPreferences({ audioEnabled: e.target.checked }, userId))
              }
            />
            <label htmlFor="trinity-audio" style={{ margin: 0 }}>
              Activer les audios
            </label>
          </div>

          <label htmlFor="trinity-vol">Volume ({Math.round(prefs.volume * 100)}%)</label>
          <input
            id="trinity-vol"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={prefs.volume}
            onChange={(e) =>
              setPrefs(writeTrinityPreferences({ volume: Number(e.target.value) }, userId))
            }
          />

          <div className="row">
            <input
              id="trinity-auto"
              type="checkbox"
              checked={prefs.autoPlay}
              onChange={(e) =>
                setPrefs(writeTrinityPreferences({ autoPlay: e.target.checked }, userId))
              }
            />
            <label htmlFor="trinity-auto" style={{ margin: 0 }}>
              Mode automatique (sans clic sur Entraînement / Déconnexion)
            </label>
          </div>

          <div className="row">
            <input
              id="trinity-motion"
              type="checkbox"
              checked={prefs.reduceMotion}
              onChange={(e) =>
                setPrefs(writeTrinityPreferences({ reduceMotion: e.target.checked }, userId))
              }
            />
            <label htmlFor="trinity-motion" style={{ margin: 0 }}>
              Réduire les animations
            </label>
          </div>

          <div className="mi-actions">
            <button
              type="button"
              onClick={() => {
                onReplayIntro?.();
              }}
            >
              Rejouer l&apos;introduction
            </button>
            <button
              type="button"
              onClick={() => setPrefs(resetTrinityIntroDiscovery(userId))}
            >
              Réinitialiser le statut de découverte
            </button>
          </div>

          <p style={{ fontSize: '0.75rem', color: '#475569', marginTop: '1rem' }}>
            Statut : {prefs.hasSeenIntro ? 'déjà présenté' : 'pas encore présenté'}
            {' · '}
            Passer l&apos;intro ne désactive pas le didacticiel (réglage ci-dessus uniquement).
          </p>
        </div>
      )}
    </div>
  );
}
