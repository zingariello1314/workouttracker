import React, { useEffect, useMemo, useState } from 'react';
import {
  WIDGET_TYPES,
  createDefaultScene,
  defaultItem,
  describeCollision,
  detectCollisions,
  exportSceneSafe
} from './sceneSchema';
import { listWidgetTypes } from './widgetRegistry';
import {
  LYRIC_FONT_OPTIONS,
  LYRIC_STYLE_META,
  getStylePrefs,
  lyricsStatusLabel,
  setStylePrefs
} from './lyricsStylePrefs';
import WallpaperStudioPanel from './WallpaperStudioPanel';
import { DATE_FORMAT_OPTIONS } from './DateFace';
import UnlockStudioPanel from './unlock/UnlockStudioPanel';
import { UNLOCK_MODELS } from './unlock/unlockModels';
import LoadingStudioPanel from './loading/LoadingStudioPanel';
import { loadLoadingAppearance, saveLoadingAppearance } from './loading/loadingAppearanceStore';

const PRESETS = [
  'ambient',
  'music',
  'lyrics-focus',
  'cover-focus',
  'training',
  'analytics',
  'custom'
];

const OFFSET_CHIPS = [-250, -100, -50, 50, 100, 250];

function Field({ label, children, hint }) {
  return (
    <label className="atm-field">
      <span className="atm-field-label">{label}</span>
      {children}
      {hint ? <span className="atm-field-hint">{hint}</span> : null}
    </label>
  );
}

