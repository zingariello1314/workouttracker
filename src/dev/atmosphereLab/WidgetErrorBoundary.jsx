import React from 'react';

/**
 * Isolation légère par widget (RES-01) — une erreur locale ne fait pas tomber la scène.
 */
export default class WidgetErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, retry: 0 };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    if (typeof console !== 'undefined') {
      console.warn('[Atmosphere widget error]', this.props.label || 'widget', error, info?.componentStack);
    }
  }

  retry = () => {
    this.setState((s) => ({ error: null, retry: s.retry + 1 }));
  };

  render() {
    if (this.state.error) {
      const label = this.props.label || 'Widget';
      return (
        <div className="atm-widget-error" role="alert" data-testid="atm-widget-error">
          <strong>{label} indisponible</strong>
          <p>Erreur locale — le reste de la scène continue.</p>
          <div className="atm-chip-row">
            <button type="button" className="atm-chip" onClick={this.retry}>
              Réessayer
            </button>
            {typeof this.props.onHide === 'function' ? (
              <button type="button" className="atm-chip" onClick={this.props.onHide}>
                Masquer
              </button>
            ) : null}
          </div>
        </div>
      );
    }
    return <React.Fragment key={this.state.retry}>{this.props.children}</React.Fragment>;
  }
}
