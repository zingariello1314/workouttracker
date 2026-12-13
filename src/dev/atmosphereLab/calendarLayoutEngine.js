/**
 * Moteur de disposition calendrier Atmosphere (R020 / CAL-22..27).
 *
 * Ordre obligatoire :
 * 1. Choisir une taille de cellule lisible
 * 2. Calculer les dimensions intrinsèques de chaque mois
 * 3. Dimensionner les pistes CSS pour ces dimensions
 * 4. Activer le scroll seulement si la composition dépasse le viewport
 *
 * Ne jamais forcer cellPx ≥ MIN dans une piste trop petite (CAL-22/23).
 */

export const CAL_MIN_READABLE_CELL = 22;
export const CAL_PREFERRED_CELL = 28;
export const CAL_MAX_CELL = 40;
export const CAL_COMPACT_MARKER_CELL = 18; // en dessous : marqueurs ultra-fins, jamais « none »

/** Chrome UI estimé — remplacé par chromeMeasuredPx dès que le DOM est monté. */
export function estimateCalendarChromePx({
  density = 'standard',
  showControls = true,
  showTotals = true,
  showRamp = true,
  showConsult = false,
  headerMode = 'standard'
} = {}) {
  let h = headerMode === 'compact' ? 28 : 40;
  if (showControls && headerMode !== 'compact' && density !== 'compact') h += 34;
  if (showTotals) h += 18;
  if (showRamp && density !== 'compact' && headerMode === 'detailed') h += 22;
  h += 10;
  return h;
}

/** Pied de mois — récap Sport replié (CAL-34). */
export function monthSportStatsFootPx(showMonthStats) {
  return showMonthStats ? 28 : 0;
}

export function monthHeaderChromePx(density, headerMode = 'standard') {
  if (headerMode === 'compact' || density === 'compact') return 22; // titre seul, weekdays plus petits
  return 34; // titre + weekdays
}

export function requiredMonthSize({
  cellPx,
  weekRows = 6,
  density = 'standard',
  headerMode = 'standard',
  gap = null,
  showMonthStats = false
} = {}) {
  const g = gap != null ? gap : density === 'compact' || headerMode === 'compact' ? 1 : 2;
  const mChrome = monthHeaderChromePx(density, headerMode);
  const mFoot = monthSportStatsFootPx(showMonthStats);
  const width = 7 * cellPx + 6 * g;
  const height = mChrome + weekRows * cellPx + (weekRows - 1) * g + mFoot;
  return { width, height, gap: g, monthHeaderChrome: mChrome, monthFoot: mFoot };
}

/** Périodes supportées (CAL-29) — 1..8 mois civils. */
export const CAL_ALLOWED_MONTH_COUNTS = [1, 2, 3, 4, 6, 8];

export function clampMonthCount(n) {
  const v = Math.round(Number(n) || 1);
  if (CAL_ALLOWED_MONTH_COUNTS.includes(v)) return v;
  // plus proche autorisé
  return CAL_ALLOWED_MONTH_COUNTS.reduce((best, c) =>
    Math.abs(c - v) < Math.abs(best - v) ? c : best
  );
}

function layoutGeometry(id, monthCount) {
  let cols = 1;
  let rows = monthCount;
  if (id === 'row') {
    cols = monthCount;
    rows = 1;
  } else if (id === 'two-plus-one') {
    cols = 2;
    rows = 2;
  } else if (id === 'grid-2') {
    cols = 2;
    rows = Math.ceil(monthCount / 2);
  } else if (id === 'grid-3') {
    cols = 3;
    rows = Math.ceil(monthCount / 3);
  } else if (id === 'grid-4') {
    cols = 4;
    rows = Math.ceil(monthCount / 4);
  } else if (id === 'stack' || id === 'stack-1') {
    cols = 1;
    rows = monthCount;
  }
  return { cols, rows };
}

