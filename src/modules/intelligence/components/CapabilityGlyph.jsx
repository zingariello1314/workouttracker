import React from 'react';

/** Illustrations conceptuelles — une idée précise par capacité. */
export default function CapabilityGlyph({ id, size = 48 }) {
  const stroke = 'currentColor';
  if (id === 'understand') {
    /* Explorer et relier */
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
        <circle cx="16" cy="18" r="5.5" fill="none" stroke={stroke} strokeWidth="1.15" opacity="0.85" />
        <circle cx="34" cy="16" r="4" fill="none" stroke={stroke} strokeWidth="1.05" opacity="0.7" />
        <circle cx="28" cy="32" r="6" fill="none" stroke={stroke} strokeWidth="1.15" opacity="0.8" />
        <path d="M20.5 20.5 L25.5 28.5" stroke={stroke} strokeWidth="0.95" opacity="0.55" />
        <path d="M30.5 19 L30 26.5" stroke={stroke} strokeWidth="0.9" opacity="0.45" />
        <path d="M20 16 H29.5" stroke={stroke} strokeWidth="0.85" opacity="0.4" />
        <circle cx="16" cy="18" r="1.4" fill={stroke} opacity="0.65" />
        <circle cx="28" cy="32" r="1.5" fill={stroke} opacity="0.55" />
      </svg>
    );
  }
  if (id === 'analyze') {
    /* Décomposer et interpréter */
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
        <rect x="8" y="10" width="14" height="28" rx="1" fill="none" stroke={stroke} strokeWidth="1.05" opacity="0.55" />
        <path d="M12 18 H22 M12 24 H20 M12 30 H18" stroke={stroke} strokeWidth="0.85" opacity="0.45" />
        <path
          d="M28 34 L32 14 L36 26 L40 12"
          fill="none"
          stroke={stroke}
          strokeWidth="1.2"
          opacity="0.9"
        />
        <circle cx="32" cy="14" r="1.8" fill={stroke} opacity="0.7" />
        <circle cx="40" cy="12" r="1.5" fill={stroke} opacity="0.55" />
        <path d="M28 38 H42" stroke={stroke} strokeWidth="0.7" opacity="0.3" />
      </svg>
    );
  }
  if (id === 'act') {
    /* Transformer avec autorisation */
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
        <path
          d="M10 30 L24 8 L38 30"
          fill="none"
          stroke={stroke}
          strokeWidth="1.2"
          opacity="0.85"
        />
        <path d="M16 30 L24 16 L32 30" fill="none" stroke={stroke} strokeWidth="0.95" opacity="0.5" />
        <rect x="18" y="30" width="12" height="8" rx="1" fill="none" stroke={stroke} strokeWidth="1" opacity="0.7" />
        <circle cx="24" cy="34" r="1.6" fill={stroke} opacity="0.65" />
        <path d="M14 38 H34" stroke={stroke} strokeWidth="0.75" opacity="0.35" />
      </svg>
    );
  }
  /* Mémoriser — conserver et organiser */
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <ellipse cx="24" cy="14" rx="12" ry="5" fill="none" stroke={stroke} strokeWidth="1.05" opacity="0.75" />
      <path
        d="M12 14 V30 C12 34 16 36 24 36 S36 34 36 30 V14"
        fill="none"
        stroke={stroke}
        strokeWidth="1.1"
        opacity="0.8"
      />
      <ellipse cx="24" cy="30" rx="12" ry="5" fill="none" stroke={stroke} strokeWidth="1" opacity="0.45" />
      <path d="M16 20 H32 M16 25 H28" stroke={stroke} strokeWidth="0.8" opacity="0.4" />
      <circle cx="24" cy="14" r="1.3" fill={stroke} opacity="0.55" />
    </svg>
  );
}
