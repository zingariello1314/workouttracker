import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppNavigation } from '../../../context/NavigationContext';
import {
  isTransversalEnabled,
  matchAtmosphereShortcut,
  parseAtmosphereShortcut,
  readExperimentalPrefs,
  syncFlagsFromQuery
} from './atmosphereBootFlags.js';
import { registerOverlayExit } from './atmosphereOverlayBridge.js';
import {
  applyAtmosphereReturnContext,
  capturePageContext,
  consumeAtmosphereReturnContext,
  peekAtmosphereReturnContext,
  saveAtmosphereReturnContext
} from './atmosphereReturnContext.js';

const loadOverlay = () => import('./AtmosphereOverlayLab.jsx');
const AtmosphereOverlayLab = lazy(loadOverlay);

/**
 * Au-dessus des graphiques Sport/Analyse et des toasts (z≈9999),
 * sous l’écran App Lock (z-[10000]). Portail sur document.body : pas de contexte
 * d’empilement animé qui rend le clic instable. Aucun handoff, aucune autorisation.
 * R025 : ENTRY/OVERLAY relevés — le CSS `.atm-transversal-entry { z-index: 45 }`
 * ne doit plus masquer le bouton sous les canvases Sport/Analyse (timeout clic 60s).
 */
const ENTRY_Z = 9990;
const OVERLAY_Z = 9995;

const ENTRY_STYLE = {
  position: 'fixed',
  right: '16px',
  bottom: '64px',
  zIndex: ENTRY_Z,
  pointerEvents: 'auto',
  padding: '0 16px',
  minWidth: '132px',
  height: '40px',
  boxSizing: 'border-box',
  borderRadius: '999px',
  border: '1px solid rgba(148,163,184,0.35)',
  background: 'rgba(15,23,42,0.92)',
  color: '#e2e8f0',
  fontSize: '12px',
  lineHeight: '40px',
  cursor: 'pointer',
  animation: 'none',
  transition: 'none',
  transform: 'none',
  whiteSpace: 'nowrap'
};

function scrollersMatch(before, current) {
  const a = Array.isArray(before) ? before : [];
  const b = Array.isArray(current) ? current : [];
  if (!a.length) return true;
  return a.every((s) => {
    const hit = b.find((x) => x.key === s.key);
    return hit && Math.abs((hit.top || 0) - (s.top || 0)) <= 2;
  });
}

/**
 * R024/R025 — Accès transversal : ouvre Atmosphere PAR-DESSUS Momentum (overlay), sans navigation de page.
 * L'app reste montée dessous (onglet, filtres, scroll, analyses) → retour sans remount.
 *
 * - Aucun handoff écrit, aucune autorisation accordée : AuthContext / AppLock de l'app restent seuls juges.
 * - Sortie : parcours canonique return-context (auth requise, PIN si App Lock actif) ou « Quitter ».
 * - Flag réversible : ?atmosphereTransversal=1 / =0 (localStorage momentum.atmosphere.transversal).
 */
