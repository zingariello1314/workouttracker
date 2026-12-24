import React, { useCallback, useMemo, useRef, useState } from 'react';
import { resolveUnlockAppearance } from './unlockModels.js';
import UnlockPinPanel from './UnlockPinPanel.jsx';
import MomentumLegacyUnlockButton from '../../../components/appLock/MomentumLegacyUnlockButton.jsx';
import AppLockCodePanel from '../../../components/appLock/AppLockCodePanel.jsx';
import {
  beginCanonicalUnlock,
  completeCanonicalUnlockWithCode,
  executeAuthorizedExit
} from './unlockCanonicalFlow.js';
import { isLiveAtmosphereUnlockMode, resolveAtmosphereUnlockMode } from './unlockModes.js';
import { peekAtmosphereReturnContext } from '../boot/atmosphereReturnContext.js';

function Icon({ name }) {
  if (name === 'lock') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 11V8a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }
  if (name === 'lock-open') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 11V8a4 4 0 0 1 7.5-2" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }
  if (name === 'arrow') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 12h12M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }
  if (name === 'chevron') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }
  return null;
}

/**
 * Bouton Déverrouiller — U01–U10 convergent vers beginCanonicalUnlock.
 * U10 réutilise MomentumLegacyUnlockButton (Welcome Gate historique).
 */
