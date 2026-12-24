/**
 * Smart Guides Atmosphere (GUIDE-01 / GUIDE-02) — référentiel logique 0..1.
 * Magnétisme centres/bords + détection d’espacements égaux.
 * Les comparaisons se font dans l’espace des bords/centres, puis le delta
 * est réappliqué à l’ancre (left/center/right), sinon les horloges ancrées
 * à gauche ne snappent jamais.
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
  let bestDx = threshold + 1;
  let bestDy = threshold + 1;
  let snapDx = 0;
  let snapDy = 0;

  const considerX = (feature, target, type, abs, withId = null) => {
    const d = Math.abs(feature - target);
    if (d <= threshold && d < bestDx) {
      bestDx = d;
      snapDx = target - feature;
      guides.push({ axis: 'x', position: abs, type, with: withId });
    }
  };
  const considerY = (feature, target, type, abs, withId = null) => {
    const d = Math.abs(feature - target);
    if (d <= threshold && d < bestDy) {
      bestDy = d;
      snapDy = target - feature;
      guides.push({ axis: 'y', position: abs, type, with: withId });
    }
  };

  considerX(me.cx, 0.5, 'scene-center-x', 0.5);
  considerY(me.cy, 0.5, 'scene-center-y', 0.5);
  if (includeMargins) {
    considerX(me.left, GUIDE_MARGIN, 'scene-margin-left', GUIDE_MARGIN);
    considerX(me.right, 1 - GUIDE_MARGIN, 'scene-margin-right', 1 - GUIDE_MARGIN);
    considerY(me.top, GUIDE_MARGIN, 'scene-margin-top', GUIDE_MARGIN);
    considerY(me.bottom, 1 - GUIDE_MARGIN, 'scene-margin-bottom', 1 - GUIDE_MARGIN);
  }
  considerX(me.left, 0, 'scene-edge-left', 0);
  considerX(me.right, 1, 'scene-edge-right', 1);
  considerY(me.top, 0, 'scene-edge-top', 0);
  considerY(me.bottom, 1, 'scene-edge-bottom', 1);

  for (const o of others || []) {
    if (!o || o.id === moving.id || o.visible === false) continue;
    if (o.type === 'edge' || o.type === 'background') continue;
    const e = edgesOf(o);
    considerX(me.cx, e.cx, 'align-center-x', e.cx, o.id);
    considerY(me.cy, e.cy, 'align-center-y', e.cy, o.id);
    considerX(me.left, e.left, 'align-left', e.left, o.id);
    considerX(me.right, e.right, 'align-right', e.right, o.id);
    considerY(me.top, e.top, 'align-top', e.top, o.id);
    considerY(me.bottom, e.bottom, 'align-bottom', e.bottom, o.id);
  }

  const x = nextX + snapDx;
  const y = nextY + snapDy;

  const equalSpacings = detectEqualGaps({ ...draft, x, y }, others, threshold);

  const uniq = [];
  for (const g of guides) {
    const last = [...uniq].reverse().find((u) => u.axis === g.axis);
    if (last && last.type !== g.type && Math.abs(last.position - g.position) < 0.0005) {
      continue;
    }
    if (
      !uniq.some(
        (u) => u.axis === g.axis && Math.abs(u.position - g.position) < 0.001 && u.type === g.type
      )
    ) {
      uniq.push(g);
    }
  }

  const axisGuides = [];
  const seenAxis = new Set();
  for (let i = uniq.length - 1; i >= 0; i -= 1) {
    const g = uniq[i];
    if (seenAxis.has(g.axis)) continue;
    seenAxis.add(g.axis);
    axisGuides.push(g);
  }
  axisGuides.reverse();

  return { x, y, guides: axisGuides, equalSpacings };
}

function detectEqualGaps(moving, others, threshold) {
  const me = edgesOf(moving);
  const peers = (others || [])
    .filter((o) => o && o.id !== moving.id && o.visible !== false)
    .filter((o) => o.type !== 'edge' && o.type !== 'background')
    .map((o) => ({ id: o.id, ...edgesOf(o) }));

  const result = [];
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
      borderLeft: '1px solid oklch(0.78 0.16 200)',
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
    borderTop: '1px solid oklch(0.78 0.16 200)',
    pointerEvents: 'none',
    zIndex: 9999
  };
}