export default function AtmosphereTransversalEntry() {
  const { activeTab, setActiveTab } = useAppNavigation();
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const snapshotRef = useRef(null);
  const tabRef = useRef(activeTab);
  const openRef = useRef(false);
  tabRef.current = activeTab;
  openRef.current = open;

  const refreshEnabled = useCallback(() => {
    syncFlagsFromQuery();
    const next = isTransversalEnabled(window, Boolean(import.meta.env.DEV));
    setEnabled(next);
    try {
      if (next) document.body.dataset.atmTransversal = '1';
      else delete document.body.dataset.atmTransversal;
    } catch {
      /* ignore */
    }
    return next;
  }, []);

  useEffect(() => {
    refreshEnabled();
    if (new URLSearchParams(window.location.search).get('atmosphereLab') === '1') return;
    const pending = peekAtmosphereReturnContext();
    if (!pending) return;
    consumeAtmosphereReturnContext();
    applyAtmosphereReturnContext(pending, { setActiveTab });
  }, [setActiveTab, refreshEnabled]);

  useEffect(() => {
    const onFlags = () => refreshEnabled();
    window.addEventListener('momentum:atmosphere-flags', onFlags);
    window.addEventListener('storage', onFlags);
    window.addEventListener('popstate', onFlags);
    // Sonde Chromium / scripts preuve
    window.__ATM_TRANSVERSAL_REFRESH__ = refreshEnabled;
    return () => {
      window.removeEventListener('momentum:atmosphere-flags', onFlags);
      window.removeEventListener('storage', onFlags);
      window.removeEventListener('popstate', onFlags);
      if (window.__ATM_TRANSVERSAL_REFRESH__ === refreshEnabled) {
        delete window.__ATM_TRANSVERSAL_REFRESH__;
      }
    };
  }, [refreshEnabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    loadOverlay().catch(() => {});
    return undefined;
  }, [enabled]);

  const close = useCallback((detail = {}) => {
    const before = snapshotRef.current;
    setOpen(false);
    if (typeof document !== 'undefined') delete document.body.dataset.atmOverlay;
    consumeAtmosphereReturnContext();
    if (before) applyAtmosphereReturnContext(before, { setActiveTab });
    if (!before) return;
    window.requestAnimationFrame(() => {
      const scrollRestored = Math.abs((window.scrollY || 0) - before.scrollY) > 1;
      if (scrollRestored) window.scrollTo(0, before.scrollY);
      const now = capturePageContext({ tab: tabRef.current || null, scrollY: window.scrollY || 0 });
      if (Array.isArray(before.scrollers)) {
        for (const s of before.scrollers) {
          if (!s || !Number.isFinite(s.top)) continue;
          if (s.key === 'document' && document.scrollingElement) {
            if (Math.abs(document.scrollingElement.scrollTop - s.top) > 1) {
              document.scrollingElement.scrollTop = s.top;
            }
          }
          if (s.key === 'main') {
            const main = document.querySelector('main');
            if (main && Math.abs(main.scrollTop - s.top) > 1) main.scrollTop = s.top;
          }
        }
      }
      window.__ATM_OVERLAY_PROOF__ = {
        ...(window.__ATM_OVERLAY_PROOF__ || {}),
        closed: {
          kind: detail.kind || 'close',
          tab: tabRef.current,
          scrollY: window.scrollY || 0,
          at: Date.now()
        },
        tabUnchanged: tabRef.current === before.tab,
        scrollRestoredByGuard: scrollRestored,
        scrollersMatch: scrollersMatch(before.scrollers, now.scrollers),
        filtersMatch: JSON.stringify(now.filters || null) === JSON.stringify(before.filters || null),
        handoffWritten: (() => {
          try {
            return Boolean(window.sessionStorage.getItem('momentum.atmosphere.unlockHandoff'));
          } catch {
            return null;
          }
        })()
      };
    });
    if (detail.kind === 'require-auth') setActiveTab?.('auth');
  }, [setActiveTab]);

  const openLab = useCallback(() => {
    if (openRef.current) return;
    const captured = capturePageContext({ tab: tabRef.current || null, scrollY: window.scrollY || 0 });
    saveAtmosphereReturnContext(captured);
    snapshotRef.current = { ...captured, at: Date.now() };
    window.__ATM_OVERLAY_PROOF__ = { opened: { ...snapshotRef.current } };
    document.body.dataset.atmOverlay = '1';
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    return registerOverlayExit(close);
  }, [open, close]);

  useEffect(() => {
    if (!enabled) return undefined;
    const onKey = (event) => {
      const tag = event.target?.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;
      if (event.repeat) return;
      const spec = readExperimentalPrefs().shortcut;
      const parsed = parseAtmosphereShortcut(spec);
      if (!parsed || !matchAtmosphereShortcut(event, parsed)) return;
      event.preventDefault();
      if (openRef.current) close({ kind: 'exit' });
      else openLab();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, openLab, close]);

  useEffect(() => {
    if (!enabled) return undefined;
    window.__MOMENTUM_ATMOSPHERE__ = {
      open: openLab,
      close: () => close({ kind: 'exit' }),
      isOpen: () => openRef.current
    };
    return () => {
      delete window.__MOMENTUM_ATMOSPHERE__;
    };
  }, [enabled, openLab, close]);

  if (!enabled || typeof document === 'undefined') return null;

  return createPortal(
    <>
      {!open ? (
        <button
          type="button"
          className="atm-transversal-entry"
          data-testid="atm-transversal-entry"
          data-atm-click-stable="1"
          title="Ouvrir Atmosphere (expérimental)"
          onClick={openLab}
          style={ENTRY_STYLE}
        >
          Atmosphere
        </button>
      ) : null}
      {open ? (
        <div
          data-testid="atm-overlay-host"
          style={{ position: 'fixed', inset: 0, zIndex: OVERLAY_Z, pointerEvents: 'auto' }}
        >
          <Suspense fallback={<div style={{ position: 'fixed', inset: 0, background: '#050508' }} />}>
            <AtmosphereOverlayLab />
          </Suspense>
        </div>
      ) : null}
    </>,
    document.body
  );
}
