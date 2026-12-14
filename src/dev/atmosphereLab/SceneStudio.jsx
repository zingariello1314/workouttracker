import React, { useEffect, useMemo, useState } from 'react';
import {
  WIDGET_TYPES,
  createDefaultScene,
  defaultItem,
  describeCollision,
  collisionPairKey,
  detectCollisions,
  exportSceneSafe
} from './sceneSchema';
import { listWidgetTypes } from './widgetRegistry';
import WallpaperStudioPanel from './WallpaperStudioPanel';
import UnlockStudioPanel from './unlock/UnlockStudioPanel';
import LoadingStudioPanel from './loading/LoadingStudioPanel';
import { loadLoadingAppearance, saveLoadingAppearance } from './loading/loadingAppearanceStore';
import { Field } from './studio/StudioFormControls';
import ItemGeometryInspector from './studio/inspectors/ItemGeometryInspector';
import { DomainTypeInspector } from './studio/inspectors/DomainInspectors';
import LyricsInspector from './studio/inspectors/LyricsInspector';
import {
  duplicateCompositionIntoPack,
  listImmersiveCompositions
} from './scene/immersiveCompositions';

const PRESETS = [
  'ambient',
  'music',
  'lyrics-focus',
  'cover-focus',
  'training',
  'analytics',
  'custom'
];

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
  // INSPECTOR-01 — ouvrir l’inspecteur dès qu’un module est sélectionné
  useEffect(() => {
    if (selectedItemId) setTab('inspect');
  }, [selectedItemId]);
  const [importMsg, setImportMsg] = useState('');
  const [loadingAppearance, setLoadingAppearance] = useState(() => loadLoadingAppearance());
  const item = scene?.items?.find((i) => i.id === selectedItemId) || null;
  const types = useMemo(() => listWidgetTypes({ includeDemo: true }), []);
  const ignoredCollisionPairs = useMemo(
    () => new Set(scene?.ignoredCollisionPairs || []),
    [scene?.ignoredCollisionPairs]
  );
  const collisions = useMemo(
    () => detectCollisions(scene?.items || [], { ignoredPairs: ignoredCollisionPairs }),
    [scene?.items, ignoredCollisionPairs]
  );

  const ignoreCollisionPair = (idA, idB) => {
    const key = collisionPairKey(idA, idB);
    if (ignoredCollisionPairs.has(key)) return;
    onChangeScene({
      ...scene,
      ignoredCollisionPairs: [...(scene.ignoredCollisionPairs || []), key]
    });
  };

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
              <div key={d.ids.join('-')} className="atm-collision-row">
                <button
                  type="button"
                  className="atm-collision-item"
                  onClick={() => onSelectItem(d.ids[0])}
                >
                  {d.message}
                </button>
                <button
                  type="button"
                  className="atm-chip"
                  title="Ignorer ce chevauchement volontaire"
                  onClick={() => ignoreCollisionPair(d.ids[0], d.ids[1])}
                >
                  Ignorer
                </button>
              </div>
            );
          })}
          <span className="atm-field-hint">
            Intersection des boîtes. Un ignore n’affecte que cette paire.
          </span>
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
          <h3>Compositions immersives</h3>
          <p className="atm-field-hint">
            Modèles duplicables — n’écrasent jamais vos scènes personnelles ni vos fonds.
          </p>
          <div className="atm-style-catalog" data-catalog="compositions">
            {listImmersiveCompositions().map((c) => (
              <button
                key={c.id}
                type="button"
                className="atm-style-tile"
                onClick={() => onChangePack(duplicateCompositionIntoPack(pack, c.id))}
              >
                <strong>{c.label}</strong>
                <small>{c.blurb}</small>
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
          <ItemGeometryInspector
            item={item}
            patchItem={patchItem}
            onChangeScene={onChangeScene}
            scene={scene}
          />
          <DomainTypeInspector
            item={item}
            patchItem={patchItem}
            patchProps={patchProps}
            unlockAppearance={unlockAppearance}
            onUnlockAppearanceChange={onUnlockAppearanceChange}
          />
        </section>
      ) : null}

      {tab === 'lyrics' || (tab === 'inspect' && item?.type === 'lyrics') ? (
        <LyricsInspector
          item={item}
          patchItem={patchItem}
          patchProps={patchProps}
          lyricsDiag={lyricsDiag}
          clockSnap={clockSnap}
        />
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
