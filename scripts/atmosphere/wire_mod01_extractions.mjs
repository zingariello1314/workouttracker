/**
 * R026 MOD-01 — wire SceneStudio + AtmosphereStage to extracted modules.
 * LabRoot wiring done separately (hooks).
 */
import fs from 'fs';

function rewriteSceneStudio() {
  const path = 'src/dev/atmosphereLab/SceneStudio.jsx';
  let s = fs.readFileSync(path, 'utf8');

  // Imports
  s = s.replace(
    `import { Field, SliderRow, fmtMs } from './studio/StudioFormControls';`,
    `import { Field } from './studio/StudioFormControls';
import ItemGeometryInspector from './studio/inspectors/ItemGeometryInspector';
import { DomainTypeInspector } from './studio/inspectors/DomainInspectors';
import LyricsInspector from './studio/inspectors/LyricsInspector';`
  );

  // Remove unused imports that moved to inspectors
  s = s.replace(
    `import {
  LYRIC_FONT_OPTIONS,
  LYRIC_STYLE_META,
  getStylePrefs,
  lyricsStatusLabel,
  setStylePrefs
} from './lyricsStylePrefs';
`,
    ''
  );
  s = s.replace(`import { DATE_FORMAT_OPTIONS } from './DateFace';\n`, '');
  s = s.replace(`import { UNLOCK_MODELS } from './unlock/unlockModels';\n`, '');

  // Remove OFFSET_CHIPS and devDiag if only used by lyrics
  s = s.replace(`const OFFSET_CHIPS = [-250, -100, -50, 50, 100, 250];\n\n`, '');
  s = s.replace(`  const [devDiag, setDevDiag] = useState(false);\n`, '');

  // Replace inspector block: from geometry chips through coverFlow (before lyrics tab)
  const inspectStart = s.indexOf(
    `      {(tab === 'inspect' || (tab === 'layers' && item)) && item ? (`
  );
  const lyricsStart = s.indexOf(
    `      {tab === 'lyrics' || (tab === 'inspect' && item?.type === 'lyrics') ? (`
  );
  if (inspectStart < 0 || lyricsStart < 0) {
    throw new Error('SceneStudio inspect markers not found');
  }

  const inspectReplacement = `      {(tab === 'inspect' || (tab === 'layers' && item)) && item ? (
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

`;

  const lyricsEndMarker = `      <section className="atm-studio-section atm-studio-export">`;
  const lyricsEnd = s.indexOf(lyricsEndMarker);
  if (lyricsEnd < 0) throw new Error('export section not found');

  const lyricsReplacement = `      {tab === 'lyrics' || (tab === 'inspect' && item?.type === 'lyrics') ? (
        <LyricsInspector
          item={item}
          patchItem={patchItem}
          patchProps={patchProps}
          lyricsDiag={lyricsDiag}
          clockSnap={clockSnap}
        />
      ) : null}

`;

  s = s.slice(0, inspectStart) + inspectReplacement + lyricsReplacement + s.slice(lyricsEnd);

  fs.writeFileSync(path, s);
  console.log('SceneStudio wired, lines', s.split(/\r?\n/).length);
}

function rewriteStage() {
  const path = 'src/dev/atmosphereLab/AtmosphereStage.jsx';
  let s = fs.readFileSync(path, 'utf8');

  s = s.replace(
    `import React, { useCallback, useRef, useState } from 'react';
`,
    `import React from 'react';
`
  );

  s = s.replace(
    `import {
  GUIDE_SNAP_VISUAL_PX,
  guideLineStyle,
  logicalSnapThreshold,
  snapMoveToGuides
} from './smartGuides.js';

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
/** Seuil pixel : en dessous = clic (sélection), au-delà = drag (STUDIO-03). */
const DRAG_ACTIVATE_PX = 5;

/** Contrôles internes : pas de drag Scene Studio. */
function isStudioInteractiveTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(
    target.closest(
      [
        'select',
        'option',
        'button:not(.atm-layer-drag-handle)',
        'input',
        'textarea',
        'a',
        'label',
        '.atm-sport-controls',
        '.atm-cal-nav-compact',
        '.atm-select',
        '.atm-chip',
        '.atm-btn',
        '.atm-session-check',
        '.atm-session-meta-btn',
        '.atm-resize-handles',
        '.atm-handle'
      ].join(', ')
    )
  );
}
`,
    `import { guideLineStyle } from './smartGuides.js';
import { HANDLES, useStagePointerGeometry } from './stage/useStagePointerGeometry.js';
`
  );

  // Replace drag/geometry handlers; keep items + mediaState
  const dragStart = s.indexOf('  const dragRef = useRef(null);');
  const itemsStart = s.indexOf('  const items = [...(scene?.items || [])]');
  const faithfulStart = s.indexOf('  const faithful = editMode && studioPreview');
  if (dragStart < 0 || itemsStart < 0 || faithfulStart < 0) {
    throw new Error('Stage pointer block markers missing');
  }

  // Keep items + mediaState (between guides and flushGeom) — extract them first
  const mediaStateEnd = s.indexOf('  const flushGeom = useCallback');
  if (mediaStateEnd < 0) throw new Error('flushGeom not found');
  const itemsMediaBlock = s.slice(itemsStart, mediaStateEnd);

  const hookBlock = `  const { guides, beginPointerMove, beginResize } = useStagePointerGeometry({
    editMode,
    stageRef,
    sceneItems: scene?.items || [],
    snapEnabled,
    onSelectItem,
    onMoveItem,
    onResizeItem
  });
${itemsMediaBlock}`;
  s = s.slice(0, dragStart) + hookBlock + s.slice(faithfulStart);

  fs.writeFileSync(path, s);
  console.log('AtmosphereStage wired, lines', s.split(/\r?\n/).length);
}

rewriteSceneStudio();
rewriteStage();
