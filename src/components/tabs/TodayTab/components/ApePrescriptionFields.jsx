/**
 * Champs d'édition de prescription — réutilise les listes canoniques Programme.
 */

import React from 'react';
import {
  PRESCRIPTION_MINUTE_OPTIONS,
  PRESCRIPTION_REP_OPTIONS,
  PRESCRIPTION_SET_OPTIONS,
  PRESCRIPTION_TIME_OPTIONS,
  buildSeriesFromEditorPrescription
} from '../../../../utils/prescriptionPickerUtils.js';

const selectClass = 'ape-panel__select';

export default function ApePrescriptionFields({ editor, onChange }) {
  const apply = (patch) => onChange({ ...editor, ...patch });
  const preview = buildSeriesFromEditorPrescription(editor);

  return (
    <div className="ape-panel__editor">
      <div className="ape-panel__editor-grid">
        <label>
          Type
          <select
            className={selectClass}
            value={editor.volumeMode}
            onChange={(e) => {
              const mode = e.target.value;
              if (mode === 'seconds') {
                apply({ volumeMode: 'seconds', setCount: 3, repsMin: 30, repsMax: 30, useRange: false });
              } else if (mode === 'minutes') {
                apply({ volumeMode: 'minutes', setCount: 1, repsMin: 1, repsMax: 1, useRange: false });
              } else {
                apply({ volumeMode: 'reps', setCount: editor.setCount || 4, repsMin: 5, repsMax: 5, useRange: false });
              }
            }}
          >
            <option value="reps">Répétitions</option>
            <option value="seconds">Secondes</option>
            <option value="minutes">Minutes</option>
          </select>
        </label>
        <label>
          Séries
          <select
            className={selectClass}
            value={editor.setCount}
            onChange={(e) => apply({ setCount: parseInt(e.target.value, 10) })}
          >
            {PRESCRIPTION_SET_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        {editor.volumeMode === 'reps' ? (
          <label>
            Reps / série
            <select
              className={selectClass}
              value={editor.repsMin}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                apply({ repsMin: v, repsMax: v, useRange: false });
              }}
            >
              {PRESCRIPTION_REP_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {editor.volumeMode === 'seconds' ? (
          <label>
            Secondes
            <select
              className={selectClass}
              value={editor.repsMin}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                apply({ repsMin: v, repsMax: v });
              }}
            >
              {PRESCRIPTION_TIME_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {editor.volumeMode === 'minutes' ? (
          <label>
            Minutes
            <select
              className={selectClass}
              value={editor.repsMin}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                apply({ repsMin: v, repsMax: v });
              }}
            >
              {PRESCRIPTION_MINUTE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <p className="ape-panel__preview-series">Format édité : <strong>{preview}</strong></p>
    </div>
  );
}