function candidateLayoutIds(monthCount) {
  if (monthCount === 1) return ['stack-1'];
  if (monthCount === 2) return ['row', 'stack'];
  if (monthCount === 3) return ['row', 'two-plus-one', 'stack'];
  if (monthCount === 4) return ['grid-2', 'row', 'stack'];
  if (monthCount === 6) return ['grid-3', 'grid-2', 'stack'];
  if (monthCount === 8) return ['grid-4', 'grid-2', 'stack'];
  return ['grid-2', 'stack'];
}

/**
 * Cellule candidate qui tient dans un slot SANS forcer le minimum.
 */
function rawCellForSlot({ slotW, slotH, density, headerMode, weekRows, showMonthStats = false }) {
  const g = density === 'compact' || headerMode === 'compact' ? 1 : 2;
  const mChrome = monthHeaderChromePx(density, headerMode) + monthSportStatsFootPx(showMonthStats);
  const byW = Math.floor((Math.max(0, slotW) - g * 6) / 7);
  const byH = Math.floor((Math.max(0, slotH - mChrome) - g * (weekRows - 1)) / weekRows);
  return { byW, byH, raw: Math.min(byW, byH), gap: g };
}

/**
 * Après choix de cellPx, hauteur/largeur intrinsèques de la composition.
 */
export function compositionIntrinsicSize({
  layoutId,
  monthCount,
  cellPx,
  weekRowsByMonth,
  density,
  headerMode,
  gapMonths = 10,
  showMonthStats = false
}) {
  const weeks = Array.isArray(weekRowsByMonth)
    ? weekRowsByMonth.map((n) => Math.min(6, Math.max(4, Number(n) || 6)))
    : Array.from({ length: monthCount }, () => 6);

  const sizes = weeks.map((wr) =>
    requiredMonthSize({ cellPx, weekRows: wr, density, headerMode, showMonthStats })
  );
  const { cols, rows } = layoutGeometry(layoutId, monthCount);
  const gap = sizes[0]?.gap ?? 2;

  let contentW = 0;
  let contentH = 0;

  if (layoutId === 'row') {
    contentW = sizes.reduce((a, s) => a + s.width, 0) + gapMonths * (monthCount - 1);
    contentH = Math.max(...sizes.map((s) => s.height));
  } else if (layoutId === 'two-plus-one' && monthCount === 3) {
    const row1H = Math.max(sizes[0].height, sizes[1].height);
    contentW = Math.max(sizes[0].width + sizes[1].width + gapMonths, sizes[2].width);
    contentH = row1H + gapMonths + sizes[2].height;
  } else if (layoutId.startsWith('grid-')) {
    const colW = Math.max(...sizes.map((s) => s.width));
    contentW = cols * colW + gapMonths * (cols - 1);
    let hAcc = 0;
    for (let r = 0; r < rows; r += 1) {
      const slice = sizes.slice(r * cols, r * cols + cols);
      const rowH = Math.max(...slice.map((s) => s.height), 0);
      hAcc += rowH + (r > 0 ? gapMonths : 0);
    }
    contentH = hAcc;
  } else {
    // stack / stack-1
    contentW = Math.max(...sizes.map((s) => s.width));
    contentH = sizes.reduce((a, s) => a + s.height, 0) + gapMonths * (monthCount - 1);
  }

  // Track templates pour CSS (hauteurs intrinsèques — CAL-22 / CAL-29)
  let gridTemplateRows = 'auto';
  let gridTemplateColumns = '1fr';
  if (layoutId === 'row') {
    gridTemplateColumns = `repeat(${monthCount}, minmax(${Math.ceil(sizes[0].width)}px, 1fr))`;
    gridTemplateRows = `minmax(${Math.ceil(Math.max(...sizes.map((s) => s.height)))}px, auto)`;
  } else if (layoutId === 'two-plus-one' && monthCount === 3) {
    const row1H = Math.ceil(Math.max(sizes[0].height, sizes[1].height));
    const row2H = Math.ceil(sizes[2].height);
    gridTemplateColumns = `repeat(2, minmax(${Math.ceil(Math.max(sizes[0].width, sizes[1].width))}px, 1fr))`;
    gridTemplateRows = `minmax(${row1H}px, auto) minmax(${row2H}px, auto)`;
  } else if (layoutId.startsWith('grid-')) {
    const colW = Math.ceil(Math.max(...sizes.map((s) => s.width)));
    gridTemplateColumns = `repeat(${cols}, minmax(${colW}px, 1fr))`;
    const rowTracks = [];
    for (let r = 0; r < rows; r += 1) {
      const slice = sizes.slice(r * cols, r * cols + cols);
      const rowH = Math.ceil(Math.max(...slice.map((s) => s.height), 0));
      rowTracks.push(`minmax(${rowH}px, auto)`);
    }
    gridTemplateRows = rowTracks.join(' ');
  } else {
    gridTemplateColumns = '1fr';
    gridTemplateRows = sizes.map((s) => `minmax(${Math.ceil(s.height)}px, auto)`).join(' ');
  }

  return {
    contentW,
    contentH,
    monthSizes: sizes,
    cols,
    rows,
    gap,
    gridTemplateRows,
    gridTemplateColumns,
    gapMonths
  };
}

