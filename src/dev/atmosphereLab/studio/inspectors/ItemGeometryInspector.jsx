import React from 'react';
import { SliderRow } from '../StudioFormControls';

/** Apparence commune : visible / verrouiller / supprimer / géométrie. */
export default function ItemGeometryInspector({ item, patchItem, onChangeScene, scene }) {
  if (!item) return null;
  const edgePerimeter =
    item.type === 'edge' && (item.props?.geometryMode || 'scene-perimeter') === 'scene-perimeter';
  return (
    <>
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
      {edgePerimeter ? (
        <p className="atm-field-hint">
          Mode contour de scène : position et dimensions du calque n’affectent pas le rendu
          (périmètre réel). Passez en « Cadre local » pour les appliquer.
        </p>
      ) : (
        <details open className="atm-inspect-section">
          <summary>Position et dimensions</summary>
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
          <button
            type="button"
            className="atm-chip"
            onClick={() => patchItem({ x: 0.5, y: 0.5 })}
          >
            Recentrer
          </button>
        </details>
      )}
    </>
  );
}
