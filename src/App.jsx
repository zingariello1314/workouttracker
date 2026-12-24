import React, { useState, useEffect, lazy, Suspense, memo } from 'react';
import { WorkoutProvider, useWorkout } from './context/WorkoutContext';
import { NavigationProvider, useAppNavigation } from './context/NavigationContext';
import { AuthProvider } from './context/AuthContext';
import { QuietQuestProvider } from './hooks/useQuietQuestEngine';
import { BooksStorageProvider } from './hooks/useBooksStorage';
import { LanguageProvider } from './context/LanguageContext';
import { QuickActionsProvider } from './context/QuickActionsContext';
import { ToastProvider } from './components/ui/Toast';
import Header from './components/layout/Header';
import Navigation from './components/layout/Navigation';
// ✅ PHASE 2 : Lazy loading systématique pour réduire le bundle initial
// Composants toujours nécessaires au démarrage
import HomePage from './components/HomePage';
import HomePageScrollTransition from './components/HomePageScrollTransition';
import AuthPage from './components/AuthPage';
/** Liste Programme hors Suspense — le détail reste lazy dans ProgramTab. */
import ProgramTab from './components/tabs/ProgramTab';

// Lazy loading des onglets (chargés à la demande)
const RecapTab = lazy(() => import('./components/tabs/RecapTab'));
const AnatomyTab = lazy(() => import('./components/tabs/AnatomyTab/AnatomyTab'));
const TodayTab = lazy(() => import('./components/tabs/TodayTab'));
const DataEntryTab = lazy(() => import('./components/tabs/DataEntryTab'));
const ProgressTab = lazy(() => import('./components/tabs/ProgressTab'));
const EnduranceTab = lazy(() => import('./components/tabs/EnduranceTab'));
const CalendarTab = lazy(() => import('./components/tabs/CalendarTab'));
const AddictionQuitTab = lazy(() => import('./components/tabs/AddictionQuitTab'));
const ChartsTab = lazy(() => import('./components/tabs/ChartsTab'));
const PerformanceChallengesTab = lazy(() => import('./components/tabs/PerformanceChallengesTab'));
const StatsTab = lazy(() => import('./components/tabs/StatsTab'));
const ExercisesTab = lazy(() => import('./components/tabs/ExercisesTab'));
const HistoryTab = lazy(() => import('./components/tabs/HistoryTab'));
const SettingsTab = lazy(() => import('./components/tabs/SettingsTab'));
const PredictionsTab = lazy(() => import('./components/PredictionsTab'));
const QuestsTab = lazy(() => import('./components/tabs/QuestsTab'));
const ApprentissageTab = lazy(() => import('./components/tabs/ApprentissageTab'));
const RubiksTab = lazy(() => import('./components/tabs/RubiksTab'));
const SmartBalancingTab = lazy(() => import('./components/SmartBalancingTab'));
const SportAnalyticsHubTab = lazy(() => import('./components/tabs/SportAnalyticsHubTab'));
const GarminTab = lazy(() => import('./components/tabs/GarminTab'));
const NutritionTab = lazy(() => import('./components/tabs/NutritionTab'));
const BooksTab = lazy(() => import('./components/tabs/BooksTab'));
const KnowledgeTab = lazy(() => import('./components/tabs/KnowledgeTab/KnowledgeTab'));
const FinanceTab = lazy(() => import('./components/tabs/FinanceTab'));
const DashboardTab = lazy(() => import('./components/tabs/DashboardTab'));
const CodeTab = lazy(() => import('./components/tabs/CodeTab'));
const PricingTab = lazy(() => import('./components/tabs/PricingTab'));
const CoachDashboard = lazy(() => import('./components/tabs/nutrition/components/CoachDashboard'));
const ExerciseVariations = lazy(() => import('./components/ExerciseVariations/ExerciseVariations'));
const AdvancedStats = lazy(() => import('./components/AdvancedStats'));
const SessionFeedback = lazy(() => import('./components/SessionFeedback'));
const AnalysisEngineConsole = lazy(() => import('./components/dev/AnalysisEngineConsole'));
const IntelligenceTab = lazy(() => import('./modules/intelligence/IntelligenceTab'));
const AtmosphereTransversalEntryLazy = lazy(() =>
  import('./dev/atmosphereLab/boot/AtmosphereTransversalEntry.jsx')
);
const AtmosphereStudioHostLazy = lazy(() =>
  import('./dev/atmosphereLab/boot/AtmosphereStudioHost.jsx')
);
const AtmosphereSceneClaimLazy = lazy(() =>
  import('./dev/atmosphereLab/boot/AtmosphereSceneClaim.jsx')
);
import SidebarPremium from './components/sidebar/SidebarPremium';
import { useGarminData } from './hooks/useGarminData';
import { useAuth } from './context/AuthContext';
import { AppLockProvider, useAppLock } from './context/AppLockContext';
import { AppLockGate } from './components/appLock/LockScreen';
import AppBackground from './backgrounds/AppBackground';
import { useAppBackground } from './backgrounds/useAppBackground';
import GlassFilter from './components/ui/GlassFilter';
import ErrorBoundary from './components/ui/ErrorBoundary';
import GitHubOAuthLanding from './components/github/GitHubOAuthLanding';
import SpotifyOAuthLanding from './components/spotify/SpotifyOAuthLanding';
import { MomentumTabLoadOverlay, MomentumTabInlineLoader, MomentumModalLoadCard } from './components/ui/MomentumBrandedLoading';
import RecapTabSkeleton from './components/sport/recap/shell/RecapTabSkeleton';
import { startStartupPipeline } from './utils/preloadTabs';
import SportXpBarSlot from './components/tabs/TodayTab/components/SportXpBarSlot';
import TodayDiagConsole from './dev/todayDiagnostics/TodayDiagConsole';
import { noteTodayDiag, recordTodayReactCommit, recordReactTreeCommit } from './dev/todayDiagnostics/todayDiag';
import CodeXPBar from './components/code/CodeXPBar';
import { isSportSubTab } from './constants/sportSubTabs';
import { isCodeSubTab } from './constants/codeSubTabs';
import { isAdminUser } from './utils/accessControl';
import { getDateStr } from './utils/dateUtils';
import { markSessionFeedbackInvitation } from './utils/sessionFeedbackOffer';
import ProfileQuestionnaireModal, { registerProfileQuestionnaireOpenHandler } from './features/profileQuestionnaire/ProfileQuestionnaireModal';
import Phase3SyncEffects from './components/sync/Phase3SyncEffects';
import SettingsUiRemoteSyncEffects from './components/sync/SettingsUiRemoteSyncEffects';
import AuthPersistenceGate from './components/AuthPersistenceGate';
import QuestStretchSyncBridge from './components/quests/QuestStretchSyncBridge';
import AppPersistenceFlushBridge from './components/persistence/AppPersistenceFlushBridge';