function scoreCandidate(c) {
  let score = 0;
  if (c.fitsWithoutScroll) score += 1000;
  if (c.meetsDeclaredCellMinimum) score += 300;
  if (c.hasUnintendedOverlapRisk) score -= 800;
  score += Math.max(0, 120 - Math.abs(c.cellPx - CAL_PREFERRED_CELL) * 5);
  // Pénaliser fort le contenu plus large que le viewport en largeur (peu de scroll H)
  if (c.requiresHorizontalScroll) score -= 250;
  if (c.requiresVerticalScroll) score -= 80;
  // Préférer less overflow
  score -= Math.min(300, Math.max(0, c.contentH - c.viewportH) / 3);
  return score;
}

/**
 * Richesse des marqueurs (CAL-33) — indépendante de la densité d’en-tête.
 * markersMode: compact | standard | detailed
 * Retour rendu: thin-stripe | dot-stripe | stripes (+ physicalOnly côté widget)
 */
export function resolveMarkerMode(cellPx, markersMode = 'standard') {
  const px = Number(cellPx) || 0;
  const mode = markersMode === 'compact' || markersMode === 'detailed' ? markersMode : 'standard';
  if (mode === 'compact' || px < 20) return 'thin-stripe';
  if (mode === 'detailed') return px < 22 ? 'dot-stripe' : 'stripes';
  // standard — véritables barres dès que la case le permet
  if (px < 22) return 'thin-stripe';
  if (px < 26) return 'dot-stripe';
  return 'stripes';
}

/** Standard = activités physiques (+GTG) ; Détaillé = catégories Sport complètes (sommeil, étirements…). */
export function resolveMarkerPhysicalOnly(markersMode = 'standard') {
  return markersMode !== 'detailed';
}

/**
 * Résout la composition calendrier.
 */
