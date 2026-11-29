import React from 'react';

/** Illustrations procédurales SVG — conceptuelles, pas des métriques. */
export default function CapabilityGlyph({ id, size = 48 }) {
  const stroke = 'currentColor';
  if (id === 'understand') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
        <path d="M8 30 L18 14 L28 26 L40 10" fill="none" stroke={stroke} strokeWidth="1.2" opacity="0.85" />
        <circle cx="18" cy="14" r="2.2" fill={stroke} opacity="0.7" />
        <circle cx="28" cy="26" r="1.6" fill={stroke} opacity="0.55" />
        <path d="M10 36 H38" stroke={stroke} strokeWidth="0.8" opacity="0.35" />
      </svg>
    );
  }
  if (id === 'analyze') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
        <path d="M6 34 C14 34, 16 12, 24 12 S34 34, 42 22" fill="none" stroke={stroke} strokeWidth="1.15" />
        <path d="M10 38 H38" stroke={stroke} strokeWidth="0.7" opacity="0.3" />
        {[12, 20, 28, 36].map((x, i) => (
          <rect key={x} x={x} y={28 - i * 3} width="3" height={6 + i * 2} fill={stroke} opacity={0.35 + i * 0.1} />
        ))}
      </svg>
    );
  }
  if (id === 'act') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
        <path d="M12 28 L24 10 L36 28 Z" fill="none" stroke={stroke} strokeWidth="1.1" />
        <path d="M18 28 L24 18 L30 28" fill="none" stroke={stroke} strokeWidth="0.9" opacity="0.55" />
        <circle cx="24" cy="34" r="3" fill="none" stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <ellipse cx="24" cy="24" rx="14" ry="10" fill="none" stroke={stroke} strokeWidth="1" opacity="0.5" />
      <ellipse cx="24" cy="24" rx="9" ry="6" fill="none" stroke={stroke} strokeWidth="1" opacity="0.7" />
      <ellipse cx="24" cy="24" rx="4" ry="2.5" fill={stroke} opacity="0.55" />
      <path d="M10 18 Q24 8 38 18" fill="none" stroke={stroke} strokeWidth="0.7" opacity="0.4" />
    </svg>
  );
}
