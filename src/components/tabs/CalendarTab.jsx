import React, { useMemo, useState, useEffect, useRef, startTransition } from 'react';
import { Calendar, Activity, Target, Flame, Zap, Clock, Dumbbell, Repeat, Crown } from 'lucide-react';
import { useWorkout } from '../../context/WorkoutContext';
import { useAppNavigation } from '../../context/NavigationContext';
import { useAuth } from '../../context/AuthContext';
import { useWorkoutStats } from '../../hooks/useWorkoutStats';
import { useGarminData } from '../../hooks/useGarminData';
import { peekGarminAllDataCache, subscribeGarminAllDataCache } from '../../hooks/garminDataLoad';
import {
  GARMIN_CALENDAR_STATUS,
  garminDataLoadedFromStatus,
  isGarminCalendarSettled,
  nextGarminCalendarStatus
} from '../../utils/garminCalendarLoadStatus';
import CalendarHeatmap from '../CalendarHeatmap';
import Card, { CardHeader, CardTitle, CardContent } from '../ui/Card';
import { getDateStr, addCalendarDays } from '../../utils/dateUtils';
import {
  aggregateLiftVolumeKgByDate,
  computeVolumeKgForWorkoutKey
} from '../../utils/exerciseLoadVolume';
import { collectDedupedCheckedVolumeKeys } from '../../utils/trainingLoadUtils';
import SportCalendarColorFactorsPanel from './SportCalendarColorFactorsPanel';
import {
  isMockEnduranceSession,
  isPushupExerciseName,
  parseDurationToMinutes
} from '../../utils/calendarUtils';
import {
  buildGarminCardioById,
  computeRunningVolumeTotals,
  mergeRunningSessionsWithGarmin
} from '../../utils/sport/runningVolumeTruth';
import { getTotalRepsFromData } from '../../context/WorkoutContext/utils/workoutHistoryUtils';
import {
  JUSTIFICATION_REASONS,
  JUSTIFICATION_ICONS,
} from '../../utils/dayJustificationUtils';
import { useTranslation } from '../../utils/translations';
import { markCalendarViewPrepared } from '../../utils/preloadTabs';
import { calendarSportScorebookBackground } from '../../utils/calendarHeatmapTint';
import { normalizeProfileQuestionnaire } from '../../features/profileQuestionnaire/schema';
import {
  formatPctVsAverage
} from '../../utils/calendarDayChampion';
import {
  stepsLeaderEmoji,
  formatStepsRankLabel
} from '../../utils/calendarStepsLeaders';
import {
  computeCalendarYearDayBadges,
  calendarBadgeLegendItems,
  CALENDAR_BADGE_EMOJI
} from '../../utils/calendarYearDayBadges';
import { calculateLongestTrainingStreakRange } from '../../utils/trainingStreakUtils';

