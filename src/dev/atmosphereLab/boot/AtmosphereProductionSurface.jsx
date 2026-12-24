import React, { Component, Suspense, lazy } from 'react';
import { createPortal } from 'react-dom';
import { AtmosphereSportHostProvider } from '../AtmosphereSportHost.jsx';
import LockScreen from '../../../components/appLock/LockScreen.jsx';
import '../atmosphereLab.css';

const AtmosphereLabRootInner = lazy(() =>
  import('../AtmosphereLabRoot.jsx').then((m) => ({ default: m.AtmosphereLabRootInner }))
);

class ProductionSurfaceBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    try {
      window.__ATM_PRODUCTION_SURFACE_ERROR__ = String(error?.message || error);
    } catch {
      /* ignore */
    }
    this.props.onFail?.();
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

const LABELS = {
  lock: 'Momentum Atmosphere verrouillé',
  loading: 'Chargement Momentum Atmosphere',
  welcome: 'Welcome Gate Momentum Atmosphere'
};

export default function AtmosphereProductionSurface({
  surface = 'lock',
  sceneId = null,
  onFail,
  onComplete,
  fallback = null
}) {
  React.useEffect(() => {
    const key = surface === 'lock' ? 'atmProductionLock' : `atmProduction${surface[0].toUpperCase()}${surface.slice(1)}`;
    document.documentElement.dataset[key] = '1';
    document.body.dataset[key] = '1';
    return () => {
      delete document.documentElement.dataset[key];
      delete document.body.dataset[key];
    };
  }, [surface]);

  const host = (
    <div
      className="atm-production-lock-host"
      data-testid={
        surface === 'lock'
          ? 'atmosphere-production-lock'
          : surface === 'loading'
            ? 'atmosphere-production-loading'
            : 'atmosphere-production-welcome'
      }
      data-atm-surface={surface}
      role="dialog"
      aria-modal="true"
      aria-label={LABELS[surface] || LABELS.lock}
    >
      <ProductionSurfaceBoundary fallback={fallback} onFail={onFail}>
        <Suspense
          fallback={
            <div className="atm-production-lock-loading" data-testid="atm-production-lock-loading" />
          }
        >
          <AtmosphereSportHostProvider>
            <AtmosphereLabRootInner
              productionLock={surface === 'lock'}
              productionSurface={surface}
              sceneIdOverride={sceneId}
              onSurfaceComplete={onComplete}
            />
          </AtmosphereSportHostProvider>
        </Suspense>
      </ProductionSurfaceBoundary>
    </div>
  );

  if (typeof document === 'undefined') return host;
  return createPortal(host, document.body);
}

export function AtmosphereProductionLockFallback({ lockReady, onEnter }) {
  if (lockReady) return <LockScreen />;
  return (
    <div className="atm-production-lock-fallback-pin" data-testid="atm-production-fallback-pin">
      <button
        type="button"
        data-testid="atm-production-unlock-without-code"
        className="atm-production-unlock-without-code"
        onClick={() => onEnter?.()}
      >
        Entrer dans Momentum
      </button>
    </div>
  );
}
