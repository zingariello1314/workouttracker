/**
 * Contrôles de formulaire partagés Scene Studio (R026 MOD-01).
 * Extraits de SceneStudio.jsx — présentation pure, sans état de scène.
 */

import React from 'react';
import { useUndoGesture } from './undoGestureContext';

export function Field({ label, children, hint }) {
  return (
    <label className="atm-field">
      <span className="atm-field-label">{label}</span>
      {children}
      {hint ? <span className="atm-field-hint">{hint}</span> : null}
    </label>
  );
}

function finiteOr(fallback, n) {
  const v = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(v) ? v : fallback;
}

/**
 * Slider + champ numérique. Ne propage jamais NaN ; champ vide temporaire → pas de commit.
 */
export function SliderRow({ label, value, min, max, step = 1, onChange, unit = '', onReset, hint }) {
  const gesture = useUndoGesture();
  const lo = finiteOr(0, min);
  const hi = finiteOr(100, max);
  const safe = Math.min(hi, Math.max(lo, finiteOr(lo, value)));
  const commit = (raw) => {
    if (raw === '' || raw == null) return;
    const n = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(n)) return;
    onChange?.(Math.min(hi, Math.max(lo, n)));
  };
  return (
    <div className="atm-slider-row">
      <div className="atm-slider-head">
        <span>{label}</span>
        <div className="atm-slider-val">
          <input
            type="number"
            className="atm-num"
            value={safe}
            min={lo}
            max={hi}
            step={step}
            onChange={(e) => commit(e.target.value)}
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
        min={lo}
        max={hi}
        step={step}
        value={safe}
        onPointerDown={() => gesture.begin()}
        onPointerUp={() => gesture.end()}
        onPointerCancel={() => gesture.end()}
        onChange={(e) => commit(e.target.value)}
      />
      {hint ? <span className="atm-field-hint">{hint}</span> : null}
    </div>
  );
}

export function fmtMs(ms) {
  if (ms == null || !Number.isFinite(ms)) return '—';
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
