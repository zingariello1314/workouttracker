/**
 * Smart Guides Atmosphere (GUIDE-01 / GUIDE-02) — référentiel logique 0..1.
 * Magnétisme centres/bords + détection d’espacements égaux.
 * Ne déplace jamais les voisins.
 */

/** Seuil visuel doux (STUDIO-03) — éviter l’attraction excessive. */
export const GUIDE_SNAP_VISUAL_PX = 5;
export const GUIDE_MARGIN = 0.02; // marge scène (~2%)
/** Hystérésis : une fois accroché, lâcher un peu plus loin. */
export const GUIDE_HYSTERESIS = 1.35;

function edgesOf(item) {
  const ax = item.anchor?.x === 'left' ? 0 : item.anchor?.x === 'right' ? 1 : 0.5;
  const ay = item.anchor?.y === 'top' ? 0 : item.anchor?.y === 'bottom' ? 1 : 0.5;
  const left = item.x - item.w * ax;
  const top = item.y - item.h * ay;
  return {
    left,
    right: left + item.w,
    top,
    bottom: top + item.h,
    cx: left + item.w / 2,
    cy: top + item.h / 2,
    w: item.w,
    h: item.h
  };
}

/**
 * @param {number} visualThresholdPx seuil visuel (px écran)
 * @param {number} stageVisualW largeur visuelle du stage (getBoundingClientRect)
 */
export function logicalSnapThreshold(visualThresholdPx, stageVisualW) {
  const w = Math.max(1, stageVisualW || 1);
  return Math.max(0.002, visualThresholdPx / w);
}

/**
 * Calcule le snap d’un item en déplacement (x,y ancrés) vers guides.
 * @returns {{ x: number, y: number, guides: Array, equalSpacings: Array }}
 */
export function snapMoveToGuides({
  moving,
  nextX,
  nextY,
  others,
  threshold = 0.008,
  enabled = true,
  includeMargins = true
}) {
  if (!enabled || !moving) {
    return { x: nextX, y: nextY, guides: [], equalSpacings: [] };
  }

  const draft = { ...moving, x: nextX, y: nextY };
  const me = edgesOf(draft);
  const guides = [];
  let x = nextX;
  let y = nextY;
  let bestDx = threshold + 1;
  let bestDy = threshold + 1;

  const candidatesX = [];
  const candidatesY = [];

  // Centres / bords scène
  candidatesX.push({ v: 0.5, type: 'scene-center-x', abs: 0.5 });
  candidatesY.push({ v: 0.5, type: 'scene-center-y', abs: 0.5 });
  if (includeMargins) {
    candidatesX.push(
      { v: GUIDE_MARGIN + me.w / 2, type: 'scene-margin-left', abs: GUIDE_MARGIN },
      { v: 1 - GUIDE_MARGIN - me.w / 2, type: 'scene-margin-right', abs: 1 - GUIDE_MARGIN }
    );
    candidatesY.push(
      { v: GUIDE_MARGIN + me.h / 2, type: 'scene-margin-top', abs: GUIDE_MARGIN },
      { v: 1 - GUIDE_MARGIN - me.h / 2, type: 'scene-margin-bottom', abs: 1 - GUIDE_MARGIN }
    );
  }
  candidatesX.push(
    { v: me.w / 2, type: 'scene-edge-left', abs: 0 },
    { v: 1 - me.w / 2, type: 'scene-edge-right', abs: 1 }
  );
  candidatesY.push(
    { v: me.h / 2, type: 'scene-edge-top', abs: 0 },
    { v: 1 - me.h / 2, type: 'scene-edge-bottom', abs: 1 }
  );

  for (const o of others || []) {
    if (!o || o.id === moving.id || o.visible === false) continue;
    if (o.type === 'edge' || o.type === 'background') continue;
    const e = edgesOf(o);
    // aligner centres
    candidatesX.push({ v: e.cx, type: 'align-center-x', abs: e.cx, with: o.id });
    candidatesY.push({ v: e.cy, type: 'align-center-y', abs: e.cy, with: o.id });
    // Alignement bords (cadre) — pas d’aimantation « coller-à-côté » (trop agressive)
    candidatesX.push(
      { v: e.left + me.w / 2, type: 'align-left', abs: e.left, with: o.id },
      { v: e.right - me.w / 2, type: 'align-right', abs: e.right, with: o.id }
    );
    candidatesY.push(
      { v: e.top + me.h / 2, type: 'align-top', abs: e.top, with: o.id },
      { v: e.bottom - me.h / 2, type: 'align-bottom', abs: e.bottom, with: o.id }
    );
  }

  for (const c of candidatesX) {
    const d = Math.abs(nextX - c.v);
    if (d <= threshold && d < bestDx) {
      bestDx = d;
      x = c.v;
      guides.push({ axis: 'x', position: c.abs, type: c.type, with: c.with || null });
    }
  }
  for (const c of candidatesY) {
    const d = Math.abs(nextY - c.v);
    if (d <= threshold && d < bestDy) {
      bestDy = d;
      y = c.v;
      guides.push({ axis: 'y', position: c.abs, type: c.type, with: c.with || null });
    }
  }

  // GUIDE-02 — espacements horizontaux égaux (3+ éléments)
  const equalSpacings = detectEqualGaps(
    { ...draft, x, y },
    others,
    threshold
  );

  // Dédupliquer guides proches
  const uniq = [];
  for (const g of guides) {
    if (
      !uniq.some(
        (u) => u.axis === g.axis && Math.abs(u.position - g.position) < 0.001 && u.type === g.type
      )
    ) {
      uniq.push(g);
    }
  }

  return { x, y, guides: uniq, equalSpacings };
}

function detectEqualGaps(moving, others, threshold) {
  const me = edgesOf(moving);
  const peers = (others || [])
    .filter((o) => o && o.id !== moving.id && o.visible !== false)
    .filter((o) => o.type !== 'edge' && o.type !== 'background')
    .map((o) => ({ id: o.id, ...edgesOf(o) }));

  const result = [];
  // horizontal: items roughly same vertical band
  const band = peers.filter((p) => !(p.bottom < me.top || p.top > me.bottom));
  const seq = [...band, { id: moving.id, ...me }].sort((a, b) => a.left - b.left);
  if (seq.length >= 3) {
    const gaps = [];
    for (let i = 0; i < seq.length - 1; i += 1) {
      gaps.push({
        a: seq[i].id,
        b: seq[i + 1].id,
        gap: seq[i + 1].left - seq[i].right
      });
    }
    if (gaps.length >= 2) {
      const g0 = gaps[0].gap;
      if (gaps.every((g) => Math.abs(g.gap - g0) <= threshold * 2) && g0 > 0) {
        result.push({ axis: 'x', gap: g0, items: seq.map((s) => s.id) });
      }
    }
  }
  return result;
}

/** Style CSS pour un guide (position logique 0..1 → %). */
export function guideLineStyle(guide) {
  if (guide.axis === 'x') {
    return {
      position: 'absolute',
      left: `${guide.position * 100}%`,
      top: 0,
      bottom: 0,
      width: 0,
      borderLeft: '1px solid oklch(0.72 0.18 200)',
      pointerEvents: 'none',
      zIndex: 9999
    };
  }
  return {
    position: 'absolute',
    top: `${guide.position * 100}%`,
    left: 0,
    right: 0,
    height: 0,
    borderTop: '1px solid oklch(0.72 0.18 200)',
    pointerEvents: 'none',
    zIndex: 9999
  };
}