export function resolveCalendarComposition({
  monthCount = 1,
  width = 0,
  height = 0,
  weekRowsByMonth = null,
  preferLayout = null,
  layoutMode = 'auto', // 'auto' | 'manual'
  densityHint = null,
  headerMode = 'standard', // compact | standard | detailed — densité chrome
  markersMode = 'standard', // compact | standard | detailed — richesse marqueurs (CAL-33)
  showControls = true,
  showTotals = true,
  showRamp = true,
  showMonthStats = false, // CAL-34 — opt-in (widget : statsMode !== 'none')
  chromeMeasuredPx = null
} = {}) {
  const mc = clampMonthCount(monthCount);
  const markers =
    markersMode === 'compact' || markersMode === 'detailed' ? markersMode : 'standard';
  const density =
    densityHint ||
    (headerMode === 'compact' || height < 200
      ? 'compact'
      : height > 460
        ? 'extended'
        : 'standard');

  const chromePx =
    Number.isFinite(chromeMeasuredPx) && chromeMeasuredPx > 0
      ? chromeMeasuredPx
      : estimateCalendarChromePx({
          density,
          showControls: headerMode !== 'compact' && showControls,
          showTotals,
          showRamp: headerMode === 'detailed' && showRamp,
          headerMode
        });

  const viewportW = Math.max(0, width - 8);
  const viewportH = Math.max(0, height - chromePx);
  const weeks = Array.isArray(weekRowsByMonth)
    ? weekRowsByMonth.map((n) => Math.min(6, Math.max(4, Number(n) || 6)))
    : Array.from({ length: mc }, () => 6);
  const maxWeeks = Math.max(4, ...weeks);

  const candidateIds = candidateLayoutIds(mc);

  const buildOne = (id, forceCell = null) => {
    const { cols, rows } = layoutGeometry(id, mc);
    const gapMonths = 10;
    const slotW = (viewportW - gapMonths * (cols - 1)) / Math.max(1, cols);
    // Pour two-plus-one, la 1re rangée ne dispose pas de viewportH/2 si on force min cell —
    // on calcule d'abord un raw cell sur une estimation de slot, puis intrinsèque.
    const slotHApprox = (viewportH - gapMonths * (rows - 1)) / Math.max(1, rows);
    const rawFit = rawCellForSlot({
      slotW,
      slotH: slotHApprox,
      density,
      headerMode,
      weekRows: maxWeeks,
      showMonthStats
    });

    let cellPx;
    if (forceCell != null) {
      cellPx = forceCell;
    } else if (rawFit.raw >= CAL_MIN_READABLE_CELL) {
      cellPx = Math.min(CAL_MAX_CELL, rawFit.raw);
    } else if (rawFit.raw >= CAL_COMPACT_MARKER_CELL) {
      // Zone intermédiaire : cellules un peu sous le « confort », marqueurs fins
      cellPx = Math.max(CAL_COMPACT_MARKER_CELL, rawFit.raw);
    } else {
      // Viewport trop petit : on utilise le minimum lisible + scroll (composition intrinsèque)
      cellPx = CAL_MIN_READABLE_CELL;
    }

    const intrinsic = compositionIntrinsicSize({
      layoutId: id,
      monthCount: mc,
      cellPx,
      weekRowsByMonth: weeks,
      density,
      headerMode,
      gapMonths,
      showMonthStats
    });

    const requiresVerticalScroll = intrinsic.contentH > viewportH + 1;
    const requiresHorizontalScroll = intrinsic.contentW > viewportW + 1;
    const fitsWithoutScroll = !requiresVerticalScroll && !requiresHorizontalScroll;
    const meetsDeclaredCellMinimum = cellPx >= CAL_MIN_READABLE_CELL;
    // Risque de recouvrement : si on avait forcé min cell dans un slot trop petit SANS
    // agrandir les pistes — désormais les pistes = intrinsèques, donc risque = false
    // tant que gridTemplateRows utilise minmax(required).
    const hasUnintendedOverlapRisk = false;

    const candidate = {
      id,
      cellPx,
      rawCell: rawFit.raw,
      ...intrinsic,
      viewportW,
      viewportH,
      requiresVerticalScroll,
      requiresHorizontalScroll,
      fitsWithoutScroll,
      meetsDeclaredCellMinimum,
      hasUnintendedOverlapRisk,
      contentFullyReachable: true, // scroll parent si besoin
      weekRows: maxWeeks
    };
    candidate.score = scoreCandidate(candidate);
    return candidate;
  };

  let scored = candidateIds.map((id) => buildOne(id));

  // CAL-26 : mode manuel — conserver la disposition choisie
  if (layoutMode === 'manual' && preferLayout && candidateIds.includes(preferLayout)) {
    const chosen = buildOne(preferLayout);
    const markerMode = resolveMarkerMode(chosen.cellPx, markers);
    return finalize(chosen, {
      mc,
      density,
      chromePx,
      headerMode,
      markersMode: markers,
      layoutMode,
      preferLayout,
      scored,
      markerMode,
      manual: true
    });
  }

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0] || buildOne(mc === 1 ? 'stack-1' : 'stack');

  // Marqueurs : jamais « none » pour l'activité (CAL-25) — pilotés par markersMode (CAL-33)
  const markerMode = resolveMarkerMode(best.cellPx, markers);

  return finalize(best, {
    mc,
    density,
    chromePx,
    headerMode,
    markersMode: markers,
    layoutMode,
    preferLayout,
    scored,
    markerMode,
    manual: false
  });
}