function SliderRow({ label, value, min, max, step = 1, onChange, unit = '', onReset }) {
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

function fmtMs(ms) {
  if (ms == null || !Number.isFinite(ms)) return '—';
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export default function SceneStudio({
  pack,
  scene,
  selectedItemId,
  onSelectItem,
  onChangePack,
  onChangeScene,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  lyricsDiag,
  clockSnap,
  dirty,
  onClose,
  onSave,
  onSaveAndClose,
  onDiscardAndClose,
  onExitLab,
  unlockAppearance = null,
  onUnlockAppearanceChange = null,
  appLock = null
}) {
  const [tab, setTab] = useState('layers');
  const [devDiag, setDevDiag] = useState(false);
  // INSPECTOR-01 — ouvrir l’inspecteur dès qu’un module est sélectionné
  useEffect(() => {
    if (selectedItemId) setTab('inspect');
  }, [selectedItemId]);
  const [importMsg, setImportMsg] = useState('');
  const [loadingAppearance, setLoadingAppearance] = useState(() => loadLoadingAppearance());
  const item = scene?.items?.find((i) => i.id === selectedItemId) || null;
  const types = useMemo(() => listWidgetTypes({ includeDemo: true }), []);
  const collisions = useMemo(() => detectCollisions(scene?.items || []), [scene?.items]);

  const patchItem = (partial) => {
    if (!item) return;
    onChangeScene({
      ...scene,
      items: scene.items.map((it) => (it.id === item.id ? { ...it, ...partial } : it))
    });
  };

  const patchProps = (partial) => {
    if (!item) return;
    patchItem({ props: { ...item.props, ...partial } });
  };

  const patchBg = (partial) => {
    onChangeScene({ ...scene, background: { ...scene.background, ...partial } });
  };

  const reorderLayer = (id, dir) => {
    const sorted = [...scene.items].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    const idx = sorted.findIndex((i) => i.id === id);
    if (idx < 0) return;
    const swapWith = dir === 'up' ? idx + 1 : idx - 1;
    if (swapWith < 0 || swapWith >= sorted.length) return;
    const a = sorted[idx];
    const b = sorted[swapWith];
    const za = a.zIndex || 10;
    const zb = b.zIndex || 10;
    onChangeScene({
      ...scene,
      items: scene.items.map((it) => {
        if (it.id === a.id) return { ...it, zIndex: zb === za ? za + (dir === 'up' ? 1 : -1) : zb };
        if (it.id === b.id) return { ...it, zIndex: za };
        return it;
      })
    });
  };

  return (
    <aside className="atm-studio" data-testid="atmosphere-scene-studio">
      <header className="atm-studio-head">
        <div className="atm-studio-title">
          <h2>Scene Studio</h2>
          <input
            className="atm-scene-name"
            value={scene.name}
            onChange={(e) => onChangeScene({ ...scene, name: e.target.value })}
            aria-label="Nom de la scène"
          />
          {dirty ? <span className="atm-badge atm-badge-warn">Modifié</span> : <span className="atm-badge">Enregistré</span>}
        </div>
        <div className="atm-studio-toolbar">
          <button type="button" className="atm-btn" disabled={!canUndo} onClick={onUndo}>
            Annuler
          </button>
          <button type="button" className="atm-btn" disabled={!canRedo} onClick={onRedo}>
            Rétablir
          </button>
          <button type="button" className="atm-btn" onClick={onClose} data-testid="atm-studio-close">
            Fermer
          </button>
        </div>
      </header>

      <nav className="atm-studio-tabs" aria-label="Sections studio">
        {[
          ['scenes', 'Scènes'],
          ['layers', 'Calques'],
          ['library', 'Éléments'],
          ['wallpaper', 'Fonds'],
          ['unlock', 'Déverrouillage'],
          ['loading', 'Chargement'],
          ['inspect', 'Inspecteur'],
          ['lyrics', 'Paroles']
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className="atm-tab"
            data-on={tab === id ? '1' : '0'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="atm-studio-scroll">
      {collisions.length ? (
        <div className="atm-collision-banner" role="status">
          <strong>
            {collisions.length} chevauchement{collisions.length > 1 ? 's' : ''} détecté
            {collisions.length > 1 ? 's' : ''}
          </strong>
          {collisions.slice(0, 3).map((hit) => {
            const d = describeCollision(hit);
            return (
              <button
                key={d.ids.join('-')}
                type="button"
                className="atm-collision-item"
                onClick={() => onSelectItem(d.ids[0])}
              >
                {d.message}
              </button>
            );
          })}
          <span className="atm-field-hint">Volontaire ? Ignorez ou verrouillez les calques.</span>
        </div>
      ) : null}

      {tab === 'scenes' ? (
        <section className="atm-studio-section">
          <h3>Bibliothèque de scènes</h3>
          <div className="atm-scene-cards">
            {pack.scenes.map((s) => (
              <button
                key={s.id}
                type="button"
                className="atm-scene-card"
                data-on={pack.activeSceneId === s.id ? '1' : '0'}
                onClick={() => onChangePack({ ...pack, activeSceneId: s.id })}
              >
                <span className="atm-scene-card-preview" data-preset={s.preset || 'custom'} />
                <strong>{s.name}</strong>
                <small>{s.preset || 'custom'}</small>
              </button>
            ))}
          </div>
          <div className="atm-chip-row">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                className="atm-chip"
                onClick={() => {
                  const s = createDefaultScene(p);
                  onChangePack({
                    ...pack,
                    scenes: [...pack.scenes, s],
                    activeSceneId: s.id
                  });
                }}
              >
                + {p}
              </button>
            ))}
          </div>
          <Field label="Scène de lancement">
            <select
              className="atm-select"
              value={pack.launchSceneId || ''}
              onChange={(e) => onChangePack({ ...pack, launchSceneId: e.target.value })}
            >
              {pack.scenes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Auto à la lecture" hint="Priorité manuelle si verrouillée">
            <select
              className="atm-select"
              value={pack.onPlaySceneId || ''}
              onChange={(e) =>
                onChangePack({ ...pack, onPlaySceneId: e.target.value || null })
              }
            >
              <option value="">— aucune —</option>
              {pack.scenes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        </section>
      ) : null}

      {tab === 'library' ? (
        <section className="atm-studio-section">
          <h3>Ajouter un élément</h3>
          <div className="atm-lib-grid">
            {types.map((t) => (
              <button
                key={t.id}
                type="button"
                className="atm-lib-tile"
                data-demo={t.demoOnly ? '1' : '0'}
                onClick={() => {
                  const maxZ = Math.max(0, ...scene.items.map((i) => i.zIndex || 0));
                  const it = defaultItem(t.id, {
                    props: t.demoOnly ? { demo: true } : {},
                    zIndex: maxZ + 1,
                    x: 0.5,
                    y: 0.45
                  });
                  onChangeScene({ ...scene, items: [...scene.items, it] });
                  onSelectItem(it.id);
                  setTab('inspect');
                }}
              >
                <strong>{t.label}</strong>
                {t.demoOnly ? <small>A3</small> : <small>{t.id}</small>}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {tab === 'layers' ? (
        <section className="atm-studio-section">
          <h3>Calques</h3>
          <ul className="atm-layer-list">
            {[...scene.items]
              .sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0))
              .map((it, order) => (
                <li key={it.id} className="atm-layer-row" data-on={selectedItemId === it.id ? '1' : '0'}>
                  <button type="button" className="atm-layer-select" onClick={() => onSelectItem(it.id)}>
                    <span className="atm-layer-name">
                      {WIDGET_TYPES[it.type]?.label || it.type}
                      {it.visible === false ? ' (masqué)' : ''}
                      {it.locked ? ' · verrouillé' : ''}
                    </span>
                    <span className="atm-layer-meta">plan {order + 1}</span>
                  </button>
                  <div className="atm-layer-actions">
                    <button type="button" className="atm-icon-btn" title="Avant" onClick={() => reorderLayer(it.id, 'up')}>
                      ↑
                    </button>
                    <button type="button" className="atm-icon-btn" title="Arrière" onClick={() => reorderLayer(it.id, 'down')}>
                      ↓
                    </button>
                    <button
                      type="button"
                      className="atm-icon-btn"
                      title="Visible"
                      onClick={() =>
                        onChangeScene({
                          ...scene,
                          items: scene.items.map((x) =>
                            x.id === it.id ? { ...x, visible: x.visible === false } : x
                          )
                        })
                      }
                    >
                      {it.visible === false ? '○' : '●'}
                    </button>
                  </div>
                </li>
              ))}
          </ul>
        </section>
      ) : null}

      {tab === 'wallpaper' ? (
        <WallpaperStudioPanel background={scene.background} onPatch={patchBg} />
      ) : null}

      {tab === 'unlock' ? (
        <UnlockStudioPanel
          appearance={unlockAppearance}
          onChange={onUnlockAppearanceChange}
          appLock={appLock}
          onOpenSecuritySettings={() => {
            window.location.href = '/?openAppLockSettings=1';
          }}
        />
      ) : null}

      {tab === 'loading' ? (
        <LoadingStudioPanel
          appearance={loadingAppearance}
          onChange={(next) => {
            const saved = saveLoadingAppearance(next);
            setLoadingAppearance(saved);
          }}
        />
      ) : null}

      {(tab === 'inspect' || (tab === 'layers' && item)) && item ? (
        <section className="atm-studio-section">
          <h3>Inspecteur · {WIDGET_TYPES[item.type]?.label || item.type}</h3>
          <div className="atm-chip-row">
            <button
              type="button"
              className="atm-chip"
              data-on={item.visible !== false ? '1' : '0'}
              onClick={() => patchItem({ visible: item.visible === false })}
            >
              Visible
            </button>
            <button
              type="button"
              className="atm-chip"
              data-on={item.locked ? '1' : '0'}
              onClick={() => patchItem({ locked: !item.locked })}
            >
              Verrouiller
            </button>
            <button
              type="button"
              className="atm-chip atm-chip-danger"
              onClick={() =>
                onChangeScene({ ...scene, items: scene.items.filter((i) => i.id !== item.id) })
              }
            >
              Supprimer
            </button>
          </div>
          <SliderRow
            label="X"
            value={Math.round(item.x * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patchItem({ x: v / 100 })}
          />
          <SliderRow
            label="Y"
            value={Math.round(item.y * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patchItem({ y: v / 100 })}
          />
          <SliderRow
            label="Largeur"
            value={Math.round(item.w * 100)}
            min={8}
            max={95}
            unit="%"
            onChange={(v) => patchItem({ w: v / 100 })}
          />
          <SliderRow
            label="Hauteur"
            value={Math.round(item.h * 100)}
            min={6}
            max={90}
            unit="%"
            onChange={(v) => patchItem({ h: v / 100 })}
          />

          {item.type === 'clock' ? (
            <>
              <Field label="Modèle">
                <select
                  className="atm-select"
                  value={item.props?.model || 'monumental'}
                  onChange={(e) => patchProps({ model: e.target.value })}
                >
                  <option value="monumental">Monumentale</option>
                  <option value="apple">Minimaliste</option>
                  <option value="editorial">Éditoriale</option>
                  <option value="vertical">Verticale</option>
                  <option value="vertical-rotated">Verticale tournée</option>
                  <option value="momentum">Momentum</option>
                </select>
              </Field>
              <Field label="Adaptation">
                <select
                  className="atm-select"
                  value={item.props?.sizingMode || 'auto'}
                  onChange={(e) => patchProps({ sizingMode: e.target.value })}
                >
                  <option value="auto">Ajustement automatique</option>
                  <option value="free">Libre (largeur/hauteur)</option>
                  <option value="preserve">Proportions conservées</option>
                  <option value="manual">Taille typo manuelle</option>
                </select>
              </Field>
              {(item.props?.sizingMode || 'auto') === 'manual' ? (
                <SliderRow
                  label="Taille"
                  value={item.props?.fontPx || 140}
                  min={48}
                  max={220}
                  unit="px"
                  onChange={(v) => patchProps({ fontPx: v })}
                />
              ) : null}
              <Field label="Secondes">
                <button
                  type="button"
                  className="atm-chip"
                  data-on={item.props?.showSeconds ? '1' : '0'}
                  onClick={() => patchProps({ showSeconds: !item.props?.showSeconds })}
                >
                  Afficher
                </button>
              </Field>
            </>
          ) : null}

          {item.type === 'date' ? (
            <>
              <Field label="Format">
                <select
                  className="atm-select"
                  value={item.props?.format || 'long'}
                  onChange={(e) => patchProps({ format: e.target.value })}
                >
                  {DATE_FORMAT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Alignement">
                <select
                  className="atm-select"
                  value={item.props?.align || 'center'}
                  onChange={(e) => patchProps({ align: e.target.value })}
                >
                  <option value="left">Gauche</option>
                  <option value="center">Centre</option>
                  <option value="right">Droite</option>
                </select>
              </Field>
            </>
          ) : null}

          {item.type === 'calendar' ? (
            <>
              <details open className="atm-inspect-section">
                <summary>Apparence & densité</summary>
                <Field label="Densité en-tête (toujours accessible)">
                  <select
                    className="atm-select"
                    value={item.props?.headerMode || 'standard'}
                    onChange={(e) => patchProps({ headerMode: e.target.value })}
                    data-testid="atm-cal-header-mode"
                  >
                    <option value="compact">Compact</option>
                    <option value="standard">Standard</option>
                    <option value="detailed">Détaillé</option>
                  </select>
                </Field>
                <Field label="Surface">
                  <select
                    className="atm-select"
                    value={item.props?.surface || 'glass'}
                    onChange={(e) => patchProps({ surface: e.target.value })}
                  >
                    <option value="glass">Verre</option>
                    <option value="none">Sans surface</option>
                    <option value="solid">Unie</option>
                  </select>
                </Field>
              </details>
              <details open className="atm-inspect-section">
                <summary>Composition</summary>
              <Field label="Mois civils">
                <select
                  className="atm-select"
                  value={item.props?.monthCount || 1}
                  onChange={(e) => patchProps({ monthCount: Number(e.target.value) })}
                >
                  <option value={1}>1 mois</option>
                  <option value={2}>2 mois</option>
                  <option value={3}>3 mois</option>
                  <option value={4}>4 mois</option>
                  <option value={6}>6 mois</option>
                  <option value={8}>8 mois</option>
                </select>
              </Field>
              <Field label="Présentation">
                <select
                  className="atm-select"
                  value={item.props?.view || 'sport'}
                  onChange={(e) => patchProps({ view: e.target.value })}
                >
                  <option value="sport">Calendrier Sport</option>
                  <option value="heatmap">Heatmap</option>
                  <option value="stats">Récapitulatif</option>
                </select>
              </Field>
              </details>
              <details className="atm-inspect-section">
                <summary>Contenu & source</summary>
                <Field label="Statistiques">
                  <select
                    className="atm-select"
                    value={item.props?.statsMode || 'sessions'}
                    onChange={(e) => patchProps({ statsMode: e.target.value })}
                  >
                    <option value="none">Masquées</option>
                    <option value="sessions">Séances</option>
                    <option value="sessions-reps">Séances + reps</option>
                    <option value="all">Toutes</option>
                  </select>
                </Field>
                <p className="atm-field-hint">
                  Source Sport : identité Auth Momentum. Densité Compact/Standard/Détaillé toujours
                  modifiable ici (CAL-32 / UX-REV-01).
                </p>
              </details>
            </>
          ) : null}

          {item.type === 'player' ? (
            <>
              <Field label="Format">
                <select
                  className="atm-select"
                  value={item.props?.layout || 'floating'}
                  onChange={(e) => patchProps({ layout: e.target.value })}
                >
                  <option value="floating">Flottant</option>
                  <option value="cover">Pochette dominante</option>
                  <option value="minimal">Minimal</option>
                  <option value="compact">Compact</option>
                  <option value="editorial">Éditorial</option>
                  <option value="vertical">Vertical</option>
                </select>
              </Field>
              <Field label="Source musicale">
                <span className="atm-field-hint">
                  Utiliser « Connexion musicale » dans la barre d&apos;interface — indépendant de la
                  scène.
                </span>
              </Field>
            </>
          ) : null}

          {item.type === 'sessionToday' ? (
            <>
              <Field label="Détail">
                <select
                  className="atm-select"
                  value={item.props?.detail || 'auto'}
                  onChange={(e) => patchProps({ detail: e.target.value })}
                >
                  <option value="auto">Auto (selon taille)</option>
                  <option value="compact">Compact</option>
                  <option value="standard">Standard</option>
                  <option value="extended">Étendu (séries)</option>
                </select>
              </Field>
              <Field label="Surface">
                <select
                  className="atm-select"
                  value={item.props?.surface || 'glass'}
                  onChange={(e) => patchProps({ surface: e.target.value })}
                >
                  <option value="glass">Verre</option>
                  <option value="none">Sans surface</option>
                  <option value="solid">Unie</option>
                </select>
              </Field>
            </>
          ) : null}

          {item.type === 'challenges' ? (
            <>
              <Field label="Terminés">
                <label className="atm-check">
                  <input
                    type="checkbox"
                    checked={Boolean(item.props?.showCompleted)}
                    onChange={(e) => patchProps({ showCompleted: e.target.checked })}
                  />
                  Afficher les défis terminés
                </label>
              </Field>
              <Field label="Surface">
                <select
                  className="atm-select"
                  value={item.props?.surface || 'glass'}
                  onChange={(e) => patchProps({ surface: e.target.value })}
                >
                  <option value="glass">Verre</option>
                  <option value="none">Sans surface</option>
                  <option value="solid">Unie</option>
                </select>
              </Field>
            </>
          ) : null}

          {item.type === 'gtg' ? (
            <Field label="Surface">
              <select
                className="atm-select"
                value={item.props?.surface || 'glass'}
                onChange={(e) => patchProps({ surface: e.target.value })}
              >
                <option value="glass">Verre</option>
                <option value="none">Sans surface</option>
                <option value="solid">Unie</option>
              </select>
            </Field>
          ) : null}

          {item.type === 'unlockButton' ? (
            <>
              <Field label="Modèle">
                <select
                  className="atm-select"
                  value={item.props?.modelId || item.variant || 'U02'}
                  onChange={(e) => {
                    const modelId = e.target.value;
                    const defaults = UNLOCK_MODELS[modelId]?.defaults || {};
                    patchItem({
                      variant: modelId,
                      props: { ...item.props, modelId, appearance: { ...defaults, modelId } }
                    });
                    onUnlockAppearanceChange?.({ ...unlockAppearance, modelId, ...defaults });
                  }}
                >
                  {Object.values(UNLOCK_MODELS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id} · {m.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Aperçu seul (ne navigue pas)">
                <input
                  type="checkbox"
                  checked={Boolean(item.props?.previewOnly)}
                  onChange={(e) => patchProps({ previewOnly: e.target.checked })}
                />
              </Field>
              <p className="atm-field-hint">
                Personnalisation complète dans l’onglet Déverrouillage. Sécurité = App Lock.
              </p>
            </>
          ) : null}

          {item.type === 'edge' ? (
            <>
              <Field label="Style lumière">
                <select
                  className="atm-select"
                  value={item.props?.style || 'ambient'}
                  onChange={(e) => patchProps({ style: e.target.value })}
                >
                  <option value="ambient">Ambient</option>
                  <option value="pulse">Pulse</option>
                  <option value="liquid">Liquid</option>
                  <option value="liquid-wave">Liquid-Wave</option>
                  <option value="aurora">Aurora</option>
                  <option value="spectrum">Spectrum</option>
                  <option value="minimal">Minimal</option>
                </select>
              </Field>
              <SliderRow
                label="Intensité"
                value={Math.round((item.props?.intensity ?? 0.8) * 100)}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => patchProps({ intensity: v / 100 })}
              />
              <SliderRow
                label="Attaque"
                value={Math.round(item.props?.attackMs ?? 90)}
                min={20}
                max={400}
                unit="ms"
                onChange={(v) => patchProps({ attackMs: v })}
              />
              <SliderRow
                label="Relâche"
                value={Math.round(item.props?.releaseMs ?? 420)}
                min={80}
                max={1200}
                unit="ms"
                onChange={(v) => patchProps({ releaseMs: v })}
              />
              <SliderRow
                label="Diffusion"
                value={Math.round((item.props?.diffusion ?? 0.55) * 100)}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => patchProps({ diffusion: v / 100 })}
              />
              <SliderRow
                label="Spatial"
                value={Math.round((item.props?.spatial ?? 0.45) * 100)}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => patchProps({ spatial: v / 100 })}
              />
            </>
          ) : null}

          {item.type === 'coverFlow' ? (
            <>
              <Field label="Mode">
                <select
                  className="atm-select"
                  value={item.props?.mode || 'flow'}
                  onChange={(e) => patchProps({ mode: e.target.value })}
                >
                  <option value="solo">Pochette unique</option>
                  <option value="flow">Cover Flow</option>
                  <option value="history">Historique</option>
                </select>
              </Field>
              <Field label="Pochette">
                <select
                  className="atm-select"
                  value={item.props?.fitMode || 'cover'}
                  onChange={(e) => patchProps({ fitMode: e.target.value })}
                >
                  <option value="cover">Crop volontaire</option>
                  <option value="contain">Pochette entière</option>
                </select>
              </Field>
            </>
          ) : null}
        </section>
      ) : null}

      {tab === 'lyrics' || (tab === 'inspect' && item?.type === 'lyrics') ? (
        <section className="atm-studio-section">
          <h3>Lyrics Studio</h3>
          {item?.type === 'lyrics' ? (
            <>
              <div className="atm-lyrics-primary-actions">
                <button
                  type="button"
                  className="atm-btn atm-btn-primary"
                  data-testid="lyrics-search-sync"
                  onClick={() => {
                    let allow = Boolean(item.props?.allowLrclib);
                    if (!allow) {
                      const ok = window.confirm(
                        'Autoriser LRCLIB ? Titre et artiste seront envoyés à lrclib.net (opt-in explicite).'
                      );
                      if (!ok) return;
                      allow = true;
                    }
                    patchProps({
                      allowLrclib: allow,
                      autoSync: true,
                      searchNonce: Date.now()
                    });
                  }}
                >
                  Rechercher et synchroniser
                </button>
                <p className="atm-lyrics-status-line" data-testid="lyrics-status-label">
                  {lyricsStatusLabel({
                    status: lyricsDiag?.status,
                    kind: lyricsDiag?.kind,
                    hasMedia: lyricsDiag?.hasMedia !== false,
                    candidateCount: lyricsDiag?.candidates?.length || 0
                  })}
                </p>
              </div>

              <div className="atm-chip-row">
                <button
                  type="button"
                  className="atm-chip"
                  data-on={item.props?.allowLrclib ? '1' : '0'}
                  onClick={() => {
                    if (!item.props?.allowLrclib) {
                      const ok = window.confirm(
                        'Autoriser LRCLIB ? Titre et artiste seront envoyés à lrclib.net (opt-in explicite).'
                      );
                      if (!ok) return;
                    }
                    patchProps({ allowLrclib: !item.props?.allowLrclib });
                  }}
                >
                  Source LRCLIB
                </button>
                <button
                  type="button"
                  className="atm-chip"
                  data-on={item.props?.autoSync !== false ? '1' : '0'}
                  onClick={() => patchProps({ autoSync: item.props?.autoSync === false })}
                >
                  Auto au changement
                </button>
              </div>

              <Field label="Fichier LRC local">
                <input
                  type="file"
                  accept=".lrc,text/plain"
                  className="atm-file"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    patchProps({ localLrcText: await f.text() });
                  }}
                />
              </Field>

              <div className="atm-chip-row">
                {OFFSET_CHIPS.map((ms) => (
                  <button
                    key={ms}
                    type="button"
                    className="atm-chip"
                    onClick={() =>
                      patchProps({ userOffsetMs: (item.props?.userOffsetMs || 0) + ms })
                    }
                  >
                    {ms > 0 ? `+${ms}` : ms} ms
                  </button>
                ))}
                <button type="button" className="atm-chip" onClick={() => patchProps({ userOffsetMs: 0 })}>
                  Reset
                </button>
              </div>
              <SliderRow
                label="Offset (négatif = plus tôt)"
                value={item.props?.userOffsetMs || 0}
                min={-2000}
                max={2000}
                step={10}
                unit="ms"
                onChange={(v) => patchProps({ userOffsetMs: v })}
                onReset={() => patchProps({ userOffsetMs: 0 })}
              />

              {lyricsDiag?.candidates?.length ? (
                <div className="atm-cand-list">
                  <h4>Versions disponibles</h4>
                  {lyricsDiag.candidates.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="atm-cand"
                      data-on={String(item.props?.preferredCandidateId) === String(c.id) ? '1' : '0'}
                      onClick={() => patchProps({ preferredCandidateId: c.id })}
                    >
                      <strong>
                        {c.title} · {c.artist}
                      </strong>
                      <small>
                        {c.synced ? 'sync' : 'statique'} · score {c.score}
                        {c.album ? ` · ${c.album}` : ''}
                      </small>
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="atm-style-grid">
                {LYRIC_STYLE_META.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="atm-style-tile"
                    data-on={(item.props?.model || 'flow') === s.id ? '1' : '0'}
                    onClick={() => {
                      const next = setStylePrefs(item.props || {}, s.id, {});
                      patchItem({ props: { ...next, model: s.id } });
                    }}
                  >
                    <span className="atm-style-sample" style={{ fontFamily: s.font }}>
                      {s.sample}
                    </span>
                    <strong>{s.label}</strong>
                    <small>{s.blurb}</small>
                  </button>
                ))}
              </div>

              <Field label="Police de ce style">
                <select
                  className="atm-select"
                  value={getStylePrefs(item.props, item.props?.model || 'flow').fontFamily}
                  onChange={(e) =>
                    patchItem({
                      props: setStylePrefs(item.props || {}, item.props?.model || 'flow', {
                        fontFamily: e.target.value
                      })
                    })
                  }
                >
                  {LYRIC_FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Contraste">
                <select
                  className="atm-select"
                  value={item.props?.contrastMode || 'adaptive'}
                  onChange={(e) => patchProps({ contrastMode: e.target.value })}
                >
                  <option value="adaptive">Automatique</option>
                  <option value="palette">Palette musicale</option>
                  <option value="bw">Blanc / noir</option>
                  <option value="manual">Manuel</option>
                  <option value="veil">Voile</option>
                  <option value="shadow">Ombre</option>
                  <option value="outline">Contour</option>
                  <option value="none">Aucun</option>
                </select>
              </Field>

              <Field label="Couleur phrase active">
                <input
                  type="color"
                  className="atm-color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(item.props?.colorActive || '')
                      ? item.props.colorActive
                      : '#f5f0e8'
                  }
                  onChange={(e) =>
                    patchProps({ colorActive: e.target.value, contrastMode: 'manual' })
                  }
                />
              </Field>
              <Field label="Couleur phrases secondaires">
                <input
                  type="color"
                  className="atm-color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(item.props?.colorSecondary || '')
                      ? item.props.colorSecondary
                      : '#c8c2b8'
                  }
                  onChange={(e) => patchProps({ colorSecondary: e.target.value })}
                />
              </Field>

              <SliderRow
                label="Opacité active"
                value={Math.round((item.props?.opacityActive ?? 1) * 100)}
                min={20}
                max={100}
                unit="%"
                onChange={(v) => patchProps({ opacityActive: v / 100 })}
                onReset={() => patchProps({ opacityActive: 1 })}
              />
              <SliderRow
                label="Opacité secondaires"
                value={Math.round((item.props?.opacitySecondary ?? 0.38) * 100)}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => patchProps({ opacitySecondary: v / 100 })}
                onReset={() => patchProps({ opacitySecondary: 0.38 })}
              />
              <SliderRow
                label="Flou secondaires"
                value={Number(item.props?.blurSecondary ?? 0.4)}
                min={0}
                max={8}
                step={0.1}
                unit="px"
                onChange={(v) => patchProps({ blurSecondary: v })}
                onReset={() => patchProps({ blurSecondary: 0.4 })}
              />

              <h4 className="atm-subhead">Surface (indépendante du texte)</h4>
              <SliderRow
                label="Opacité surface"
                value={Math.round((item.props?.surfaceOpacity ?? 0.42) * 100)}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => patchProps({ surfaceOpacity: v / 100 })}
                onReset={() => patchProps({ surfaceOpacity: 0 })}
              />
              <SliderRow
                label="Flou surface"
                value={Number(item.props?.surfaceBlur ?? 14)}
                min={0}
                max={40}
                unit="px"
                onChange={(v) => patchProps({ surfaceBlur: v })}
                onReset={() => patchProps({ surfaceBlur: 14 })}
              />
              <SliderRow
                label="Rayon surface"
                value={Number(item.props?.surfaceRadius ?? 18)}
                min={0}
                max={48}
                unit="px"
                onChange={(v) => patchProps({ surfaceRadius: v })}
              />
              <Field label="Couleur surface">
                <input
                  type="color"
                  className="atm-color"
                  value={
                    /^#[0-9a-fA-F]{6}$/.test(item.props?.surfaceColor || '')
                      ? item.props.surfaceColor
                      : '#1a1410'
                  }
                  onChange={(e) => patchProps({ surfaceColor: e.target.value })}
                />
              </Field>
            </>
          ) : (
            <p className="atm-muted">Sélectionnez le calque Paroles pour régler le style.</p>
          )}

          <div className="atm-user-diag">
            <h4>État des paroles</h4>
            <dl className="atm-diag-dl">
              <div>
                <dt>Résumé</dt>
                <dd>
                  {lyricsStatusLabel({
                    status: lyricsDiag?.status,
                    kind: lyricsDiag?.kind,
                    hasMedia: lyricsDiag?.hasMedia !== false,
                    candidateCount: lyricsDiag?.candidates?.length || 0
                  })}
                </dd>
              </div>
              <div>
                <dt>Source</dt>
                <dd>{lyricsDiag?.source || '—'}</dd>
              </div>
              <div>
                <dt>État</dt>
                <dd>{lyricsDiag?.status || '—'}</dd>
              </div>
              <div>
                <dt>Correspondance</dt>
                <dd>{lyricsDiag?.matchNote || '—'}</dd>
              </div>
              <div>
                <dt>Position</dt>
                <dd>{fmtMs(lyricsDiag?.positionMs ?? clockSnap?.positionMs)}</dd>
              </div>
              <div>
                <dt>Offset utilisateur</dt>
                <dd>{lyricsDiag?.userOffsetMs ?? 0} ms</dd>
              </div>
              <div>
                <dt>Suivi</dt>
                <dd>{lyricsDiag?.timelineReliable ? 'horloge fiable' : 'timeline indisponible'}</dd>
              </div>
            </dl>
            <button type="button" className="atm-btn" onClick={() => setDevDiag((v) => !v)}>
              {devDiag ? 'Masquer diag développeur' : 'Diag développeur'}
            </button>
            {devDiag && lyricsDiag ? (
              <pre className="atm-diag-pre">
                {JSON.stringify(
                  {
                    idx: lyricsDiag.expectedIndex,
                    rendered: lyricsDiag.renderedIndex,
                    reason: lyricsDiag.reason,
                    presentDelayMs: lyricsDiag.presentDelayMs,
                    cancelled: lyricsDiag.cancelledTransitions,
                    clock: clockSnap
                      ? {
                          native: clockSnap.nativePositionMs,
                          est:
                            clockSnap.positionMs != null
                              ? Math.round(clockSnap.positionMs)
                              : null,
                          event: clockSnap.lastEvent,
                          age: clockSnap.snapshotAgeMs
                        }
                      : null
                  },
                  null,
                  2
                )}
              </pre>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="atm-studio-section atm-studio-export">
        <h3>Import / Export</h3>
        <div className="atm-chip-row">
          <button
            type="button"
            className="atm-btn atm-btn-primary"
            onClick={() => {
              const blob = new Blob([JSON.stringify(exportSceneSafe(scene), null, 2)], {
                type: 'application/json'
              });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `${scene.name || 'scene'}.atmosphere.json`;
              a.click();
            }}
          >
            Exporter la scène
          </button>
          <label className="atm-btn atm-file-label">
            Importer…
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const data = JSON.parse(await f.text());
                  if (!data.items) throw new Error('fichier sans items');
                  const safe = exportSceneSafe({
                    ...data,
                    id: `imp-${Date.now().toString(36)}`,
                    name: data.name || 'Import'
                  });
                  onChangePack({
                    ...pack,
                    scenes: [...pack.scenes, safe],
                    activeSceneId: safe.id
                  });
                  setImportMsg(`Importé : ${safe.name}`);
                } catch (err) {
                  setImportMsg(`Import refusé : ${err.message}`);
                }
              }}
            />
          </label>
        </div>
        {importMsg ? <p className="atm-muted">{importMsg}</p> : null}
      </section>
      </div>

      <footer className="atm-studio-foot">
        <button type="button" className="atm-btn" onClick={onClose} data-testid="atm-studio-close-foot">
          Fermer
        </button>
        <button type="button" className="atm-btn atm-btn-primary" onClick={onSave} disabled={!dirty}>
          Enregistrer
        </button>
        <button type="button" className="atm-btn atm-btn-primary" onClick={onSaveAndClose}>
          Enregistrer et fermer
        </button>
        <button type="button" className="atm-btn" onClick={onDiscardAndClose} disabled={!dirty}>
          Abandonner
        </button>
        <button type="button" className="atm-btn" onClick={onExitLab}>
          Quitter Atmosphere
        </button>
      </footer>
    </aside>
  );
}