export default function UnlockButton({
  appearance: appearanceIn,
  editMode = false,
  previewOnly = false,
  appLock = null,
  isAuthenticated = true,
  onRequireAuth = null,
  onUnlocked = null,
  intent = 'unlock',
  /** R024 : false tant que les signaux critiques de chargement ne sont pas prêts (état slate désactivé historique). */
  ready = true,
  forceMode = null,
  stayInPlace = false
}) {
  const appearance = useMemo(() => resolveUnlockAppearance(appearanceIn || {}), [appearanceIn]);
  const [pinOpen, setPinOpen] = useState(false);
  const [state, setState] = useState('idle');
  const [revealed, setRevealed] = useState(appearance.visibility === 'always');
  const swipeRef = useRef({ x: 0, active: false });
  const mode = forceMode || resolveAtmosphereUnlockMode();
  const liveUnlock = isLiveAtmosphereUnlockMode(mode);
  const effectivePreview = previewOnly || mode === 'preview' || editMode || (!liveUnlock && !previewOnly && mode === 'off' && !forceMode);
  const isLegacy = appearance.modelId === 'U10';
  const useLegacyPin = appearance.pinPresentation === 'legacy';

  const visibleLabel = useMemo(() => {
    if (appearance.hideVisibleLabel || appearance.labelPreset === 'hidden') return '';
    if (appearance.labelPreset === 'enter') return 'Entrer';
    if (appearance.labelPreset === 'open') return 'Ouvrir Momentum';
    if (appearance.labelPreset === 'custom') return appearance.customLabel || 'Déverrouiller';
    return 'Déverrouiller';
  }, [appearance]);

  const ariaLabel = visibleLabel || 'Déverrouiller Momentum';

  const finishAuthorized = useCallback(
    (reason) => {
      setState('success');
      onUnlocked?.({ reason, preview: effectivePreview });
      if (effectivePreview) {
        window.setTimeout(() => setState('idle'), appearance.animationMs || 280);
        return;
      }
      if (stayInPlace) {
        window.setTimeout(() => setState('idle'), appearance.animationMs || 280);
        return;
      }
      const delay =
        appearance.transition === 'T06' ? 0 : Math.min(900, appearance.transitionMs || 420);
      window.setTimeout(() => {
        executeAuthorizedExit('navigate-home', { reason });
      }, delay);
    },
    [appearance, effectivePreview, onUnlocked, stayInPlace]
  );

  const beginUnlock = useCallback(
    async (fromIntent = intent) => {
      if (!ready) return;
      if (editMode && !previewOnly && mode !== 'experimental') {
        setState('press');
        window.setTimeout(() => setState('idle'), 180);
        return;
      }

      const decision = await beginCanonicalUnlock({
        appLock,
        isAuthenticated,
        mode: effectivePreview ? 'preview' : mode,
        previewOnly: effectivePreview,
        intent: fromIntent,
        returnPath: peekAtmosphereReturnContext()?.path || '/',
        treatAsLockScreen: true
      });

      if (decision.action === 'preview-ok') {
        finishAuthorized(decision.reason);
        return;
      }
      if (decision.action === 'require-auth') {
        setState('auth');
        onRequireAuth?.();
        return;
      }
      if (decision.action === 'show-pin') {
        setPinOpen(true);
        return;
      }
      if (decision.action === 'navigate-home') {
        if (appLock?.isLocked && !appLock?.lockReady) {
          await appLock.unlockWithoutCode?.();
        }
        finishAuthorized(decision.reason);
        return;
      }
      if (decision.action === 'return-context') {
        executeAuthorizedExit('return-context', { returnPath: decision.path });
        return;
      }
      setState('error');
    },
    [
      appLock,
      isAuthenticated,
      mode,
      effectivePreview,
      editMode,
      previewOnly,
      intent,
      finishAuthorized,
      onRequireAuth,
      ready
    ]
  );

  const onPinSubmit = useCallback(
    async (codeOrPreview) => {
      if (effectivePreview || (codeOrPreview && typeof codeOrPreview === 'object')) {
        if (codeOrPreview?.success) {
          setPinOpen(false);
          finishAuthorized('preview-pin');
        }
        return codeOrPreview;
      }
      const res = await completeCanonicalUnlockWithCode(appLock, codeOrPreview);
      if (res?.success) {
        setPinOpen(false);
        finishAuthorized('app-lock-code');
      }
      return res;
    },
    [appLock, effectivePreview, finishAuthorized]
  );

  const style = {
    '--u-radius': `${appearance.radius}px`,
    '--u-pad-x': `${appearance.paddingX}px`,
    '--u-pad-y': `${appearance.paddingY}px`,
    '--u-border': `${appearance.borderWidth}px`,
    '--u-opacity': appearance.opacity,
    '--u-blur': `${appearance.blur}px`,
    '--u-glow': appearance.glow,
    '--u-fs': `${appearance.fontSize}px`,
    '--u-fw': appearance.fontWeight,
    '--u-ls': `${appearance.letterSpacing}em`,
    '--u-scale': appearance.hoverScale,
    fontFamily: appearance.fontFamily,
    textTransform: appearance.textTransform,
    color: appearance.customColor || undefined
  };

  const iconOnly = appearance.iconPosition === 'only' || appearance.circular;
  const showIcon = appearance.icon && appearance.icon !== 'none';

  const triggerProps = {
    onMouseEnter: () => {
      setState('hover');
      if (appearance.visibility === 'hover') setRevealed(true);
    },
    onMouseLeave: () => setState('idle'),
    onFocus: () => {
      setState('focus');
      if (appearance.visibility === 'focus') setRevealed(true);
    },
    onBlur: () => setState('idle'),
    onPointerDown: (e) => {
      setState('press');
      if (appearance.allowSwipe || appearance.interaction === 'swipe') {
        swipeRef.current = { x: e.clientX, active: true };
      }
    },
    onPointerUp: (e) => {
      if (e.target?.closest?.('[data-surface="slate-glass"]')) return;
      if (swipeRef.current.active) {
        const dx = e.clientX - swipeRef.current.x;
        swipeRef.current.active = false;
        if (dx > 48) {
          beginUnlock('swipe');
          return;
        }
      }
      beginUnlock(intent);
    },
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        beginUnlock('keyboard');
      }
    }
  };

  return (
    <>
      {isLegacy ? (
        <div
          className="atm-unlock-legacy-wrap"
          data-fidelity={appearance.legacyFidelity ? 'historical' : 'adapted'}
          data-testid="atm-unlock-button"
          data-model="U10"
          data-state={state}
          data-ready={ready ? '1' : '0'}
          data-revealed={revealed ? '1' : '0'}
          {...triggerProps}
        >
          <MomentumLegacyUnlockButton
            label={visibleLabel || 'Déverrouiller'}
            disabled={!ready}
            onClick={() => beginUnlock(intent)}
          />
        </div>
      ) : (
        <button
          type="button"
          className="atm-unlock-btn"
          data-model={appearance.modelId}
          data-surface={appearance.surface}
          data-state={state}
          data-ready={ready ? '1' : '0'}
          disabled={!ready}
          data-visibility={appearance.visibility}
          data-revealed={revealed ? '1' : '0'}
          data-underline={appearance.underline ? '1' : '0'}
          data-testid="atm-unlock-button"
          style={style}
          aria-label={ariaLabel}
          title={ariaLabel}
          {...triggerProps}
        >
          <span className="atm-unlock-btn-inner">
            {showIcon && (appearance.iconPosition === 'before' || iconOnly) ? (
              <Icon name={appearance.icon} />
            ) : null}
            {!iconOnly && visibleLabel ? <span className="atm-unlock-label">{visibleLabel}</span> : null}
            {showIcon && appearance.iconPosition === 'after' && !iconOnly ? (
              <Icon name={appearance.icon} />
            ) : null}
          </span>
        </button>
      )}

      {pinOpen && useLegacyPin ? (
        <div className="atm-unlock-pin" data-presentation="legacy" role="dialog" aria-modal="true">
          <AppLockCodePanel
            embedded
            previewOnly={effectivePreview}
            onCancel={() => setPinOpen(false)}
            onSuccess={(res) => {
              if (res?.success) {
                setPinOpen(false);
                finishAuthorized(effectivePreview ? 'preview-legacy-pin' : 'app-lock-legacy-panel');
              }
            }}
          />
        </div>
      ) : (
        <UnlockPinPanel
          open={pinOpen && !useLegacyPin}
          mode={effectivePreview ? 'pin4' : appLock?.record?.mode || 'pin4'}
          presentation={appearance.pinPresentation}
          previewOnly={effectivePreview}
          lockoutRemainingMs={appLock?.lockoutRemainingMs || 0}
          shakeToken={appLock?.shakeToken || 0}
          onSubmit={onPinSubmit}
          onCancel={() => setPinOpen(false)}
          onForgot={
            effectivePreview
              ? null
              : () => {
                  window.dispatchEvent(new CustomEvent('momentum:atmosphere-lock-forgot'));
                }
          }
        />
      )}
    </>
  );
}