function finalize(best, ctx) {
  const showStudioHint = Boolean(best.requiresVerticalScroll || best.requiresHorizontalScroll);
  return {
    monthCount: ctx.mc,
    density: ctx.density,
    layout: best.id,
    cellPx: best.cellPx,
    chromePx: ctx.chromePx,
    headerMode: ctx.headerMode,
    layoutMode: ctx.layoutMode,
    preferLayout: ctx.preferLayout || null,
    manualLayoutHonored: Boolean(ctx.manual),
    // Flags séparés (CAL-24)
    meetsDeclaredCellMinimum: best.meetsDeclaredCellMinimum,
    fitsWithoutScroll: best.fitsWithoutScroll,
    requiresVerticalScroll: best.requiresVerticalScroll,
    requiresHorizontalScroll: best.requiresHorizontalScroll,
    contentFullyReachable: best.contentFullyReachable,
    hasUnintendedOverlapRisk: best.hasUnintendedOverlapRisk,
    // compat R019
    needsScroll: !best.fitsWithoutScroll,
    readable: best.meetsDeclaredCellMinimum, // deprecated alias — ne pas utiliser comme succès UI
    warning: null, // plus d’avertissement permanent immersif (CAL §11)
    studioHint: showStudioHint
      ? 'Composition plus haute que le cadre — défilement interne.'
      : null,
    hideRamp: ctx.headerMode !== 'detailed',
    hideControls: ctx.headerMode === 'compact' || ctx.density === 'compact',
    markersMode: ctx.markersMode || 'standard',
    markerPhysicalOnly: resolveMarkerPhysicalOnly(ctx.markersMode || 'standard'),
    markerMode: ctx.markerMode,
    gridTemplateRows: best.gridTemplateRows,
    gridTemplateColumns: best.gridTemplateColumns,
    contentW: Math.round(best.contentW),
    contentH: Math.round(best.contentH),
    viewportW: Math.round(best.viewportW),
    viewportH: Math.round(best.viewportH),
    monthSizes: best.monthSizes,
    candidates: (ctx.scored || []).map((s) => ({
      id: s.id,
      cellPx: s.cellPx,
      rawCell: s.rawCell,
      fitsWithoutScroll: s.fitsWithoutScroll,
      contentH: Math.round(s.contentH),
      score: Math.round(s.score)
    })),
    weekRows: best.weekRows
  };
}

/** API compatible ancienne matrice unit. */
export function resolveCalendarLayout({ monthCount, width, height, preferLayout, layoutMode }) {
  const r = resolveCalendarComposition({
    monthCount,
    width,
    height,
    preferLayout,
    layoutMode
  });
  const geo = (() => {
    if (r.layout === 'row') return { cols: monthCount, rows: 1 };
    if (r.layout === 'two-plus-one') return { cols: 2, rows: 2 };
    if (r.layout === 'grid-2') return { cols: 2, rows: Math.ceil(monthCount / 2) };
    if (r.layout === 'grid-3') return { cols: 3, rows: Math.ceil(monthCount / 3) };
    if (r.layout === 'grid-4') return { cols: 4, rows: Math.ceil(monthCount / 4) };
    return { cols: 1, rows: monthCount };
  })();
  return {
    density: r.density,
    layout: r.layout,
    cellPx: r.cellPx,
    cols: geo.cols,
    rowsLayout: geo.rows,
    needsScroll: r.needsScroll,
    fitsWithoutScroll: r.fitsWithoutScroll,
    requiresVerticalScroll: r.requiresVerticalScroll,
    hasUnintendedOverlapRisk: r.hasUnintendedOverlapRisk,
    contentH: r.contentH,
    gridTemplateRows: r.gridTemplateRows,
    warning: r.studioHint
  };
}
