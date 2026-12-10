import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { MI_SPACES } from './miTheme';
import {
  readMiUiPreferences,
  writeMiUiPreferences,
  MI_UI_PREFS_EVENT,
} from './preferences/miUiPreferences';
import { useNavigationCache } from '../../hooks/useNavigationCache';
import {
  AssistantRuntimeProvider,
  useOptionalAssistantRuntime,
} from './runtime/AssistantRuntimeContext';
import PairPanel from './components/PairPanel';
import MiUnavailable from './components/MiUnavailable';
import ErrorBoundary from '../../components/ui/ErrorBoundary';
import '@fontsource/syne/400.css';
import '@fontsource/syne/600.css';
import '@fontsource/syne/700.css';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './mi.css';

const AccueilSpace = lazy(() => import('./spaces/AccueilSpace'));
const DashboardSpace = lazy(() => import('./spaces/DashboardSpace'));
const WorkspaceSpace = lazy(() => import('./spaces/WorkspaceSpace'));
const ActivitySpace = lazy(() => import('./spaces/ActivitySpace'));
const MemorySpace = lazy(() => import('./spaces/MemorySpace'));
const LabSpace = lazy(() => import('./spaces/LabSpace'));
const SystemSpace = lazy(() => import('./spaces/SystemSpace'));

const SPACE_IDS = new Set(MI_SPACES.map((s) => s.id));

/** Délai avant d’afficher une erreur réelle — ne transforme jamais le chargement en « prêt ». */
const SPACE_LOAD_TIMEOUT_MS = 12000;

function SpaceFallback() {
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setTimedOut(true), SPACE_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(t);
  }, []);
  if (timedOut) {
    return (
      <MiUnavailable title="Chargement interrompu">
        L’espace n’a pas fini de se charger. Vérifiez la console, rechargez la page, ou
        changez d’espace puis revenez. Cet état n’est pas un Workspace utilisable.
      </MiUnavailable>
    );
  }
  return (
    <p className="mi-empty-quiet" role="status" data-mi-space-loading="1">
      Chargement de l’espace…
    </p>
  );
}

function IntelligenceShellInner({
  userId = null,
  onReplayIntro,
  onOpenSyncLab,
}) {
  const runtime = useOptionalAssistantRuntime();
  const [activeSpace, setActiveSpace] = useNavigationCache(
    'intelligence.activeSpace',
    'accueil',
    { enableCache: true, maxRetries: 2 }
  );

  const [uiPrefs, setUiPrefs] = useState(() => readMiUiPreferences(userId));
  const [workspaceSeed, setWorkspaceSeed] = useState({ text: '', key: 0 });

  useEffect(() => {
    setUiPrefs(readMiUiPreferences(userId));
  }, [userId]);

  useEffect(() => {
    const onUpd = (e) => {
      const detail = e.detail;
      const eventUser = detail?.userId;
      const myScope = userId ?? null;
      if (
        eventUser != null &&
        String(eventUser) !== String(myScope) &&
        String(eventUser) !== 'anonymous'
      ) {
        return;
      }
      setUiPrefs(detail?.prefs || readMiUiPreferences(userId));
    };
    window.addEventListener(MI_UI_PREFS_EVENT, onUpd);
    return () => window.removeEventListener(MI_UI_PREFS_EVENT, onUpd);
  }, [userId]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('tab-change', {
        detail: { tab: activeSpace, isSubTab: true, module: 'intelligence' },
      })
    );
  }, [activeSpace]);

  const goSpace = useCallback(
    (id) => {
      if (!SPACE_IDS.has(id)) return;
      setActiveSpace(id);
    },
    [setActiveSpace]
  );

  const onUiPrefsChange = useCallback(
    (patch) => {
      setUiPrefs(writeMiUiPreferences(patch, userId));
    },
    [userId]
  );

  const openWorkspace = useCallback(
    (text = '') => {
      const trimmed = typeof text === 'string' ? text.trim() : '';
      if (trimmed) {
        setWorkspaceSeed({ text: trimmed, key: Date.now() });
      }
      goSpace('workspace');
    },
    [goSpace]
  );

  const openDashboard = useCallback(() => goSpace('dashboard'), [goSpace]);

  const space = SPACE_IDS.has(activeSpace) ? activeSpace : 'accueil';
  const assistantStatus = runtime?.availability?.status || 'pending';

  return (
    <div className="mi-shell" data-mi-space={space}>
      <nav className="mi-subnav" aria-label="Espaces Momentum Intelligence">
        {MI_SPACES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-current={space === s.id ? 'page' : undefined}
            onClick={() => goSpace(s.id)}
          >
            {s.label}
            <span className="mi-subnav-hint">{s.hint}</span>
          </button>
        ))}
      </nav>

      <ErrorBoundary
        key={space}
        context={{ module: 'intelligence', space }}
        title={`Erreur dans l’espace ${space}`}
      >
        <Suspense fallback={<SpaceFallback key={space} />}>
          {space === 'accueil' && (
            <AccueilSpace
              uiPrefs={uiPrefs}
              onUiPrefsChange={onUiPrefsChange}
              onOpenWorkspace={openWorkspace}
              onOpenDashboard={openDashboard}
              onOpenLab={() => goSpace('lab')}
              onOpenMemory={() => goSpace('memory')}
              assistantStatus={assistantStatus}
              assistantLabel={runtime?.availability?.label}
              onOpenPairing={() => runtime?.setPairOpen(true)}
              onStartAssistant={() => runtime?.startService()}
            />
          )}
          {space === 'dashboard' && (
            <DashboardSpace
              drafts={uiPrefs.drafts || []}
              onOpenWorkspace={(id) => {
                if (id) onUiPrefsChange({ activeDraftId: id });
                openWorkspace('');
              }}
              onOpenActivity={() => goSpace('activity')}
              assistantAvailability={runtime?.availability}
            />
          )}
          {space === 'workspace' && (
            <WorkspaceSpace
              uiPrefs={uiPrefs}
              onUiPrefsChange={onUiPrefsChange}
              seedText={workspaceSeed.text}
              seedKey={workspaceSeed.key}
              openDraftId={uiPrefs.activeDraftId}
            />
          )}
          {space === 'activity' && <ActivitySpace onOpenWorkspace={openWorkspace} />}
          {space === 'memory' && (
            <MemorySpace uiPrefs={uiPrefs} onUiPrefsChange={onUiPrefsChange} />
          )}
          {space === 'lab' && <LabSpace uiPrefs={uiPrefs} onUiPrefsChange={onUiPrefsChange} />}
          {space === 'system' && (
            <SystemSpace
              userId={userId}
              uiPrefs={uiPrefs}
              onUiPrefsChange={onUiPrefsChange}
              onReplayIntro={onReplayIntro}
              onOpenSyncLab={onOpenSyncLab}
            />
          )}
        </Suspense>
      </ErrorBoundary>

      <PairPanel open={!!runtime?.pairOpen} onClose={() => runtime?.setPairOpen(false)} />
    </div>
  );
}

/**
 * Shell graphique Momentum Intelligence (post-TRINITY).
 * Sous-navigation native dans l’espace contenu — pas de second shell applicatif.
 */
export default function IntelligenceShell(props) {
  return (
    <AssistantRuntimeProvider>
      <IntelligenceShellInner {...props} />
    </AssistantRuntimeProvider>
  );
}