function TabSuspenseFallback({ tabId }) {
  if (tabId === 'recap') {
    return <RecapTabSkeleton />;
  }
  return <MomentumTabInlineLoader message="Chargement…" />;
}

/** Reste monté pendant le chargement du site : ouvrir le calendrier n’a plus à relire ni reconstruire l’année. */
const CalendarTabHost = memo(function CalendarTabHost() {
  return (
    <ErrorBoundary context={{ activeTab: 'calendar' }} title="Erreur dans l'onglet calendar">
      <Suspense fallback={<TabSuspenseFallback tabId="calendar" />}>
        <CalendarTab />
      </Suspense>
    </ErrorBoundary>
  );
});

/** Reste monté après le préchargement : ouvrir Aujourd’hui n’a plus à reconstruire la page. */
const TodayTabHost = memo(function TodayTabHost() {
  return (
    <ErrorBoundary context={{ activeTab: 'today' }} title="Erreur dans l'onglet today">
      <Suspense fallback={<TabSuspenseFallback tabId="today" />}>
        {import.meta.env.DEV ? (
          <React.Profiler
            id="TodayTab"
            onRender={(id, phase, actualDuration, baseDuration, startTime, commitTime) => {
              recordTodayReactCommit({ id, phase, actualDuration, baseDuration, startTime, commitTime });
            }}
          >
            <TodayTab />
          </React.Profiler>
        ) : (
          <TodayTab />
        )}
      </Suspense>
    </ErrorBoundary>
  );
});

