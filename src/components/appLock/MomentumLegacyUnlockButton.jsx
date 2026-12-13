import React from 'react';

/**
 * Bouton de déverrouillage historique Welcome Gate (Momentum).
 * Fidélité UNLOCK-31 / U10 : ardoise / verre (pas cyan plein).
 * Aucune logique de sécurité ici : onClick fourni par le parcours canonique.
 */
/** Verre ardoise historique (preuve R023, état désactivé) — jamais le cyan plein du Studio. */
function legacyGlassStyle(disabled) {
  return {
    width: '100%',
    minHeight: '58px',
    boxSizing: 'border-box',
    borderRadius: '12px',
    border: '1px solid rgba(71, 85, 105, 0.4)',
    backgroundColor: disabled ? 'rgba(51, 65, 85, 0.5)' : 'rgba(51, 65, 85, 0.62)',
    backgroundImage: 'none',
    color: disabled ? 'rgb(100, 116, 139)' : 'rgb(226, 232, 240)',
    fontWeight: 600,
    fontSize: '15px',
    lineHeight: '22.5px',
    boxShadow: 'none',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    padding: '14px 20px',
    cursor: disabled ? 'not-allowed' : 'pointer'
  };
}

export default function MomentumLegacyUnlockButton({
  label = 'Déverrouiller',
  disabled = false,
  onClick,
  className = '',
  'data-testid': testId = 'momentum-legacy-unlock-button'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      data-model="U10"
      data-surface="slate-glass"
      data-state={disabled ? 'disabled' : 'ready'}
      style={legacyGlassStyle(disabled)}
      className={`momentum-legacy-unlock group relative w-full overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1117] enabled:active:scale-[0.98] ${className}`}
    >
      <span
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-enabled:group-hover:opacity-100"
        aria-hidden
      >
        <span className="absolute -inset-px rounded-xl bg-gradient-to-r from-slate-400/0 via-white/10 to-slate-400/0 blur-[2px]" />
        <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 ease-out group-enabled:group-hover:translate-x-full" />
      </span>
      <span className="relative z-10 flex items-center justify-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-black/25">
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"
            />
          </svg>
        </span>
        {label}
      </span>
    </button>
  );
}
