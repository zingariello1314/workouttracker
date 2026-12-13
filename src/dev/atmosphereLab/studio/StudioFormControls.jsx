/**
 * Contrôles de formulaire partagés Scene Studio (R026 MOD-01).
 * Extraits de SceneStudio.jsx — présentation pure, sans état de scène.
 */

import React from 'react';

export function Field({ label, children, hint }) {
  return (
    <label className="atm-field">
      <span className="atm-field-label">{label}</span>
      {children}
      {hint ? <span className="atm-field-hint">{hint}</span> : null}
    </label>
  );
}

export function SliderRow({ label, value, min, max, step = 1, onChange, unit = '', onReset }) {
  return (
    <div className="atm-slider-row">
      <div className="atm-slider-head">
        <span>{label}</span>
        <div className="atm-slider-val">
          <input
            type="number"
            className="atm-num"
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={(e) => onChange(Number(e.target.value))}
          />
          <span className="atm-unit">{unit}</span>
          {onReset ? (
            <button type="button" className="atm-icon-btn" onClick={onReset} title="Réinitialiser">
              ↺
            </button>
          ) : null}
        </div>
      </div>
      <input
        type="range"
        className="atm-range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function fmtMs(ms) {
  if (ms == null || !Number.isFinite(ms)) return '—';
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
