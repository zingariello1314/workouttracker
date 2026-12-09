import React, { useEffect, useState } from 'react';
import { useAssistantRuntime } from '../runtime/AssistantRuntimeContext';

/**
 * F2 — panneau d'appairage compact (conventions MI).
 * Pas de didacticiel immersif.
 */
export default function PairPanel({ open, onClose }) {
  const {
    requestPairChallenge,
    redeemPairCode,
    busy,
    lastError,
    sessionPresent,
  } = useAssistantRuntime();
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [localErr, setLocalErr] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCode('');
    setLocalErr(null);
    setDone(false);
    setChallenge(null);
  }, [open]);

  if (!open) return null;

  const generate = async () => {
    setLocalErr(null);
    const out = await requestPairChallenge();
    if (out.json?.ok && out.json?.code) {
      setChallenge(out.json);
    } else {
      setLocalErr(out.json?.message || out.json?.error || 'Impossible de créer un code');
    }
  };

  const submit = async () => {
    setLocalErr(null);
    const out = await redeemPairCode(code);
    if (out.status === 200) {
      setDone(true);
      setTimeout(() => onClose?.(), 600);
    } else {
      setLocalErr(out.json?.error?.message || 'Code refusé ou expiré');
    }
  };

  return (
    <div className="mi-pair-panel" role="dialog" aria-modal="true" aria-label="Appairage Trinity">
      <div className="mi-surface--module mi-panel mi-pair-panel__card">
        <p className="mi-kicker">Connexion</p>
        <h2 className="mi-title mi-title--panel">Appairage navigateur</h2>
        <p className="mi-empty-quiet">
          Code temporaire à usage unique. Le jeton maître ne quitte jamais le poste.
        </p>

        <div className="mi-link-row" style={{ margin: '0.75rem 0' }}>
          <button type="button" className="mi-btn mi-btn--ghost" onClick={generate} disabled={busy}>
            Générer un code
          </button>
        </div>

        {challenge?.code ? (
          <p className="mi-mono" style={{ fontSize: '1.25rem', letterSpacing: '0.12em' }}>
            {challenge.code}
            <span className="mi-meta" style={{ display: 'block', marginTop: '0.35rem' }}>
              Expire ≈ {challenge.expiresInSeconds || 60}s — saisir ci-dessous pour valider
            </span>
          </p>
        ) : null}

        <label className="mi-meta" htmlFor="mi-pair-code">
          Code
        </label>
        <input
          id="mi-pair-code"
          className="mi-select"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
          placeholder="6 chiffres"
          disabled={busy || done}
        />

        {(localErr || lastError) && (
          <p className="mi-empty-quiet" role="alert" style={{ color: 'var(--mi-alert, #c97)' }}>
            {localErr || lastError}
            <span className="mi-meta" style={{ display: 'block' }}>
              Votre brouillon Accueil / Workspace n’a pas été effacé.
            </span>
          </p>
        )}
        {done || sessionPresent ? (
          <p className="mi-meta" role="status">
            Session navigateur active.
          </p>
        ) : null}

        <div className="mi-link-row" style={{ marginTop: '1rem' }}>
          <button
            type="button"
            className="mi-btn"
            onClick={submit}
            disabled={busy || code.length < 6}
          >
            Valider
          </button>
          <button type="button" className="mi-btn mi-btn--ghost" onClick={onClose}>
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}
