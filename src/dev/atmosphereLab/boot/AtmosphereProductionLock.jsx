import React, { Component, Suspense, lazy } from 'react';
import { AtmosphereSportHostProvider } from '../AtmosphereSportHost.jsx';
import LockScreen from '../../../components/appLock/LockScreen.jsx';

const AtmosphereLabRootInner = lazy(() =>
  import('../AtmosphereLabRoot.jsx').then((m) => ({ default: m.AtmosphereLabRootInner }))
);

class ProductionLockBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    try {
      window.__ATM_PRODUCTION_LOCK_ERROR__ = String(error?.message || error);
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

/**
 * Écran de verrouillage produit : Atmosphere par-dessus Momentum.
 * App Lock reste la seule autorité. Une erreur de rendu retombe sur l’écran historique
 * sans déverrouiller.
 */
export default function AtmosphereProductionLock({ onFail }) {
  React.useEffect(() => {
    document.documentElement.dataset.atmProductionLock = '1';
    document.body.dataset.atmProductionLock = '1';
    return () => {
      delete document.documentElement.dataset.atmProductionLock;
      delete document.body.dataset.atmProductionLock;
    };
  }, []);

  const fallback = <LockScreen />;

  return (
    <div
      className="atm-production-lock-host"
      data-testid="atmosphere-production-lock"
      role="dialog"
      aria-modal="true"
      aria-label="Momentum Atmosphere verrouillé"
    >
      <ProductionLockBoundary fallback={fallback} onFail={onFail}>
        <Suspense fallback={<div className="atm-production-lock-loading" data-testid="atm-production-lock-loading" />}>
          <AtmosphereSportHostProvider>
            <AtmosphereLabRootInner productionLock />
          </AtmosphereSportHostProvider>
        </Suspense>
      </ProductionLockBoundary>
    </div>
  );
}
