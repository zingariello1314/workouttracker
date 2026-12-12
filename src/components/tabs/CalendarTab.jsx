import React, { useMemo, useState, useEffect, useRef, startTransition } from 'react';
import { Calendar, Activity, Target, Flame, Zap, Clock, Dumbbell, Repeat, Crown, Footprints } from 'lucide-react';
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
  /** Aligné sur la maquette : compteur replié par défaut (affiché via yearTopSlot). */
  const [counterCollapsed, setCounterCollapsed] = useState(true);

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

  const formatChampionDateShort = (ymd) => {
    if (!ymd) return '—';
    try {
      return new Date(`${ymd}T12:00:00`).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short'
      });
    } catch {
      return ymd;
    }
  };

  const pctClass = (pct) => {
    if (pct == null || !Number.isFinite(pct)) return '';
    return pct < 0 ? 'is-neg' : 'is-pos';
  };

  const badgeLegendGroups = useMemo(
    () => [
      {
        title: 'Meilleurs jours',
        items: calendarBadgeLegendItems().filter((item) =>
          ['crown', 'champion2', 'champion3', 'steps', 'monthSteps', 'kcal', 'volume', 'run', 'intensity'].includes(
            item.key
          )
        )
      },
      {
        title: 'Meilleures semaines · pas',
        items: calendarBadgeLegendItems().filter((item) => String(item.key).startsWith('weekSteps'))
      },
      {
        title: 'Meilleures semaines · reps',
        items: calendarBadgeLegendItems().filter((item) => String(item.key).startsWith('weekReps'))
      }
    ],
    []
  );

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

  const weekExerciseStats = useMemo(() => {
    const total = sessionStats.last7Days.reduce((a, b) => a + b, 0);
    const active = sessionStats.last7Days.filter((count) => count > 0).length;
    return { total, active };
  }, [sessionStats.last7Days]);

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
      {/* Tokens scorebook sans gros fond opaque — laisse voir le fond d’écran */}
      <div className="calendar-scorebook calendar-scorebook-chrome relative z-10">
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
        yearTopSlot={
      <Card
        variant="sport"
        className={`calendar-scorebook-panel shadow-none${counterCollapsed ? ' calendar-scorebook-cpt-collapsed' : ''}`}
        id="calendar-session-counter"
      >
        <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-[color:var(--csb-line)]">
          <CardTitle className="calendar-scorebook-heading flex items-center gap-2 text-[color:var(--csb-nums)]">
            <Activity className="text-[color:var(--csb-accent)]" size={24} />
            {t('calendar.sessionCounter.title')}
          </CardTitle>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-[10px] border border-[color:var(--csb-line)] px-3 py-1.5 text-xs font-semibold text-[color:var(--csb-accent)]"
            aria-expanded={!counterCollapsed}
            onClick={() => setCounterCollapsed((c) => !c)}
          >
            {counterCollapsed
              ? t('calendar.sessionCounter.expand', 'Tout voir')
              : t('calendar.sessionCounter.collapse', 'Réduire')}
          </button>
        </CardHeader>
        <CardContent>
          {/* Version réduite — maquette .sumc (cachée si Tout voir) */}
          <div className="calendar-scorebook-cpt-sum">
            {championForYear ? (
              <button
                type="button"
                onClick={() => setJumpToCalendarDate(championForYear.date)}
                className="calendar-scorebook-counter-best calendar-scorebook-cpt-bestm text-left transition hover:brightness-110"
              >
                <h3 className="calendar-scorebook-cpt-best-title">
                  <Crown className="h-5 w-5 shrink-0" aria-hidden />
                  Meilleur jour
                </h3>
                <div className="calendar-scorebook-cpt-date">{formatChampionDate(championForYear.date)}</div>
                <div className="calendar-scorebook-cpt-metrics">
                  <div>
                    <b>
                      {championForYear.breakdown.reps}
                      <em className={pctClass(championForYear.vsAverage?.reps)}>
                        {formatPctVsAverage(championForYear.vsAverage?.reps)}
                      </em>
                    </b>
                    <span>Reps</span>
                  </div>
                  <div>
                    <b>
                      {Number(championForYear.breakdown.volumeKg || 0).toLocaleString('fr-FR')} kg
                      <em className={pctClass(championForYear.vsAverage?.volumeKg)}>
                        {formatPctVsAverage(championForYear.vsAverage?.volumeKg)}
                      </em>
                    </b>
                    <span>Volume</span>
                  </div>
                  <div>
                    <b>
                      {championForYear.breakdown.runningKm} km
                      <em className={pctClass(championForYear.vsAverage?.runningKm)}>
                        {formatPctVsAverage(championForYear.vsAverage?.runningKm)}
                      </em>
                    </b>
                    <span>Course</span>
                  </div>
                  <div>
                    <b>
                      {championForYear.breakdown.activeKcal}
                      <em className={pctClass(championForYear.vsAverage?.activeKcal)}>
                        {formatPctVsAverage(championForYear.vsAverage?.activeKcal)}
                      </em>
                    </b>
                    <span>Kcal</span>
                  </div>
                </div>
                {yearDayBadges.championTopThree[1] || yearDayBadges.championTopThree[2] ? (
                  <div className="calendar-scorebook-cpt-podium">
                    {yearDayBadges.championTopThree[1] ? (
                      <span>
                        {CALENDAR_BADGE_EMOJI.champion2}{' '}
                        <b>{formatChampionDate(yearDayBadges.championTopThree[1].date)}</b>
                      </span>
                    ) : null}
                    {yearDayBadges.championTopThree[2] ? (
                      <span>
                        {CALENDAR_BADGE_EMOJI.champion3}{' '}
                        <b>{formatChampionDate(yearDayBadges.championTopThree[2].date)}</b>
                      </span>
                    ) : null}
                  </div>
                ) : null}
                <p className="calendar-scorebook-cpt-hint">
                  Touchez pour ouvrir ce jour sur le calendrier (performances en bas à gauche ; au-dessus des
                  barres ; repos en haut à droite).
                </p>
              </button>
            ) : (
              <div className="calendar-scorebook-counter-best calendar-scorebook-cpt-bestm">
                <h3 className="calendar-scorebook-cpt-best-title">
                  <Crown className="h-5 w-5 shrink-0" aria-hidden />
                  Meilleur jour
                </h3>
                <p className="calendar-scorebook-cpt-hint">Pas encore de jour champion pour cette année.</p>
              </div>
            )}

            <div className="calendar-scorebook-cpt-minis">
              <div className="calendar-scorebook-cpt-mg-block">
                <div className="calendar-scorebook-cpt-gl">Séances</div>
                <div className="calendar-scorebook-cpt-mg">
                  <div className="calendar-scorebook-ms" data-tone="rec">
                    <i className="calendar-scorebook-ms-ic">
                      <Calendar size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{sessionStats.totalSessions}</b>
                      <span>{t('calendar.sessionCounter.totalSessions')}</span>
                    </div>
                  </div>
                  <div className="calendar-scorebook-ms" data-tone="mus">
                    <i className="calendar-scorebook-ms-ic">
                      <Target size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{sessionStats.totalExercises}</b>
                      <span>{t('calendar.sessionCounter.totalExercises')}</span>
                    </div>
                  </div>
                  <div className="calendar-scorebook-ms" data-tone="pk">
                    <i className="calendar-scorebook-ms-ic">
                      <Activity size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{sessionStats.avgExercisesPerSession}</b>
                      <span>{t('calendar.sessionCounter.exercisesPerSession')}</span>
                    </div>
                  </div>
                  <div className="calendar-scorebook-ms" data-tone="en">
                    <i className="calendar-scorebook-ms-ic">
                      <Flame size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{sessionStats.sessionsThisWeek}</b>
                      <span>{t('calendar.sessionCounter.thisWeek')}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="calendar-scorebook-cpt-mg-block">
                <div className="calendar-scorebook-cpt-gl">Records et charge</div>
                <div className="calendar-scorebook-cpt-mg">
                  <div className="calendar-scorebook-ms" data-tone="run">
                    <i className="calendar-scorebook-ms-ic">
                      <Flame size={17} aria-hidden />
                    </i>
                    <div>
                      <b>
                        {longestStreakRange.length || 0}
                        <small>j</small>
                      </b>
                      <span>
                        Meilleure série
                        {longestStreakRange.startDate && longestStreakRange.endDate
                          ? ` · ${formatChampionDateShort(longestStreakRange.startDate)} → ${formatChampionDateShort(longestStreakRange.endDate)}`
                          : ''}
                      </span>
                    </div>
                  </div>
                  <div className="calendar-scorebook-ms" data-tone="pas">
                    <i className="calendar-scorebook-ms-ic">
                      <Footprints size={17} aria-hidden />
                    </i>
                    <div>
                      <b>
                        {yearDayBadges.stepsTopThree[0]
                          ? yearDayBadges.stepsTopThree[0].steps.toLocaleString('fr-FR')
                          : '—'}
                      </b>
                      <span>
                        Pas, record
                        {yearDayBadges.stepsTopThree[0]
                          ? ` · ${formatChampionDateShort(yearDayBadges.stepsTopThree[0].date)}`
                          : ''}
                      </span>
                    </div>
                  </div>
                  <div className="calendar-scorebook-ms" data-tone="mus">
                    <i className="calendar-scorebook-ms-ic">
                      <Repeat size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{enduranceStats.totalStreetReps.toLocaleString('fr-FR')}</b>
                      <span>
                        Reps programme
                        {enduranceStats.totalStreetVolumeKg > 0
                          ? ` · ${Math.round(enduranceStats.totalStreetVolumeKg).toLocaleString('fr-FR')} kg×reps`
                          : ''}
                      </span>
                    </div>
                  </div>
                  <div className="calendar-scorebook-ms" data-tone="rec">
                    <i className="calendar-scorebook-ms-ic">
                      <Zap size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{weekExerciseStats.total}</b>
                      <span>
                        Exercices sur 7 jours · {weekExerciseStats.active} jour
                        {weekExerciseStats.active > 1 ? 's' : ''} actif
                        {weekExerciseStats.active > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="calendar-scorebook-cpt-mg-block">
                <div className="calendar-scorebook-cpt-gl">Endurance</div>
                <div className="calendar-scorebook-cpt-mg">
                  <div className="calendar-scorebook-ms" data-tone="run">
                    <i className="calendar-scorebook-ms-ic">
                      <Clock size={17} aria-hidden />
                    </i>
                    <div>
                      <b>
                        {Number(enduranceStats.totalEnduranceMinutes || 0).toLocaleString('fr-FR', {
                          maximumFractionDigits: 2
                        })}
                      </b>
                      <span>Minutes sport</span>
                    </div>
                  </div>
                  <div className="calendar-scorebook-ms" data-tone="run">
                    <i className="calendar-scorebook-ms-ic">
                      <Clock size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{runningTimeCumulativeLabel}</b>
                      <span>Temps total course</span>
                    </div>
                  </div>
                  <div className="calendar-scorebook-ms" data-tone="mus">
                    <i className="calendar-scorebook-ms-ic">
                      <Zap size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{enduranceStats.byActivity.pushups.sessions}</b>
                      <span>
                        Défi Pompes
                        {enduranceStats.byActivity.pushups.reps > 0
                          ? ` · ${enduranceStats.byActivity.pushups.reps} reps`
                          : ''}
                      </span>
                    </div>
                  </div>
                  <div className="calendar-scorebook-ms" data-tone="run">
                    <i className="calendar-scorebook-ms-ic">
                      <Flame size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{enduranceStats.byActivity.running.sessions}</b>
                      <span>
                        Défi Course
                        {runningDistanceChallengeLabel ? ` · ${runningDistanceChallengeLabel}` : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={`calendar-scorebook-cpt-full${counterCollapsed ? ' is-collapsed' : ''}`} data-cpt-full>
          {/* Meilleur jour + légende badges — maquette .best (version développée) */}
          <div className="calendar-scorebook-cpt-best-full mb-6">
            <div>
              {championForYear ? (
                <button
                  type="button"
                  onClick={() => setJumpToCalendarDate(championForYear.date)}
                  className="calendar-scorebook-cpt-best-link w-full text-left"
                >
                  <h3 className="calendar-scorebook-cpt-best-title">
                    <Crown className="h-5 w-5 shrink-0" aria-hidden />
                    Meilleur jour
                  </h3>
                  <div className="calendar-scorebook-cpt-date">{formatChampionDate(championForYear.date)}</div>
                  <div className="calendar-scorebook-cpt-metrics">
                    <div>
                      <b>
                        {championForYear.breakdown.reps}
                        <em className={pctClass(championForYear.vsAverage?.reps)}>
                          {formatPctVsAverage(championForYear.vsAverage?.reps)}
                        </em>
                      </b>
                      <span>Reps</span>
                    </div>
                    <div>
                      <b>
                        {Number(championForYear.breakdown.volumeKg || 0).toLocaleString('fr-FR')} kg
                        <em className={pctClass(championForYear.vsAverage?.volumeKg)}>
                          {formatPctVsAverage(championForYear.vsAverage?.volumeKg)}
                        </em>
                      </b>
                      <span>Volume</span>
                    </div>
                    <div>
                      <b>
                        {championForYear.breakdown.runningKm} km
                        <em className={pctClass(championForYear.vsAverage?.runningKm)}>
                          {formatPctVsAverage(championForYear.vsAverage?.runningKm)}
                        </em>
                      </b>
                      <span>Course</span>
                    </div>
                    <div>
                      <b>
                        {championForYear.breakdown.activeKcal}
                        <em className={pctClass(championForYear.vsAverage?.activeKcal)}>
                          {formatPctVsAverage(championForYear.vsAverage?.activeKcal)}
                        </em>
                      </b>
                      <span>Kcal</span>
                    </div>
                  </div>
                  {yearDayBadges.championTopThree[1] || yearDayBadges.championTopThree[2] ? (
                    <div className="calendar-scorebook-cpt-podium">
                      {yearDayBadges.championTopThree[1] ? (
                        <span>
                          {CALENDAR_BADGE_EMOJI.champion2}{' '}
                          <b>{formatChampionDate(yearDayBadges.championTopThree[1].date)}</b>
                        </span>
                      ) : null}
                      {yearDayBadges.championTopThree[2] ? (
                        <span>
                          {CALENDAR_BADGE_EMOJI.champion3}{' '}
                          <b>{formatChampionDate(yearDayBadges.championTopThree[2].date)}</b>
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                  <p className="calendar-scorebook-cpt-hint">
                    Touchez pour ouvrir ce jour sur le calendrier (performances en bas à gauche ; au-dessus des
                    barres ; repos en haut à droite).
                  </p>
                </button>
              ) : (
                <div>
                  <h3 className="calendar-scorebook-cpt-best-title">
                    <Crown className="h-5 w-5 shrink-0" aria-hidden />
                    Meilleur jour
                  </h3>
                  <p className="calendar-scorebook-cpt-hint">Pas encore de jour champion pour cette année.</p>
                </div>
              )}
            </div>
            <div className="calendar-scorebook-cpt-badges" aria-label="Légende des badges calendrier">
              {badgeLegendGroups.map((group) => (
                <div key={group.title} className="calendar-scorebook-cpt-bgrp">
                  <p>{group.title}</p>
                  <div className="calendar-scorebook-cpt-chips">
                    {group.items.map((item) => (
                      <span key={item.key} title={`${group.title} · ${item.label}`}>
                        <i>
                          {item.crown ? <Crown className="inline h-3.5 w-3.5 text-[color:var(--csb-gold)]" aria-hidden /> : item.emoji}
                        </i>
                        {item.label}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="calendar-scorebook-cpt-gt">Records</div>
          {(yearDayBadges.stepsTopThree[0] || longestStreakRange.length > 0) && (
            <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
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
          <div className="calendar-scorebook-cpt-gt">Totaux</div>
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="calendar-scorebook-ms" data-tone="rec">
              <i className="calendar-scorebook-ms-ic">
                <Calendar size={17} aria-hidden />
              </i>
              <div>
                <b>{sessionStats.totalSessions}</b>
                <span>{t('calendar.sessionCounter.totalSessions')}</span>
              </div>
            </div>
            <div className="calendar-scorebook-ms" data-tone="mus">
              <i className="calendar-scorebook-ms-ic">
                <Target size={17} aria-hidden />
              </i>
              <div>
                <b>{sessionStats.totalExercises}</b>
                <span>{t('calendar.sessionCounter.totalExercises')}</span>
              </div>
            </div>
            <div className="calendar-scorebook-ms" data-tone="pk">
              <i className="calendar-scorebook-ms-ic">
                <Activity size={17} aria-hidden />
              </i>
              <div>
                <b>{sessionStats.avgExercisesPerSession}</b>
                <span>{t('calendar.sessionCounter.exercisesPerSession')}</span>
              </div>
            </div>
            <div className="calendar-scorebook-ms" data-tone="en">
              <i className="calendar-scorebook-ms-ic">
                <Flame size={17} aria-hidden />
              </i>
              <div>
                <b>{sessionStats.sessionsThisWeek}</b>
                <span>{t('calendar.sessionCounter.thisWeek')}</span>
              </div>
            </div>
          </div>

          <div className="calendar-scorebook-cpt-gt">Volume et endurance</div>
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
                  <div className="calendar-scorebook-ms" data-tone="pk">
                    <i className="calendar-scorebook-ms-ic">
                      <Dumbbell size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{enduranceStats.byActivity.boxing.sessions}</b>
                      <span>
                        {t('calendar.enduranceChallenges.boxing')} · {enduranceStats.byActivity.boxing.reps}{' '}
                        {t('calendar.enduranceChallenges.reps')}
                      </span>
                    </div>
                  </div>
                )}

                {(enduranceStats.byActivity.pushups.sessions > 0 ||
                  enduranceStats.byActivity.pushups.reps > 0) && (
                  <button
                    type="button"
                    onClick={() => requestOpenEnduranceSubTab('pushups')}
                    className="calendar-scorebook-ms w-full text-left transition hover:brightness-110"
                    data-tone="mus"
                  >
                    <i className="calendar-scorebook-ms-ic">
                      <Activity size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{enduranceStats.byActivity.pushups.sessions}</b>
                      <span>
                        {t('calendar.enduranceChallenges.pushups')} · {enduranceStats.byActivity.pushups.reps}{' '}
                        {t('calendar.enduranceChallenges.reps')}
                      </span>
                    </div>
                  </button>
                )}

                {enduranceStats.byActivity.swimming.sessions > 0 && (
                  <button
                    type="button"
                    onClick={() => requestOpenEnduranceSubTab('swimming')}
                    className="calendar-scorebook-ms w-full text-left transition hover:brightness-110"
                    data-tone="pas"
                  >
                    <i className="calendar-scorebook-ms-ic">
                      <Target size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{enduranceStats.byActivity.swimming.sessions}</b>
                      <span>
                        {t('calendar.enduranceChallenges.swimming')} ·{' '}
                        {Math.round(enduranceStats.byActivity.swimming.distance)}
                        {t('calendar.enduranceChallenges.meters')}
                      </span>
                    </div>
                  </button>
                )}

                {enduranceStats.byActivity.jumprope.sessions > 0 && (
                  <button
                    type="button"
                    onClick={() => requestOpenEnduranceSubTab('jumprope')}
                    className="calendar-scorebook-ms w-full text-left transition hover:brightness-110"
                    data-tone="en"
                  >
                    <i className="calendar-scorebook-ms-ic">
                      <Zap size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{enduranceStats.byActivity.jumprope.sessions}</b>
                      <span>
                        {t('calendar.enduranceChallenges.jumpropeShort')} ·{' '}
                        {enduranceStats.byActivity.jumprope.jumps} {t('calendar.enduranceChallenges.jumps')}
                      </span>
                    </div>
                  </button>
                )}

                {enduranceStats.byActivity.running.sessions > 0 && (
                  <button
                    type="button"
                    onClick={() => requestOpenEnduranceSubTab('running')}
                    className="calendar-scorebook-ms w-full text-left transition hover:brightness-110"
                    data-tone="run"
                  >
                    <i className="calendar-scorebook-ms-ic">
                      <Flame size={17} aria-hidden />
                    </i>
                    <div>
                      <b>{enduranceStats.byActivity.running.sessions}</b>
                      <span>
                        {t('calendar.enduranceChallenges.running')} · {runningDistanceChallengeLabel}
                      </span>
                    </div>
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
              <div className="calendar-scorebook-cpt-three mt-4 border-t border-[color:var(--csb-line)] pt-4">
                <div>
                  <b>{weekExerciseStats.total}</b>
                  <span>{t('calendar.activityChart.totalExercises')}</span>
                </div>
                <div>
                  <b>{weekExerciseStats.active}</b>
                  <span>{t('calendar.activityChart.activeDays')}</span>
                </div>
                <div>
                  <b>
                    {sessionStats.last7Days.length > 0
                      ? Math.round(weekExerciseStats.total / sessionStats.last7Days.length)
                      : 0}
                  </b>
                  <span>{t('calendar.activityChart.avgPerDay')}</span>
                </div>
              </div>
            </div>
          </div>
          </div>
        </CardContent>
      </Card>
        }
        yearBottomSlot={
          <SportCalendarColorFactorsPanel
            t={t}
            volume7dKg={calendarLiftVolumeWindow.vol7}
            volumeAllKg={calendarLiftVolumeWindow.allVol}
          />
        }
      />
      </div>
    </div>
  );
};

export default CalendarTab;