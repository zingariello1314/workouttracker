import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AtmosphereSportHostProvider } from '../AtmosphereSportHost.jsx';

const AtmosphereLabRootInner = lazy(() =>
  import('../AtmosphereLabRoot.jsx').then((m) => ({ default: m.AtmosphereLabRootInner }))
);

export const ATMOSPHERE_STUDIO_OPEN_EVENT = 'momentum:atmosphere-studio-open';
export const ATMOSPHERE_STUDIO_CLOSE_EVENT = 'momentum:atmosphere-studio-close';

export function openAtmosphereStudio() {
  window.dispatchEvent(new CustomEvent(ATMOSPHERE_STUDIO_OPEN_EVENT));
}

/**
 * Scene Studio accessible depuis Momentum, sans URL Lab.
 * Même Scene Store que l’écran de verrouillage.
 */
export default function AtmosphereStudioHost() {
  const [open, setOpen] = useState(false);

  const close = useCallback(() => {
    setOpen(false);
    try {
      delete document.body.dataset.atmStudioHost;
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      document.body.dataset.atmStudioHost = '1';
    };
    const onClose = () => close();
    window.addEventListener(ATMOSPHERE_STUDIO_OPEN_EVENT, onOpen);
    window.addEventListener(ATMOSPHERE_STUDIO_CLOSE_EVENT, onClose);
    window.__MOMENTUM_ATMOSPHERE_STUDIO__ = { open: onOpen, close };
    return () => {
      window.removeEventListener(ATMOSPHERE_STUDIO_OPEN_EVENT, onOpen);
      window.removeEventListener(ATMOSPHERE_STUDIO_CLOSE_EVENT, onClose);
      if (window.__MOMENTUM_ATMOSPHERE_STUDIO__) delete window.__MOMENTUM_ATMOSPHERE_STUDIO__;
    };
  }, [close]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="atm-studio-host" data-testid="atmosphere-studio-host">
      <Suspense fallback={<div className="atm-production-lock-loading" />}>
        <AtmosphereSportHostProvider>
          <AtmosphereLabRootInner studioHost overlay onStudioExit={close} />
        </AtmosphereSportHostProvider>
      </Suspense>
    </div>,
    document.body
  );
}
