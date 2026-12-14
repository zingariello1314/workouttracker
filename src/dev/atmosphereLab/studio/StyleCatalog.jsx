/**
 * IAE-02/03 — catalogues visuels (miniatures SVG/CSS, pas N×WebGL).
 */
import React from 'react';
import { EDGE_STYLE_META } from '../edge/edgeStyles';
import { MATERIAL_PRESETS, PLAYER_LAYOUT_META } from '../materials/materialTokens';
import { LYRIC_STYLE_META } from '../lyricsStylePrefs';

function PlayerMini({ id }) {
  if (id === 'vinyl') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <circle cx="20" cy="20" r="14" fill="#1a1a22" stroke="#666" />
        <circle cx="20" cy="20" r="4" fill="#8a6" />
        <rect x="36" y="10" width="22" height="6" rx="2" fill="#ccc3" />
        <rect x="36" y="20" width="16" height="4" rx="1" fill="#aaa3" />
      </svg>
    );
  }
  if (id === 'hifi') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <rect x="4" y="8" width="56" height="24" rx="4" fill="#3a3a44" stroke="#888" />
        <rect x="10" y="14" width="4" height="12" fill="#6c6" />
        <rect x="16" y="18" width="4" height="8" fill="#cc6" />
        <rect x="28" y="14" width="28" height="4" rx="1" fill="#ddd5" />
        <rect x="28" y="22" width="20" height="3" rx="1" fill="#aaa4" />
      </svg>
    );
  }
  if (id === 'editorial') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <rect x="4" y="6" width="22" height="28" rx="2" fill="#222" stroke="#777" />
        <rect x="30" y="10" width="28" height="5" fill="#eee8" />
        <rect x="30" y="18" width="22" height="3" fill="#ccc5" />
        <rect x="30" y="28" width="14" height="4" rx="2" fill="#aaa4" />
      </svg>
    );
  }
  if (id === 'showcase' || id === 'cover') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <rect x="8" y="2" width="48" height="36" rx="4" fill="#1c1c24" stroke="#666" />
        <rect x="12" y="26" width="40" height="8" fill="#0008" />
        <rect x="14" y="28" width="20" height="2" fill="#eee8" />
      </svg>
    );
  }
  if (id === 'floating') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <rect x="6" y="12" width="52" height="16" rx="10" fill="#fff2" stroke="#aaa6" />
        <circle cx="16" cy="20" r="5" fill="#444" />
        <rect x="26" y="16" width="22" height="3" fill="#eee7" />
      </svg>
    );
  }
  if (id === 'liquid-glass') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <rect x="6" y="8" width="52" height="24" rx="12" fill="#8cf3" stroke="#fff6" />
        <circle cx="18" cy="20" r="6" fill="#fff4" />
        <rect x="28" y="16" width="24" height="3" fill="#fff8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
      <rect x="8" y="10" width="48" height="20" rx="6" fill="#fff2" stroke="#aaa5" />
    </svg>
  );
}

function EdgeMini({ family }) {
  if (family === 'aurora-volumetric') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <path d="M2 28 C12 8, 22 32, 32 12 S52 30, 62 10" fill="none" stroke="#a8f" strokeWidth="2.5" opacity="0.9" />
        <path d="M2 32 C14 14, 24 34, 34 18 S50 34, 62 16" fill="none" stroke="#6af" strokeWidth="1.5" opacity="0.55" />
      </svg>
    );
  }
  if (family === 'liquid-energy') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <path d="M4 30 C10 10, 18 34, 28 16 S44 36, 60 12" fill="none" stroke="#5cf" strokeWidth="3" opacity="0.85" />
        <circle cx="14" cy="22" r="3" fill="#6cf8" />
        <circle cx="40" cy="18" r="4" fill="#8ef6" />
        <circle cx="52" cy="26" r="2.5" fill="#4be8" />
      </svg>
    );
  }
  if (family === 'travelling-pulse') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <rect x="6" y="6" width="52" height="28" rx="3" fill="none" stroke="#fc86" strokeWidth="1" />
        <circle cx="18" cy="6" r="3.5" fill="#fc8" />
        <circle cx="58" cy="20" r="2.5" fill="#fa6" opacity="0.7" />
      </svg>
    );
  }
  if (family === 'nebula') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <ellipse cx="18" cy="14" rx="12" ry="8" fill="#86a8" />
        <ellipse cx="40" cy="24" rx="16" ry="10" fill="#64a6" />
        <ellipse cx="50" cy="12" rx="8" ry="6" fill="#a8c5" />
      </svg>
    );
  }
  if (family === 'ember') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <circle cx="12" cy="28" r="2" fill="#f84" />
        <circle cx="22" cy="18" r="1.5" fill="#fa6" />
        <circle cx="34" cy="26" r="2.2" fill="#f63" />
        <circle cx="46" cy="14" r="1.8" fill="#fc8" />
        <circle cx="54" cy="30" r="1.4" fill="#f95" />
      </svg>
    );
  }
  if (family === 'electric-filaments') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <path d="M6 30 L16 12 L22 24 L30 8 L38 22 L48 10 L58 28" fill="none" stroke="#fe8" strokeWidth="1.4" />
        <path d="M10 32 L20 18 L28 28 L40 14 L52 30" fill="none" stroke="#fd6" strokeWidth="0.9" opacity="0.7" />
      </svg>
    );
  }
  if (family === 'prismatic-silk') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <path d="M4 20 Q20 4, 32 20 T60 20" fill="none" stroke="#f8a" strokeWidth="2" />
        <path d="M4 24 Q20 10, 32 24 T60 24" fill="none" stroke="#8af" strokeWidth="2" opacity="0.7" />
        <path d="M4 28 Q20 16, 32 28 T60 28" fill="none" stroke="#8f8" strokeWidth="1.5" opacity="0.55" />
      </svg>
    );
  }
  if (family === 'spectrum') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect key={i} x={8 + i * 6} y={28 - (i % 4) * 5} width="4" height={6 + (i % 4) * 5} fill={`hsl(${i * 40} 70% 60%)`} />
        ))}
      </svg>
    );
  }
  if (family === 'minimal') {
    return (
      <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
        <rect x="8" y="8" width="48" height="24" rx="2" fill="none" stroke="#ccc" strokeWidth="1" />
      </svg>
    );
  }
  // ambient-cinematic
  return (
    <svg viewBox="0 0 64 40" className="atm-mini-svg" aria-hidden>
      <defs>
        <linearGradient id="atmAmb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fc8" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fc8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="10" fill="url(#atmAmb)" />
      <rect x="4" y="26" width="56" height="10" fill="url(#atmAmb)" transform="rotate(180 32 31)" />
    </svg>
  );
}

