/**
 * R024 — contexte de retour transversal (page, onglet, scroll, filtres).
 * Handoff de navigation uniquement — jamais une preuve d’autorisation.
 */

export const RETURN_CONTEXT_KEY = 'momentum.atmosphere.returnContext.v1';

/**
 * @param {Window|null} win
 * @param {{
 *   path?: string,
 *   tab?: string|null,
 *   scrollY?: number,
 *   filters?: Record<string, unknown>|null,
 *   openedAt?: string
 * }} ctx
 */
export function saveAtmosphereReturnContext(ctx = {}, win = typeof window !== 'undefined' ? window : null) {
  if (!win) return false;
  try {
    const payload = {
      path: ctx.path || win.location.pathname || '/',
      search: ctx.search ?? win.location.search ?? '',
      tab: ctx.tab ?? null,
      scrollY: Number.isFinite(ctx.scrollY) ? ctx.scrollY : win.scrollY || 0,
      filters: ctx.filters && typeof ctx.filters === 'object' ? ctx.filters : null,
      scrollers: Array.isArray(ctx.scrollers) ? ctx.scrollers : [],
      openedAt: ctx.openedAt || new Date().toISOString()
    };
    win.sessionStorage.setItem(RETURN_CONTEXT_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function peekAtmosphereReturnContext(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return null;
  try {
    const raw = win.sessionStorage.getItem(RETURN_CONTEXT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function consumeAtmosphereReturnContext(win = typeof window !== 'undefined' ? window : null) {
  const ctx = peekAtmosphereReturnContext(win);
  try {
    win?.sessionStorage.removeItem(RETURN_CONTEXT_KEY);
  } catch {
    /* ignore */
  }
  return ctx;
}

/**
 * Photo du contexte Momentum (onglet, scroll, filtres publiés ou champs [data-filter-key]).
 * Navigation seulement — aucune identité, aucun jeton.
 */
export function capturePageContext(extra = {}, win = typeof window !== 'undefined' ? window : null) {
  if (!win) {
    return { path: '/', search: '', tab: extra.tab ?? null, scrollY: 0, filters: null };
  }
  const filters = {};
  try {
    const published = win.__ATM_UI_FILTERS__;
    if (published && typeof published === 'object') Object.assign(filters, published);
  } catch {
    /* ignore */
  }
  try {
    const q = new URLSearchParams(win.location?.search || '');
    q.forEach((v, k) => {
      if (!String(k).startsWith('atmosphere')) filters[`q:${k}`] = v;
    });
  } catch {
    /* ignore */
  }
  try {
    win.document?.querySelectorAll?.('[data-filter-key]').forEach((el) => {
      const key = el.getAttribute('data-filter-key');
      if (!key) return;
      const role = el.getAttribute('role');
      if (el.tagName === 'BUTTON' || role === 'tab') {
        const selected =
          el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true';
        if (!selected) return;
        filters[key] = el.getAttribute('data-filter-value') || '';
        return;
      }
      filters[key] = el.type === 'checkbox' ? Boolean(el.checked) : el.value;
    });
  } catch {
    /* ignore */
  }
  const scrollers = [];
  try {
    const se = win.document?.scrollingElement;
    if (se) scrollers.push({ key: 'document', top: se.scrollTop || 0 });
    const main = win.document?.querySelector?.('main');
    if (main) scrollers.push({ key: 'main', top: main.scrollTop || 0 });
  } catch {
    /* ignore */
  }
  return {
    path: extra.path || win.location?.pathname || '/',
    search: extra.search ?? win.location?.search ?? '',
    tab: extra.tab ?? null,
    scrollY: Number.isFinite(extra.scrollY) ? extra.scrollY : win.scrollY || 0,
    scrollers,
    filters: Object.keys(filters).length ? filters : null
  };
}

/**
 * Réapplique onglet / scroll / filtres. Ne touche pas à l’auth ni à App Lock.
 */
export function applyAtmosphereReturnContext(
  ctx,
  { setActiveTab } = {},
  win = typeof window !== 'undefined' ? window : null
) {
  if (!ctx || !win) return false;
  if (ctx.tab && typeof setActiveTab === 'function') setActiveTab(ctx.tab);
  const restoreScroll = () => {
    try {
      if (Array.isArray(ctx.scrollers)) {
        for (const s of ctx.scrollers) {
          if (!s || !Number.isFinite(s.top)) continue;
          if (s.key === 'document' && win.document?.scrollingElement) {
            win.document.scrollingElement.scrollTop = s.top;
          }
          if (s.key === 'main') {
            const main = win.document?.querySelector?.('main');
            if (main) main.scrollTop = s.top;
          }
        }
      }
      if (Number.isFinite(ctx.scrollY)) win.scrollTo?.(0, ctx.scrollY);
    } catch {
      /* ignore */
    }
  };
  if (Number.isFinite(ctx.scrollY) || (Array.isArray(ctx.scrollers) && ctx.scrollers.length)) {
    if (typeof win.requestAnimationFrame === 'function') win.requestAnimationFrame(restoreScroll);
    else restoreScroll();
  }
  if (ctx.filters && typeof ctx.filters === 'object') {
    try {
      win.__ATM_UI_FILTERS__ = { ...ctx.filters };
    } catch {
      /* ignore */
    }
    try {
      const seenButtons = new Set();
      win.document?.querySelectorAll?.('[data-filter-key]').forEach((el) => {
        const key = el.getAttribute('data-filter-key');
        if (!key || !(key in ctx.filters)) return;
        const v = ctx.filters[key];
        const role = el.getAttribute('role');
        if (el.tagName === 'BUTTON' || role === 'tab') {
          if (seenButtons.has(key)) return;
          if (el.getAttribute('data-filter-value') !== String(v)) return;
          seenButtons.add(key);
          const selected =
            el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true';
          if (!selected) el.click();
          return;
        }
        if (el.type === 'checkbox') el.checked = Boolean(v);
        else if ('value' in el) el.value = v == null ? '' : String(v);
      });
    } catch {
      /* ignore */
    }
  }
  try {
    win.__ATM_RETURN_CONTEXT_APPLIED__ = {
      tab: ctx.tab ?? null,
      scrollY: ctx.scrollY,
      filters: ctx.filters || null,
      scrollers: ctx.scrollers || [],
      path: ctx.path || '/',
      at: Date.now()
    };
  } catch {
    /* ignore */
  }
  return true;
}

/**
 * Construit l’URL Lab en conservant un retour possible.
 */
export function buildTransversalLabUrl(win = typeof window !== 'undefined' ? window : null) {
  const base = `${win.location.origin}/`;
  return `${base}?atmosphereLab=1&atmosphereTransversal=1&atmosphereExperimentalLock=1`;
}
