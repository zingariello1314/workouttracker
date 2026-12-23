/**
 * Drag + resize 8 directions + Smart Guides — extrait de AtmosphereStage.
 * Préserve seuil activation, snap Alt-off, coalesce RAF, proportions Shift.
 */
import { useCallback, useRef, useState } from 'react';
import {
  GUIDE_SNAP_VISUAL_PX,
  logicalSnapThreshold,
  snapMoveToGuides
} from '../smartGuides.js';

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
/** Seuil pixel : en dessous = clic (sélection), au-delà = drag (STUDIO-03). */
const DRAG_ACTIVATE_PX = 5;

/** Contrôles internes : pas de drag Scene Studio. */
export function isStudioInteractiveTarget(target) {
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

export { HANDLES, DRAG_ACTIVATE_PX };

export function useStagePointerGeometry({
  editMode,
  stageRef,
  sceneItems,
  snapEnabled,
  onSelectItem,
  onMoveItem,
  onResizeItem,
  onGestureStart,
  onGestureEnd
}) {
  const dragRef = useRef(null);
  const rafRef = useRef(0);
  const pendingGeomRef = useRef(null);
  const [guides, setGuides] = useState([]);

  const flushGeom = useCallback(() => {
    rafRef.current = 0;
    const p = pendingGeomRef.current;
    if (!p) return;
    pendingGeomRef.current = null;
    if (p.mode === 'move') onMoveItem?.(p.id, { x: p.x, y: p.y });
    else if (p.mode === 'resize') onResizeItem?.(p.id, { x: p.x, y: p.y, w: p.w, h: p.h });
  }, [onMoveItem, onResizeItem]);

  const scheduleGeom = useCallback(
    (payload) => {
      pendingGeomRef.current = payload;
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(flushGeom);
      }
    },
    [flushGeom]
  );

  const beginPointerMove = useCallback(
    (e, item) => {
      if (!editMode || item.locked || item.type === 'edge' || item.type === 'background') return;
      if (e.button != null && e.button !== 0) return;
      if (isStudioInteractiveTarget(e.target)) {
        onSelectItem?.(item.id);
        return;
      }

      e.stopPropagation();
      onSelectItem?.(item.id);

      const canvas = stageRef?.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const threshold = logicalSnapThreshold(GUIDE_SNAP_VISUAL_PX, rect.width);

      const pointerId = e.pointerId;
      try {
        e.currentTarget?.setPointerCapture?.(pointerId);
      } catch {
        /* ignore */
      }

      dragRef.current = {
        mode: 'pending',
        id: item.id,
        pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: item.x,
        origY: item.y,
        w: Math.max(1, rect.width),
        h: Math.max(1, rect.height),
        threshold,
        item,
        moved: false
      };

      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d || d.id !== item.id) return;
        const dist = Math.hypot(ev.clientX - d.startX, ev.clientY - d.startY);
        if (d.mode === 'pending') {
          if (dist < DRAG_ACTIVATE_PX) return;
          d.mode = 'move';
          d.moved = true;
          onGestureStart?.();
          try {
            ev.preventDefault();
          } catch {
            /* ignore */
          }
        }
        if (d.mode !== 'move') return;

        const dx = (ev.clientX - d.startX) / d.w;
        const dy = (ev.clientY - d.startY) / d.h;
        let x = Math.min(1, Math.max(0, d.origX + dx));
        let y = Math.min(1, Math.max(0, d.origY + dy));
        const alt = Boolean(ev.altKey);
        const snapped = snapMoveToGuides({
          moving: d.item,
          nextX: x,
          nextY: y,
          others: sceneItems || [],
          threshold: d.threshold,
          enabled: snapEnabled && !alt
        });
        setGuides(snapped.guides || []);
        scheduleGeom({ mode: 'move', id: d.id, x: snapped.x, y: snapped.y });
      };

      const onUp = () => {
        const d = dragRef.current;
        dragRef.current = null;
        setGuides([]);
        if (rafRef.current) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
        flushGeom();
        if (d?.moved) onGestureEnd?.();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        void d;
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [editMode, flushGeom, onGestureEnd, onGestureStart, onSelectItem, sceneItems, scheduleGeom, snapEnabled, stageRef]
  );

  const beginResize = useCallback(
    (e, item, handle) => {
      if (!editMode || item.locked) return;
      e.preventDefault();
      e.stopPropagation();
      // Priorité resize : annuler un pending move éventuel
      dragRef.current = null;
      const canvas = stageRef?.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const pointerId = e.pointerId;
      try {
        e.currentTarget?.setPointerCapture?.(pointerId);
      } catch {
        /* ignore */
      }
      const aspect = item.w > 0.001 ? item.h / item.w : 1;
      dragRef.current = {
        mode: 'resize',
        id: item.id,
        handle,
        pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: item.x,
        origY: item.y,
        origW: item.w,
        origH: item.h,
        aspect,
        minW: item.minW ?? 0.08,
        minH: item.minH ?? 0.06,
        maxW: item.maxW ?? 0.95,
        maxH: item.maxH ?? 0.9,
        // getBoundingClientRect = taille visuelle (après scale) → fractions logiques OK
        w: Math.max(1, rect.width),
        h: Math.max(1, rect.height)
      };
      onGestureStart?.();
      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d || d.mode !== 'resize' || d.id !== item.id) return;
        const dx = (ev.clientX - d.startX) / d.w;
        const dy = (ev.clientY - d.startY) / d.h;
        let { origX: x, origY: y, origW: w, origH: h } = d;
        const ax = item.anchor?.x === 'left' ? 0 : item.anchor?.x === 'right' ? 1 : 0.5;
        const ay = item.anchor?.y === 'top' ? 0 : item.anchor?.y === 'bottom' ? 1 : 0.5;
        let left = x - w * ax;
        let top = y - h * ay;
        let right = left + w;
        let bottom = top + h;
        if (handle.includes('e')) right = Math.min(1, Math.max(left + d.minW, right + dx));
        if (handle.includes('w')) left = Math.max(0, Math.min(right - d.minW, left + dx));
        if (handle.includes('s')) bottom = Math.min(1, Math.max(top + d.minH, bottom + dy));
        if (handle.includes('n')) top = Math.max(0, Math.min(bottom - d.minH, top + dy));
        w = Math.min(d.maxW, Math.max(d.minW, right - left));
        h = Math.min(d.maxH, Math.max(d.minH, bottom - top));
        // Maj : conserver les proportions (bord opposé fixe via left/top déjà figés)
        if (ev.shiftKey && d.aspect > 0) {
          if (handle === 'n' || handle === 's' || handle === 'e' || handle === 'w') {
            if (handle === 'e' || handle === 'w') h = Math.min(d.maxH, Math.max(d.minH, w * d.aspect));
            else w = Math.min(d.maxW, Math.max(d.minW, h / d.aspect));
          } else {
            const byW = w * d.aspect;
            if (Math.abs(dy) > Math.abs(dx)) {
              w = Math.min(d.maxW, Math.max(d.minW, h / d.aspect));
              h = Math.min(d.maxH, Math.max(d.minH, w * d.aspect));
            } else {
              h = Math.min(d.maxH, Math.max(d.minH, byW));
              w = Math.min(d.maxW, Math.max(d.minW, h / d.aspect));
            }
          }
          if (handle.includes('w')) left = right - w;
          if (handle.includes('n')) top = bottom - h;
          if (!handle.includes('w') && !handle.includes('e')) left = x - w * ax;
          if (!handle.includes('n') && !handle.includes('s')) top = y - h * ay;
          right = left + w;
          bottom = top + h;
        }
        x = left + w * ax;
        y = top + h * ay;
        scheduleGeom({ mode: 'resize', id: d.id, x, y, w, h });
      };
      const onUp = (ev) => {
        try {
          e.currentTarget?.releasePointerCapture?.(pointerId);
        } catch {
          /* ignore */
        }
        dragRef.current = null;
        if (rafRef.current) {
          window.cancelAnimationFrame(rafRef.current);
          rafRef.current = 0;
        }
        flushGeom();
        onGestureEnd?.();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        void ev;
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [editMode, flushGeom, onGestureEnd, onGestureStart, scheduleGeom, stageRef]
  );

  return { guides, beginPointerMove, beginResize };
}