/** Reste monté après la 1ʳᵉ ouverture : quitter Récap ne détruit plus l’arbre (display:none). */
const RecapTabHost = memo(function RecapTabHost({ isActive = true }) {
  return (
    <ErrorBoundary context={{ activeTab: 'recap' }} title="Erreur dans l'onglet recap">
      <Suspense fallback={<TabSuspenseFallback tabId="recap" />}>
        {import.meta.env.DEV ? (
          <React.Profiler
            id="RecapTab"
            onRender={(id, phase, actualDuration, baseDuration, startTime, commitTime) => {
              recordReactTreeCommit('RecapTab', { id, phase, actualDuration, baseDuration, startTime, commitTime });
            }}
          >
            <RecapTab isActive={isActive} />
          </React.Profiler>
        ) : (
          <RecapTab isActive={isActive} />
        )}
      </Suspense>
    </ErrorBoundary>
  );
});

function DiagProfiler({ id, children }) {
  if (!import.meta.env.DEV) return children;
  return (
    <React.Profiler
      id={id}
      onRender={(treeId, phase, actualDuration, baseDuration, startTime, commitTime) => {
        recordReactTreeCommit(id, { id: treeId, phase, actualDuration, baseDuration, startTime, commitTime });
      }}
    >
      {children}
    </React.Profiler>
  );
}

const WorkoutTrackerApp = () => {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <AuthPersistenceGate>
            <SettingsUiRemoteSyncEffects />
            <Phase3SyncEffects />
            <AppPersistenceFlushBridge />
            <AppLockProvider>
              <QuietQuestProvider>
                <BooksStorageProvider>
                  <QuickActionsProvider>
                    <NavigationProvider>
                      <WorkoutProvider>
                        <WorkoutTrackerContent />
                      </WorkoutProvider>
                    </NavigationProvider>
                  </QuickActionsProvider>
                </BooksStorageProvider>
              </QuietQuestProvider>
            </AppLockProvider>
          </AuthPersistenceGate>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );
};