export function EdgeStyleCatalog({ value, onChange }) {
  const entries = Object.values(EDGE_STYLE_META).filter(
    (m, i, arr) => arr.findIndex((x) => x.family === m.family) === i
  );
  return (
    <div className="atm-style-catalog" data-catalog="edge">
      {entries.map((m) => (
        <button
          key={m.id}
          type="button"
          className="atm-style-tile"
          data-on={value === m.id || value === m.family ? '1' : '0'}
          data-family={m.family}
          title={m.blurb}
          onClick={() => onChange?.(m.id)}
        >
          <EdgeMini family={m.family} />
          <strong>{m.label}</strong>
          <small>{m.blurb}</small>
        </button>
      ))}
    </div>
  );
}

export function PlayerLayoutCatalog({ value, onChange }) {
  return (
    <div className="atm-style-catalog" data-catalog="player">
      {Object.entries(PLAYER_LAYOUT_META).map(([id, meta]) => (
        <button
          key={id}
          type="button"
          className="atm-style-tile"
          data-on={value === id ? '1' : '0'}
          onClick={() => onChange?.(id)}
        >
          <PlayerMini id={id} />
          <strong>{meta.label}</strong>
        </button>
      ))}
    </div>
  );
}

export function MaterialCatalog({ value, onChange }) {
  return (
    <div className="atm-style-catalog" data-catalog="material">
      {Object.values(MATERIAL_PRESETS).map((m) => (
        <button
          key={m.id}
          type="button"
          className="atm-style-tile"
          data-on={value === m.id ? '1' : '0'}
          onClick={() => onChange?.(m.id)}
        >
          <span className="atm-style-swatch atm-material" data-material={m.id} aria-hidden />
          <strong>{m.label}</strong>
        </button>
      ))}
    </div>
  );
}

export function LyricsStyleCatalog({ value, onChange }) {
  return (
    <div className="atm-style-catalog" data-catalog="lyrics">
      {LYRIC_STYLE_META.map((m) => (
        <button
          key={m.id}
          type="button"
          className="atm-style-tile"
          data-on={value === m.id ? '1' : '0'}
          style={{ fontFamily: m.font }}
          onClick={() => onChange?.(m.id)}
        >
          <strong>{m.label}</strong>
          <small>{m.sample}</small>
        </button>
      ))}
    </div>
  );
}

export function ClockModelCatalog({ value, onChange }) {
  const models = [
    ['monumental', 'Monumentale'],
    ['editorial-serif', 'Editorial Serif'],
    ['swiss-editorial', 'Swiss Editorial'],
    ['vertical-architectural', 'Vertical Architectural'],
    ['analog-precision', 'Analog Precision'],
    ['flip', 'Flip Clock'],
    ['outline', 'Outline'],
    ['ultra-condensed', 'Ultra-condensed'],
    ['minimal', 'Minimal'],
    ['glass', 'Glass'],
    ['monochrome', 'Monochrome'],
    ['apple', 'Minimaliste'],
    ['momentum', 'Momentum']
  ];
  return (
    <div className="atm-style-catalog" data-catalog="clock">
      {models.map(([id, label]) => (
        <button
          key={id}
          type="button"
          className="atm-style-tile"
          data-on={value === id ? '1' : '0'}
          data-clock={id}
          onClick={() => onChange?.(id)}
        >
          <strong>{label}</strong>
        </button>
      ))}
    </div>
  );
}
