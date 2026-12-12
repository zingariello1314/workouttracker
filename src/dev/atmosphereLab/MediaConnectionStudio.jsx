import React, { useMemo } from 'react';
import {
  FALLBACK_POLICIES,
  MEDIA_POLICIES,
  appFamilyFromSourceId,
  diagnoseMediaLink,
  labelForAppFamily,
  saveMediaConnectionPrefs
} from './mediaConnectionPrefs';

/**
 * Media Connection Studio — SPEC §6.4
 * Même état que le lecteur / paroles ; indépendant de l'enregistrement de scène.
 */
export default function MediaConnectionStudio({
  open,
  onClose,
  snapshot,
  bridgeStatus,
  prefs,
  onPrefsChange,
  controlAllowed,
  audioAllowed,
  onPreferSession,
  onRefresh,
  onToggleControl,
  onToggleAudio,
  onReconnect
}) {
  const sessions = snapshot?.sessions || [];
  const selected = snapshot?.selected || null;
  const diag = useMemo(
    () => diagnoseMediaLink({ snapshot, bridgeStatus, prefs, controlAllowed, audioAllowed }),
    [snapshot, bridgeStatus, prefs, controlAllowed, audioAllowed]
  );

  if (!open) return null;

  const patchPrefs = (partial) => {
    const next = saveMediaConnectionPrefs(partial);
    onPrefsChange?.(next);
  };

  return (
    <div className="atm-media-studio" role="dialog" aria-modal="true" aria-labelledby="atm-media-studio-title">
      <div className="atm-media-studio-card">
        <header className="atm-media-studio-head">
          <div>
            <h2 id="atm-media-studio-title">Connexion musicale</h2>
            <p className="atm-field-hint">Indépendant de l’enregistrement de scène</p>
          </div>
          <button type="button" className="atm-btn" onClick={onClose}>
            Fermer
          </button>
        </header>

        <div
          className="atm-media-diag"
          data-severity={diag.severity}
          role="status"
          data-testid="atm-media-diag"
        >
          <strong>{diag.message}</strong>
          {diag.code !== 'ok' ? <small>Code · {diag.code}</small> : null}
        </div>

        <section className="atm-media-section">
          <h3>Politique</h3>
          <label className="atm-field">
            <span className="atm-field-label">Sélection</span>
            <select
              className="atm-select"
              value={prefs.policy}
              onChange={(e) => patchPrefs({ policy: e.target.value })}
            >
              <option value={MEDIA_POLICIES.AUTO}>Automatique (session Windows / score)</option>
              <option value={MEDIA_POLICIES.PREFERRED_APP}>Application préférée</option>
              <option value={MEDIA_POLICIES.MANUAL}>Manuelle (session fixe)</option>
              <option value={MEDIA_POLICIES.DISABLED}>Désactivée</option>
            </select>
          </label>
          {prefs.policy === MEDIA_POLICIES.PREFERRED_APP ? (
            <label className="atm-field">
              <span className="atm-field-label">Application préférée</span>
              <select
                className="atm-select"
                value={prefs.preferredAppHint || 'spotify'}
                onChange={(e) => patchPrefs({ preferredAppHint: e.target.value })}
              >
                <option value="spotify">Spotify</option>
                <option value="chrome">Google Chrome</option>
                <option value="edge">Microsoft Edge</option>
                <option value="applemusic">Apple Music</option>
                <option value="youtubemusic">YouTube Music</option>
              </select>
            </label>
          ) : null}
          <label className="atm-field">
            <span className="atm-field-label">Si la source disparaît</span>
            <select
              className="atm-select"
              value={prefs.fallback || FALLBACK_POLICIES.WAIT}
              onChange={(e) => patchPrefs({ fallback: e.target.value })}
            >
              <option value={FALLBACK_POLICIES.STICK}>Rester sur la source choisie</option>
              <option value={FALLBACK_POLICIES.WAIT}>Attendre sa réapparition</option>
              <option value={FALLBACK_POLICIES.PROPOSE}>Proposer une autre source</option>
              <option value={FALLBACK_POLICIES.AUTO_SWITCH}>Basculer automatiquement</option>
            </select>
          </label>
        </section>

        <section className="atm-media-section">
          <div className="atm-chip-row">
            <button type="button" className="atm-btn atm-btn-primary" onClick={() => onRefresh?.()}>
              Actualiser les sessions
            </button>
            <button type="button" className="atm-btn" onClick={() => onReconnect?.()}>
              Reconnecter
            </button>
            <button
              type="button"
              className="atm-btn"
              onClick={() => {
                patchPrefs({ preferredSourceAppId: null, policy: MEDIA_POLICIES.PREFERRED_APP });
                onPreferSession?.(null);
              }}
            >
              Réinitialiser la préférence
            </button>
          </div>
          <div className="atm-chip-row">
            <button type="button" className="atm-chip" data-on={controlAllowed ? '1' : '0'} onClick={onToggleControl}>
              Commandes {controlAllowed ? 'ON' : 'OFF'}
            </button>
            <button type="button" className="atm-chip" data-on={audioAllowed ? '1' : '0'} onClick={onToggleAudio}>
              Audio {audioAllowed ? 'ON' : 'OFF'}
            </button>
          </div>
        </section>

        <section className="atm-media-section">
          <h3>Lecteurs détectés ({sessions.length})</h3>
          {!sessions.length ? (
            <p className="atm-field-hint">Aucune session GSMTC. Lancez Spotify Desktop si besoin.</p>
          ) : (
            <ul className="atm-media-session-list">
              {sessions.map((s) => {
                const fam = appFamilyFromSourceId(s.sourceAppId);
                const on = selected?.sourceAppId === s.sourceAppId;
                const meta = s.title || s.artist ? `${s.title || '—'} · ${s.artist || '—'}` : 'Sans métadonnées';
                return (
                  <li key={s.sourceAppId}>
                    <button
                      type="button"
                      className="atm-media-session"
                      data-on={on ? '1' : '0'}
                      onClick={() => {
                        patchPrefs({
                          policy: MEDIA_POLICIES.MANUAL,
                          preferredSourceAppId: s.sourceAppId,
                          preferredAppHint: fam
                        });
                        onPreferSession?.(s.sourceAppId);
                      }}
                    >
                      <strong>{labelForAppFamily(fam)}</strong>
                      <span>{meta}</span>
                      <small>
                        {s.state || s.playbackStatus || '—'}
                        {s.isWindowsCurrent ? ' · session Windows' : ''}
                        {s.timelineReliable ? ' · timeline' : ''}
                        {on ? ' · sélectionnée' : ''}
                      </small>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <details className="atm-media-advanced">
          <summary>Diagnostic avancé</summary>
          <dl className="atm-diag-dl">
            <div>
              <dt>Bridge</dt>
              <dd>{bridgeStatus || snapshot?.mode || '—'}</dd>
            </div>
            <div>
              <dt>Preferred id</dt>
              <dd>{prefs.preferredSourceAppId || '—'}</dd>
            </div>
            <div>
              <dt>Selected id</dt>
              <dd>{selected?.sourceAppId || '—'}</dd>
            </div>
            <div>
              <dt>Updated</dt>
              <dd>{snapshot?.updatedAt || '—'}</dd>
            </div>
          </dl>
        </details>
      </div>
    </div>
  );
}