const WorkoutTrackerContent = () => {
  const { activeTab, setActiveTab } = useAppNavigation();
  const { 
    showExerciseVariations, 
    selectedExercise, 
    setShowExerciseVariations,
    setSelectedExercise,
    currentDate,
    updateExerciseVariationOverrideForDate,
    showAdvancedStats,
    setShowAdvancedStats,
    showSessionFeedback,
    setShowSessionFeedback,
    sessionData,
    getWorkoutHistory,
    saveSessionFeedback
  } = useWorkout();
  const { currentUser, isAuthenticated, loading: authLoading } = useAuth();
  const { isLocked, lockReady } = useAppLock();
  const appLocked = Boolean(isLocked && lockReady);
  const isAdmin = isAdminUser(currentUser);
  const [showProfileQuiz, setShowProfileQuiz] = useState(false);
  const [onboardingPromptHandled, setOnboardingPromptHandled] = useState(false);
  const [warmToday, setWarmToday] = useState(false);
  /** Keep-alive Récap après la première visite (comme Today). */
  const [warmRecap, setWarmRecap] = useState(false);

  // Ne pas rediriger localhost → 127.0.0.1 : ce sont deux origines (IndexedDB / session séparées).
  // Pour Spotify, l’URI de retour OAuth reste 127.0.0.1 (exigence dashboard) ; garde le même hôte pour le reste.

  // Alignement vertical du contenu principal :
  // on compense uniquement la hauteur du header + navigation (~127px),
  // de façon uniforme pour tous les onglets applicables.
  const mainOffsetByTab = {
    // Onglets généraux
    settings: '-720px',
    finance: '-720px',
    // Quêtes & Apprentissage un tout petit peu plus bas
    apprentissage: '-700px',
    rubiks: 'calc(-700px + 1cm)',
    quests: '-700px',
    books: '-720px',
    knowledge: 'calc(-720px + 1cm)',
    // Moins remonté que finance/settings : sous-nav MI + titre Trinity
    // doivent rester sous la barre d’onglets native (scrollTop=0).
    intelligence: '-440px',
    // Onglets Sport : un peu moins de marge négative pour laisser la barre XP respirer sous la sous-nav
    recap: '-620px',
    today: '-620px',
    'data-entry': '-620px',
    progress: '-620px',
    endurance: '-620px',
    calendar: '-620px',
    program: '-620px',
    'addiction-quit': '-620px',
    nutrition: '-620px',
    charts: '-620px',
    'performance-challenges': '-620px',
    stats: '-620px',
    exercises: '-620px',
    history: '-620px',
    predictions: '-620px',
    'smart-balancing': '-620px',
    'sport-analytics': '-620px',
    // Sous-onglet Sport : Garmin aligné comme les autres sous-onglets
    garmin: '-620px',
    anatomy: '-620px',
    'code-calendar': '-620px',
    'code-journal': '-620px',
    'code-stats': '-620px',
    // Console diagnostic : moins remontée que le défaut (-730) pour rester sous Header+Navigation
    'dev-analysis-engine': '-480px',
  };

  const defaultMainOffset = (activeTab !== 'home' && activeTab !== 'auth' && activeTab !== 'dashboard' && activeTab !== 'pricing')
    ? '-730px'
    : '0';

  const mainMarginTop = mainOffsetByTab[activeTab] || defaultMainOffset;

  // Masquer la scrollbar du body quand on est sur home/dashboard
  // + Ajouter classe dashboard-active pour le CSS de la sidebar
  React.useEffect(() => {
    if (activeTab === 'home' || activeTab === 'dashboard') {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    
    // Ajouter/retirer la classe dashboard-active pour le positionnement de la sidebar
    if (activeTab === 'dashboard') {
      document.body.classList.add('dashboard-active');
    } else {
      document.body.classList.remove('dashboard-active');
    }
    
    return () => {
      document.body.style.overflow = '';
      document.body.classList.remove('dashboard-active');
    };
  }, [activeTab]);

  // Émettre un événement lors du changement d'onglet pour la rotation des images de profil
  React.useEffect(() => {
    window.dispatchEvent(new CustomEvent('tab-change', { 
      detail: { tab: activeTab, isSubTab: false } 
    }));
  }, [activeTab]);

  React.useEffect(() => {
    if (authLoading) return undefined;
    startStartupPipeline();
    setWarmToday(true);
    noteTodayDiag('load', 'Aujourd’hui préchauffé');
    return undefined;
  }, [authLoading]);

  React.useEffect(() => {
    if (activeTab === 'today') noteTodayDiag('load', 'Aujourd’hui visible');
  }, [activeTab]);

  React.useEffect(() => {
    if (activeTab === 'recap') {
      try {
        if (localStorage.getItem('momentum:diag:suspendWarmRecap') === '1') return;
      } catch {
        /* ignore */
      }
      setWarmRecap(true);
    }
  }, [activeTab]);

  // ✅ Charger les données Garmin pour les calories
  // - admin connecté : charge les vraies données
  // - non authentifié : pas de chargement, garminData reste null (vue "0 partout")
  // - autre utilisateur : on ne charge pas encore de données Garmin (sera géré dans une phase suivante)
  const { loadAllData, dbReady } = useGarminData();
  const [garminData, setGarminData] = React.useState(null);
  
  React.useEffect(() => {
    if (!showAdvancedStats || !isAuthenticated) {
      setGarminData(null);
      return;
    }

    if (!isAdmin) {
      setGarminData(null);
      return;
    }

    if (dbReady) {
      loadAllData()
        .then(setGarminData)
        .catch((err) => {
          console.error('[App] Error loading Garmin data:', err);
          setGarminData(null);
        });
    }
  }, [dbReady, loadAllData, isAdmin, isAuthenticated, showAdvancedStats]);

  useEffect(() => {
    return registerProfileQuestionnaireOpenHandler(() => setShowProfileQuiz(true));
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !currentUser?.id) {
      setOnboardingPromptHandled(false);
      return;
    }
    if (onboardingPromptHandled) return;
    // Auto-popup quiz désactivé : ouverture uniquement via Paramètres → Quiz profil
    // (ONBOARDING_OPEN_EVENT / ProfileQuizSettings.openQuiz).
    setOnboardingPromptHandled(true);
  }, [authLoading, currentUser?.id, isAuthenticated, onboardingPromptHandled]);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return <HomePage />;
      case 'auth':
        return <AuthPage />;
      case 'anatomy':
        return <AnatomyTab />;
      case 'recap':
        return null;
      case 'today':
        return null;
      case 'calendar':
        return null;
      case 'quests':
        // Onglet QuietQuest – contenu en cours de développement
        return <QuestsTab />;
      case 'apprentissage':
        return <ApprentissageTab />;
      case 'rubiks':
        return <RubiksTab />;
      case 'data-entry':
        return <DataEntryTab />;
      case 'progress':
        return <ProgressTab />;
      case 'endurance':
        return <EnduranceTab />;
      case 'program':
        return <ProgramTab />;
      case 'addiction-quit':
        return <AddictionQuitTab />;
      case 'nutrition':
        return <NutritionTab />;
      case 'charts':
        return <ChartsTab />;
      case 'performance-challenges':
        return <PerformanceChallengesTab />;
      case 'sport-analytics':
        return <SportAnalyticsHubTab />;
      case 'stats':
      case 'history':
      case 'predictions':
      case 'smart-balancing':
        return <SportAnalyticsHubTab legacyEntry={activeTab} />;
      case 'exercises':
        return <ExercisesTab />;
      case 'garmin':
        // ✅ Comportement Garmin :
        // - Déconnecté : on affiche GarminTab avec des données vides (0 partout, aucune synchro encore faite)
        // - Admin connecté : GarminTab complet avec données historiques
        // - Autre utilisateur connecté : pour l'instant, on bloque l'accès pour préserver tes données admin
        if (!isAuthenticated) {
          return <GarminTab />;
        }
        if (isAdmin) {
        return <GarminTab />;
        }
        return (
          <div className="max-w-3xl mx-auto p-6 text-center text-slate-200">
            <p className="text-lg font-semibold mb-2">
              Cette section Garmin est réservée à ton compte administrateur.
            </p>
            <p className="text-sm text-slate-400">
              Connecte-toi avec ton compte admin pour consulter l&apos;historique Garmin et les analyses détaillées.
            </p>
          </div>
        );
      case 'coach':
        return <CoachDashboard />;
      case 'books':
        return <BooksTab />;
      case 'knowledge':
        return <KnowledgeTab />;
      case 'dashboard':
        return <DashboardTab />;
      case 'finance':
        return <FinanceTab />;
      case 'intelligence':
        return <IntelligenceTab />;
      case 'code-calendar':
      case 'code-journal':
      case 'code-stats':
        return <CodeTab />;
      case 'settings':
        return <SettingsTab />;
      case 'dev-analysis-engine':
        // Console diagnostic moteur d’analyse — DEV ou admin uniquement (gating dans le composant).
        return <AnalysisEngineConsole />;
      case 'pricing':
        // Pricing est géré directement dans le JSX principal pour affichage plein écran
        return null;
      default:
        return <HomePage />;
    }
  };

  // Déterminer si la sidebar doit être affichée
  // Visible partout SAUF sur home, auth, pricing et dashboard :
  // sur le dashboard la sidebar est déjà rendue dans HomePageScrollTransition (évite doublon / fantômes au scroll).
  const shouldShowSidebar = activeTab !== 'home' &&
                            activeTab !== 'auth' &&
                            activeTab !== 'pricing' &&
                            activeTab !== 'dashboard';

  // État pour contrôler l'affichage du fond (toujours monté ; seule l'opacité change)
  const [showAnimatedBackground, setShowAnimatedBackground] = useState(false);
  const { option: appBackground } = useAppBackground();
  const [dashboardScrollProgress, setDashboardScrollProgress] = useState(0);
  
  // Écouter les événements de scrollProgress depuis HomePageScrollTransition
  useEffect(() => {
    const handleDashboardScrollProgress = (event) => {
      const { progress, activeTab: eventTab } = event.detail;
      if (eventTab === 'dashboard' || eventTab === 'home') {
        setDashboardScrollProgress(progress);
      }
    };
    
    window.addEventListener('dashboard-scroll-progress', handleDashboardScrollProgress);
    return () => {
      window.removeEventListener('dashboard-scroll-progress', handleDashboardScrollProgress);
    };
  }, []);
  
  // Mettre à jour l'état du fond animé selon l'onglet actif
  // IMPORTANT: Le fond reste TOUJOURS monté pour éviter le rechargement entre onglets
  // Seule l'opacité change selon l'onglet actif ; la boucle WebGL est mise en pause si masqué
  useEffect(() => {
    // Ne pas afficher le fond sur home, auth et pricing
    // Pour dashboard, l'opacité est gérée par scrollProgress (0 = masqué, 1 = visible)
    const shouldShow = activeTab !== 'home' && activeTab !== 'auth' && activeTab !== 'pricing';
    setShowAnimatedBackground(shouldShow);
  }, [activeTab]);

  const backgroundPaused =
    !showAnimatedBackground ||
    (activeTab === 'dashboard' && dashboardScrollProgress < 0.25);

  return (
    <div className="min-h-screen">
      <QuestStretchSyncBridge />
      <GitHubOAuthLanding />
      <SpotifyOAuthLanding />
      {/* Filtre SVG pour l'effet liquid glass - UNE SEULE FOIS dans l'app */}
      <GlassFilter />
      
      {/* Fond toujours monté (pas de flash) ; pause rAF/worker quand masqué (home/auth/pricing / dashboard non scrollé). */}
      <div
        style={{
          opacity: activeTab === 'dashboard'
            ? (dashboardScrollProgress < 0.25
                ? 0
                : dashboardScrollProgress < 0.5
                  ? (dashboardScrollProgress - 0.25) / 0.25
                  : 1)
            : 1,
          transition: activeTab === 'dashboard' ? 'opacity 0.2s ease-out' : 'none',
          pointerEvents: 'none',
          position: 'fixed',
          inset: 0,
          zIndex: -1,
          transform: 'translateZ(0)',
          display: 'block',
          background: appBackground.fallbackBackground
        }}
      >
        <AppBackground paused={backgroundPaused} />
      </div>
      {!showAnimatedBackground && (
        <div
          className="fixed inset-0"
          style={{
            zIndex: -1,
            pointerEvents: 'none',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)'
          }}
        />
      )}

      {/* Fond de fallback - couleur de base du shader animé (vert foncé) pour transition fluide */}
      {/* Ce fond évite le flash blanc pendant le chargement du Canvas Three.js */}
      <div 
        className="fixed inset-0 -z-10" 
        style={{ 
          background: showAnimatedBackground
            ? appBackground.fallbackBackground
            : 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)'
        }}
      />
      
      <div
        className="flex flex-col min-h-screen"
        inert={appLocked ? '' : undefined}
        aria-hidden={appLocked ? 'true' : undefined}
      >
        {/* Header et Navigation - Masqués sur home, auth, dashboard et pricing */}
        {activeTab !== 'home' && activeTab !== 'auth' && activeTab !== 'dashboard' && activeTab !== 'pricing' && <Header />}
        {activeTab !== 'home' && activeTab !== 'auth' && activeTab !== 'dashboard' && activeTab !== 'pricing' && <Navigation />}

        {/* HomePage avec transition fluide vers Dashboard */}
        {(activeTab === 'home' || activeTab === 'dashboard') && <HomePageScrollTransition />}

        {/* Layout avec sidebar */}
        <div className="flex-1 relative">
          {/* Sidebar Premium — pas sur dashboard (gérée par HomePageScrollTransition) */}
          {shouldShowSidebar && (
            <DiagProfiler id="SidebarPremium">
              <SidebarPremium />
            </DiagProfiler>
          )}
          
          <main 
            className={`${(activeTab === 'home' || activeTab === 'dashboard') ? 'overflow-hidden' : ''}`}
            style={{
              marginLeft: shouldShowSidebar ? '300px' : '0',
              marginTop: mainMarginTop,
              transition: 'margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              minHeight: '100vh',
              position: 'relative',
              zIndex: 1
            }}
          >
            {activeTab === 'auth' ? (
              <AuthPage />
            ) : activeTab === 'pricing' ? (
              <Suspense fallback={<MomentumTabLoadOverlay message="Chargement…" />}>
                <PricingTab />
              </Suspense>
            ) : (activeTab !== 'home' && activeTab !== 'dashboard' && activeTab !== 'today' && activeTab !== 'calendar' && activeTab !== 'recap') ? (
              <ErrorBoundary
                context={{ activeTab }}
                title={`Erreur dans l'onglet ${activeTab}`}
                onGoHome={() => setActiveTab('home')}
              >
              <Suspense fallback={<TabSuspenseFallback tabId={activeTab} />}>
                  <div className="container mx-auto px-4">
                    {isSportSubTab(activeTab) && (
                      <SportXpBarSlot
                        tabId={activeTab}
                        className={
                          activeTab === 'today'
                            ? 'today-sport-shell today-xp-wrap mb-5 mt-5 scroll-mt-40 pt-1'
                            : 'mb-5 mt-5 scroll-mt-40 pt-1'
                        }
                      />
                    )}
                    {isCodeSubTab(activeTab) && (
                      <div className="mb-5 mt-5 scroll-mt-40 pt-1">
                        <CodeXPBar />
                      </div>
                    )}
                    {renderTabContent()}
                  </div>
                </Suspense>
              </ErrorBoundary>
            ) : null}
            {(warmToday || activeTab === 'today') && (
              <div
                className="container mx-auto px-4"
                style={{ display: activeTab === 'today' ? undefined : 'none' }}
                aria-hidden={activeTab !== 'today'}
              >
                {activeTab === 'today' && (
                  <DiagProfiler id="SportXpBar">
                    <SportXpBarSlot
                      tabId="today"
                      className="today-sport-shell today-xp-wrap mb-5 mt-5 scroll-mt-40 pt-1"
                    />
                  </DiagProfiler>
                )}
                <TodayTabHost />
              </div>
            )}
            {activeTab === 'calendar' && (
              <div className="container mx-auto px-4">
                <SportXpBarSlot tabId="calendar" className="mb-5 mt-5 scroll-mt-40 pt-1" />
                <CalendarTabHost />
              </div>
            )}
            {(warmRecap || activeTab === 'recap') && (
              <div
                className="container mx-auto px-4"
                style={
                  activeTab === 'recap'
                    ? undefined
                    : {
                        position: 'fixed',
                        inset: 0,
                        visibility: 'hidden',
                        pointerEvents: 'none',
                        zIndex: -1,
                        overflow: 'hidden'
                      }
                }
                aria-hidden={activeTab !== 'recap'}
              >
                {activeTab === 'recap' && (
                  <SportXpBarSlot tabId="recap" className="mb-5 mt-5 scroll-mt-40 pt-1" />
                )}
                <RecapTabHost isActive={activeTab === 'recap'} />
              </div>
            )}
          </main>
        </div>

        {/* Modales avec lazy loading */}
        {showExerciseVariations && (
          <Suspense
            fallback={
              <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/70 backdrop-blur-sm">
                <MomentumModalLoadCard borderAccentClass="border-t-violet-400" />
              </div>
            }
          >
            <ExerciseVariations
              baseExercise={selectedExercise}
              onClose={() => {
                setShowExerciseVariations(false);
                setSelectedExercise(null);
              }}
              onApplyVariation={async (variation) => {
                if (!selectedExercise || typeof selectedExercise.id !== 'number') return;
                const dateStr = getDateStr(currentDate);
                if (!dateStr || !variation?.databaseKey) return;
                await updateExerciseVariationOverrideForDate(
                  dateStr,
                  selectedExercise.id,
                  variation.databaseKey
                );
              }}
            />
          </Suspense>
        )}

        {showAdvancedStats && (
          <Suspense
            fallback={
              <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/70 backdrop-blur-sm">
                <MomentumModalLoadCard borderAccentClass="border-t-emerald-400" />
              </div>
            }
          >
            <AdvancedStats
              workoutData={getWorkoutHistory()}
              garminData={garminData}
              isOpen={showAdvancedStats}
              onClose={() => setShowAdvancedStats(false)}
            />
          </Suspense>
        )}

        {/* R025/R026 — accès transversal (portail body, z sous App Lock). Aucun handoff.
            Monté dès que l’UI principale est accessible (y compris home / today).
            Exclu pricing ; auth exclu seulement si non authentifié (évite faux négatif
            return-previous-screen quand l’onglet bascule encore). */}
        {activeTab !== 'pricing' && !(activeTab === 'auth' && !isAuthenticated) ? (
          <React.Suspense fallback={null}>
            <AtmosphereTransversalEntryLazy />
          </React.Suspense>
        ) : null}

        {isAuthenticated ? (
          <React.Suspense fallback={null}>
            <AtmosphereSceneClaimLazy />
            <AtmosphereStudioHostLazy />
          </React.Suspense>
        ) : null}

        <AppLockGate />

        {showSessionFeedback && (
          <Suspense
            fallback={
              <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/70 backdrop-blur-sm">
                <MomentumModalLoadCard borderAccentClass="border-t-pink-400" />
              </div>
            }
          >
            <SessionFeedback
              isOpen={showSessionFeedback}
              onClose={() => {
                if (sessionData?.openSource === 'auto' && sessionData?.date) {
                  markSessionFeedbackInvitation(sessionData.date, 'dismissed');
                }
                setShowSessionFeedback(false);
              }}
              onSave={async (feedbackData) => {
                // ✅ Sauvegarder le feedback avec la date comme clé
                // persistOnly : préférences / mémoire AF3 sans fermer le dialogue
                if (feedbackData.date && saveSessionFeedback) {
                  try {
                    await saveSessionFeedback(feedbackData.date, feedbackData);
                    console.log('✅ Session feedback sauvegardé:', feedbackData);
                  } catch (error) {
                    console.error('❌ Erreur lors de la sauvegarde du feedback:', error);
                    throw error;
                  }
                } else {
                  console.error('❌ Erreur: date ou saveSessionFeedback manquant', { date: feedbackData.date, saveSessionFeedback });
                }
                if (!feedbackData?.persistOnly) {
                  setShowSessionFeedback(false);
                }
              }}
              sessionData={sessionData}
            />
          </Suspense>
        )}

        <ProfileQuestionnaireModal
          isOpen={showProfileQuiz}
          onClose={() => setShowProfileQuiz(false)}
        />
        {import.meta.env.DEV ? <TodayDiagConsole /> : null}
      </div>
    </div>
  );
};

export default WorkoutTrackerApp;