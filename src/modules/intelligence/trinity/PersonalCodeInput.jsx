import React, { useEffect, useRef, useState } from 'react';

const DEFAULT_STYLE = {
  borderColor: 'lime',
  color: 'lime',
  fontSize: '20px',
  marginLeft: '15px',
  marginRight: '15px',
  WebkitTextSecurity: 'disc',
  backgroundColor: 'black',
  width: '45px',
  height: '45px',
  textAlign: 'center',
  fontWeight: 'bold',
  marginTop: '50px',
  fontFamily: '"Share Tech Mono", monospace',
  border: '1px solid lime',
  outline: 'none',
};

/**
 * Saisie narrative à N chiffres — pas une authentification Momentum.
 * Auto-focus, collage multi-chiffres, backspace, masquage disc.
 */
export default function PersonalCodeInput({
  fields = 3,
  onComplete,
  inputStyle,
  autoFocus = true,
  disabled = false,
}) {
  const [digits, setDigits] = useState(() => Array(fields).fill(''));
  const refs = useRef([]);
  const completedRef = useRef(false);

  const focusAt = (index) => {
    const el = refs.current[index];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const emit = (next) => {
    setDigits(next);
    const joined = next.join('');
    if (joined.length === fields && next.every((d) => d !== '')) {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete?.(joined);
      }
    }
  };

  const applyDigits = (startIndex, raw) => {
    const cleaned = String(raw).replace(/\D/g, '');
    if (!cleaned) return;
    const next = [...digits];
    for (let i = 0; i < cleaned.length && startIndex + i < fields; i += 1) {
      next[startIndex + i] = cleaned[i];
    }
    emit(next);
    focusAt(Math.min(startIndex + cleaned.length, fields - 1));
  };

  const onKeyDown = (index, e) => {
    if (disabled) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      next[index] = '';
      emit(next);
      focusAt(Math.max(0, index - 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusAt(Math.max(0, index - 1));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusAt(Math.min(fields - 1, index + 1));
    }
  };

  useEffect(() => {
    if (autoFocus && !disabled) focusAt(0);
  }, [autoFocus, disabled]);

  return (
    <div className="trinity-code-input" style={{ display: 'inline-block' }}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          value={digit}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          aria-label={`Chiffre ${index + 1} sur ${fields}`}
          maxLength={index === fields - 1 ? 1 : fields}
          disabled={disabled}
          style={{ ...DEFAULT_STYLE, ...inputStyle }}
          onFocus={(e) => e.target.select()}
          onChange={(e) => applyDigits(index, e.target.value)}
          onKeyDown={(e) => onKeyDown(index, e)}
          onPaste={(e) => {
            e.preventDefault();
            applyDigits(index, e.clipboardData.getData('text'));
          }}
        />
      ))}
    </div>
  );
}
