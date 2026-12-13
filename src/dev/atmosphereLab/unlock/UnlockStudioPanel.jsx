import React, { useMemo, useState } from 'react';
import {
  UNLOCK_LABEL_PRESETS,
  UNLOCK_MODELS,
  UNLOCK_PIN_PRESENTATIONS,
  UNLOCK_SCREEN_MODES,
  UNLOCK_TRANSITIONS,
  resolveUnlockAppearance
} from './unlockModels.js';
import UnlockButton from './UnlockButton.jsx';
import {
  exportUnlockAppearanceSafe,
  isExperimentalLockEnabled,
  resetUnlockAppearance,
  saveUnlockAppearance,
  setExperimentalLockEnabled
} from './unlockAppearanceStore.js';

function Field({ label, children, hint }) {
  return (
    <label className="atm-field">
      <span className="atm-field-label">{label}</span>
      {children}
      {hint ? <span className="atm-field-hint">{hint}</span> : null}
    </label>
  );
}

/**
 * Unlock Studio — personnalisation visuelle du déverrouillage.
 * Les réglages de sécurité renvoient vers App Lock historique (pas de double config).
 */
export default function UnlockStudioPanel({
  appearance: appearanceIn,
  onChange,
  appLock = null,
  onOpenSecuritySettings = null
}) {
  const appearance = useMemo(() => resolveUnlockAppearance(appearanceIn || {}), [appearanceIn]);
  const [tab, setTab] = useState('model');
  const [expOn, setExpOn] = useState(() => isExperimentalLockEnabled());

  const patch = (partial) => {
    const next = resolveUnlockAppearance({ ...appearance, ...partial });
    onChange?.(next);
    saveUnlockAppearance(next);
  };

  return (
    <div className="atm-unlock-studio" data-testid="atm-unlock-studio">
      <header className="atm-unlock-studio-head">
        <div>
          <strong>Unlock Studio</strong>
          <p>Apparence du déverrouillage — sécurité via App Lock existant.</p>
        </div>
        <label className="atm-chip" style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={expOn}
            onChange={(e) => {
              const on = e.target.checked;
              setExpOn(on);
              setExperimentalLockEnabled(on);
            }}
          />
          Mode expérimental réel (≠ aperçu)
        </label>
      </header>

      <p className="atm-field-hint">
        Aperçu : <code>?atmosphereLockPreview=1</code> — jamais de PIN réel. Expérimental :{' '}
        <code>?atmosphereExperimentalLock=1</code> — App Lock canonique.
      </p>

      <div className="atm-unlock-preview-stage">
        <UnlockButton appearance={appearance} previewOnly editMode={false} appLock={null} />
        <small>Aperçu isolé — ne déverrouille jamais l’application.</small>
      </div>

      <nav className="atm-unlock-tabs">
        {[
          ['model', 'Modèle'],
          ['look', 'Apparence'],
          ['type', 'Typo'],
          ['interact', 'Interaction'],
          ['motion', 'Animation'],
          ['security', 'Sécurité']
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="atm-chip"
            data-on={tab === id ? '1' : '0'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'model' ? (
        <div className="atm-unlock-models">
          <Field label="Paramètre A — Écran">
            <select
              value={appearance.screenMode || 'atmosphere'}
              onChange={(e) => patch({ screenMode: e.target.value })}
            >
              {UNLOCK_SCREEN_MODES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <p className="atm-field-hint">
            Paramètre B — bouton (ci-dessous). Paramètre C — présentation du code dans Apparence.
            Indépendants de la sécurité.
          </p>
          {Object.values(UNLOCK_MODELS).map((m) => (
            <button
              key={m.id}
              type="button"
              className="atm-unlock-model-card"
              data-on={appearance.modelId === m.id ? '1' : '0'}
              onClick={() => patch({ modelId: m.id, ...m.defaults })}
            >
              <strong>
                {m.id} · {m.label}
              </strong>
              <span>{m.description}</span>
            </button>
          ))}
          {appearance.modelId === 'U10' ? (
            <button
              type="button"
              className="atm-chip"
              onClick={() =>
                patch({
                  modelId: 'U10',
                  ...UNLOCK_MODELS.U10.defaults,
                  legacyFidelity: true,
                  pinPresentation: 'legacy'
                })
              }
            >
              Réinitialiser fidélité historique U10
            </button>
          ) : null}
          <button
            type="button"
            className="atm-chip"
            onClick={() => {
              const next = resetUnlockAppearance();
              onChange?.(next);
            }}
          >
            Réinitialiser l’apparence (pas le code)
          </button>
        </div>
      ) : null}

      {tab === 'look' ? (
        <section className="atm-studio-section">
          <Field label="Texte">
            <select
              value={appearance.labelPreset}
              onChange={(e) => patch({ labelPreset: e.target.value })}
            >
              {UNLOCK_LABEL_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
          {appearance.labelPreset === 'custom' ? (
            <Field label="Libellé personnalisé">
              <input
                value={appearance.customLabel || ''}
                onChange={(e) => patch({ customLabel: e.target.value })}
              />
            </Field>
          ) : null}
          <Field label="Surface">
            <select value={appearance.surface} onChange={(e) => patch({ surface: e.target.value })}>
              <option value="none">Absente</option>
              <option value="solid">Pleine</option>
              <option value="glass">Verre</option>
              <option value="outline">Contour</option>
            </select>
          </Field>
          <Field label="Opacité">
            <input
              type="range"
              min="0.35"
              max="1"
              step="0.01"
              value={appearance.opacity}
              onChange={(e) => patch({ opacity: Number(e.target.value) })}
            />
          </Field>
          <Field label="Flou">
            <input
              type="range"
              min="0"
              max="28"
              step="1"
              value={appearance.blur}
              onChange={(e) => patch({ blur: Number(e.target.value) })}
            />
          </Field>
          <Field label="Rayon">
            <input
              type="range"
              min="0"
              max="999"
              step="1"
              value={Math.min(999, appearance.radius)}
              onChange={(e) => patch({ radius: Number(e.target.value) })}
            />
          </Field>
          <Field label="Lueur">
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={appearance.glow}
              onChange={(e) => patch({ glow: Number(e.target.value) })}
            />
          </Field>
          <Field label="Icône">
            <select value={appearance.icon} onChange={(e) => patch({ icon: e.target.value })}>
              <option value="none">Aucune</option>
              <option value="lock">Cadenas</option>
              <option value="lock-open">Cadenas ouvert</option>
              <option value="arrow">Flèche</option>
              <option value="chevron">Chevron</option>
            </select>
          </Field>
          <Field label="Position icône">
            <select
              value={appearance.iconPosition}
              onChange={(e) => patch({ iconPosition: e.target.value })}
            >
              <option value="before">Avant</option>
              <option value="after">Après</option>
              <option value="only">Icône seule</option>
            </select>
          </Field>
          <Field label="Présentation code">
            <select
              value={appearance.pinPresentation}
              onChange={(e) => patch({ pinPresentation: e.target.value })}
            >
              {UNLOCK_PIN_PRESENTATIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
        </section>
      ) : null}

      {tab === 'type' ? (
        <section className="atm-studio-section">
          <Field label="Famille">
            <select
              value={appearance.fontFamily}
              onChange={(e) => patch({ fontFamily: e.target.value })}
            >
              <option value="'Instrument Sans', system-ui, sans-serif">Instrument Sans</option>
              <option value="'Newsreader', Georgia, serif">Newsreader</option>
              <option value="'Space Grotesk', system-ui, sans-serif">Space Grotesk</option>
              <option value="'IBM Plex Mono', monospace">IBM Plex Mono</option>
            </select>
          </Field>
          <Field label="Taille">
            <input
              type="range"
              min="11"
              max="28"
              value={appearance.fontSize}
              onChange={(e) => patch({ fontSize: Number(e.target.value) })}
            />
          </Field>
          <Field label="Graisse">
            <input
              type="range"
              min="400"
              max="700"
              step="10"
              value={appearance.fontWeight}
              onChange={(e) => patch({ fontWeight: Number(e.target.value) })}
            />
          </Field>
          <Field label="Capitalisation">
            <select
              value={appearance.textTransform}
              onChange={(e) => patch({ textTransform: e.target.value })}
            >
              <option value="none">Normale</option>
              <option value="uppercase">Majuscules</option>
              <option value="lowercase">Minuscules</option>
            </select>
          </Field>
        </section>
      ) : null}

      {tab === 'interact' ? (
        <section className="atm-studio-section">
          <Field label="Visibilité">
            <select
              value={appearance.visibility}
              onChange={(e) => patch({ visibility: e.target.value })}
            >
              <option value="always">Toujours</option>
              <option value="hover">Au survol</option>
              <option value="focus">Au focus clavier</option>
              <option value="delay">Après délai</option>
            </select>
          </Field>
          <Field label="Interaction">
            <select
              value={appearance.interaction}
              onChange={(e) => patch({ interaction: e.target.value })}
            >
              <option value="click">Clic</option>
              <option value="swipe">Glisser (avec clic de secours)</option>
            </select>
          </Field>
          <p className="atm-field-hint">
            La visibilité ne déclenche jamais un déverrouillage automatique. Accès de secours
            permanent dans le chrome Atmosphere.
          </p>
        </section>
      ) : null}

      {tab === 'motion' ? (
        <section className="atm-studio-section">
          <Field label="Animation bouton">
            <select
              value={appearance.animation}
              onChange={(e) => patch({ animation: e.target.value })}
            >
              <option value="none">Aucune</option>
              <option value="subtle">Subtile</option>
              <option value="scale">Agrandissement</option>
              <option value="glow">Lueur</option>
            </select>
          </Field>
          <Field label="Transition vers accueil">
            <select
              value={appearance.transition}
              onChange={(e) => patch({ transition: e.target.value })}
            >
              {UNLOCK_TRANSITIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} · {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Durée transition (ms)">
            <input
              type="number"
              min="0"
              max="1200"
              value={appearance.transitionMs}
              onChange={(e) => patch({ transitionMs: Number(e.target.value) })}
            />
          </Field>
        </section>
      ) : null}

      {tab === 'security' ? (
        <section className="atm-studio-section">
          <p>
            Mode actuel App Lock :{' '}
            <strong>{appLock?.record?.mode || 'indisponible dans le lab'}</strong>
          </p>
          <p className="atm-field-hint">
            Activation, modification, idle, arrière-plan et récupération restent dans les
            paramètres historiques Momentum. Aucune duplication ici.
          </p>
          <button
            type="button"
            className="atm-chip"
            data-on="1"
            onClick={() => onOpenSecuritySettings?.()}
          >
            Ouvrir les réglages App Lock
          </button>
          <details style={{ marginTop: 12 }}>
            <summary>Export apparence (sans secrets)</summary>
            <pre className="atm-pre">{JSON.stringify(exportUnlockAppearanceSafe(appearance), null, 2)}</pre>
          </details>
        </section>
      ) : null}
    </div>
  );
}
