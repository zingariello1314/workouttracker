import React, { useCallback, useEffect, useState } from 'react';

/**
 * Présentation du code — UI seulement.
 * La validation passe exclusivement par unlockWithCode (AppLockContext).
 * Ne stocke / n’affiche jamais le hash. Mode preview : validation fictive isolée.
 */
export default function UnlockPinPanel({
  open,
  mode = 'pin4',
  presentation = 'glass',
  previewOnly = false,
  lockoutRemainingMs = 0,
  shakeToken = 0,
  onSubmit,
  onCancel,
  onForgot = null
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const pinLen = mode === 'pin6' ? 6 : mode === 'pin4' ? 4 : null;
  const isAlpha = mode === 'alphanumeric';

  useEffect(() => {
    if (!open) {
      setValue('');
      setError('');
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    if (shakeToken) setError('Code incorrect');
  }, [shakeToken]);

  const submit = useCallback(async () => {
    if (lockoutRemainingMs > 0) {
      setError('Verrouillage temporaire actif');
      return;
    }
    if (pinLen && value.length !== pinLen) {
      setError(`Saisissez ${pinLen} chiffres`);
      return;
    }
    if (isAlpha && (value.length < 4 || value.length > 64)) {
      setError('Code texte invalide');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (previewOnly) {
        // Démo isolée — n’appelle jamais App Lock
        if (value === '0000' || value === '000000' || value === 'demo') {
          onSubmit?.({ success: true, preview: true });
        } else {
          setError('Code de démo incorrect (utilisez 0000)');
          onSubmit?.({ success: false, preview: true, error: 'BAD_CODE' });
        }
        return;
      }
      const res = await onSubmit?.(value);
      if (res && res.success === false) {
        setError(
          res.error === 'LOCKOUT'
            ? 'Trop de tentatives — attendez'
            : res.error === 'BAD_CODE'
              ? 'Code incorrect'
              : res.error || 'Échec'
        );
        setValue('');
      }
    } finally {
      setBusy(false);
    }
  }, [value, pinLen, isAlpha, lockoutRemainingMs, previewOnly, onSubmit]);

  if (!open) return null;

  const digits = pinLen
    ? Array.from({ length: pinLen }, (_, i) => (i < value.length ? '•' : '○'))
    : null;

  return (
    <div
      className="atm-unlock-pin"
      data-presentation={presentation}
      data-preview={previewOnly ? '1' : '0'}
      role="dialog"
      aria-modal="true"
      aria-label="Saisie du code de déverrouillage"
    >
      <div className="atm-unlock-pin-card">
        <header>
          <strong>{previewOnly ? 'Aperçu code (démo)' : 'Déverrouiller'}</strong>
          <p>
            {previewOnly
              ? 'Validation fictive — aucun code réel n’est utilisé.'
              : 'Utilise le véritable système App Lock Momentum.'}
          </p>
        </header>

        {digits ? (
          <div className="atm-unlock-dots" aria-hidden="true">
            {digits.map((d, i) => (
              <span key={i} data-filled={d === '•' ? '1' : '0'}>
                {d}
              </span>
            ))}
          </div>
        ) : null}

        <input
          className="atm-unlock-pin-input"
          type={isAlpha ? 'password' : 'password'}
          inputMode={isAlpha ? 'text' : 'numeric'}
          autoComplete="off"
          autoFocus
          maxLength={pinLen || 64}
          value={value}
          disabled={busy || lockoutRemainingMs > 0}
          onChange={(e) => {
            const next = isAlpha ? e.target.value : e.target.value.replace(/\D/g, '');
            setValue(pinLen ? next.slice(0, pinLen) : next);
            setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submit();
            }
            if (e.key === 'Escape') {
              e.preventDefault();
              onCancel?.();
            }
          }}
          aria-label="Code"
        />

        {presentation === 'keypad' && pinLen ? (
          <div className="atm-unlock-keypad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map((k) => (
              <button
                key={k}
                type="button"
                className="atm-unlock-key"
                disabled={busy || lockoutRemainingMs > 0}
                onClick={() => {
                  if (k === '⌫') setValue((v) => v.slice(0, -1));
                  else if (k === 'OK') submit();
                  else if (value.length < pinLen) setValue((v) => v + k);
                }}
              >
                {k}
              </button>
            ))}
          </div>
        ) : null}

        {error ? <p className="atm-unlock-error">{error}</p> : null}
        {lockoutRemainingMs > 0 ? (
          <p className="atm-unlock-error">
            Réessayez dans {Math.ceil(lockoutRemainingMs / 1000)}s
          </p>
        ) : null}

        <div className="atm-unlock-pin-actions">
          <button type="button" className="atm-chip" onClick={() => onCancel?.()} disabled={busy}>
            Annuler
          </button>
          {typeof onForgot === 'function' && !previewOnly ? (
            <button type="button" className="atm-chip" onClick={() => onForgot()} disabled={busy}>
              Code oublié
            </button>
          ) : null}
          <button type="button" className="atm-chip" data-on="1" onClick={submit} disabled={busy}>
            {busy ? '…' : 'Valider'}
          </button>
        </div>
      </div>
    </div>
  );
}