const CalendarTab = () => {
  // Récupérer les données directement du contexte pour la réactivité
  const {
    data,
    getCurrentData,
    deleteMockEnduranceSessions,
    getExerciseNameById
  } = useWorkout();
  const {
    requestOpenEnduranceSubTab,
    pendingCalendarDeepLink,
    clearPendingCalendarDeepLink
  } = useAppNavigation();
  const { currentUser } = useAuth();
  const t = useTranslation();
  const [jumpToCalendarDate, setJumpToCalendarDate] = useState(null);
  const [calendarScrollAnchor, setCalendarScrollAnchor] = useState(null);

  useEffect(() => {
    markCalendarViewPrepared();
  }, []);

  useEffect(() => {
    if (!pendingCalendarDeepLink?.dateYmd) return;
    setJumpToCalendarDate(pendingCalendarDeepLink.dateYmd);
    setCalendarScrollAnchor(pendingCalendarDeepLink.scrollAnchor || 'calendar-day-exercise-detail');
    clearPendingCalendarDeepLink();
  }, [pendingCalendarDeepLink, clearPendingCalendarDeepLink]);

  useEffect(() => {
    const onXpCalendarNav = (event) => {
      const dateStr = event?.detail?.dateStr;
      const anchorId = event?.detail?.anchorId || 'calendar-xp-insights';
      if (!dateStr) return;
      setJumpToCalendarDate(dateStr);
      setCalendarScrollAnchor(anchorId);
    };
    window.addEventListener('sport:calendar-select-date', onXpCalendarNav);
    return () => window.removeEventListener('sport:calendar-select-date', onXpCalendarNav);
  }, []);

  const profileAge = useMemo(() => {
    const q = normalizeProfileQuestionnaire(currentUser?.profileQuestionnaire);
    const age = q?.answers?.vitalsSelfReport?.age;
    return Number.isFinite(Number(age)) ? Number(age) : null;
  }, [currentUser?.profileQuestionnaire]);
  
  // Utiliser getCurrentData() pour inclure les données temporaires non sauvegardées
  const currentData = getCurrentData();
  
  // PHASE 5.3 : Garmin enrichit les couleurs — n’autorise PAS la grille (toujours utilisable).
  // Contrat : pending | ready | empty | error — jamais de timeout qui ment « chargé ».
  const { loadAllData, dbReady } = useGarminData();
  const garminPeek = peekGarminAllDataCache();
  const [garminData, setGarminData] = useState(garminPeek);
  const [garminStatus, setGarminStatus] = useState(() =>
    nextGarminCalendarStatus(null, 'init', garminPeek)
  );
  const garminDataLoaded = garminDataLoadedFromStatus(garminStatus);

  useEffect(() => {
    return subscribeGarminAllDataCache((data) => {
      setGarminData(data);
      setGarminStatus((prev) => nextGarminCalendarStatus(prev, 'cache_notify', data));
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!dbReady) {
      // Attendre IndexedDB. loadAllData(!dbReady) renverrait EMPTY et fausserait « empty ».
      setGarminStatus((prev) => nextGarminCalendarStatus(prev, 'db_not_ready'));
      return () => {
        cancelled = true;
      };
    }
    const cached = peekGarminAllDataCache();
    if (cached) {
      setGarminData(cached);
      setGarminStatus((prev) => nextGarminCalendarStatus(prev, 'peek', cached));
    } else {
      setGarminStatus((prev) =>
        isGarminCalendarSettled(prev) ? prev : GARMIN_CALENDAR_STATUS.PENDING
      );
    }
    loadAllData()
      .then((data) => {
        if (cancelled) return;
        setGarminData(data);
        setGarminStatus((prev) => nextGarminCalendarStatus(prev, 'load_ok', data));
      })
      .catch((err) => {
        console.error('[CalendarTab] Error loading Garmin data:', err);
        if (!cancelled) {
          setGarminData(null);
          setGarminStatus((prev) => nextGarminCalendarStatus(prev, 'load_error'));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [dbReady, loadAllData]);
  
  // Créer une instance du hook avec les données actuelles
  const { getWorkoutHistory } = useWorkoutStats();

  const [headerReady, setHeaderReady] = useState(false);
  useEffect(() => {
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setHeaderReady(true));
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, []);
  
  // Utiliser useMemo pour recalculer l'historique quand les données changent
  const workoutHistory = useMemo(() => {
    if (!headerReady) return [];
    return getWorkoutHistory();
  }, [headerReady, currentData.reps, currentData.checkedExercises, getWorkoutHistory]);

  // 🏃 Calculer les statistiques d'endurance (FILTRER LES MOCK)

  const enduranceStats = useMemo(() => {
    if (!headerReady) {
      return {
        totalSessions: 0,
        totalReps: 0,
        totalJumps: 0,
        totalEnduranceMinutes: 0,
        totalRunningMinutes: 0,
        totalStreetReps: 0,
        totalStreetVolumeKg: 0,
        byActivity: {
          boxing: { sessions: 0, reps: 0, duration: 0, distance: 0, jumps: 0 },
          pushups: { sessions: 0, reps: 0, duration: 0, distance: 0, jumps: 0 },
          swimming: { sessions: 0, distance: 0, duration: 0, jumps: 0 },
          jumprope: { sessions: 0, jumps: 0, duration: 0, distance: 0 },
          running: { sessions: 0, distance: 0, duration: 0, jumps: 0 }
        }
      };
    }
    const enduranceData = currentData?.enduranceData || {};
    const sessions = enduranceData.sessions || {};

    const ENDURANCE_ACTIVITY_KEYS = ['boxing', 'pushups', 'gainage', 'swimming', 'jumprope', 'running'];

    const stats = {
      totalSessions: 0,
      totalReps: 0,
      totalJumps: 0,
      totalEnduranceMinutes: 0,
      totalRunningMinutes: 0,
      totalStreetReps: getTotalRepsFromData(currentData || {}),
      totalStreetVolumeKg: 0,
      byActivity: {
        boxing: { sessions: 0, reps: 0, duration: 0, distance: 0, jumps: 0 },
        pushups: { sessions: 0, reps: 0, duration: 0, distance: 0, jumps: 0 },
        swimming: { sessions: 0, distance: 0, duration: 0, jumps: 0 },
        jumprope: { sessions: 0, jumps: 0, duration: 0, distance: 0 },
        running: { sessions: 0, distance: 0, duration: 0, jumps: 0 }
      }
    };

    const runningDistanceKm = (session) => {
      const dm = parseFloat(session.distanceMeters);
      if (Number.isFinite(dm) && dm > 0) return dm / 1000;
      const km = parseFloat(session.distance);
      return Number.isFinite(km) ? km : 0;
    };

    const swimmingDistanceM = (session) => {
      const td = parseFloat(session.totalDistance);
      if (Number.isFinite(td) && td > 0) return td;
      const d = parseFloat(session.distance);
      return Number.isFinite(d) ? d : 0;
    };

    // Calculer les statistiques pour chaque activité (EXCLURE LES MOCK)
    Object.entries(sessions).forEach(([activityType, activitySessions]) => {
      if (!ENDURANCE_ACTIVITY_KEYS.includes(activityType) || !Array.isArray(activitySessions)) return;
      const bucket = stats.byActivity[activityType];
      if (!bucket) return;

      const validSessions = activitySessions.filter((session) => !isMockEnduranceSession(session));

      bucket.sessions = validSessions.length;
      stats.totalSessions += validSessions.length;

      validSessions.forEach((session) => {
        const durationMin = parseDurationToMinutes(session.duration, '');
        stats.totalEnduranceMinutes += durationMin;
        bucket.duration += durationMin;

        if (activityType === 'running') {
          stats.totalRunningMinutes += durationMin;
        }

        if (activityType !== 'jumprope') {
          const sessionReps =
            session.count !== undefined && session.count !== null
              ? parseInt(session.count, 10) || 0
              : session.reps !== undefined && session.reps !== null
                ? parseInt(session.reps, 10) || 0
                : 0;
          if (sessionReps > 0) {
            bucket.reps += sessionReps;
            stats.totalReps += sessionReps;
          }
        }

        if (activityType === 'running') {
          const km = runningDistanceKm(session);
          if (km > 0) {
            bucket.distance += km;
          }
        } else if (activityType === 'swimming') {
          const m = swimmingDistanceM(session);
          if (m > 0) {
            bucket.distance += m;
          }
        } else if (session.distance != null && session.distance !== '') {
          const d = parseFloat(session.distance);
          if (Number.isFinite(d) && d > 0) {
            bucket.distance = (bucket.distance || 0) + d;
          }
        }

        if (activityType === 'jumprope') {
          const sessionJumps =
            session.jumps !== undefined && session.jumps !== null
              ? parseInt(session.jumps, 10) || 0
              : session.reps !== undefined && session.reps !== null
                ? parseInt(session.reps, 10) || 0
                : 0;
          if (sessionJumps > 0) {
            bucket.jumps += sessionJumps;
            stats.totalJumps += sessionJumps;
          }
        } else if (session.jumps != null && session.jumps !== '' && !Number.isNaN(Number(session.jumps))) {
          bucket.jumps = (bucket.jumps || 0) + parseInt(session.jumps, 10);
          stats.totalJumps += parseInt(session.jumps, 10);
        }
      });
    });

    let streetPushupReps = 0;
    const repsMap = currentData?.reps || {};
    const checked = currentData?.checkedExercises || {};
    Object.entries(repsMap).forEach(([key, val]) => {
      if (!checked[key]) return;
      const underscore = key.lastIndexOf('_');
      if (underscore <= 0) return;
      const exerciseId = key.slice(underscore + 1);
      if (!/^\d+$/.test(exerciseId)) return;
      const name = getExerciseNameById(parseInt(exerciseId, 10));
      if (!isPushupExerciseName(name)) return;
      streetPushupReps += parseInt(val, 10) || 0;
    });

    stats.byActivity.pushups.reps += streetPushupReps;
    stats.totalReps += streetPushupReps;

    let totalStreetVolumeKg = 0;
    collectDedupedCheckedVolumeKeys(currentData).forEach((key) => {
      totalStreetVolumeKg += computeVolumeKgForWorkoutKey(key, currentData);
    });
    stats.totalStreetVolumeKg = totalStreetVolumeKg;

    const garminById = buildGarminCardioById(garminData?.activities?.cardio);
    const mergedRunning = mergeRunningSessionsWithGarmin(sessions.running || [], garminById);
    const runningVolume = computeRunningVolumeTotals(mergedRunning, garminById, { period: 'all' });
    stats.byActivity.running.distance = runningVolume.totalKm;
    stats.byActivity.running.sessions = runningVolume.sessionCount;

    return stats;
  }, [headerReady, currentData, getExerciseNameById, garminData]);

  const calendarLiftVolumeWindow = useMemo(() => {
    if (!headerReady) return { vol7: 0, allVol: 0 };
    const wd = currentData || {};
    const byDate = aggregateLiftVolumeKgByDate(wd);
    const todayStr = getDateStr(new Date());
    let vol7 = 0;
    for (let i = 0; i < 7; i += 1) {
      const ds = addCalendarDays(todayStr, -i);
      vol7 += byDate.get(ds) || 0;
    }
    let allVol = 0;
    byDate.forEach((v) => {
      allVol += v;
    });
    return { vol7, allVol };
  }, [headerReady, currentData]);

  const runningTimeCumulativeLabel = useMemo(() => {
    const m = Math.max(0, Math.round(enduranceStats.totalRunningMinutes));
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (h <= 0) {
      return t('calendar.cumulativeStats.runningTimeMinutesOnly', { m: rem });
    }
    return t('calendar.cumulativeStats.runningTimeHoursMinutes', { h, m: rem });
  }, [enduranceStats.totalRunningMinutes, t]);

  const runningDistanceChallengeLabel = useMemo(() => {
    const km = enduranceStats.byActivity.running.distance;
    const n = Number(km);
    if (!Number.isFinite(n) || n <= 0) {
      return `0${t('calendar.enduranceChallenges.kilometers')}`;
    }
    const s = n >= 100 ? n.toFixed(1) : n >= 10 ? n.toFixed(1) : n.toFixed(2);
    return `${parseFloat(s)}${t('calendar.enduranceChallenges.kilometers')}`;
  }, [enduranceStats.byActivity.running.distance, t]);

  const showEnduranceChallenges =
    enduranceStats.totalSessions > 0 || enduranceStats.byActivity.pushups.reps > 0;

  const showCumulativeSummaryRow =
    enduranceStats.totalSessions > 0 || enduranceStats.totalStreetReps > 0;

  // Fonction pour compter les séances par jour
  const getSessionsCount = useMemo(() => {
    if (!headerReady || !currentData?.checkedExercises) return {};
    
    const sessionsCount = {};
    
    // Parcourir tous les exercices cochés
    Object.keys(currentData.checkedExercises).forEach(key => {
      if (currentData.checkedExercises[key]) {
        // Extraire la date de la clé (format: YYYY-MM-DD_exerciseId)
        const dateMatch = key.match(/^(\d{4}-\d{2}-\d{2})/);
        if (dateMatch) {
          const dateStr = dateMatch[1];
          sessionsCount[dateStr] = (sessionsCount[dateStr] || 0) + 1;
        }
      }
    });
    
    return sessionsCount;
  }, [headerReady, currentData?.checkedExercises]);

  const calendarYear = new Date().getFullYear();
  const [yearDayBadges, setYearDayBadges] = useState({
    championTopThree: [],
    championRankByDate: {},
    championDate: null,
    stepsTopThree: [],
    stepsLeaderDate: null,
    monthStepsLeaderDates: [],
    kcalLeaderDate: null,
    volumeLeaderDate: null,
    runLeaderDate: null,
    intensityLeaderDate: null
  });

  useEffect(() => {
    if (!garminDataLoaded) return undefined;
    const timerId = window.setTimeout(() => {
      startTransition(() => {
        setYearDayBadges(
          computeCalendarYearDayBadges({
            workoutData: currentData,
            garminData,
            getExerciseNameById,
            classificationCtx: { age: profileAge },
            year: calendarYear
          })
        );
      });
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [
    garminDataLoaded,
    currentData,
    garminData,
    getExerciseNameById,
    profileAge,
    calendarYear
  ]);

  const championForYear = yearDayBadges.championTopThree[0] ?? null;

  const longestStreakRange = useMemo(
    () => (headerReady
      ? calculateLongestTrainingStreakRange(currentData)
      : { length: 0, startDate: null, endDate: null }),
    [headerReady, currentData]
  );

  const formatChampionDate = (ymd) => {
    if (!ymd) return '—';
    try {
      return new Date(`${ymd}T12:00:00`).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return ymd;
    }
  };

  // Calculer les statistiques des séances
  const sessionStats = useMemo(() => {
    const sessions = Object.values(getSessionsCount);
    const totalSessions = sessions.length;
    const totalExercises = sessions.reduce((sum, count) => sum + count, 0);
    const avgExercisesPerSession = totalSessions > 0 ? Math.round(totalExercises / totalSessions) : 0;
    
    // Séances des 7 derniers jours
    const today = new Date();
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = getDateStr(date);
      last7Days.push(getSessionsCount[dateStr] || 0);
    }
    const sessionsThisWeek = last7Days.filter(count => count > 0).length;
    
    return {
      totalSessions,
      totalExercises,
      avgExercisesPerSession,
      sessionsThisWeek,
      last7Days
    };
  }, [getSessionsCount]);

  // ✅ FIX : Ref pour éviter le nettoyage multiple (boucle infinie)
  const hasCleanedMockSessionsRef = useRef(false);

  // ✅ NOUVEAU : Supprimer les sessions mock UNE SEULE FOIS au chargement
  useEffect(() => {
    // Ne nettoyer qu'une seule fois au montage du composant
    if (hasCleanedMockSessionsRef.current) {
      return;
    }
    
    const cleanupMockSessions = async () => {
      try {
        // Marquer comme nettoyé avant l'appel pour éviter les appels multiples
        hasCleanedMockSessionsRef.current = true;
        
        const result = await deleteMockEnduranceSessions();
        if (result.deleted > 0) {
          console.log(`[CalendarTab] ✅ ${result.deleted} sessions mock supprimées:`, result.details);
        }
      } catch (error) {
        console.error('[CalendarTab] ❌ Erreur lors du nettoyage des sessions mock:', error);
        // Réinitialiser le flag en cas d'erreur pour permettre un nouvel essai
        hasCleanedMockSessionsRef.current = false;
      }
    };
    
    // Nettoyer les sessions mock au chargement (une seule fois)
    if (currentData?.enduranceData?.sessions) {
      cleanupMockSessions();
    }
  }, [deleteMockEnduranceSessions]); // ✅ FIX : Supprimer currentData?.enduranceData?.sessions des dépendances

  return (
    <div className="relative min-h-screen">
      {/* Contenu avec z-index relatif — chrome scorebook (esthétique Sport) */}
      <div className="calendar-scorebook relative z-10 space-y-5 p-4 sm:p-6">
      <CalendarHeatmap
        workoutHistory={workoutHistory}
        garminData={garminData}
        garminDataLoaded={garminDataLoaded}
        garminStatus={garminStatus}
        initialViewMode="month"
        championDayDate={yearDayBadges.championDate ?? championForYear?.date ?? null}
        championDetail={championForYear}
        calendarDayBadges={yearDayBadges}
        externalSelectDate={jumpToCalendarDate}
        onExternalSelectHandled={() => setJumpToCalendarDate(null)}
        externalScrollAnchor={calendarScrollAnchor}
        onExternalScrollHandled={() => setCalendarScrollAnchor(null)}
      />

        {/* Module Compteur de Séances */}
      <Card variant="sport" className="calendar-scorebook-panel border-0 shadow-none">
        <CardHeader className="border-b border-[color:var(--csb-line)]">
          <CardTitle className="calendar-scorebook-heading flex items-center gap-2 text-[color:var(--csb-nums)]">
            <Activity className="text-[color:var(--csb-accent)]" size={24} />
            {t('calendar.sessionCounter.title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(championForYear ||
            longestStreakRange.length > 0 ||
            yearDayBadges.stepsTopThree.length > 0) && (
            <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {championForYear ? (
                <button
                  type="button"
                  onClick={() => setJumpToCalendarDate(championForYear.date)}
                  className="calendar-scorebook-counter-best p-4 text-left transition hover:brightness-110"
                >
                  <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-amber-200">
                    <span className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
                      <Crown className="h-5 w-5 text-amber-300" aria-hidden />
                      Meilleur jour
                    </span>
                    <span className="text-[11px] font-normal normal-case text-amber-100/75">
                      {calendarBadgeLegendItems().map((item, idx) => (
                        <span key={item.key}>
                          {idx > 0 ? ' · ' : ''}
                          {item.crown ? (
                            <>
                              <Crown className="mr-0.5 inline h-3 w-3 text-amber-300" aria-hidden />
                              {item.label}
                            </>
                          ) : (
                            <>
                              {item.emoji} {item.label}
                            </>
                          )}
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className="text-lg font-bold text-white">
                    {formatChampionDate(championForYear.date)}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-amber-100/90">
                    <span>
                      Reps {championForYear.breakdown.reps}{' '}
                      <span className="text-amber-400">
                        ({formatPctVsAverage(championForYear.vsAverage?.reps)})
                      </span>
                    </span>
                    <span>
                      Volume {championForYear.breakdown.volumeKg} kg{' '}
                      <span className="text-amber-400">
                        ({formatPctVsAverage(championForYear.vsAverage?.volumeKg)})
                      </span>
                    </span>
                    <span>
                      Course {championForYear.breakdown.runningKm} km{' '}
                      <span className="text-amber-400">
                        ({formatPctVsAverage(championForYear.vsAverage?.runningKm)})
                      </span>
                    </span>
                    <span>
                      Kcal {championForYear.breakdown.activeKcal}{' '}
                      <span className="text-amber-400">
                        ({formatPctVsAverage(championForYear.vsAverage?.activeKcal)})
                      </span>
                    </span>
                  </div>
                  {yearDayBadges.championTopThree[1] || yearDayBadges.championTopThree[2] ? (
                    <p className="mt-2 text-[11px] text-amber-400/90">
                      {yearDayBadges.championTopThree[1]
                        ? `${CALENDAR_BADGE_EMOJI.champion2} ${formatChampionDate(yearDayBadges.championTopThree[1].date)}`
                        : ''}
                      {yearDayBadges.championTopThree[1] && yearDayBadges.championTopThree[2]
                        ? ' — '
                        : ''}
                      {yearDayBadges.championTopThree[2]
                        ? `${CALENDAR_BADGE_EMOJI.champion3} ${formatChampionDate(yearDayBadges.championTopThree[2].date)}`
                        : ''}
                    </p>
                  ) : null}
                  <p className="mt-2 text-[11px] text-amber-500/90">
                    Touchez pour ouvrir ce jour sur le calendrier (performances en bas à gauche, au-dessus des barres ; repos en haut à droite).
                  </p>
                </button>
              ) : yearDayBadges.stepsTopThree.length > 0 ? (
                <div className="calendar-scorebook-tile p-4">
                  <div className="calendar-scorebook-label mb-2 text-[11px]">
                    {calendarBadgeLegendItems().map((item, idx) => (
                      <span key={item.key}>
                        {idx > 0 ? ' · ' : ''}
                        {item.crown ? (
                          <>
                            <Crown className="mr-0.5 inline h-3 w-3 text-amber-300" aria-hidden />
                            {item.label}
                          </>
                        ) : (
                          <>
                            {item.emoji} {item.label}
                          </>
                        )}
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-slate-400">Symboles sur les cases du calendrier ci-dessous.</p>
                </div>
              ) : null}
              {yearDayBadges.stepsTopThree[0] ? (
                <button
                  type="button"
                  onClick={() => setJumpToCalendarDate(yearDayBadges.stepsTopThree[0].date)}
                  className="calendar-scorebook-counter-steps p-4 text-left transition hover:brightness-110"
                >
                  <div className="mb-2 flex items-center gap-2 text-sky-200">
                    <span className="text-lg" aria-hidden>
                      {stepsLeaderEmoji(1)}
                    </span>
                    <span className="text-sm font-semibold uppercase tracking-wide">
                      Jour le plus de pas
                    </span>
                  </div>
                  <div className="text-lg font-bold text-white">
                    {formatChampionDate(yearDayBadges.stepsTopThree[0].date)}
                  </div>
                  <p className="mt-2 text-sm text-sky-200/90">
                    {yearDayBadges.stepsTopThree[0].steps.toLocaleString('fr-FR')} pas
                  </p>
                  {yearDayBadges.stepsTopThree[1] || yearDayBadges.stepsTopThree[2] ? (
                    <p className="mt-2 text-[11px] text-sky-400/90">
                      {yearDayBadges.stepsTopThree[1]
                        ? `${formatStepsRankLabel(2)} : ${formatChampionDate(yearDayBadges.stepsTopThree[1].date)} · ${yearDayBadges.stepsTopThree[1].steps.toLocaleString('fr-FR')} pas`
                        : ''}
                      {yearDayBadges.stepsTopThree[1] && yearDayBadges.stepsTopThree[2] ? ' — ' : ''}
                      {yearDayBadges.stepsTopThree[2]
                        ? `${formatStepsRankLabel(3)} : ${formatChampionDate(yearDayBadges.stepsTopThree[2].date)} · ${yearDayBadges.stepsTopThree[2].steps.toLocaleString('fr-FR')} pas`
                        : ''}
                    </p>
                  ) : null}
                </button>
              ) : null}
              {longestStreakRange.length > 0 ? (
                <div className="calendar-scorebook-counter-streak p-4 text-center">
                  <div className="mb-2 flex items-center justify-center gap-2 text-[color:var(--csb-b-o)]">
                    <Flame className="h-5 w-5" aria-hidden />
                    <span className="text-sm font-semibold uppercase tracking-wide">
                      Meilleure série
                    </span>
                  </div>
                  <div className="calendar-scorebook-tile-num text-3xl tabular-nums">
                    {longestStreakRange.length} j
                  </div>
                  {longestStreakRange.startDate && longestStreakRange.endDate ? (
                    <div className="calendar-scorebook-label mt-2 text-sm">
                      {formatChampionDate(longestStreakRange.startDate)} →{' '}
                      {formatChampionDate(longestStreakRange.endDate)}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}

          {/* Statistiques principales */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
            {/* Total des séances */}
            <div className="calendar-scorebook-tile p-4 text-center">
              <div className="mb-2 flex items-center justify-center">
                <Calendar className="mr-2 text-[color:var(--csb-accent)]" size={20} />
                <span className="calendar-scorebook-label text-sm">{t('calendar.sessionCounter.totalSessions')}</span>
              </div>
              <div className="calendar-scorebook-tile-num text-3xl">{sessionStats.totalSessions}</div>
              <div className="calendar-scorebook-label mt-1 text-xs">{t('calendar.sessionCounter.trainingDays')}</div>
            </div>

            {/* Total des exercices */}
            <div className="calendar-scorebook-tile p-4 text-center">
              <div className="mb-2 flex items-center justify-center">
                <Target className="mr-2 text-[color:var(--csb-accent)]" size={20} />
                <span className="calendar-scorebook-label text-sm">{t('calendar.sessionCounter.totalExercises')}</span>
              </div>
              <div className="calendar-scorebook-tile-num text-3xl">{sessionStats.totalExercises}</div>
              <div className="calendar-scorebook-label mt-1 text-xs">{t('calendar.sessionCounter.exercisesCompleted')}</div>
            </div>

            {/* Moyenne par séance */}
            <div className="calendar-scorebook-tile p-4 text-center">
              <div className="mb-2 flex items-center justify-center">
                <Activity className="mr-2 text-[color:var(--csb-gold)]" size={20} />
                <span className="calendar-scorebook-label text-sm">{t('calendar.sessionCounter.avgPerSession')}</span>
              </div>
              <div className="calendar-scorebook-tile-num text-3xl">{sessionStats.avgExercisesPerSession}</div>
              <div className="calendar-scorebook-label mt-1 text-xs">{t('calendar.sessionCounter.exercisesPerSession')}</div>
            </div>

            {/* Séances cette semaine */}
            <div className="calendar-scorebook-tile p-4 text-center">
              <div className="mb-2 flex items-center justify-center">
                <Flame className="mr-2 text-[color:var(--csb-b-o)]" size={20} />
                <span className="calendar-scorebook-label text-sm">{t('calendar.sessionCounter.thisWeek')}</span>
              </div>
              <div className="calendar-scorebook-tile-num text-3xl">{sessionStats.sessionsThisWeek}</div>
              <div className="calendar-scorebook-label mt-1 text-xs">{t('calendar.sessionCounter.sessionsPer7Days')}</div>
            </div>
          </div>

          {showCumulativeSummaryRow && (
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="calendar-scorebook-tile p-4 text-center">
                <div className="mb-2 flex items-center justify-center">
                  <Repeat className="mr-2 text-[color:var(--csb-b-p)]" size={18} />
                  <span className="calendar-scorebook-label text-sm">{t('calendar.cumulativeStats.streetReps')}</span>
                </div>
                <div className="calendar-scorebook-tile-num text-3xl">{enduranceStats.totalStreetReps}</div>
                {enduranceStats.totalStreetVolumeKg > 0 ? (
                  <div className="mt-2 text-sm font-medium text-[color:var(--csb-gold)]">
                    {t('calendar.cumulativeStats.volumeLifted', {
                      kg: Math.round(enduranceStats.totalStreetVolumeKg).toLocaleString('fr-FR')
                    })}
                  </div>
                ) : (
                  <div className="calendar-scorebook-label mt-2 text-xs">{t('calendar.cumulativeStats.volumeLiftedHint')}</div>
                )}
              </div>
              <div className="calendar-scorebook-tile p-4 text-center">
                <div className="mb-2 flex items-center justify-center">
                  <Clock className="mr-2 text-[color:var(--csb-gold)]" size={18} />
                  <span className="calendar-scorebook-label text-sm">{t('calendar.cumulativeStats.enduranceMinutes')}</span>
                </div>
                <div className="calendar-scorebook-tile-num text-3xl">{enduranceStats.totalEnduranceMinutes}</div>
                <div className="calendar-scorebook-label mt-1 text-xs">{t('calendar.enduranceChallenges.minutes')}</div>
              </div>
              <div className="calendar-scorebook-tile p-4 text-center">
                <div className="mb-2 flex items-center justify-center">
                  <Flame className="mr-2 text-[color:var(--csb-b-o)]" size={18} />
                  <span className="calendar-scorebook-label text-sm">{t('calendar.cumulativeStats.runningTime')}</span>
                </div>
                <div className="calendar-scorebook-tile-num text-xl tabular-nums">{runningTimeCumulativeLabel}</div>
              </div>
            </div>
          )}

          {/* 🏃 Défis d'Endurance */}
          {showEnduranceChallenges && (
            <div className="mb-6">
              <h4 className="calendar-scorebook-heading mb-3 flex items-center text-lg">
                <Zap className="mr-2 text-[color:var(--csb-accent)]" size={16} />
                {t('calendar.enduranceChallenges.title')}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                {/* Boxe */}
                {enduranceStats.byActivity.boxing.sessions > 0 && (
                  <div className="bg-red-900/30 border border-red-500/30 rounded-lg p-3 text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Dumbbell className="text-red-400 mr-1" size={16} />
                      <span className="text-red-300 text-xs font-medium">{t('calendar.enduranceChallenges.boxing')}</span>
                    </div>
                    <div className="text-lg font-bold text-white">{enduranceStats.byActivity.boxing.sessions}</div>
                    <div className="text-xs text-red-400">{enduranceStats.byActivity.boxing.reps} {t('calendar.enduranceChallenges.reps')}</div>
                  </div>
                )}

                {/* Pompes */}
                {(enduranceStats.byActivity.pushups.sessions > 0 ||
                  enduranceStats.byActivity.pushups.reps > 0) && (
                  <button
                    type="button"
                    onClick={() => requestOpenEnduranceSubTab('pushups')}
                    className="bg-blue-900/30 border border-blue-500/30 rounded-lg p-3 text-center w-full cursor-pointer hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-blue-400/50 transition-all"
                  >
                    <div className="flex items-center justify-center mb-1">
                      <Activity className="text-blue-400 mr-1" size={16} />
                      <span className="text-blue-300 text-xs font-medium">{t('calendar.enduranceChallenges.pushups')}</span>
                    </div>
                    <div className="text-lg font-bold text-white">{enduranceStats.byActivity.pushups.sessions}</div>
                    <div className="text-xs text-blue-400">{enduranceStats.byActivity.pushups.reps} {t('calendar.enduranceChallenges.reps')}</div>
                  </button>
                )}

                {/* Natation */}
                {enduranceStats.byActivity.swimming.sessions > 0 && (
                  <button
                    type="button"
                    onClick={() => requestOpenEnduranceSubTab('swimming')}
                    className="bg-cyan-900/30 border border-cyan-500/30 rounded-lg p-3 text-center w-full cursor-pointer hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 transition-all"
                  >
                    <div className="flex items-center justify-center mb-1">
                      <Target className="text-cyan-400 mr-1" size={16} />
                      <span className="text-cyan-300 text-xs font-medium">{t('calendar.enduranceChallenges.swimming')}</span>
                    </div>
                    <div className="text-lg font-bold text-white">{enduranceStats.byActivity.swimming.sessions}</div>
                    <div className="text-xs text-cyan-400">
                      {Math.round(enduranceStats.byActivity.swimming.distance)}
                      {t('calendar.enduranceChallenges.meters')}
                    </div>
                  </button>
                )}

                {/* Corde à sauter */}
                {enduranceStats.byActivity.jumprope.sessions > 0 && (
                  <button
                    type="button"
                    onClick={() => requestOpenEnduranceSubTab('jumprope')}
                    className="bg-green-900/30 border border-green-500/30 rounded-lg p-3 text-center w-full cursor-pointer hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-green-400/50 transition-all"
                  >
                    <div className="flex items-center justify-center mb-1">
                      <Zap className="text-green-400 mr-1" size={16} />
                      <span className="text-green-300 text-xs font-medium">{t('calendar.enduranceChallenges.jumpropeShort')}</span>
                    </div>
                    <div className="text-lg font-bold text-white">{enduranceStats.byActivity.jumprope.sessions}</div>
                    <div className="text-xs text-green-400">{enduranceStats.byActivity.jumprope.jumps} {t('calendar.enduranceChallenges.jumps')}</div>
                  </button>
                )}

                {/* Course */}
                {enduranceStats.byActivity.running.sessions > 0 && (
                  <button
                    type="button"
                    onClick={() => requestOpenEnduranceSubTab('running')}
                    className="bg-orange-900/30 border border-orange-500/30 rounded-lg p-3 text-center w-full cursor-pointer hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-orange-400/50 transition-all"
                  >
                    <div className="flex items-center justify-center mb-1">
                      <Flame className="text-orange-400 mr-1" size={16} />
                      <span className="text-orange-300 text-xs font-medium">{t('calendar.enduranceChallenges.running')}</span>
                    </div>
                    <div className="text-lg font-bold text-white">{enduranceStats.byActivity.running.sessions}</div>
                    <div className="text-xs text-orange-400">{runningDistanceChallengeLabel}</div>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 📊 Graphique des 7 derniers jours - Amélioré */}
          <div className="mt-6">
            <h4 className="calendar-scorebook-heading mb-3 flex items-center text-lg">
              <Activity className="mr-2 text-[color:var(--csb-accent)]" size={16} />
              {t('calendar.activityChart.title')}
            </h4>
            <div className="calendar-scorebook-tile p-4">
              {/* Légende des intensités */}
              <div className="calendar-scorebook-label mb-4 flex items-center justify-between text-xs">
                <span>{t('calendar.activityChart.lowActivity')}</span>
                <span>{t('calendar.activityChart.highActivity')}</span>
              </div>
              
              {/* Graphique en barres */}
              <div className="flex items-end justify-between h-24">
                {sessionStats.last7Days.map((count, index) => {
                  const date = new Date();
                  date.setDate(date.getDate() - (6 - index));
                  const dayName = date.toLocaleDateString('fr-FR', { weekday: 'short' });
                  const maxHeight = Math.max(...sessionStats.last7Days, 1);
                  const height = count > 0 ? Math.max((count / maxHeight) * 80, 8) : 0;
                  const barTint =
                    count > 0
                      ? calendarSportScorebookBackground(0.08 + (count / maxHeight) * 0.9)
                      : undefined;

                  return (
                    <div key={index} className="flex flex-col items-center flex-1 group">
                      {/* Barre */}
                      <div className="relative w-8 mb-2">
                        <div
                          className={`w-full rounded-t transition-all duration-300 ${
                            count > 0
                              ? 'border border-[color:var(--csb-line)] shadow-md'
                              : 'ring-1 ring-[color:var(--csb-line-soft)]'
                          }`}
                          style={{
                            height: `${height || 3}px`,
                            ...(barTint
                              ? { backgroundColor: barTint }
                              : { background: 'var(--csb-line)' })
                          }}
                        />
                        {/* Tooltip */}
                        <div className="absolute -top-8 left-1/2 z-10 -translate-x-1/2 transform whitespace-nowrap rounded border border-[color:var(--csb-line)] bg-[color:var(--csb-surface-2)] px-2 py-1 text-xs text-[color:var(--csb-nums)] opacity-0 transition-opacity group-hover:opacity-100">
                          {dayName}: {count} {t('calendar.activityChart.exercises')}
                        </div>
                      </div>
                      
                      {/* Jour */}
                      <div className="calendar-scorebook-label text-xs font-medium">{dayName}</div>
                      
                      {/* Valeur */}
                      <div
                        className={`mt-1 text-xs font-bold ${
                          count > 0 ? 'text-[color:var(--csb-nums)]' : 'text-[color:var(--csb-lbl)]'
                        }`}
                      >
                        {count}
                      </div>
                    </div>
                  );
                })}
              </div>
              
              {/* Statistiques résumées */}
              <div className="mt-4 border-t border-[#0F4C5C]/40 pt-4">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-lg font-bold text-white">{sessionStats.last7Days.reduce((a, b) => a + b, 0)}</div>
                    <div className="text-xs text-teal-600">{t('calendar.activityChart.totalExercises')}</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-white">{sessionStats.last7Days.filter(count => count > 0).length}</div>
                    <div className="text-xs text-teal-600">{t('calendar.activityChart.activeDays')}</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-white">
                      {sessionStats.last7Days.length > 0 ? Math.round(sessionStats.last7Days.reduce((a, b) => a + b, 0) / sessionStats.last7Days.length) : 0}
                    </div>
                    <div className="text-xs text-teal-600">{t('calendar.activityChart.avgPerDay')}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Calendrier existant */}
      {/* ✅ NOUVEAU : Légende des justifications */}
      <Card variant="sport" className="calendar-scorebook-panel border-0 shadow-none">
        <CardHeader className="border-b border-[color:var(--csb-line)]">
          <CardTitle className="calendar-scorebook-heading text-sm">{t('calendar.legend.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <div className="calendar-scorebook-label flex items-center gap-2 text-xs">
              <i
                className="inline-block rounded-lg border border-[color:var(--csb-line)] bg-[color:var(--csb-surface)]"
                style={{ width: 26, height: 26 }}
              />
              Sans données
            </div>
            <div className="calendar-scorebook-label flex items-center gap-2 text-xs">
              <i className="calendar-scorebook-legend-rest inline-block" />
              Repos
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(JUSTIFICATION_REASONS).map(([, reason]) => {
              const label = t(`justification.${reason}`);
              const icon = JUSTIFICATION_ICONS[reason];
              const hue =
                reason === JUSTIFICATION_REASONS.MALADIE
                  ? 'oklch(0.7 0.2 22)'
                  : reason === JUSTIFICATION_REASONS.FLEMME
                    ? 'oklch(0.77 0.17 55)'
                    : reason === JUSTIFICATION_REASONS.PAS_LE_TEMPS
                      ? 'oklch(0.88 0.16 95)'
                      : reason === JUSTIFICATION_REASONS.REPOS
                        ? 'oklch(0.73 0.15 245)'
                        : 'oklch(0.72 0.17 300)';
              return (
                <div
                  key={reason}
                  className="calendar-scorebook-just-chip"
                  style={{ '--csb-j': hue }}
                >
                  <span aria-hidden="true">{icon}</span>
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
          <p className="calendar-scorebook-label mt-3 text-xs">
            {t('calendar.legend.description')}
          </p>
        </CardContent>
      </Card>

      <SportCalendarColorFactorsPanel
        t={t}
        volume7dKg={calendarLiftVolumeWindow.vol7}
        volumeAllKg={calendarLiftVolumeWindow.allVol}
      />
      </div>
    </div>
  );
};

export default CalendarTab;