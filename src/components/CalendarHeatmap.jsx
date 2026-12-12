import React, { useState, useMemo, useRef, useEffect, useDeferredValue } from 'react';
import { fingerprintWorkoutAnalytics } from '../services/sport/workoutAnalyticsRevision';
import {
  indexWorkoutStorageKeysByDate,
  indexEnduranceSessionsByDate
} from '../utils/sport/workoutStorageKeysByDate';
import { yieldToMain } from '../utils/sport/yieldToMain';
import { resolveSessionCalendarDate } from '../utils/sessionCalendarDate';
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Activity, 
  Flame, 
  TrendingUp,
  Award,
  Target,
  Clock,
  Zap,
  Crown,
  Footprints,
  Repeat,
  HeartPulse
} from 'lucide-react';
import { useWorkout } from '../context/WorkoutContext';
import { useAuth } from '../context/AuthContext';
import { isAdminUser } from '../utils/accessControl';
import { useToast } from './ui/Toast';
import { getDateStr, getDayName } from '../utils/dateUtils';
import { markCalendarViewPrepared } from '../utils/preloadTabs';
import {
  calendarExerciseRecordElementId,
  calendarEnduranceHistoryElementId,
  CALENDAR_DAY_TOTAL_REPS_ID,
  resolveEnduranceHistoryRowId,
  scrollToCalendarRecordAnchor
} from '../utils/sport/calendarExerciseDeepLink';
import JustificationModal from './modals/JustificationModal';
import { workoutProgram } from '../data/workoutProgram';
import {
  calculateAutoReps,
  detectExerciseUnit,
  formatCalendarExerciseRecordedValue
} from '../utils/exerciseCalculations';
import Input, { Checkbox } from './ui/Input';
import Button from './ui/Button';
import ExerciseTimeInput from './ui/ExerciseTimeInput.jsx';
import { Check, Save, Plus, X, Trash2, Pencil } from 'lucide-react';
import AddExceptionalExerciseModal from './modals/AddExceptionalExerciseModal';
import { CircuitsDaySection } from './tabs/TodayTab/components/CircuitsTodaySection';
import {
  calculateDayIntensityWithGarmin,
  getGarminActivityIcons,
  getGarminCardioMinutesByKindForDate
} from '../utils/garminCalendarUtils';
import { formatCalendarGarminStripesTooltip } from '../utils/calendarDayGarminStripes';
import {
  buildCalendarDayAllRecapRows,
  buildCalendarDayAllStripes
} from '../utils/calendarDayAllStripes';
import { CALENDAR_MOMENTUM_STRIPE_COLORS } from '../utils/calendarDayMomentumStripes';
import { CALENDAR_PHYSICAL_ACTIVITY_COLOR, filterCalendarStripesForYearView } from '../utils/calendarPhysicalActivityStripes';
import { computeDedupedPhysicalDurationMin } from '../utils/calendarPhysicalSessionStripes';
import { normalizeProfileQuestionnaire } from '../features/profileQuestionnaire/schema';
import { computeCalendarMonthSportStats } from '../utils/calendarMonthSportStats';
import { computeCalendarMonthHighlights } from '../utils/calendarMonthHighlights';
import {
  computeYearSportRecordHolders
} from '../utils/calendarSportStatsFormat';
import CalendarDayDataStripes, {
  calendarStripeReservePx
} from './calendar/CalendarDayDataStripes';
import CalendarGtgDayModule from './calendar/CalendarGtgDayModule';
import { CALENDAR_GTG_STRIPE_COLOR, omitGtgOnlyCalendarExercises } from '../utils/calendarGtgDay';
import CalendarRestDayMarker from './calendar/CalendarRestDayMarker';
import CalendarOtherDayMarker from './calendar/CalendarOtherDayMarker';
import CalendarGarminDayRecap from './calendar/CalendarGarminDayRecap';
import CalendarDayRecapDetailPanel from './calendar/CalendarDayRecapDetailPanel';
import CalendarXpInsightsPanel from './calendar/CalendarXpInsightsPanel';
import CalendarDayQuickActions from './calendar/CalendarDayQuickActions';
import CalendarDayTopBadges from './calendar/CalendarDayTopBadges';
import CalendarMonthSportTiles from './calendar/CalendarMonthSportTiles';
import CalendarDayTrainingScorePanel from './calendar/CalendarDayTrainingScorePanel';
import CalendarDayBadgesExplainer from './calendar/CalendarDayBadgesExplainer';
import CalendarDayHolisticScoreChip from './calendar/CalendarDayHolisticScoreChip';
import CalendarDayNutritionSummary from './calendar/CalendarDayNutritionSummary';
import CalendarDayWeightBanner from './calendar/CalendarDayWeightBanner';
import { useNutritionData } from '../hooks/useNutritionData';
import { formatPctVsAverage } from '../utils/calendarDayChampion';
import {
  syncExerciseSetLogTotalReps,
  stripExerciseSetLogForKeys
} from '../utils/exerciseSetLogUtils';
import { calendarBadgesForDate, calendarBadgeDetailsForDate, calendarBadgeSizeScale } from '../utils/calendarYearDayBadges';
import {
  buildYearStrengthLoadReference,
  computeCalendarDayStrengthScore,
  computeCalendarDayHolisticScore
} from '../utils/calendarDayTrainingScores';
import {
  computeCalendarDayVisualContext,
  computeLiftVolumeRelativeVisualBoost01,
  calendarDayHasPaintSignal,
  calendarDayHasWorkoutActivity
} from '../utils/calendarDayVisualModel';
import { gtgCompletionForCalendarDay } from '../utils/calendarGtgCompletion';
import {
  withSessionSaveTimeout,
  isSessionSaveTimeoutError,
} from '../utils/sessionSaveTimeout';
import {
  isMockEnduranceSession,
  parseDurationToMinutes,
  normalizeDateString,
  calculateIntensityLevel,
  calculateTimeIntensityLevel,
  validateDuration,
  validateDate,
  validateNumericValue,
  collectEnduranceSessionsForCalendarDay,
  computeEnduranceDayMetricsForCalendar,
  listUncountedCompletedExceptionalExercises,
  recordedValueForExceptionalExercise,
  exceptionalExerciseStorageKey
} from '../utils/calendarUtils';
import {
  paceMinPerKmFromSession,
  parseRunningSessionDurationMinutes,
  formatPaceMinPerKm
} from '../utils/runningPersonalRecords';
import {
  resolveRunningSessionDisplayType,
  runningSessionTypeLabel
} from '../utils/runningSessionTypeLabel';
import {
  inferRunningSessionTypeFromGarminActivity,
  shouldExcludeStoredGarminRunningSession
} from '../utils/garminRunningLaps';
import { isWalkingLikeRunningSession } from '../utils/runningSessionMovementKind';
import {
  buildDailyTrainingLoadByDate,
  resolveExerciseIntensityCoeff,
  getEnduranceLoadForDate,
  computeStrengthCalendarContribution,
  computeMedianWeightKgForExercise,
  computeExternalLoadMultiplier
} from '../utils/trainingLoadUtils';
import { exerciseUsesExternalLoad } from '../utils/programUtils';
import {
  getExerciseWeightUiMode,
  exerciseShowsWeightField
} from '../utils/exerciseWeightEligibility';
import {
  computeVolumeKgReps,
  computeVolumeKgForWorkoutKey,
  aggregateLiftVolumeKgByDate,
  exerciseIsDumbbellEquipment,
  inferDefaultSetCount
} from '../utils/exerciseLoadVolume';
import PushupChallengeTodayPanel from './tabs/TodayTab/components/PushupChallengeTodayPanel.jsx';
import ReferenceDifficultyStars from './sport/ReferenceDifficultyStars';
import { resolveExerciseScoring } from '../utils/exerciseScoringResolver';
import {
  getDayJustification,
  shouldOpenWorkoutChoicePanel,
  isRestDayJustificationFromIntensity,
  isAutreDayJustificationFromIntensity,
  restDayCellBackgroundStyle,
  autreDayCellBackgroundStyle,
  justificationCellBackgroundStyle,
  scorebookJustificationCellStyle,
  calendarDayUsesMinimalDetailView,
  calendarDayHasEmptyWorkoutStats,
  shouldOfferDayJustificationInDetail,
  JUSTIFICATION_REASONS,
  JUSTIFICATION_COLORS,
  JUSTIFICATION_DAY_NUMBER_CLASS,
  JUSTIFICATION_TEXT,
  JUSTIFICATION_ICONS
} from '../utils/dayJustificationUtils';
import {
  dayHasLoggedVoluntaryWorkout,
  getRecordedGarminWorkoutForDate
} from '../utils/calendarDayWorkoutTruth';
import { persistEnduranceData } from '../services/endurance/enduranceDataService';
import { applyWorkoutRepIntegrations } from '../services/endurance/workoutRepIntegrations';
import {
  ENDURANCE_PUSHUPS_WORKOUT_EXERCISE_ID,
  isEndurancePushupsWorkoutStorageKey
} from '../services/endurance/pushupEnduranceWorkoutKeys';
import { useTranslation } from '../utils/translations';
import { useLanguage } from '../context/LanguageContext';
import { loadTranslationNamespace } from '../utils/translations/loader';
import { useFormatters } from '../utils/translations/formatters-hook';
import { garminCardioKindEmoji, garminCardioPrimaryLabel } from '../utils/runningSessionTypeLabel';
import {
  collectCalendarRepKeysForExercise,
  resolveBestRepsStorageKey,
  generateStretchItemKey,
  findLatestExerciseWeightValue
} from '../utils/exerciseKeyGenerator';
import { buildPlannedStretchListForDateStr } from '../utils/programCompletionBonus';
import {
  buildDefaultWorkoutVariants,
  buildWorkoutVariantsForProgramDay,
  getPlannedExercisesForCalendarDate,
  getLivePlannedExercisesForCalendarDate
} from '../utils/calendarProgramExercises';
import {
  ensureDayPlanSnapshot,
  ensureReconstructedDayPlanSnapshot
} from '../utils/calendarDayPlanSnapshot';
import {
  reconcilePlanCaptureOnAppOpen,
  buildCaptureIntentFromProgram
} from '../utils/calendarPlanCaptureP33';
import { reconcileLiveProgramAgainstJournal } from '../utils/programRevisionJournalP34';
import {
  CALENDAR_SPORT_DATA_ONLY_COLOR,
  calendarHeatmapCompositeBackground,
  calendarSportScorebookBackground,
} from '../utils/calendarHeatmapTint';
import {
  calculateCurrentTrainingStreak,
  calculateLongestTrainingStreak,
} from '../utils/trainingStreakUtils';
import { normalizeManualDailyWalkByDate, mergedStepsFromDaily } from '../utils/sport/manualDailyWalkUtils';
import {
  isSessionFeedbackFilled,
  normalizeDifficultyForCalendarModel,
  sessionFeedbackVisualBoost01,
  computeSessionFeedbackWeightedScore10
} from '../utils/sessionFeedbackUtils';
import {
  computeQuestIntensityForDate,
  createNeutralQuestIntensity,
  sumQuestXpForMonth,
} from '../utils/questCalendarMetrics';
import { applyRelativePerformanceTint } from '../utils/calendarRelativeDayRanking';
import {
  buildBooksSessionsByDate,
  computeBooksIntensityForDate,
  createNeutralBooksIntensity,
  sumBooksMinutesForMonth,
  sumBooksPagesForMonth,
} from '../utils/booksCalendarMetrics';
import {
  buildLearningSessionsByDate,
  sumLearningSessionsForMonth,
} from '../utils/apprentissageCalendarMetrics';
import BooksCalendarDayDetailPanel from './books/BooksCalendarDayDetailPanel';

/**
 * Fond des grands blocs : sport (noir + contour bleu), livres (noir + bleu vif), quêtes (noir + doré), apprentissage (noir + vert).
 * @param {'sport'|'quests'|'books'|'apprentissage'} variant
 * @param {'header'|'legend'|'month'|'wide'} slot
 */
function heatmapModuleShell(variant, isEmbed, slot) {
  if (variant === 'books') {
    if (isEmbed) {
      return slot === 'month'
        ? 'bg-black rounded-lg border-2 border-[#3A86FF] min-w-0 px-1.5 py-2'
        : 'bg-black rounded-lg border-2 border-[#3A86FF] min-w-0 px-2 py-1.5';
    }
    const pad = slot === 'header' || slot === 'legend' ? 'p-4' : 'p-6';
    return `bg-black rounded-xl border-2 border-[#3A86FF] text-sky-100 ${pad}`;
  }
  if (variant === 'apprentissage') {
    if (isEmbed) {
      return slot === 'month'
        ? 'bg-black rounded-lg border-2 border-emerald-500/60 min-w-0 px-1.5 py-2'
        : 'bg-black rounded-lg border-2 border-emerald-500/60 min-w-0 px-2 py-1.5';
    }
    const pad = slot === 'header' || slot === 'legend' ? 'p-4' : 'p-6';
    return `bg-black rounded-xl border-2 border-emerald-500/70 text-emerald-50 ${pad}`;
  }
  if (variant === 'quests') {
    if (isEmbed) {
      return slot === 'month'
        ? 'bg-black rounded-lg border-2 border-amber-400/70 min-w-0 px-1.5 py-2'
        : 'bg-black rounded-lg border-2 border-amber-400/70 min-w-0 px-2 py-1.5';
    }
    const pad = slot === 'header' || slot === 'legend' ? 'p-4' : 'p-6';
    return `bg-black rounded-xl border-2 border-amber-400/75 text-amber-50 ${pad}`;
  }
  if (isEmbed) {
    return slot === 'month'
      ? 'min-w-0 rounded-lg border border-blue-500/50 bg-black px-1.5 py-2'
      : 'min-w-0 rounded-lg border border-blue-500/50 bg-black px-2 py-1.5';
  }
  /* Sport plein écran : chrome « carnet de scores » (esthétique seule). */
  if (variant === 'sport') {
    const pad = slot === 'header' || slot === 'legend' ? 'calendar-scorebook-panel-pad-sm' : 'calendar-scorebook-panel-pad';
    return `calendar-scorebook-panel ${pad}`;
  }
  const pad = slot === 'header' || slot === 'legend' ? 'p-4' : 'p-6';
  return `rounded-xl border-2 border-blue-500/55 bg-black text-sky-100 ${pad}`;
}

/** Grille mini « vue année » : même logique visuelle que le dashboard / livres, avec teinte par domaine. */
function yearMiniGridShell(variant) {
  if (variant === 'quests') return 'bg-black border-2 border-amber-400/70 rounded-lg p-2';
  if (variant === 'books') return 'bg-black border-2 border-[#3A86FF] rounded-lg p-2';
  if (variant === 'apprentissage') return 'bg-black border-2 border-emerald-500/60 rounded-lg p-2';
  if (variant === 'sport') return 'calendar-scorebook-panel p-2';
  return 'rounded-lg border-2 border-blue-500/50 bg-black p-2';
}

/**
 * Classes Tailwind pour les niveaux 0–4 (légende + repli sans dégradé HSL).
 * 0 = blanc (aucune donnée). 1 = vert très clair → 2 jaune → 3 orange → 4 rouge foncé.
 */
function getIntensityColor(level, isToday = false) {
  const safe = Math.max(0, Math.min(4, Math.round(Number(level) || 0)));
  const baseColors = {
    4: 'bg-red-900 border-red-700/90',
    3: 'bg-orange-600 border-orange-500/90',
    2: 'bg-yellow-500 border-yellow-600/85',
    1: 'bg-emerald-200 border-emerald-500/70',
    0: 'bg-black border-2 border-blue-500/55',
  };
  const todayRing = isToday ? ' ring-2 ring-amber-300/95' : '';
  return `${baseColors[safe]}${todayRing}`;
}

/** Texte du chiffre sur case repos / sans teinte composite. */
function heatmapDayNumberTone() {
  return 'text-sky-200/90';
}

/** Numéro du jour : noir, en haut de case (style Garmin). */
function compositeDayNumberClass() {
  return 'font-bold text-black tabular-nums leading-none';
}

function calendarDayNumberLayoutClass(compact) {
  return compact
    ? 'absolute left-[3px] top-[2px] z-[4] text-[10px]'
    : 'absolute left-[4px] top-[3px] z-[4] text-sm';
}

/** Métriques Garmin quotidiennes : évite le panneau « choix » sur un jour déjà « vécu ». */
function hasMeaningfulGarminDailyMetrics(garminData, dateStr, manualSteps = 0) {
  if (!dateStr) return false;
  const dm = garminData?.dailyMetrics?.[dateStr];
  const steps = mergedStepsFromDaily(dm, manualSteps);
  const kcal = Number(dm?.calories?.active) || 0;
  const mod = Number(dm?.intensityMinutes?.moderate) || 0;
  const vig = Number(dm?.intensityMinutes?.vigorous) || 0;
  const tot =
    dm?.intensityMinutes?.total != null && Number.isFinite(Number(dm.intensityMinutes.total))
      ? Number(dm.intensityMinutes.total)
      : mod + vig;
  return steps >= 180 || kcal >= 22 || tot >= 1;
}

const resolveExerciseWeightDisplay = (currentData, keys, readKey) => {
  const w = currentData.exerciseWeights || {};
  const ordered = [readKey, ...keys.filter((k) => k !== readKey)];
  for (const k of ordered) {
    const v = w[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return '';
};

const resolveExerciseSetWeightsDisplay = (currentData, keys, readKey) => {
  const w = currentData.exerciseSetWeights || {};
  const ordered = [readKey, ...keys.filter((k) => k !== readKey)];
  for (const k of ordered) {
    const v = w[k];
    if (Array.isArray(v) && v.some((x) => x !== undefined && x !== null && String(x).trim() !== '')) {
      return v;
    }
  }
  return null;
};

const EMPTY_YEAR_STATS = {
  totalSessions: 0,
  totalReps: 0,
  totalDuration: 0,
  avgIntensity: 0,
  bestMonth: null,
  bestDay: null
};

const EMPTY_YEAR_PACK = {
  months: [],
  yearStats: EMPTY_YEAR_STATS
};

let yearPackSessionCache = {
  year: null,
  data: null,
  garminData: null,
  garminDataLoaded: false,
  variant: null,
  activeProgramId: null,
  workoutDayOverride: null,
  pack: null
};

function yearPackCacheProbe({
  year,
  data,
  garminData,
  garminDataLoaded,
  variant,
  activeProgramId,
  workoutDayOverride
}) {
  return {
    year,
    data,
    garminData,
    garminDataLoaded,
    variant,
    activeProgramId,
    workoutDayOverride
  };
}

function readYearPackSessionCache(probe) {
  const c = yearPackSessionCache;
  if (
    c.pack?.months?.length === 12 &&
    c.year === probe.year &&
    c.data === probe.data &&
    c.garminData === probe.garminData &&
    c.garminDataLoaded === probe.garminDataLoaded &&
    c.variant === probe.variant &&
    c.activeProgramId === probe.activeProgramId &&
    c.workoutDayOverride === probe.workoutDayOverride
  ) {
    return c.pack;
  }
  return null;
}

function writeYearPackSessionCache(probe, pack) {
  yearPackSessionCache = { ...probe, pack };
}

function paddingDayCellStyle(variant) {
  if (variant === 'sport') {
    return {
      className: 'calendar-scorebook-cell-empty opacity-35 pointer-events-none',
      style: undefined,
      dayNumberClass: 'text-transparent select-none',
    };
  }
  return {
    className: 'bg-black/25 border border-slate-800/55',
    style: undefined,
    dayNumberClass: 'text-transparent select-none',
  };
}

/** Fusionne la justification live (IndexedDB / contexte) sur l'intensité mise en cache. */
function mergeLiveJustification(intensity, allData, dateStr) {
  if (!intensity || !allData || !dateStr) return intensity;
  const live = getDayJustification(allData, dateStr);
  if (live) return { ...intensity, justification: live };
  if (intensity.justification) {
    const { justification: _removed, ...rest } = intensity;
    return rest;
  }
  return intensity;
}

function withFreshJustification(cached, currentData, dateStr) {
  return mergeLiveJustification(cached, currentData, dateStr);
}

const resolveExerciseWeightPerArm = (currentData, keys, readKey) => {
  const w = currentData.exerciseWeightPerArm || {};
  const ordered = [readKey, ...keys.filter((k) => k !== readKey)];
  return ordered.some((k) => w[k] === true);
};

const CalendarHeatmap = ({
  workoutHistory = [],
  garminData = null,
  /** true une fois le chargement Garmin terminé (ready|empty|error) — pas « grille autorisée ». */
  garminDataLoaded = true,
  /** pending|ready|empty|error — bandeau soft uniquement si pending (ou error). */
  garminStatus = null,
  initialViewMode, // 'month', 'year', 'streaks' — sport plein écran → mois par défaut
  compact = false,
  /** Réduit typo / grilles / légende pour calendrier dans la sidebar (avec compact) */
  embedInSidebar = false,
  /** 'sport' | 'quests' | 'books' | 'apprentissage' */
  variant = 'sport',
  /** Requis si variant === 'quests' : { validationsByDate, validations?, allQuests, getQuestsForDate, prayerLocation? } */
  questCalendarContext = null,
  /** Requis si variant === 'books' : { sessionsByDate } ou { books } */
  booksCalendarContext = null,
  /** Requis si variant === 'apprentissage' : { sessionsByDate?: Map, sessionsHistory?: array } */
  apprentissageCalendarContext = null,
  /** Jour le plus intense (couronne sur le calendrier sport). */
  championDayDate = null,
  championDetail = null,
  /** Badges année (champion, pas, kcal, volume, course, intensité). */
  calendarDayBadges = null,
  externalSelectDate = null,
  onExternalSelectHandled = null,
  externalScrollAnchor = null,
  onExternalScrollHandled = null,
  /** Notifie le parent (ex. CalendarTab) du mode Mois/Année pour placer le compteur. */
  onViewModeChange = null,
  /** Slot année (compteur) — rendu juste sous le header, comme #cptWrap maquette. */
  yearTopSlot = null,
  /** Slot année bas (légende « Ce qui colore ») — après la grille des mois. */
  yearBottomSlot = null,
}) => {
  const isSidebarEmbed = Boolean(compact && embedInSidebar);
  const isQuestsOrBooks =
    variant === 'quests' || variant === 'books' || variant === 'apprentissage';
  const resolvedInitialView =
    initialViewMode || (variant === 'sport' && !compact ? 'month' : 'year');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState(
    compact ? 'month' : resolvedInitialView
  ); // 'month', 'year', 'streaks'
  const [selectedDate, setSelectedDate] = useState(() => {
    if (compact || variant !== 'sport') return null;
    const today = new Date();
    return {
      date: today,
      intensity: null,
      isCurrentMonth: true,
      isToday: true
    };
  });
  /** Après un clic sur une case : afficher le nombre de pas sur la tuile (si Garmin a des pas). */
  const [stepsRevealedByDateStr, setStepsRevealedByDateStr] = useState({});
  const [showStats, setShowStats] = useState(
    () => variant === 'sport' && !compact
  );
  // ✅ NOUVEAU : État pour la modal de justification (gardée pour l'édition)
  const [justificationModalDate, setJustificationModalDate] = useState(null);
  // ✅ NOUVEAU : Mode d'affichage du panneau : 'details' | 'choice' | 'workout-entry' | 'justification'
  const [panelMode, setPanelMode] = useState('details');
  const [panelDate, setPanelDate] = useState(null);
  // ✅ États pour la saisie de séance
  const [selectedProgramId, setSelectedProgramId] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null); // 'maison' | 'salle_semaineA' | 'salle_semaineB'
  const [workout, setWorkout] = useState(null);
  const [repsData, setRepsData] = useState({});
  const [checkedExercises, setCheckedExercises] = useState({});
  const [weightsData, setWeightsData] = useState({});
  const [weightPerArmData, setWeightPerArmData] = useState({});
  const [perSetWeightsData, setPerSetWeightsData] = useState({});
  const [markedWeightedData, setMarkedWeightedData] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [dataUpdateTrigger, setDataUpdateTrigger] = useState(0); // ✅ NOUVEAU : Pour forcer le re-render après sauvegarde
  /** Jour du programme (lundi… dimanche) dont on affiche les exercices ; la sauvegarde reste sur la date du calendrier. */
  const [workoutEntryTemplateDay, setWorkoutEntryTemplateDay] = useState(null);
  const [showCalendarExceptionalModal, setShowCalendarExceptionalModal] = useState(false);
  /** Édition des reps depuis le détail jour (clé `dateStr_id` ou variante semaine). */
  const [editingRepsStorageKey, setEditingRepsStorageKey] = useState(null);
  const [editingRepsDraft, setEditingRepsDraft] = useState('');
  /** Ligne du récap jour ouverte en détail (sommeil, pas, FC…). */
  const [recapDetailRow, setRecapDetailRow] = useState(null);
  /** Onglets panneau jour scorebook : res | sea | def | not | xp (maquette carnet). */
  const [dayPanelTab, setDayPanelTab] = useState('res');
  /** Scroll interne (clic record mensuel dans vue année). */
  const [internalScrollAnchor, setInternalScrollAnchor] = useState(null);

  const YEAR_VIEW_COLS_KEY = 'momentum.calendar.yearViewColumns';
  const [yearViewColumns, setYearViewColumns] = useState(() => {
    try {
      const v = parseInt(localStorage.getItem(YEAR_VIEW_COLS_KEY), 10);
      return v >= 1 && v <= 5 ? v : 3;
    } catch {
      return 3;
    }
  });

  const yearGridColsClass = useMemo(() => {
    const map = {
      1: 'grid-cols-1',
      2: 'grid-cols-1 md:grid-cols-2',
      3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
      4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
      5: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
    };
    return map[yearViewColumns] || map[3];
  }, [yearViewColumns]);

  // Récupérer les données du contexte pour le calcul du temps réel
  const {
    data,
    getCurrentData,
    getTodayWorkout,
    programs,
    getExerciseNameById,
    activeProgram,
    getEffectiveRestDayForDate,
    workoutDayOverride,
    updateReps,
    toggleCheck,
    updateData,
    removeExceptionalExercise,
    markExceptionalExerciseComplete,
    hasUnsavedExercises,
    hasUnsavedStretches,
    replaceDraftWorkoutData,
    setActiveTab
  } = useWorkout();
  /** P0.7 sidebar : différer le snapshot analytique pour ne pas bloquer Aujourd’hui après Enregistrer. */
  const deferredData = useDeferredValue(data);
  const analyticsData = isSidebarEmbed ? deferredData : data;
  const analyticsRevision = useMemo(
    () => fingerprintWorkoutAnalytics(analyticsData),
    [analyticsData]
  );
  const { dbReady: nutritionDbReady, getMealsByDateRange } = useNutritionData();
  const [nutritionMealsByDate, setNutritionMealsByDate] = useState({});
  const holisticDetailRef = useRef(null);
  const exerciseDetailRef = useRef(null);
  const { currentUser, isAuthenticated } = useAuth();
  const { showSuccess, showError } = useToast();
  const isAdmin = isAdminUser(currentUser);
  const runningClassificationCtx = useMemo(() => {
    const q = normalizeProfileQuestionnaire(currentUser?.profileQuestionnaire);
    const age = q?.answers?.vitalsSelfReport?.age;
    return { age: Number.isFinite(Number(age)) ? Number(age) : null };
  }, [currentUser?.profileQuestionnaire]);
  
  // ✅ Initialiser le programme actif quand on entre en mode workout-entry
  useEffect(() => {
    if (panelMode === 'workout-entry' && !selectedProgramId) {
      if (activeProgram) {
        setSelectedProgramId(activeProgram.id);
      } else if (isAdmin && isAuthenticated) {
        setSelectedProgramId('default');
      }
    }
  }, [panelMode, selectedProgramId, activeProgram, isAdmin, isAuthenticated]);

  useEffect(() => {
    if (!externalSelectDate) return;
    const d = new Date(`${externalSelectDate}T12:00:00`);
    if (Number.isNaN(d.getTime())) {
      onExternalSelectHandled?.();
      return;
    }
    setCurrentDate(d);
    setViewMode('month');
    setSelectedDate({
      date: d,
      intensity: null,
      isCurrentMonth: true,
      isToday: getDateStr(new Date()) === externalSelectDate
    });
    setPanelMode('details');
    setPanelDate(null);
    onExternalSelectHandled?.();
  }, [externalSelectDate, onExternalSelectHandled]);

  useEffect(() => {
    const anchor = externalScrollAnchor || internalScrollAnchor;
    if (!anchor) return undefined;

    // Ancre dédiée panneau jour (clic case année → mois) : position ~12 % sous le haut du viewport.
    if (anchor === 'calendar-scorebook-day-panel') {
      if (viewMode !== 'month' && !compact) return undefined;
      if (!(selectedDate || panelMode === 'choice')) return undefined;
      let cancelled = false;
      let attempts = 0;
      let timer = null;
      const scrollParentOf = (node) => {
        let cur = node?.parentElement;
        while (cur && cur !== document.body) {
          const st = window.getComputedStyle(cur);
          const oy = st.overflowY;
          if (
            (oy === 'auto' || oy === 'scroll' || oy === 'overlay') &&
            cur.scrollHeight > cur.clientHeight + 24
          ) {
            return cur;
          }
          cur = cur.parentElement;
        }
        return document.scrollingElement || document.documentElement;
      };
      const alignPanel = (el) => {
        const scroller = scrollParentOf(el);
        const elRect = el.getBoundingClientRect();
        const isDoc =
          scroller === document.scrollingElement || scroller === document.documentElement;
        const scRect = isDoc
          ? { top: 0, height: window.innerHeight }
          : scroller.getBoundingClientRect();
        // ~14 % sous le haut du viewport visible — lisible sans coller au header.
        const targetTop = scRect.top + Math.round(scRect.height * 0.14);
        const delta = elRect.top - targetTop;
        if (Math.abs(delta) <= 10) return;
        // Instantané : le smooth ratait la 2e passe (layout mois encore en flux).
        if (isDoc) window.scrollBy(0, delta);
        else scroller.scrollTop += delta;
      };
      const tryScroll = () => {
        if (cancelled) return;
        const el = document.getElementById('calendar-scorebook-day-panel');
        if (el) {
          alignPanel(el);
          // 2e + 3e passes après layout mois (grille + panneau) pour un ancrage stable.
          timer = window.setTimeout(() => {
            if (cancelled) return;
            const again = document.getElementById('calendar-scorebook-day-panel');
            if (again) alignPanel(again);
            timer = window.setTimeout(() => {
              if (cancelled) return;
              const third = document.getElementById('calendar-scorebook-day-panel');
              if (third) alignPanel(third);
              setInternalScrollAnchor(null);
              onExternalScrollHandled?.();
            }, 180);
          }, 280);
          return;
        }
        attempts += 1;
        if (attempts >= 36) {
          setInternalScrollAnchor(null);
          onExternalScrollHandled?.();
          return;
        }
        timer = window.setTimeout(tryScroll, 120);
      };
      timer = window.setTimeout(tryScroll, 160);
      return () => {
        cancelled = true;
        if (timer) window.clearTimeout(timer);
      };
    }

    if (!selectedDate || panelMode !== 'details') return undefined;
    const cleanup = scrollToCalendarRecordAnchor(anchor, {
      onSettled: ({ foundExact } = {}) => {
        if (foundExact) {
          onExternalScrollHandled?.();
          setInternalScrollAnchor(null);
          return;
        }
        if (selectedDate?.intensity != null) {
          onExternalScrollHandled?.();
          setInternalScrollAnchor(null);
        }
      }
    });
    return cleanup;
  }, [
    externalScrollAnchor,
    internalScrollAnchor,
    selectedDate,
    panelMode,
    viewMode,
    compact,
    onExternalScrollHandled,
    dataUpdateTrigger,
    selectedDate?.intensity
  ]);

  const openCalendarHighlight = (dateYmd, scrollAnchor) => {
    if (!dateYmd) return;
    const d = new Date(`${dateYmd}T12:00:00`);
    if (Number.isNaN(d.getTime())) return;
    setCurrentDate(d);
    setViewMode('month');
    setSelectedDate({
      date: d,
      intensity: null,
      isCurrentMonth: true,
      isToday: getDateStr(new Date()) === dateYmd
    });
    setPanelMode('details');
    setPanelDate(null);
    setRecapDetailRow(null);
    if (scrollAnchor) setInternalScrollAnchor(scrollAnchor);
  };

  useEffect(() => {
    if (!selectedDate) {
      setRecapDetailRow(null);
      return;
    }
  }, [selectedDate]);

  useEffect(() => {
    setDayPanelTab('res');
    setRecapDetailRow(null);
  }, [selectedDate?.date]);

  useEffect(() => {
    if (typeof onViewModeChange === 'function') onViewModeChange(viewMode);
  }, [viewMode, onViewModeChange]);

  const changeViewMode = (mode) => {
    setViewMode(mode);
    if (mode !== 'month') {
      setRecapDetailRow(null);
      setDayPanelTab('res');
      // Pas de panneau jour sous la grille année (maquette) — referme choix/saisie.
      if (mode === 'year') {
        setPanelMode('details');
        setPanelDate(null);
      }
    }
  };

  useEffect(() => {
    if (!nutritionDbReady || variant !== 'sport') return undefined;
    const year = currentDate.getFullYear();
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    let cancelled = false;
    getMealsByDateRange(start, end)
      .then((meals) => {
        if (cancelled) return;
        const map = {};
        (meals || []).forEach((m) => {
          const d = String(m.date || '').slice(0, 10);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
          if (!map[d]) map[d] = [];
          map[d].push(m);
        });
        setNutritionMealsByDate(map);
      })
      .catch(() => {
        if (!cancelled) setNutritionMealsByDate({});
      });
    return () => {
      cancelled = true;
    };
  }, [nutritionDbReady, variant, currentDate.getFullYear(), getMealsByDateRange]);

  useEffect(() => {
    if (!selectedDate) {
      setEditingRepsStorageKey(null);
      setEditingRepsDraft('');
    }
  }, [selectedDate]);

  const workoutEntryTargetDateStr =
    panelMode === 'workout-entry' ? getDateStr(selectedDate?.date || panelDate || null) : null;

  useEffect(() => {
    if (panelMode !== 'workout-entry' || !workoutEntryTargetDateStr) return;
    const d = selectedDate?.date || panelDate;
    if (!d) return;
    setWorkoutEntryTemplateDay(getDayName(d));
  }, [panelMode, workoutEntryTargetDateStr, selectedDate?.date, panelDate]);

  // ✅ NOUVEAU : Initialiser selectedVariant quand on entre en mode workout-entry et qu'un programme est sélectionné
  useEffect(() => {
    if (panelMode === 'workout-entry' && selectedProgramId && panelDate && !selectedVariant) {
      const templateDay = workoutEntryTemplateDay || getDayName(panelDate);
      let firstVariantId = null;
      
      if (selectedProgramId === 'default' && isAdmin && isAuthenticated) {
        const dayWorkout = workoutProgram[templateDay];
        if (dayWorkout) {
          firstVariantId = 'maison'; // Toujours commencer par maison
        }
      } else if (selectedProgramId && programs) {
        const program = programs.find(p => p.id === selectedProgramId);
        if (program && program.schedule && program.schedule[templateDay]) {
          firstVariantId = 'maison'; // Toujours commencer par maison
        }
      }
      
      if (firstVariantId) {
        setSelectedVariant(firstVariantId);
      }
    }
  }, [panelMode, selectedProgramId, panelDate, isAdmin, isAuthenticated, programs, selectedVariant, workoutEntryTemplateDay]);

  // Recharger la liste d’exercices quand le programme actif est modifié (renommage, ajout, retrait).
  useEffect(() => {
    if (panelMode !== 'workout-entry') return;
    setSelectedVariant(null);
    setWorkout(null);
  }, [activeProgram, panelMode]);
  
  // ✅ Initialiser les données de reps quand le workout change
  useEffect(() => {
    if (panelMode === 'workout-entry' && workout && workout.exercices && panelDate) {
      const dateStr = getDateStr(panelDate);
      const allDataForEntry = getCurrentData();
      const initialReps = {};
      const initialChecked = {};
      const initialWeights = {};
      const initialPerArm = {};
      const initialSetWeights = {};
      const initialMarkedWeighted = {};
      
      workout.exercices.forEach(exercise => {
        const keys = collectCalendarRepKeysForExercise(dateStr, exercise);
        const finalKey =
          resolveBestRepsStorageKey(allDataForEntry, keys) || `${dateStr}_${exercise.id}`;
        initialReps[exercise.id] = allDataForEntry.reps?.[finalKey] || '';
        initialChecked[exercise.id] = allDataForEntry.checkedExercises?.[finalKey] || false;
        initialWeights[exercise.id] = resolveExerciseWeightDisplay(allDataForEntry, keys, finalKey);
        initialPerArm[exercise.id] = resolveExerciseWeightPerArm(allDataForEntry, keys, finalKey);
        initialMarkedWeighted[exercise.id] =
          allDataForEntry.exerciseMarkedWeighted?.[finalKey] === true;
        const setRow = resolveExerciseSetWeightsDisplay(allDataForEntry, keys, finalKey);
        if (setRow) {
          initialSetWeights[exercise.id] = setRow.map((s) => String(s ?? ''));
        }
      });
      
      setRepsData(initialReps);
      setCheckedExercises(initialChecked);
      setWeightsData(initialWeights);
      setWeightPerArmData(initialPerArm);
      setPerSetWeightsData(initialSetWeights);
      setMarkedWeightedData(initialMarkedWeighted);
    }
  }, [panelMode, workout, panelDate, selectedVariant, getCurrentData, getDateStr, dataUpdateTrigger]);
  // Utiliser getCurrentData() pour accéder aux données actuelles (temp + sauvegardées).
  // Sidebar embed : snapshot différé (réactivité Aujourd’hui prioritaire).
  const allData = useMemo(() => {
    if (isSidebarEmbed) return analyticsData || {};
    return getCurrentData();
  }, [dataUpdateTrigger, getCurrentData, data, isSidebarEmbed, analyticsData]);

  /** P0.8 : index une fois — accès O(1) par date dans getIntensityForDate. */
  const dayKeysIndex = useMemo(
    () => indexWorkoutStorageKeysByDate(allData),
    [allData, analyticsRevision]
  );
  const enduranceByDateIndex = useMemo(
    () =>
      indexEnduranceSessionsByDate(
        allData,
        resolveSessionCalendarDate,
        isMockEnduranceSession,
        shouldExcludeStoredGarminRunningSession
      ),
    [allData, analyticsRevision]
  );
  const dayKeysIndexRef = useRef(dayKeysIndex);
  const enduranceByDateIndexRef = useRef(enduranceByDateIndex);
  dayKeysIndexRef.current = dayKeysIndex;
  enduranceByDateIndexRef.current = enduranceByDateIndex;

  // Persistance lazy d’un snapshot reconstruit quand on ouvre un jour passé avec perfs.
  useEffect(() => {
    if (variant !== 'sport' || !selectedDate?.date || typeof updateData !== 'function') return;
    const dateStr = getDateStr(selectedDate.date);
    const current = typeof getCurrentData === 'function' ? getCurrentData() : allData;
    if (!current) return;
    const next = ensureReconstructedDayPlanSnapshot(current, dateStr, { getExerciseNameById });
    if (next === current || next?.calendarDayPlanSnapshots === current.calendarDayPlanSnapshots) {
      return;
    }
    updateData(next, { strict: true, sessionDay: dateStr }).catch(() => {});
  }, [variant, selectedDate?.date, updateData, getCurrentData, getExerciseNameById, allData]);

  const [paintReady, setPaintReady] = useState(false);
  useEffect(() => {
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setPaintReady(true));
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, []);

  // P0.9 sidebar : ne pas reconstruire volume/année — coût historique hors grille mois.
  const liftVolumeByDateMap = useMemo(() => {
    if (isSidebarEmbed || !paintReady || variant !== 'sport') return null;
    return aggregateLiftVolumeKgByDate(allData);
  }, [isSidebarEmbed, paintReady, variant, allData]);

  const strengthScoreRefs = useMemo(() => {
    if (isSidebarEmbed || !paintReady || variant !== 'sport') return { p90Load: 420 };
    return buildYearStrengthLoadReference(
      allData,
      getExerciseNameById,
      currentDate.getFullYear()
    );
  }, [isSidebarEmbed, paintReady, variant, allData, getExerciseNameById, currentDate]);
  
  // ✅ NOUVEAU : Traductions
  const t = useTranslation();
  const { language } = useLanguage();
  const { formatDate: formatLocaleDate } = useFormatters();

  useEffect(() => {
    const lang = language || 'fr';
    loadTranslationNamespace(lang, 'calendar').catch(() => {});
    loadTranslationNamespace(lang, 'endurance').catch(() => {});
  }, [language]);

  // ✅ PHASE 2.3 : Cache pour les intensités calculées (useRef pour persister entre renders)
  const intensityCache = useRef({});

  const questIntensityMap = useMemo(() => {
    if (variant !== 'quests' || !questCalendarContext || compact) return null;
    const year = currentDate.getFullYear();
    const raw = new Map();
    const cursor = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    while (cursor <= end) {
      const dateStr = getDateStr(cursor);
      raw.set(dateStr, computeQuestIntensityForDate(dateStr, questCalendarContext));
      cursor.setDate(cursor.getDate() + 1);
    }
    return applyRelativePerformanceTint(raw, viewMode, currentDate, {
      getScore: (int) => Number(int.intensityScore) || 0,
      hasActivity: (int) => (int.questData?.completedCount ?? 0) > 0,
    });
  }, [variant, questCalendarContext, currentDate, compact, viewMode]);

  const booksIntensityMap = useMemo(() => {
    if (variant !== 'books' || !booksCalendarContext || compact) return null;
    const sessionsByDate =
      booksCalendarContext.sessionsByDate ||
      buildBooksSessionsByDate(booksCalendarContext.books || []);
    const year = currentDate.getFullYear();
    const raw = new Map();
    const cursor = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    const dayFb =
      booksCalendarContext.dayFeedbacks && typeof booksCalendarContext.dayFeedbacks === 'object'
        ? booksCalendarContext.dayFeedbacks
        : null;
    while (cursor <= end) {
      const dateStr = getDateStr(cursor);
      raw.set(dateStr, computeBooksIntensityForDate(dateStr, sessionsByDate, dayFb));
      cursor.setDate(cursor.getDate() + 1);
    }
    return applyRelativePerformanceTint(raw, viewMode, currentDate, {
      getScore: (int) => Number(int.intensityScore) || 0,
      hasActivity: (int) => (int.bookData?.sessions ?? 0) > 0,
    });
  }, [variant, booksCalendarContext, currentDate, compact, viewMode]);

  const learningIntensityMap = useMemo(() => {
    if (variant !== 'apprentissage' || !apprentissageCalendarContext || compact) return null;
    const sessionsByDate =
      apprentissageCalendarContext.sessionsByDate ||
      buildLearningSessionsByDate(apprentissageCalendarContext.sessionsHistory || []);
    const year = currentDate.getFullYear();
    const raw = new Map();
    const cursor = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    while (cursor <= end) {
      const dateStr = getDateStr(cursor);
      raw.set(dateStr, computeBooksIntensityForDate(dateStr, sessionsByDate, null));
      cursor.setDate(cursor.getDate() + 1);
    }
    return applyRelativePerformanceTint(raw, viewMode, currentDate, {
      getScore: (int) => Number(int.intensityScore) || 0,
      hasActivity: (int) => (int.bookData?.sessions ?? 0) > 0,
    });
  }, [variant, apprentissageCalendarContext, currentDate, compact, viewMode]);

  const learningYearAggregates = useMemo(() => {
    if (variant !== 'apprentissage' || !learningIntensityMap) return null;
    let totalMinutes = 0;
    let totalSessions = 0;
    let activeDays = 0;
    let bestDay = null;
    let bestScore = -1;
    const monthMinutes = Array(12).fill(0);
    for (const [ds, inten] of learningIntensityMap.entries()) {
      const bd = inten?.bookData;
      if (!bd || bd.sessions <= 0) continue;
      totalMinutes += bd.minutes || 0;
      totalSessions += bd.sessions || 0;
      activeDays += 1;
      const score = Number(inten.intensityScore) || 0;
      if (score > bestScore) {
        bestScore = score;
        bestDay = { dateStr: ds, bd };
      }
      const mi = parseInt(ds.slice(5, 7), 10) - 1;
      if (mi >= 0 && mi < 12) monthMinutes[mi] += bd.minutes || 0;
    }
    let bestMonthIdx = -1;
    let bestMonthMinutes = -1;
    for (let m = 0; m < 12; m++) {
      const x = monthMinutes[m];
      if (x > 0 && x > bestMonthMinutes) {
        bestMonthMinutes = x;
        bestMonthIdx = m;
      }
    }
    return {
      totalMinutes,
      totalSessions,
      activeDays,
      bestDay,
      bestMonthIdx,
      bestMonthMinutes,
    };
  }, [variant, learningIntensityMap]);

  const learningSessionsByDateResolved = useMemo(() => {
    if (variant !== 'apprentissage' || !apprentissageCalendarContext) return null;
    return (
      apprentissageCalendarContext.sessionsByDate ||
      buildLearningSessionsByDate(apprentissageCalendarContext.sessionsHistory || [])
    );
  }, [variant, apprentissageCalendarContext]);

  const questYearAggregates = useMemo(() => {
    if (variant !== 'quests' || !questIntensityMap) return null;
    let totalXp = 0;
    let totalMinutes = 0;
    let totalChecks = 0;
    let activeDays = 0;
    let bestDay = null;
    let bestScore = -1;
    const monthXp = Array(12).fill(0);
    for (const [ds, inten] of questIntensityMap.entries()) {
      const qd = inten?.questData;
      if (!qd) continue;
      totalXp += qd.xpTotal || 0;
      totalMinutes += qd.minutesOccupied || 0;
      totalChecks += qd.completedCount || 0;
      if ((qd.completedUnique || 0) > 0) activeDays += 1;
      const score = (qd.xpTotal || 0) + (qd.minutesOccupied || 0) * 1.5 + (qd.completedUnique || 0) * 20;
      if (score > bestScore) {
        bestScore = score;
        bestDay = { dateStr: ds, qd };
      }
      const mi = parseInt(ds.slice(5, 7), 10) - 1;
      if (mi >= 0 && mi < 12) monthXp[mi] += qd.xpTotal || 0;
    }
    let bestMonthIdx = -1;
    let bestMonthXp = -1;
    for (let m = 0; m < 12; m++) {
      const x = monthXp[m];
      if (x > 0 && x > bestMonthXp) {
        bestMonthXp = x;
        bestMonthIdx = m;
      }
    }
    return {
      totalXp,
      totalMinutes,
      totalChecks,
      activeDays,
      bestDay,
      bestMonthIdx,
      bestMonthXp,
      monthXp,
    };
  }, [variant, questIntensityMap]);

  const booksYearAggregates = useMemo(() => {
    if (variant !== 'books' || !booksIntensityMap) return null;
    let totalPages = 0;
    let totalMinutes = 0;
    let totalSessions = 0;
    let activeDays = 0;
    let bestDay = null;
    let bestScore = -1;
    const monthPages = Array(12).fill(0);
    for (const [ds, inten] of booksIntensityMap.entries()) {
      const bd = inten?.bookData;
      if (!bd || bd.sessions <= 0) continue;
      totalPages += bd.pages || 0;
      totalMinutes += bd.minutes || 0;
      totalSessions += bd.sessions || 0;
      activeDays += 1;
      const score = Number(inten.intensityScore) || 0;
      if (score > bestScore) {
        bestScore = score;
        bestDay = { dateStr: ds, bd };
      }
      const mi = parseInt(ds.slice(5, 7), 10) - 1;
      if (mi >= 0 && mi < 12) monthPages[mi] += bd.pages || 0;
    }
    let bestMonthIdx = -1;
    let bestMonthPages = -1;
    for (let m = 0; m < 12; m++) {
      const x = monthPages[m];
      if (x > 0 && x > bestMonthPages) {
        bestMonthPages = x;
        bestMonthIdx = m;
      }
    }
    return {
      totalPages,
      totalMinutes,
      totalSessions,
      activeDays,
      bestDay,
      bestMonthIdx,
      bestMonthPages,
    };
  }, [variant, booksIntensityMap]);

  // ✅ PHASE 2.3 / P0.7 : invalider l’intensité seulement si la révision analytique change
  useEffect(() => {
    intensityCache.current = {};
  }, [
    garminData,
    analyticsRevision,
    allData?.garminActivityDateOverrides,
    allData?.dayJustifications,
    allData?.restDaySwaps,
    allData?.sessionFeedbacks,
    activeProgram,
    workoutDayOverride,
    variant,
    questIntensityMap,
    booksIntensityMap,
    learningIntensityMap,
  ]);

  // Fonction pour obtenir le nom du jour
  const getDayName = (date) => {
    const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    return days[date.getDay()];
  };

  // ✅ PHASE 2.1 : Mémoriser les seuils dynamiques basés sur toutes les données existantes
  // Recalcul uniquement si allData.reps change (évite les recalculs inutiles)
  const dynamicThresholds = useMemo(() => {
    if (isSidebarEmbed) return { min: 0, max: 100, thresholds: [0, 25, 50, 75, 100] };
    if (!paintReady || !allData?.reps) return { min: 0, max: 100, thresholds: [0, 25, 50, 75, 100] };
    
    // Récupérer toutes les répétitions par jour
    const dailyReps = {};
    Object.keys(allData.reps).forEach(key => {
      const reps = parseInt(allData.reps[key]) || 0;
      if (reps > 0) {
        const dateMatch = key.match(/^(\d{4}-\d{2}-\d{2})/);
        if (dateMatch) {
          const date = dateMatch[1];
          dailyReps[date] = (dailyReps[date] || 0) + reps;
        }
      }
    });
    
    const repValues = Object.values(dailyReps).filter(reps => reps > 0);
    
    if (repValues.length === 0) {
      return { min: 0, max: 100, thresholds: [0, 25, 50, 75, 100] };
    }
    
    const min = Math.min(...repValues);
    const max = Math.max(...repValues);
    
    // Créer des seuils proportionnels
    const range = max - min;
    const thresholds = [
      0, // Pas d'exercice
      min, // Minimum enregistré (vert)
      min + range * 0.33, // Modéré (jaune)
      min + range * 0.66, // Intense (orange)
      max // Maximum (rouge)
    ];
    
    return { min, max, thresholds, dailyReps };
  }, [paintReady, allData?.reps]);

  // Seuils dynamiques basés sur la charge pondérée (alignés sur buildDailyTrainingLoadByDate)
  const dynamicLoadThresholds = useMemo(() => {
    if (isSidebarEmbed || !paintReady) {
      return { min: 0, max: 100, thresholds: [0, 25, 50, 75, 100], dailyLoad: {} };
    }
    const dailyLoad = buildDailyTrainingLoadByDate(allData, getExerciseNameById);
    const values = Object.values(dailyLoad).filter((v) => v > 0);
    if (values.length === 0) {
      return { min: 0, max: 100, thresholds: [0, 25, 50, 75, 100], dailyLoad };
    }
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const thresholds = [0, min, min + range * 0.33, min + range * 0.66, max];
    return { min, max, thresholds, dailyLoad };
  }, [paintReady, allData, getExerciseNameById]);

  // ✅ PHASE 1 : Utiliser la fonction centralisée depuis calendarUtils
  // calculateDynamicIntensityLevel remplacé par calculateIntensityLevel (importée)

  // ✅ PHASE 2.2 : Mémoriser les seuils dynamiques pour la durée (temps)
  // Recalcul uniquement si allData.checkedExercises, allData.enduranceData.sessions, ou allData.reps change
  const dynamicTimeThresholds = useMemo(() => {
    if (isSidebarEmbed || !paintReady || !allData) {
      return { min: 0, max: 0, thresholds: [0, 30, 60, 90] };
    }
    
    const durations = [];
    
    // Collecter toutes les durées des activités complémentaires et d'endurance
    Object.keys(allData.checkedExercises || {}).forEach(key => {
      if (allData.checkedExercises[key]) {
        const dateMatch = key.match(/^(\d{4}-\d{2}-\d{2})/);
        if (dateMatch) {
          const dateStr = dateMatch[1];
          const dayDate = new Date(dateStr);
          const dayName = getDayName(dayDate);
          // ✅ Utiliser getTodayWorkout pour obtenir le workout du jour (inclut le programme actif)
          const workoutRaw = getTodayWorkout ? getTodayWorkout(dayDate, false) : (workoutProgram[dayName] || null);
          const workout = workoutRaw ? {
            ...workoutRaw,
            exercices: workoutRaw.exercices || workoutRaw.exercises || [],
            salleVariants: workoutRaw.salleVariants,
            complementaryActivity: workoutRaw.complementaryActivity
          } : null;
          
          if (workout?.complementaryActivity) {
            const complementaryKey = `${dateStr}_complementary_${workout.complementaryActivity.name.toLowerCase()}`;
            if (allData.checkedExercises[complementaryKey]) {
              const minutesKey = `${dateStr}_complementary_${workout.complementaryActivity.name.toLowerCase()}_minutes`;
              const manualMinutes = parseInt(allData.reps?.[minutesKey] || 0);
              const duration = manualMinutes > 0 ? manualMinutes : workout.complementaryActivity.duration || 90;
              durations.push(duration);
            }
          }
        }
      }
    });
    
    // ✅ PHASE 1 : Utiliser la fonction centralisée depuis calendarUtils
    // isMockSessionForThresholds remplacé par isMockEnduranceSession (importée)
    
    const enduranceData = allData?.enduranceData || {};
    const enduranceSessions = enduranceData.sessions || {};
    Object.entries(enduranceSessions).forEach(([activityType, sessions]) => {
      if (Array.isArray(sessions)) {
        sessions.forEach(session => {
          // ✅ PHASE 1 : Exclure les sessions mock du calcul des seuils (fonction centralisée)
          if (isMockEnduranceSession(session)) {
            return; // Ignorer cette session mock
          }
          
          if (session.duration) {
            // ✅ PHASE 1 : Utiliser parseDurationToMinutes pour cohérence
            const durationMinutes = parseDurationToMinutes(session.duration, 'calculateDynamicTimeThresholds');
            
            if (durationMinutes > 0) {
              durations.push(Math.round(durationMinutes));
            }
          }
        });
      }
    });
    
    if (durations.length === 0) {
      return { min: 0, max: 0, thresholds: [0, 30, 60, 90] };
    }
    
    const min = Math.min(...durations);
    const max = Math.max(...durations);
    
    // Calculer les seuils basés sur les données réelles
    const thresholds = [
      min, // Niveau 1 (vert) - minimum
      min + (max - min) * 0.25, // Niveau 2 (jaune) - 25%
      min + (max - min) * 0.5,  // Niveau 3 (orange) - 50%
      min + (max - min) * 0.75  // Niveau 4 (rouge) - 75%
    ];
    
    return { min, max, thresholds };
  }, [paintReady, allData?.checkedExercises, allData?.enduranceData?.sessions, allData?.reps]);

  /** Médiane des kcal actives Garmin (référence pour teintes calendrier). */
  const garminKcalMedianRef = useMemo(() => {
    if (!garminData?.dailyMetrics) return 0;
    const vals = Object.values(garminData.dailyMetrics)
      .map((d) => (d && typeof d.calories?.active === 'number' ? d.calories.active : 0))
      .filter((v) => v > 40)
      .sort((a, b) => a - b);
    if (vals.length === 0) return 420;
    const mid = Math.floor(vals.length / 2);
    return vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
  }, [garminData?.dailyMetrics]);

  /** Médiane des pas (référence pour la part « volume quotidien » des teintes). */
  const garminStepsMedianRef = useMemo(() => {
    if (!garminData?.dailyMetrics) return 0;
    const vals = Object.values(garminData.dailyMetrics)
      .map((d) => (d && typeof d.steps === 'number' ? d.steps : 0))
      .filter((v) => v > 800)
      .sort((a, b) => a - b);
    if (vals.length === 0) return 7200;
    const mid = Math.floor(vals.length / 2);
    return vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
  }, [garminData?.dailyMetrics]);

  // ✅ NOUVEAU : Fonction pour détecter une vraie activité Garmin (vs pas quotidiens)
  // Détecte une activité d'entraînement réelle basée sur des critères stricts
  const detectRealGarminActivity = (dateStr, garminData) => {
    if (!garminData || !dateStr) return { hasActivity: false, intensity: null, duration: 0 };
    
    // Critère 1 : Activités Garmin enregistrées (swimming, jumpRope, cardio) avec durée significative
    const swimming = (garminData.activities?.swimming || []).filter(a => a.date === dateStr);
    const jumpRope = (garminData.activities?.jumpRope || []).filter(a => a.date === dateStr);
    const cardio = (garminData.activities?.cardio || []).filter(a => a.date === dateStr);
    
    let totalActivityDuration = 0;
    
    // Calculer la durée totale des activités enregistrées
    [...swimming, ...jumpRope, ...cardio].forEach(act => {
      const duration = parseDurationToMinutes(act.duration || act.totalTime || 0, 'detectRealGarminActivity');
      if (duration > 0) {
        totalActivityDuration += duration;
      }
    });
    
    // Si on a des activités enregistrées avec durée > 10 minutes, c'est une vraie activité
    if (totalActivityDuration >= 10) {
      // Calculer l'intensité basée sur la durée
      const { thresholds: timeThresholds } = dynamicTimeThresholds;
      const intensity = calculateTimeIntensityLevel(totalActivityDuration, timeThresholds);
      return { hasActivity: true, intensity, duration: totalActivityDuration, source: 'activities' };
    }
    
    // Critère 2 : Calories actives significativement supérieures à la moyenne
    const dailyMetrics = garminData.dailyMetrics?.[dateStr];
    if (dailyMetrics?.calories?.active) {
      // Calculer la moyenne des calories actives sur 7 jours
      const dateObj = new Date(dateStr);
      const calories7Jours = [];
      for (let i = 1; i <= 7; i++) {
        const checkDate = new Date(dateObj);
        checkDate.setDate(checkDate.getDate() - i);
        const checkDateStr = getDateStr(checkDate);
        const cal = garminData.dailyMetrics?.[checkDateStr]?.calories?.active || 0;
        if (cal > 0) calories7Jours.push(cal);
      }
      const avgCalories = calories7Jours.length > 0 
        ? calories7Jours.reduce((sum, c) => sum + c, 0) / calories7Jours.length 
        : 0;
      
      // Si calories actives > 1.5x la moyenne ET > 300, c'est une vraie activité
      const currentCalories = dailyMetrics.calories.active;
      if (avgCalories > 0 && currentCalories > avgCalories * 1.5 && currentCalories > 300) {
        // Estimer la durée basée sur les calories (approximation : 10 cal/min pour activité modérée)
        const estimatedDuration = Math.round(currentCalories / 10);
        const { thresholds: timeThresholds } = dynamicTimeThresholds;
        const intensity = calculateTimeIntensityLevel(estimatedDuration, timeThresholds);
        return { hasActivity: true, intensity, duration: estimatedDuration, source: 'calories' };
      }
    }
    
    // Critère 3 : Minutes d'intensité significatives (> 20 minutes)
    if (dailyMetrics?.intensityMinutes?.total && dailyMetrics.intensityMinutes.total >= 20) {
      const intensityMinutes = dailyMetrics.intensityMinutes.total;
      // Utiliser les minutes d'intensité comme durée
      const { thresholds: timeThresholds } = dynamicTimeThresholds;
      const intensity = calculateTimeIntensityLevel(intensityMinutes, timeThresholds);
      return { hasActivity: true, intensity, duration: intensityMinutes, source: 'intensityMinutes' };
    }
    
    // Critère 4 : ActiveTime significatif (> 30 minutes) — atténué si la journée est surtout de la marche
    if (dailyMetrics?.activeTime && dailyMetrics.activeTime >= 30) {
      let effectiveActive = dailyMetrics.activeTime;
      const cardioKind = getGarminCardioMinutesByKindForDate(garminData, dateStr);
      const walkHeavy =
        cardioKind.walk >= (cardioKind.run + cardioKind.other + 5) * 1.35 &&
        cardioKind.run < 22 &&
        cardioKind.other < 25;
      const walkOnlyDay =
        cardioKind.total > 8 &&
        cardioKind.walk >= cardioKind.total * 0.72 &&
        cardioKind.run < 12;
      if (walkHeavy || walkOnlyDay) {
        effectiveActive = Math.min(effectiveActive * 0.36, 44);
      }
      const { thresholds: timeThresholds } = dynamicTimeThresholds;
      let intensity = calculateTimeIntensityLevel(effectiveActive, timeThresholds);
      if (walkHeavy || walkOnlyDay) {
        intensity = Math.min(intensity, 2);
      }
      return {
        hasActivity: true,
        intensity,
        duration: dailyMetrics.activeTime,
        source: 'activeTime'
      };
    }
    
    return { hasActivity: false, intensity: null, duration: 0 };
  };
  
  // ✅ PHASE 1 : Utiliser la fonction centralisée depuis calendarUtils
  // calculateDynamicTimeIntensityLevel remplacé par calculateTimeIntensityLevel (importée)
  const getIntensityForDate = (date, currentDataOverride = null) => {
    const dateStr = getDateStr(date);

    if (variant === 'quests' && questIntensityMap) {
      return questIntensityMap.get(dateStr) || createNeutralQuestIntensity();
    }
    if (variant === 'books' && booksIntensityMap) {
      return booksIntensityMap.get(dateStr) || createNeutralBooksIntensity();
    }
    if (variant === 'apprentissage' && learningIntensityMap) {
      return learningIntensityMap.get(dateStr) || createNeutralBooksIntensity();
    }

    // Données fraîches ; `currentDataOverride` évite un tour de render après updateData.
    // Sidebar : allData différé pour ne pas recalculer sur le snapshot live urgent.
    const currentData =
      currentDataOverride ?? (isSidebarEmbed ? allData : getCurrentData());
    
    // ✅ PHASE 2.3 : Vérifier le cache avant de calculer (ignorer le cache si snapshot explicite)
    const cacheKey = dateStr;
    if (!currentDataOverride && intensityCache.current[cacheKey]) {
      return withFreshJustification(intensityCache.current[cacheKey], currentData, dateStr);
    }
    
    const dayName = getDayName(date);
    const effectiveRestDay =
      variant === 'sport' && activeProgram
        ? getEffectiveRestDayForDate(date, activeProgram, currentData)
        : null;
    const isPlannedRestDay = variant === 'sport' && !!effectiveRestDay && dayName === effectiveRestDay;
    
    // Snapshot / reconstruct / live — ne jamais réécrire un jour passé avec le programme actuel.
    let allExercisesForDate = getPlannedExercisesForCalendarDate({
      date,
      dayName,
      dateStr,
      getTodayWorkout,
      activeProgram,
      workoutData: currentData,
      getExerciseNameById
    });
    const plannedIds = new Set(
      allExercisesForDate.map((ex) => String(ex.id ?? ex.storageId ?? ''))
    );

    // Orphelins : via index par date (évite Object.keys global × N cellules).
    const keysIndex = dayKeysIndexRef.current;
    const orphanIds =
      keysIndex && typeof keysIndex.orphanExerciseIdsForDate === 'function'
        ? keysIndex.orphanExerciseIdsForDate(dateStr, plannedIds)
        : [];
    orphanIds.forEach((id) => {
      plannedIds.add(String(id));
      allExercisesForDate = [
        ...allExercisesForDate,
        {
          id,
          name: getExerciseNameById ? getExerciseNameById(id) : `Exercice ${id}`,
          series: '',
          programName: 'Séance enregistrée',
          programId: 'recorded'
        }
      ];
    });
    
    const workout = allExercisesForDate.length > 0 ? {
      exercices: allExercisesForDate,
      name: activeProgram?.name || 'Programme actif',
      isGymMode: false
    } : null;
    
    // ✅ LOGS DE DEBUG DÉSACTIVÉS pour réduire le bruit (33k messages)
    // Debug pour le 28 octobre 2025 (réactiver uniquement si nécessaire)
    // if (dateStr === '2025-10-28') {
    //   console.log('🔍 DEBUG CalendarHeatmap - 28 octobre 2025:');
    //   console.log('Date string:', dateStr);
    //   console.log('Day name:', dayName);
    //   console.log('Workout found:', workout?.name);
    //   console.log('All data:', allData);
    //   console.log('Checked exercises:', allData?.checkedExercises);
    //   console.log('Reps data:', allData?.reps);
    // }
    
    // ✅ PHASE 1 : Utiliser la fonction centralisée depuis calendarUtils
    // isMockSession remplacé par isMockEnduranceSession (importée)

    // Calculer les données d'endurance pour cette date
    // NOTE: Les sessions d'endurance détaillées n'impactent PAS l'intensité du calendrier
    // Elles servent uniquement à fournir des détails sur ce qui s'est passé
    const getEnduranceDataForDate = () =>
      computeEnduranceDayMetricsForCalendar(
        currentData,
        dateStr,
        enduranceByDateIndexRef.current
      );
    
    const enduranceData = getEnduranceDataForDate();
    
    const completedExceptionalRows = listUncountedCompletedExceptionalExercises(
      dateStr,
      currentData?.dailyVariations?.[dateStr],
      []
    );
    const hasCheckedThisDay =
      keysIndex && typeof keysIndex.hasCheckedOnDate === 'function'
        ? keysIndex.hasCheckedOnDate(dateStr)
        : Object.keys(currentData?.checkedExercises || {}).some(
            (key) => key.startsWith(`${dateStr}_`) && currentData.checkedExercises[key]
          );
    // Si pas d'exercices pour ce jour ET pas de données d'endurance, retourner des valeurs par défaut
    if (
      allExercisesForDate.length === 0 &&
      enduranceData.sessions === 0 &&
      completedExceptionalRows.length === 0 &&
      !hasCheckedThisDay
    ) {
      const emptyDayJustification = getDayJustification(currentData, dateStr);
      return {
        level: 0,
        reps: 0,
        trainingLoad: 0,
        strengthLoad: 0,
        duration: 0,
        exerciseCount: 0,
        completedCount: 0,
        intensityScore: 0,
        programCompletionRatio: 0,
        programCheckedCount: 0,
        programPlannedCount: 0,
        enduranceData: enduranceData,
        activeKcal: 0,
        kcalRefMedian: garminKcalMedianRef,
        steps: 0,
        stepsRefMedian: garminStepsMedianRef,
        intensityMinutesTotal: 0,
        visualContext: null,
        isPlannedRestDay,
        ...(emptyDayJustification && { justification: emptyDayJustification })
      };
    }

    // ✅ NOUVEAU : Utiliser tous les exercices de tous les programmes (déjà récupérés dans getAllExercisesForDate)
    const exercisesList = allExercisesForDate;
    
    // ✅ CORRECTION : Calculer les répétitions totales de manière séquentielle et claire
    // Le total doit être : exercices classiques COCHÉS + reps d'endurance (pompes, boxe, défis complétés)
    let totalReps = 0; // ✅ CORRECTION : Commencer à 0 au lieu de enduranceData.reps
    let strengthLoad = 0; // Charge pondérée (reps × coefficient) — musculation / pdc
    let completedExercises = 0;
    let totalPlannedExercises = exercisesList.length;
    let exercisesReps = 0; // Pour debug : somme des reps des exercices classiques
    const plannedResolvedKeys = new Set();
    const adHocCompletedExercises = [];
    
    // ✅ ÉTAPE 1 : Calculer les répétitions des exercices classiques COCHÉS
    // Seulement les exercices avec checkedExercises = true ET reps > 0
    const weightsStore = currentData?.exerciseWeights || {};

    exercisesList.forEach(exercise => {
      const uniquePossibleKeys = collectCalendarRepKeysForExercise(dateStr, exercise);
      const baseKey = `${dateStr}_${exercise.id}`;
      const finalKey =
        resolveBestRepsStorageKey(currentData, uniquePossibleKeys) || baseKey;
      plannedResolvedKeys.add(finalKey);
      
      const rawReps = currentData?.reps?.[finalKey] || 0;
      const isCompleted = currentData?.checkedExercises?.[finalKey] || false;

      // ✅ PHASE 4 : Valider la valeur numérique (rejette négatif, NaN)
      const repsValidation = validateNumericValue(rawReps, `getIntensityForDate.${dateStr}.${exercise.id}.reps`, false);
      const reps = repsValidation.normalizedValue;
      
      // Complété : la coche compte pour la fréquence ; le volume ne s’ajoute que si reps > 0
      if (isCompleted) {
        if (reps > 0) {
          completedExercises++;
          exercisesReps += reps;
          totalReps += reps;
          const coeff = resolveExerciseIntensityCoeff(
            exercise,
            currentData?.exerciseIntensityCoeffs || {}
          );
          const usesLoad = exerciseUsesExternalLoad(exercise);
          const pickWeightStr = () => {
            for (const k of uniquePossibleKeys) {
              const v = weightsStore[k];
              if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
            }
            return '';
          };
          const perArm = uniquePossibleKeys.some((k) => currentData?.exerciseWeightPerArm?.[k] === true);
          let setArr = null;
          for (const k of uniquePossibleKeys) {
            const a = currentData?.exerciseSetWeights?.[k];
            if (Array.isArray(a) && a.some((x) => String(x ?? '').trim() !== '')) {
              setArr = a;
              break;
            }
          }
          const volumeKg = computeVolumeKgReps({
            exercise,
            totalReps: reps,
            singleWeightStr: pickWeightStr(),
            perArm,
            setWeightStrs: Array.isArray(setArr) ? setArr : null
          });
          const wKg = reps > 0 && volumeKg > 0 ? volumeKg / reps : 0;
          const medianKg = computeMedianWeightKgForExercise(weightsStore, exercise.id);
          const wMult = computeExternalLoadMultiplier(usesLoad, wKg, medianKg);
          strengthLoad += computeStrengthCalendarContribution(
            {
              id: exercise.id,
              name: exercise.name,
              nom: exercise.name,
              series: exercise.series || '',
              type: exercise.type || ''
            },
            reps,
            coeff,
            wMult
          );
        } else {
          completedExercises++;
        }
      }
    });

    // ✅ NOUVEAU : inclure les exos enregistrés hors programme (ex: max saisi depuis Défis/Performance)
    // pour que le calendrier affiche bien reps + exo du jour même si non planifié.
    const checkedMap = currentData?.checkedExercises || {};
    const repsMap = currentData?.reps || {};
    Object.entries(checkedMap).forEach(([key, isCompleted]) => {
      if (!isCompleted) return;
      if (!String(key).startsWith(`${dateStr}_`)) return;
      if (plannedResolvedKeys.has(key)) return;
      // Autres complementary déjà via enduranceData ; les pompes défis sont
      // volontairement exclus de computeEnduranceDayMetricsForCalendar (sync workout).
      if (String(key).includes('_complementary_') && !isEndurancePushupsWorkoutStorageKey(key)) {
        return;
      }

      const rawReps = repsMap[key];
      const repsValidation = validateNumericValue(rawReps, `getIntensityForDate.${dateStr}.adhoc.${key}`, false);
      const reps = repsValidation.normalizedValue;

      if (isEndurancePushupsWorkoutStorageKey(key)) {
        if (reps > 0) {
          exercisesReps += reps;
          totalReps += reps;
          const coeff = resolveExerciseIntensityCoeff(
            { id: ENDURANCE_PUSHUPS_WORKOUT_EXERCISE_ID, name: 'Pompes (endurance)', series: '', type: 'standard' },
            currentData?.exerciseIntensityCoeffs || {}
          );
          strengthLoad += computeStrengthCalendarContribution(
            {
              id: ENDURANCE_PUSHUPS_WORKOUT_EXERCISE_ID,
              name: 'Pompes (endurance)',
              nom: 'Pompes (endurance)',
              series: '',
              type: 'standard'
            },
            reps,
            coeff,
            1
          );
        }
        return;
      }

      const rawId = String(key).slice(`${dateStr}_`.length).replace(/_semaineA$|_semaineB$/, '');
      const dayVariation = currentData?.dailyVariations?.[dateStr];
      const exceptionalSource = Array.isArray(dayVariation?.additionalExercises)
        ? dayVariation.additionalExercises.find((ex) => String(ex?.id) === String(rawId))
        : null;
      const exerciseName = exceptionalSource?.name || getExerciseNameById?.(rawId) || rawId;

      completedExercises++;
      if (reps > 0) {
        exercisesReps += reps;
        totalReps += reps;
      }

      const coeff = resolveExerciseIntensityCoeff(
        { id: rawId, name: exerciseName, series: '', type: 'standard' },
        currentData?.exerciseIntensityCoeffs || {}
      );
      if (reps > 0) {
        const usesLoad = exerciseUsesExternalLoad({ name: exerciseName, materiel: '', equipment: '' });
        const volumeKgAd = computeVolumeKgForWorkoutKey(key, currentData);
        const wKg = reps > 0 && volumeKgAd > 0 ? volumeKgAd / reps : 0;
        const medianKg = computeMedianWeightKgForExercise(weightsStore, rawId);
        const wMult = computeExternalLoadMultiplier(usesLoad, wKg, medianKg);
        strengthLoad += computeStrengthCalendarContribution(
          { id: rawId, name: exerciseName, nom: exerciseName, series: '', type: 'standard' },
          reps,
          coeff,
          wMult
        );
      }

      adHocCompletedExercises.push({
        name: exerciseName,
        reps,
        exerciseId: rawId,
        series: exceptionalSource?.series == null ? '' : String(exceptionalSource.series),
        type: exceptionalSource?.type || 'standard',
        materiel: exceptionalSource?.materiel || '',
        programName: exceptionalSource ? 'Exceptionnel' : 'Performance',
        programId: 'performance',
        _storageKey: key
      });
    });

    const countedSessionKeys = new Set(plannedResolvedKeys);
    adHocCompletedExercises.forEach((row) => {
      if (row._storageKey) countedSessionKeys.add(row._storageKey);
    });
    listUncountedCompletedExceptionalExercises(
      dateStr,
      currentData?.dailyVariations?.[dateStr],
      countedSessionKeys
    ).forEach(({ exercise, storageKey, recordedValue, repsForTotal }) => {
      completedExercises++;
      if (repsForTotal > 0) {
        exercisesReps += repsForTotal;
        totalReps += repsForTotal;
        const coeff = resolveExerciseIntensityCoeff(
          {
            id: exercise.id,
            name: exercise.name,
            series: '',
            type: exercise.type || 'standard'
          },
          currentData?.exerciseIntensityCoeffs || {}
        );
        const usesLoad = exerciseUsesExternalLoad({
          name: exercise.name,
          materiel: exercise.materiel || '',
          equipment: ''
        });
        const volumeKgAd = computeVolumeKgForWorkoutKey(storageKey, currentData);
        const wKg = repsForTotal > 0 && volumeKgAd > 0 ? volumeKgAd / repsForTotal : 0;
        const medianKg = computeMedianWeightKgForExercise(weightsStore, exercise.id);
        const wMult = computeExternalLoadMultiplier(usesLoad, wKg, medianKg);
        strengthLoad += computeStrengthCalendarContribution(
          {
            id: exercise.id,
            name: exercise.name,
            nom: exercise.name,
            series: '',
            type: exercise.type || 'standard'
          },
          repsForTotal,
          coeff,
          wMult
        );
      }
      adHocCompletedExercises.push({
        name: exercise.name,
        reps: recordedValue,
        exerciseId: exercise.id,
        series: exercise.series == null ? '' : String(exercise.series),
        type: exercise.type || 'standard',
        materiel: exercise.materiel || '',
        programName: 'Exceptionnel',
        programId: 'performance',
        _storageKey: storageKey
      });
    });

    /** Ratio complétion programme : (exos + étirements) cochés / (exos + étirements) prévus.
     *  La couleur de la case du jour reflète la complétion globale du programme :
     *  cocher TOUS les étirements d'un jour de pure mobilité passe le ratio à 100 %. */
    const dvForCompletion = currentData?.dailyVariations?.[dateStr];
    const suppressedForCompletion = new Set(
      Array.isArray(dvForCompletion?.suppressedExercises)
        ? dvForCompletion.suppressedExercises.filter((id) => typeof id === 'number' && !Number.isNaN(id))
        : []
    );
    const exercisesListForCompletion = exercisesList.filter((ex) => !suppressedForCompletion.has(ex.id));
    const chkForCompletion = currentData?.checkedExercises || {};
    let programCheckedCount = 0;
    exercisesListForCompletion.forEach((exercise) => {
      const keysC = collectCalendarRepKeysForExercise(dateStr, exercise);
      if (keysC.some((k) => chkForCompletion[k] === true)) programCheckedCount += 1;
    });

    // Volet étirements : items planifiés × items cochés ce jour-là
    const stretchPlannedList = buildPlannedStretchListForDateStr(dateStr, {
      programs: Array.isArray(programs) ? programs : []
    });
    const checkedStretchesForCompletion = currentData?.checkedStretches || {};
    let stretchCheckedCount = 0;
    stretchPlannedList.forEach((item) => {
      const k = generateStretchItemKey(dateStr, item.moment, item.id);
      if (checkedStretchesForCompletion[k] === true) stretchCheckedCount += 1;
    });

    const totalForCompletion = exercisesListForCompletion.length + stretchPlannedList.length;
    const checkedForCompletion = programCheckedCount + stretchCheckedCount;
    const programCompletionRatio =
      totalForCompletion > 0 ? checkedForCompletion / totalForCompletion : 0;

    // ✅ ÉTAPE 2 : Ajouter les reps d'endurance (pompes, boxe, défis complétés)
    // Les défis complétés sont déjà inclus dans enduranceData.reps via les sessions d'endurance
    // (voir getEnduranceDataForDate qui parcourt enduranceData.sessions)
    const enduranceRepsValue = enduranceData.reps || 0;
    
    // 🔍 DEBUG : Vérifier si enduranceRepsValue est suspect et tracer les sessions problématiques
    if (enduranceRepsValue > 1000) {
      console.warn(`⚠️ [getIntensityForDate] ${dateStr} - enduranceRepsValue suspect: ${enduranceRepsValue}`);
      // Tracer chaque session d'endurance pour cette date pour identifier la source
      const enduranceDataRawDebug = allData?.enduranceData || {};
      const problematicSessions = [];
      const { rows: enduranceRowsDebug } = collectEnduranceSessionsForCalendarDay(allData, dateStr);
      enduranceRowsDebug.forEach(({ activityType, session }) => {
        if (activityType !== 'jumprope') {
          const sessionReps =
            session.count !== undefined && session.count !== null
              ? parseInt(session.count, 10) || 0
              : session.reps !== undefined && session.reps !== null
                ? parseInt(session.reps, 10) || 0
                : 0;
          if (sessionReps > 0) {
            problematicSessions.push({
              activityType,
              count: session.count,
              reps: session.reps,
              sessionReps,
              session
            });
          }
        }
      });
      console.warn(`   Sessions d'endurance trouvées pour ${dateStr}:`, problematicSessions);
      console.warn(`   enduranceData calculé (getEnduranceDataForDate):`, enduranceData);
      console.warn(`   enduranceDataRaw (allData.enduranceData):`, enduranceDataRawDebug);
      
      // 🔍 LOG DÉTAILLÉ : Afficher chaque session avec tous ses champs pour identifier la source
      console.warn(`   🔍 ANALYSE DÉTAILLÉE DES ${problematicSessions.length} SESSION(S) PROBLÉMATIQUE(S):`);
      problematicSessions.forEach((sessionInfo, index) => {
        const totalRepsFromThisSession = sessionInfo.sessionReps || 0;
        console.warn(`   📊 Session ${index + 1}/${problematicSessions.length} (${sessionInfo.activityType}):`);
        console.warn(`      - count: ${sessionInfo.count}`);
        console.warn(`      - reps: ${sessionInfo.reps}`);
        console.warn(`      - sessionReps calculé: ${totalRepsFromThisSession} (utilisé dans le total)`);
        console.warn(`      - date: ${sessionInfo.session?.date}`);
        console.warn(`      - duration: ${sessionInfo.session?.duration}`);
        console.warn(`      - validatedChallenges:`, sessionInfo.session?.validatedChallenges);
        console.warn(`      - Session complète:`, sessionInfo.session);
      });
      
      // Calculer la somme des reps des sessions pour vérifier
      const totalRepsFromSessions = problematicSessions.reduce((sum, s) => sum + (s.sessionReps || 0), 0);
      console.warn(`   ✅ VÉRIFICATION: Somme des reps des ${problematicSessions.length} session(s) = ${totalRepsFromSessions} (doit correspondre à enduranceRepsValue = ${enduranceRepsValue})`);
    }
    
    totalReps += enduranceRepsValue;

    const enduranceLoadForCalendar = getEnduranceLoadForDate(dateStr, currentData);
    
    // 🔍 DEBUG : Logger les détails du calcul pour diagnostiquer les problèmes
    // ✅ CORRECTION : Définir enduranceDataRaw avant le bloc if pour éviter les erreurs de scope
    const enduranceDataRaw = currentData?.enduranceData || {}; // ✅ CORRECTION : Renommer pour éviter conflit avec enduranceData du getEnduranceDataForDate
    
    if (dateStr === '2025-11-03' || dateStr === '2025-11-04' || totalReps > 1000 || enduranceRepsValue > 1000) { // Log pour les dates problématiques ou valeurs suspectes
      // 🔍 DEBUG DÉTAILLÉ : Tracer chaque exercice compté
      const exercisesDetails = [];
      exercisesList.forEach(exercise => {
        const keys = collectCalendarRepKeysForExercise(dateStr, exercise);
        const actualKey =
          resolveBestRepsStorageKey(currentData, keys) || `${dateStr}_${exercise.id}`;
        const reps = parseInt(currentData?.reps?.[actualKey] || 0);
        const isCompleted = currentData?.checkedExercises?.[actualKey] || false;
        if (isCompleted && reps > 0) {
          exercisesDetails.push({ exerciseId: exercise.id, name: exercise.name, key: actualKey, reps, isCompleted });
        }
      });
      
      // 🔍 DEBUG DÉTAILLÉ : Tracer chaque session d'endurance
      const enduranceSessionsDetails = [];
      const { rows: enduranceRowsDetail } = collectEnduranceSessionsForCalendarDay(currentData, dateStr);
      enduranceRowsDetail.forEach(({ activityType, session }) => {
        if (activityType !== 'jumprope') {
          const sessionReps =
            session.count !== undefined && session.count !== null
              ? parseInt(session.count, 10) || 0
              : session.reps !== undefined && session.reps !== null
                ? parseInt(session.reps, 10) || 0
                : 0;
          if (sessionReps > 0) {
            enduranceSessionsDetails.push({
              activityType: activityType || session.activityType || 'unknown',
              count: session.count,
              reps: session.reps,
              sessionReps,
              duration: session.duration,
              validatedChallenges: session.validatedChallenges
            });
          }
        }
      });
      
      console.log(`🔍 [getIntensityForDate] ${dateStr} - CALCUL DÉTAILLÉ DES RÉPÉTITIONS:`, {
        exercisesReps,
        exercisesDetails,
        enduranceReps: enduranceRepsValue,
        enduranceSessionsDetails,
        totalReps,
        completedExercises,
        totalPlannedExercises,
        exercisesListLength: exercisesList.length,
        enduranceDataDetails: {
          sessions: enduranceDataRaw.sessions,
          reps: enduranceDataRaw.reps,
          sessionsCount: Object.values(enduranceDataRaw.sessions || {}).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0),
          enduranceDataCalculated: enduranceData // Valeur retournée par getEnduranceDataForDate
        }
      });
    }

    // ✅ CORRECTION PB 2: Calculer la durée réelle avec PRIORITÉ Garmin > Programme
    // Principe: Si Garmin a une durée pour cette date, utiliser Garmin (plus précis), sinon utiliser la durée prévue du programme
    const calculateRealDuration = () => {
      // Somme des séances Garmin + endurance (aligné récap jour / barres orange / temps exos)
      if (garminData?.activities) {
        let garminDurationMinutes = computeDedupedPhysicalDurationMin(currentData, garminData, dateStr);
        
        // Natation
        const activitésNatation = (garminData.activities.swimming || []).filter(act => {
          // ✅ PHASE 4 : Valider la date de l'activité (exclure dates futures)
          const actDateInput = act.date || act.startTime || act.start;
          const dateValidation = validateDate(actDateInput, `calculateRealDuration.Swimming.filter`);
          if (!dateValidation.isValid || dateValidation.isFuture) {
            return false; // Ignorer les activités avec dates invalides ou futures
          }
          return dateValidation.normalizedDate === dateStr;
        });
        activitésNatation.forEach((act, idx) => {
          // ✅ PHASE 1 : Utiliser parseDurationToMinutes pour cohérence absolue
          const actId = act.id || act.activityId || `swimming-${idx}`;
          
          let actDurationMinutes = 0;
          
          // Priorité : duration > totalTime > elapsedTime
          if (act.duration) {
            actDurationMinutes = parseDurationToMinutes(act.duration, `calculateRealDuration.Swimming[${idx}].${actId}`);
          } else if (act.totalTime) {
            actDurationMinutes = parseDurationToMinutes(act.totalTime, `calculateRealDuration.Swimming[${idx}].${actId}.totalTime`);
          } else if (act.elapsedTime) {
            actDurationMinutes = parseDurationToMinutes(act.elapsedTime, `calculateRealDuration.Swimming[${idx}].${actId}.elapsedTime`);
          }
          
          // ✅ PHASE 4 : Utiliser la fonction centralisée de validation
          const durationValidation = validateDuration(actDurationMinutes, `calculateRealDuration.Swimming[${idx}].${actId}`);
          actDurationMinutes = durationValidation.clampedValue;
          if (!durationValidation.isValid && durationValidation.warnings.length > 0) {
            console.warn(`⚠️ [calculateRealDuration] Swimming[${idx}] (${actId}) - Données brutes:`, {
              duration: act.duration,
              totalTime: act.totalTime,
              elapsedTime: act.elapsedTime,
              date: actDate,
              name: act.name || act.activityName || 'unknown'
            });
          }
          
          garminDurationMinutes += actDurationMinutes;
        });
        
        // Corde à sauter
        const activitésCorde = (garminData.activities.jumpRope || []).filter(act => {
          // ✅ PHASE 4 : Valider la date de l'activité (exclure dates futures)
          const actDateInput = act.date || act.startTime || act.start;
          const dateValidation = validateDate(actDateInput, `calculateRealDuration.JumpRope.filter`);
          if (!dateValidation.isValid || dateValidation.isFuture) {
            return false; // Ignorer les activités avec dates invalides ou futures
          }
          return dateValidation.normalizedDate === dateStr;
        });
        activitésCorde.forEach((act, idx) => {
          // ✅ PHASE 1 : Utiliser parseDurationToMinutes pour cohérence absolue
          const actId = act.id || act.activityId || `jumpRope-${idx}`;
          
          let actDurationMinutes = 0;
          
          // Priorité : durationSec > duration > totalTime > elapsedTime
          const dur = act.durationSec || act.duration;
          if (dur) {
            actDurationMinutes = parseDurationToMinutes(dur, `calculateRealDuration.JumpRope[${idx}].${actId}`);
          } else if (act.totalTime) {
            actDurationMinutes = parseDurationToMinutes(act.totalTime, `calculateRealDuration.JumpRope[${idx}].${actId}.totalTime`);
          } else if (act.elapsedTime) {
            actDurationMinutes = parseDurationToMinutes(act.elapsedTime, `calculateRealDuration.JumpRope[${idx}].${actId}.elapsedTime`);
          }
          
          // ✅ PHASE 4 : Utiliser la fonction centralisée de validation
          const durationValidation = validateDuration(actDurationMinutes, `calculateRealDuration.JumpRope[${idx}].${actId}`);
          actDurationMinutes = durationValidation.clampedValue;
          if (!durationValidation.isValid && durationValidation.warnings.length > 0) {
            console.warn(`⚠️ [calculateRealDuration] JumpRope[${idx}] (${actId}) - Données brutes:`, {
              duration: act.duration,
              durationSec: act.durationSec,
              totalTime: act.totalTime,
              elapsedTime: act.elapsedTime,
              date: actDate,
              name: act.name || act.activityName || 'unknown'
            });
          }
          
          garminDurationMinutes += actDurationMinutes;
        });
        
        // ✅ Si durée Garmin trouvée, l'utiliser ET RETOURNER DIRECTEMENT (sans rien ajouter)
        // Les données Garmin sont la source de vérité absolue pour la durée d'entraînement
        if (garminDurationMinutes > 0) {
          // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages)
          // console.log(`✅ [calculateRealDuration] Retour depuis activités Garmin: ${garminDurationMinutes} min`);
          return Math.round(garminDurationMinutes);
        } else {
          // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages)
          // console.log(`🔍 [calculateRealDuration] Pas d'activités Garmin trouvées pour ${dateStr}`);
        }
      }
      
      // ✅ PRIORITÉ 2: Durée programme — uniquement si une activité volontaire a été enregistrée ce jour
      const hasPartialLoggedWork =
        completedExercises > 0 ||
        (enduranceData.sessions ?? 0) > 0 ||
        adHocCompletedExercises.length > 0;

      if (workout && hasPartialLoggedWork) {
        let programDurationMinutes = 0;
        
        // Priorité 1: workout.duration (nombre en minutes)
        if (workout.duration && typeof workout.duration === 'number') {
          programDurationMinutes = workout.duration;
          // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages)
          // console.log(`🔍 [calculateRealDuration] workout.duration trouvé: ${programDurationMinutes} min`);
        }
        // Priorité 2: workout.estimatedDuration (nombre en minutes)
        else if (workout.estimatedDuration && typeof workout.estimatedDuration === 'number') {
          programDurationMinutes = workout.estimatedDuration;
          // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages)
          // console.log(`🔍 [calculateRealDuration] workout.estimatedDuration trouvé: ${programDurationMinutes} min`);
        }
        // Priorité 3: parser workout.duree (format texte comme "1h", "45-55 min", etc.)
        else if (workout.duree && typeof workout.duree === 'string') {
          const dureeStr = workout.duree.trim();
          
          // Parser différents formats
          // Format "1h" ou "~1 h"
          const hourMatch = dureeStr.match(/(\d+)\s*h/);
          if (hourMatch) {
            programDurationMinutes = parseInt(hourMatch[1]) * 60;
            // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages)
            // console.log(`🔍 [calculateRealDuration] workout.duree (heures) parsé: ${hourMatch[1]}h → ${programDurationMinutes} min`);
          }
          // Format "45-55 min" ou "45 min"
          else {
            const minMatch = dureeStr.match(/(\d+)(?:\s*-\s*(\d+))?\s*min/);
            if (minMatch) {
              const minMin = parseInt(minMatch[1]);
              const minMax = minMatch[2] ? parseInt(minMatch[2]) : minMin;
              programDurationMinutes = Math.round((minMin + minMax) / 2); // Moyenne si plage
              // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages)
              // console.log(`🔍 [calculateRealDuration] workout.duree (minutes) parsé: ${minMin}-${minMax} min → ${programDurationMinutes} min`);
            }
            // Sinon essayer de parser un nombre simple
            else {
              const simpleNum = parseInt(dureeStr);
              if (!isNaN(simpleNum) && simpleNum > 0 && simpleNum < 300) {
                programDurationMinutes = simpleNum; // Assumons que c'est en minutes si raisonnable
                // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages)
                // console.log(`🔍 [calculateRealDuration] workout.duree (nombre simple) parsé: ${simpleNum} min`);
              }
            }
          }
        }
        
        // ✅ Si durée du programme trouvée, la retourner directement
        if (programDurationMinutes > 0) {
          // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages)
          // console.log(`✅ [calculateRealDuration] Retour depuis programme: ${programDurationMinutes} min`);
          return Math.round(programDurationMinutes);
        } else {
          // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages)
          // console.log(`🔍 [calculateRealDuration] Aucune durée trouvée dans workout pour ${dateStr}`);
        }
      }

      // ✅ Si aucune durée n'a été trouvée (ni Garmin, ni programme), retourner 0
      // ✅ LOGS DÉSACTIVÉS pour réduire le bruit (33k messages) - Garder uniquement les warnings critiques
      // console.log(`⚠️ [calculateRealDuration] Aucune durée trouvée (ni Garmin, ni programme) pour ${dateStr}, retour 0`);
      return 0;
    };

    // Activité complémentaire cochée (avant calcul durée / intensité)
    const defaultWorkout = workoutProgram[dayName];
    const activeWorkoutRaw = getTodayWorkout ? getTodayWorkout(date, false) : null;
    const activeWorkout = activeWorkoutRaw
      ? {
          ...activeWorkoutRaw,
          exercices: activeWorkoutRaw.exercices || activeWorkoutRaw.exercises || [],
          complementaryActivity: activeWorkoutRaw.complementaryActivity
        }
      : null;

    const complementaryActivity =
      activeWorkout?.complementaryActivity || defaultWorkout?.complementaryActivity;
    const isComplementaryChecked =
      complementaryActivity &&
      currentData?.checkedExercises?.[
        `${dateStr}_complementary_${complementaryActivity.name.toLowerCase()}`
      ];

    let realDuration = calculateRealDuration();

    const hasLoggedVoluntaryWorkout = dayHasLoggedVoluntaryWorkout({
      completedExercises,
      enduranceSessionCount: enduranceData.sessions,
      isComplementaryChecked,
      adHocCompletedCount: adHocCompletedExercises.length
    });

    const recordedGarminWorkout = getRecordedGarminWorkoutForDate(garminData, dateStr, {
      parseDurationToMinutes,
      calculateTimeIntensityLevel,
      dynamicTimeThresholds,
      workoutData: currentData
    });

    if (!hasLoggedVoluntaryWorkout) {
      realDuration = recordedGarminWorkout.duration || 0;
    } else if (recordedGarminWorkout.duration > realDuration) {
      realDuration = recordedGarminWorkout.duration;
    }
        // Les sessions d'endurance détaillées n'impactent PAS l'intensité du calendrier
        // Seules les activités complémentaires de l'onglet Aujourd'hui comptent
        const totalActivities = completedExercises + (isComplementaryChecked ? 1 : 0);
        const completionRate = programCompletionRatio;
        
        // Debug pour le 28 octobre 2025
        if (dateStr === '2025-10-28') {
          // ✅ LOGS DE DEBUG DÉSACTIVÉS pour réduire le bruit (33k messages)
          // console.log('🔍 DEBUG Calcul intensité:');
          // console.log('Completed exercises:', completedExercises);
          // console.log('Endurance sessions:', enduranceData.sessions);
          // console.log('Is complementary checked:', isComplementaryChecked);
          // console.log('Total activities:', totalActivities);
          // console.log('Real duration:', realDuration);
          // console.log('Total reps:', totalReps);
        }
        
        // Calculer le niveau d'intensité avec logique hiérarchique et seuils dynamiques
        let intensityLevel = 0;
        if (totalActivities > 0) {
          // LOGIQUE HIÉRARCHIQUE :
          // 1. Si il y a des reps → priorité aux reps (seuils dynamiques)
          // 2. Si il y a que du temps → basé sur le temps (seuils dynamiques)
          // 3. Les sessions d'endurance détaillées n'impactent PAS l'intensité du calendrier
          
          if (totalReps > 0 || strengthLoad > 0 || enduranceLoadForCalendar > 0) {
            // Charge muscu pondérée + endurance (course = durée / allure / type ; autres = reps)
            const totalIntensityMetric = strengthLoad + enduranceLoadForCalendar;
            const { thresholds } = dynamicLoadThresholds;
            intensityLevel = calculateIntensityLevel(totalIntensityMetric, thresholds);
            
            // ✅ LOGS DE DEBUG DÉSACTIVÉS pour réduire le bruit (33k messages)
            // Debug pour le 28 octobre 2025 (réactiver uniquement si nécessaire)
            // if (dateStr === '2025-10-28') {
            //   console.log('🔍 DEBUG Logique REPS DYNAMIQUE:');
            //   console.log('Total reps:', totalReps);
            //   console.log('Thresholds:', thresholds);
            //   console.log('Final intensity level:', intensityLevel);
            // }
          } else {
            // BASÉ SUR LE TEMPS : Utiliser des seuils dynamiques pour la durée
            // Seulement les activités complémentaires de l'onglet Aujourd'hui
            // ✅ PHASE 2.2 : Utiliser les seuils mémorisés (évite les recalculs inutiles)
            const { thresholds: timeThresholds } = dynamicTimeThresholds;
            // ✅ PHASE 1 : Utiliser la fonction centralisée
            intensityLevel = calculateTimeIntensityLevel(realDuration, timeThresholds);
            
            // ✅ LOGS DE DEBUG DÉSACTIVÉS pour réduire le bruit (33k messages)
            // Debug pour le 28 octobre 2025 (réactiver uniquement si nécessaire)
            // if (dateStr === '2025-10-28') {
            //   console.log('🔍 DEBUG Logique TEMPS DYNAMIQUE:');
            //   console.log('Real duration:', realDuration);
            //   console.log('Time thresholds:', timeThresholds);
            //   console.log('Final intensity level:', intensityLevel);
            // }
          }
        } else {
          // Sans séance enregistrée : uniquement une activité Garmin enregistrée (pas le passif quotidien)
          if (recordedGarminWorkout.hasActivity) {
            intensityLevel = recordedGarminWorkout.intensity;
            if (recordedGarminWorkout.duration > realDuration) {
              realDuration = recordedGarminWorkout.duration;
            }
          }
        }
        
        // PHASE 5.3 : Appliquer les ajustements Garmin (recalibrage, records, etc.)
        let adjustedIntensity = intensityLevel;
        if (garminData && intensityLevel > 0) {
          const workoutIntensity = {
            level: intensityLevel,
            duration: realDuration,
            reps: totalReps
          };

          const garminAdjusted = calculateDayIntensityWithGarmin(dateStr, workoutIntensity, garminData);
          adjustedIntensity = garminAdjusted.level;
        }

        const sessionFbForDay = currentData.sessionFeedbacks?.[dateStr];
        if (
          sessionFbForDay &&
          isSessionFeedbackFilled(sessionFbForDay) &&
          hasLoggedVoluntaryWorkout
        ) {
          const diff5 = normalizeDifficultyForCalendarModel(sessionFbForDay);
          if (diff5 != null) {
            const bump = Math.round((diff5 - 3) * 0.35);
            adjustedIntensity = Math.max(0, Math.min(4, adjustedIntensity + bump));
          }
        }

        if (exercisesListForCompletion.length > 0 && completedExercises > 0) {
          adjustedIntensity = Math.min(
            4,
            adjustedIntensity + Math.round(programCompletionRatio * 2)
          );
        }
    
    // L'intensité ne dépend que des activités complémentaires de l'onglet Aujourd'hui
    const intensityScore = completionRate * 100 + (totalReps * 0.1) + (isComplementaryChecked ? 50 : 0);
    
    // PHASE 5.3 : Récupérer les icônes Garmin pour cette date
    const garminIcons = garminData ? getGarminActivityIcons(garminData, dateStr) : [];
    
    // ✅ NOUVEAU : Récupérer la justification pour ce jour
    const justification = getDayJustification(currentData, dateStr);
    
    const activeKcal =
      garminData?.dailyMetrics?.[dateStr]?.calories?.active != null
        ? Number(garminData.dailyMetrics[dateStr].calories.active) || 0
        : 0;

    const dm = garminData?.dailyMetrics?.[dateStr];
    const manualStepsNorm = normalizeManualDailyWalkByDate(currentData?.enduranceData?.manualDailyWalkByDate);
    const manualStepsForDay = manualStepsNorm[dateStr]?.steps ?? 0;
    const stepsVal = mergedStepsFromDaily(dm, manualStepsForDay);
    let intensityMinutesTotal = 0;
    let intensityMinutesModerate;
    let intensityMinutesVigorous;
    if (dm?.intensityMinutes != null) {
      const im = dm.intensityMinutes;
      const hasMod = im.moderate != null && Number.isFinite(Number(im.moderate));
      const hasVig = im.vigorous != null && Number.isFinite(Number(im.vigorous));
      if (hasMod || hasVig) {
        intensityMinutesModerate = hasMod ? Math.max(0, Math.round(Number(im.moderate))) : 0;
        intensityMinutesVigorous = hasVig ? Math.max(0, Math.round(Number(im.vigorous))) : 0;
      }
      if (im.total != null && Number.isFinite(Number(im.total))) {
        intensityMinutesTotal = Math.max(0, Math.round(Number(im.total)));
      } else if (hasMod || hasVig) {
        intensityMinutesTotal = (intensityMinutesModerate ?? 0) + (intensityMinutesVigorous ?? 0);
      }
    }

    const cardioKindV = garminData
      ? getGarminCardioMinutesByKindForDate(garminData, dateStr)
      : { walk: 0, run: 0, other: 0, total: 0 };
    const walkHeavyV =
      cardioKindV.walk >= (cardioKindV.run + cardioKindV.other + 5) * 1.35 &&
      cardioKindV.run < 22 &&
      cardioKindV.other < 25;
    const walkOnlyDayV =
      cardioKindV.total > 8 &&
      cardioKindV.walk >= cardioKindV.total * 0.72 &&
      cardioKindV.run < 12;

    const fbRaw = currentData.sessionFeedbacks?.[dateStr];
    const fbDiffVal = normalizeDifficultyForCalendarModel(fbRaw);

    const dayLiftVol =
      variant === 'sport' && liftVolumeByDateMap ? liftVolumeByDateMap.get(dateStr) || 0 : 0;
    const relativeLiftVolumeBoost01 =
      variant === 'sport' && liftVolumeByDateMap
        ? computeLiftVolumeRelativeVisualBoost01(dateStr, dayLiftVol, liftVolumeByDateMap)
        : 0;

    const gtgQuota =
      variant === 'sport' ? gtgCompletionForCalendarDay(currentData, dateStr) : null;

    const visualContext = computeCalendarDayVisualContext({
      level: adjustedIntensity,
      activeKcal,
      kcalRefMedian: garminKcalMedianRef,
      steps: stepsVal,
      stepsRefMedian: garminStepsMedianRef,
      intensityMinutesTotal,
      gtgCompletion01: gtgQuota?.completion01 || 0,
      ...(intensityMinutesModerate !== undefined && intensityMinutesVigorous !== undefined
        ? {
            intensityMinutesModerate,
            intensityMinutesVigorous
          }
        : {}),
      walkHeavy: walkHeavyV,
      walkOnlyDay: walkOnlyDayV,
      feedbackDiff: fbDiffVal,
      strengthLoad,
      enduranceLoad: enduranceLoadForCalendar,
      totalReps,
      relativeLiftVolumeBoost01
    });

    const result = {
      level: adjustedIntensity, // Utiliser le niveau ajusté par Garmin
      reps: totalReps,
      activeKcal,
      kcalRefMedian: garminKcalMedianRef,
      steps: stepsVal,
      stepsRefMedian: garminStepsMedianRef,
      intensityMinutesTotal,
      ...(intensityMinutesModerate !== undefined && intensityMinutesVigorous !== undefined
        ? { intensityMinutesModerate, intensityMinutesVigorous }
        : {}),
      visualContext,
      trainingLoad: strengthLoad + enduranceLoadForCalendar,
      strengthLoad,
      duration: realDuration,
      exerciseCount: totalPlannedExercises + adHocCompletedExercises.length,
      completedCount: completedExercises,
      intensityScore,
      completionRate: Math.round(completionRate * 100),
      programCompletionRatio,
      programCheckedCount,
      programPlannedCount: exercisesListForCompletion.length,
      enduranceData: enduranceData,
      // PHASE 5.3 : Ajouter les icônes Garmin
      garminIcons: garminIcons,
      // Garder la compatibilité avec l'ancien format
      exercises: completedExercises,
      // ✅ NOUVEAU : Ajouter la justification si elle existe
      ...(justification && { justification }),
      feedbackBoost01: sessionFeedbackVisualBoost01(fbRaw),
      weightedFeedbackScore10: computeSessionFeedbackWeightedScore10(fbRaw),
      isPlannedRestDay:
        isPlannedRestDay &&
        completedExercises === 0 &&
        totalReps === 0 &&
        strengthLoad <= 0 &&
        enduranceLoadForCalendar <= 0,
      // ✅ CORRECTION : Utiliser la même logique que pour le calcul du total
      // (chercher les variantes _semaineA, _semaineB, et vérifier reps > 0)
      session: completedExercises > 0 ? {
        exercises: [
          ...exercisesList
          .filter(ex => {
            const keys = collectCalendarRepKeysForExercise(dateStr, ex);
            const actualKey =
              resolveBestRepsStorageKey(currentData, keys) || `${dateStr}_${ex.id}`;
            const reps = parseInt(currentData?.reps?.[actualKey] || 0);
            const isCompleted = currentData?.checkedExercises?.[actualKey] || false;
            return isCompleted;
          })
          .map(ex => {
            const keys = collectCalendarRepKeysForExercise(dateStr, ex);
            const baseKey = `${dateStr}_${ex.id}`;
            const finalKey = resolveBestRepsStorageKey(currentData, keys) || baseKey;
            
            return {
              name: ex.name,
              reps: parseInt(currentData?.reps?.[finalKey] || 0),
              exerciseId: ex.id,
              series: ex.series || '',
              type: ex.type || '',
              materiel: ex.materiel || '',
              programName: ex.programName || 'Programme inconnu',
              programId: ex.programId,
              _storageKey: finalKey
            };
          }),
          ...adHocCompletedExercises
        ]
      } : null
    };
    
    // ✅ PHASE 2.3 : Mettre en cache le résultat avant de le retourner
    intensityCache.current[cacheKey] = result;
    
    // Limiter la taille du cache (garder seulement les 90 derniers jours)
    const cacheKeys = Object.keys(intensityCache.current);
    if (cacheKeys.length > 90) {
      const oldestKeys = cacheKeys.sort().slice(0, cacheKeys.length - 90);
      oldestKeys.forEach(key => delete intensityCache.current[key]);
    }
    
    return result;
  };

  const handleDeleteEnduranceSessionFromCalendar = async (activityType, session, rowIndex = null) => {
    if (!selectedDate?.date || !activityType || !session) return;
    const dateStr = getDateStr(selectedDate.date);

    try {
      const latestData = getCurrentData();
      const endurance = latestData?.enduranceData || {};
      const sessionsByType = { ...(endurance.sessions || {}) };
      const list = Array.isArray(sessionsByType[activityType]) ? [...sessionsByType[activityType]] : [];
      const sessionId = session.id ?? session.sessionId ?? null;
      let nextList;
      if (Number.isInteger(rowIndex) && rowIndex >= 0 && rowIndex < list.length) {
        nextList = list.filter((_, index) => index !== rowIndex);
      } else {
        nextList = list.filter((row) => {
          if (sessionId != null && (row.id === sessionId || row.sessionId === sessionId)) return false;
          return row !== session;
        });
      }
      if (nextList.length === list.length) return;

      sessionsByType[activityType] = nextList;
      const nextEndurance = { ...endurance, sessions: sessionsByType };

      let payload = {
        ...latestData,
        enduranceData: nextEndurance
      };
      payload = applyWorkoutRepIntegrations(payload, { getExerciseNameById });

      await updateData(payload, { strict: true, sessionDay: dateStr });

      if (hasUnsavedExercises || hasUnsavedStretches) {
        replaceDraftWorkoutData(payload);
      }

      delete intensityCache.current[dateStr];
      Object.keys(intensityCache.current)
        .filter((key) => key.startsWith(dateStr))
        .forEach((key) => delete intensityCache.current[key]);

      setDataUpdateTrigger((p) => p + 1);
      const updatedDay = {
        date: selectedDate.date,
        intensity: getIntensityForDate(selectedDate.date, payload)
      };
      setSelectedDate(updatedDay);
      showSuccess(
        t('calendar.heatmap.dayDetails.enduranceDeleteSuccess', 'Session endurance supprimée')
      );
    } catch (error) {
      console.error('[CalendarHeatmap] Erreur suppression session endurance:', error);
      showError(
        t('calendar.heatmap.dayDetails.enduranceDeleteError', 'Impossible de supprimer cette session')
      );
    }
  };

  const handleDeleteExerciseRecordFromCalendar = async (exercise) => {
    if (!selectedDate?.date || !exercise) return;
    const dateStr = getDateStr(selectedDate.date);
    const fallbackExerciseId = exercise.exerciseId ?? exercise.id;
    const storageKeyRaw = exercise._storageKey || `${dateStr}_${fallbackExerciseId}`;
    const storageKey = String(storageKeyRaw || '').trim();
    if (!storageKey || !storageKey.startsWith(`${dateStr}_`)) return;

    try {
      const latestData = getCurrentData();
      const nextChecked = { ...(latestData?.checkedExercises || {}) };
      const nextReps = { ...(latestData?.reps || {}) };
      const nextWeights = { ...(latestData?.exerciseWeights || {}) };

      delete nextChecked[storageKey];
      delete nextReps[storageKey];
      delete nextWeights[storageKey];

      const payload = {
        ...latestData,
        checkedExercises: nextChecked,
        reps: nextReps,
        exerciseWeights: nextWeights
      };

      await updateData(payload, { strict: true, sessionDay: dateStr });

      if (hasUnsavedExercises || hasUnsavedStretches) {
        replaceDraftWorkoutData(payload);
      }

      delete intensityCache.current[dateStr];
      Object.keys(intensityCache.current)
        .filter((key) => key.startsWith(dateStr))
        .forEach((key) => delete intensityCache.current[key]);

      setDataUpdateTrigger((p) => p + 1);
      const updatedDay = {
        date: selectedDate.date,
        intensity: getIntensityForDate(selectedDate.date, payload)
      };
      setSelectedDate(updatedDay);
      showSuccess(t('calendar.heatmap.dayDetails.exerciseDeleteSuccess', 'Enregistrement supprimé du calendrier'));
    } catch (error) {
      console.error('[CalendarHeatmap] Erreur suppression enregistrement exercice:', error);
      showError(t('calendar.heatmap.dayDetails.exerciseDeleteError', 'Impossible de supprimer cet enregistrement'));
    }
  };

  const handleUpdateExerciseRepsFromCalendar = async (exercise, repsValue) => {
    if (!selectedDate?.date || !exercise) return;
    const dateStr = getDateStr(selectedDate.date);
    const fallbackExerciseId = exercise.exerciseId ?? exercise.id;
    const storageKeyRaw = exercise._storageKey || `${dateStr}_${fallbackExerciseId}`;
    const storageKey = String(storageKeyRaw || '').trim();
    if (!storageKey || !storageKey.startsWith(`${dateStr}_`)) return;

    const parsed = parseInt(String(repsValue ?? '').replace(/\s/g, ''), 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      showError(
        t(
          'calendar.heatmap.dayDetails.exerciseRepsInvalid',
          'Indiquez un nombre de répétitions valide (minimum 1).'
        )
      );
      return;
    }
    const capped = Math.min(parsed, 99999);

    try {
      const latestData = getCurrentData();
      const nextChecked = { ...(latestData?.checkedExercises || {}) };
      const nextReps = { ...(latestData?.reps || {}) };

      if (!nextChecked[storageKey]) {
        showError(
          t(
            'calendar.heatmap.dayDetails.exerciseRepsUpdateMissing',
            'Cet enregistrement n’est plus disponible. Rechargez le calendrier.'
          )
        );
        return;
      }

      nextReps[storageKey] = capped;

      let payload = {
        ...latestData,
        checkedExercises: nextChecked,
        reps: nextReps
      };

      const exerciseForLog = {
        id: exercise.exerciseId ?? exercise.id,
        series: exercise.series,
        name: exercise.name
      };
      payload = syncExerciseSetLogTotalReps(payload, storageKey, exerciseForLog, capped);

      await updateData(payload, { strict: true, sessionDay: dateStr });

      if (hasUnsavedExercises || hasUnsavedStretches) {
        replaceDraftWorkoutData(payload);
      }

      delete intensityCache.current[dateStr];
      Object.keys(intensityCache.current)
        .filter((key) => key.startsWith(dateStr))
        .forEach((key) => delete intensityCache.current[key]);

      setDataUpdateTrigger((p) => p + 1);
      setEditingRepsStorageKey(null);
      setEditingRepsDraft('');
      const updatedDay = {
        date: selectedDate.date,
        intensity: getIntensityForDate(selectedDate.date, payload)
      };
      setSelectedDate(updatedDay);
      showSuccess(
        t('calendar.heatmap.dayDetails.exerciseRepsUpdated', 'Nombre de répétitions mis à jour')
      );
    } catch (error) {
      console.error('[CalendarHeatmap] Erreur mise à jour reps exercice:', error);
      showError(
        t('calendar.heatmap.dayDetails.exerciseRepsUpdateError', 'Impossible de mettre à jour les répétitions')
      );
    }
  };

  // Calcul des streaks (entraînement + repos justifié)
  const calculateStreaks = () => ({
    currentStreak: calculateCurrentTrainingStreak(allData),
    longestStreak: calculateLongestTrainingStreak(allData),
  });

  // Navigation
  const navigateDate = (direction) => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') {
      newDate.setMonth(currentDate.getMonth() + direction);
    } else if (viewMode === 'year') {
      newDate.setFullYear(currentDate.getFullYear() + direction);
    }
    setCurrentDate(newDate);
  };

  // Génération des jours du mois avec intensité dynamique
  const generateMonthDays = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    
    // Commencer par le lundi de la semaine contenant le 1er du mois
    const dayOfWeek = firstDay.getDay();
    const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startDate.setDate(firstDay.getDate() - mondayOffset);
    
    const days = [];
    const currentDay = new Date(startDate);
    
    // Générer 6 semaines (42 jours) pour couvrir tout le mois
    for (let i = 0; i < 42; i++) {
      const isCurrentMonthDay = currentDay.getMonth() === month;
      
      // ✅ CORRECTION PB 1: Ne calculer l'intensité QUE pour les jours du mois courant
      // Évite de colorer les jours des mois précédents/suivants
      let intensity;
      if (isCurrentMonthDay) {
        intensity = getIntensityForDate(currentDay);
      } else {
        // Pour les jours hors mois, utiliser des valeurs neutres (pas d'intensité)
        intensity = {
          level: 0,
          reps: 0,
          trainingLoad: 0,
          strengthLoad: 0,
          duration: 0,
          exerciseCount: 0,
          completedCount: 0,
          intensityScore: 0,
          completionRate: 0,
          programCompletionRatio: 0,
          programCheckedCount: 0,
          programPlannedCount: 0,
          activeKcal: 0,
          kcalRefMedian: 0,
          steps: 0,
          stepsRefMedian: 0,
          intensityMinutesTotal: 0,
          visualContext: null,
          enduranceData: { reps: 0, duration: 0, distance: 0, jumps: 0, sessions: 0 },
          garminIcons: [],
          exercises: 0,
          session: null
        };
      }
      
      days.push({
        date: new Date(currentDay),
        isCurrentMonth: isCurrentMonthDay,
        isToday: currentDay.toDateString() === new Date().toDateString(),
        intensity
      });
      currentDay.setDate(currentDay.getDate() + 1);
    }
    
    return days;
  };
  
  // ✅ NOUVEAU : Fonction pour calculer les statistiques de justifications par mois
  const calculateMonthJustificationStats = (monthDays, dataForJustifications = null) => {
    const stats = {
      [JUSTIFICATION_REASONS.MALADIE]: 0,
      [JUSTIFICATION_REASONS.FLEMME]: 0,
      [JUSTIFICATION_REASONS.PAS_LE_TEMPS]: 0,
      [JUSTIFICATION_REASONS.REPOS]: 0,
      [JUSTIFICATION_REASONS.AUTRE]: 0
    };
    
    monthDays.forEach(day => {
      if (!day.isCurrentMonth) return;
      const dateStr = getDateStr(day.date);
      const justification =
        day.intensity?.justification ||
        (dataForJustifications ? getDayJustification(dataForJustifications, dateStr) : null);
      if (justification?.reason && stats[justification.reason] !== undefined) {
        stats[justification.reason]++;
      }
    });
    
    return stats;
  };

  const buildYearMonth = (year, month) => {
    const monthDate = new Date(year, month, 1);
    const days = generateMonthDays(monthDate);
    const monthSessions = days.filter((day) => day.isCurrentMonth && day.intensity.level > 0);
    const monthTotalReps = monthSessions.reduce((sum, day) => sum + day.intensity.reps, 0);
    const monthTotalDuration = monthSessions.reduce((sum, day) => sum + day.intensity.duration, 0);
    const avgIntensity = monthSessions.length > 0
      ? monthSessions.reduce((sum, day) => sum + day.intensity.level, 0) / monthSessions.length
      : 0;
    return {
      date: monthDate,
      days,
      sessionsCount: monthSessions.length,
      totalReps: monthTotalReps,
      totalDuration: monthTotalDuration,
      avgIntensity: Math.round(avgIntensity * 10) / 10,
      bestDay: monthSessions.reduce(
        (best, day) =>
          day.intensity.intensityScore > (best?.intensity.intensityScore || 0) ? day : best,
        null
      ),
      sportStats:
        variant === 'sport'
          ? computeCalendarMonthSportStats(days, allData, garminData, getDateStr)
          : null,
      monthHighlights:
        variant === 'sport'
          ? computeCalendarMonthHighlights(days, allData, garminData, getDateStr, {
              program: activeProgram,
              getEffectiveRestDayForDate,
              getExerciseNameById,
              restPlanSnapshot: allData?.calendarMonthPlanSnapshots?.[
                `${year}-${String(month + 1).padStart(2, '0')}`
              ]
            })
          : null
    };
  };

  const accumulateYearStats = (months) => {
    const yearStats = { ...EMPTY_YEAR_STATS };
    months.forEach((monthData) => {
      yearStats.totalSessions += monthData.sessionsCount;
      yearStats.totalReps += monthData.totalReps;
      yearStats.totalDuration += monthData.totalDuration;
      if (!yearStats.bestMonth || monthData.totalReps > yearStats.bestMonth.totalReps) {
        yearStats.bestMonth = monthData;
      }
      if (
        monthData.bestDay &&
        (!yearStats.bestDay ||
          monthData.bestDay.intensity.intensityScore > yearStats.bestDay.intensity.intensityScore)
      ) {
        yearStats.bestDay = monthData.bestDay;
      }
    });
    yearStats.avgIntensity = yearStats.totalSessions > 0
      ? Math.round((yearStats.totalReps / yearStats.totalSessions) * 10) / 10
      : 0;
    return yearStats;
  };

  /** Deep link / ouverture externe : hydrater l’intensité avant le panneau détail. */
  useEffect(() => {
    if (!selectedDate?.date || selectedDate.intensity != null) return;
    const intensity = getIntensityForDate(selectedDate.date);
    setSelectedDate((prev) => {
      if (!prev?.date || prev.intensity != null) return prev;
      if (getDateStr(prev.date) !== getDateStr(selectedDate.date)) return prev;
      return { ...prev, intensity };
    });
  }, [selectedDate?.date, selectedDate?.intensity, dataUpdateTrigger, garminData, allData]);

  const monthDaysSync = useMemo(() => {
    if (isSidebarEmbed) return [];
    if (!compact && viewMode === 'year') return [];
    if (!compact && viewMode === 'streaks') return [];
    return generateMonthDays(currentDate);
  }, [
    isSidebarEmbed,
    compact,
    viewMode,
    currentDate,
    allData,
    allData?.dayJustifications,
    allData?.restDaySwaps,
    allData?.calendarMonthPlanSnapshots,
    garminData,
    garminDataLoaded,
    garminKcalMedianRef,
    garminStepsMedianRef,
    activeProgram,
    workoutDayOverride,
    variant,
    questIntensityMap,
    booksIntensityMap,
    learningIntensityMap,
    dayKeysIndex,
    enduranceByDateIndex,
  ]);

  /** P0.9 sidebar : pack mois (intensité + stripes) hors rendu cellule ; annule si hidden. */
  const [sidebarMonthDays, setSidebarMonthDays] = useState([]);
  const sidebarPackRevisionRef = useRef(null);
  useEffect(() => {
    if (!isSidebarEmbed || !paintReady) return undefined;
    let cancelled = false;
    const packKey = `${analyticsRevision}|${currentDate.getFullYear()}-${currentDate.getMonth()}|${garminDataLoaded ? 1 : 0}`;
    if (sidebarPackRevisionRef.current === packKey && sidebarMonthDays.length === 42) {
      return undefined;
    }

    const waitVisible = () =>
      new Promise((resolve) => {
        if (typeof document === 'undefined' || document.visibilityState === 'visible') {
          resolve();
          return;
        }
        const onVis = () => {
          if (document.visibilityState === 'visible') {
            document.removeEventListener('visibilitychange', onVis);
            resolve();
          }
        };
        document.addEventListener('visibilitychange', onVis);
      });

    const build = async () => {
      await waitVisible();
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;

      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const firstDay = new Date(year, month, 1);
      const startDate = new Date(firstDay);
      const dayOfWeek = firstDay.getDay();
      const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      startDate.setDate(firstDay.getDate() - mondayOffset);
      const days = [];
      const currentDay = new Date(startDate);
      let computed = 0;
      const NEUTRAL = {
        level: 0,
        reps: 0,
        trainingLoad: 0,
        strengthLoad: 0,
        duration: 0,
        exerciseCount: 0,
        completedCount: 0,
        intensityScore: 0,
        completionRate: 0,
        programCompletionRatio: 0,
        programCheckedCount: 0,
        programPlannedCount: 0,
        activeKcal: 0,
        kcalRefMedian: 0,
        steps: 0,
        stepsRefMedian: 0,
        intensityMinutesTotal: 0,
        visualContext: null,
        enduranceData: { reps: 0, duration: 0, distance: 0, jumps: 0, sessions: 0 },
        garminIcons: [],
        exercises: 0,
        session: null
      };
      for (let i = 0; i < 42; i += 1) {
        if (cancelled) return;
        if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
          cancelled = true;
          return;
        }
        const isCurrentMonthDay = currentDay.getMonth() === month;
        let intensity;
        let stripes = [];
        if (isCurrentMonthDay) {
          intensity = getIntensityForDate(currentDay);
          const dateStr = getDateStr(currentDay);
          const hideStripes = isAutreDayJustificationFromIntensity(intensity);
          if (variant === 'sport' && !hideStripes) {
            stripes = dayStripesForDate(dateStr, intensity);
          }
          computed += 1;
          // Cède après chaque jour courant — un chunk de 3 jours pouvait encore coûter >1 s.
          await yieldToMain();
        } else {
          intensity = NEUTRAL;
        }
        days.push({
          date: new Date(currentDay),
          isCurrentMonth: isCurrentMonthDay,
          isToday: currentDay.toDateString() === new Date().toDateString(),
          intensity,
          stripes
        });
        currentDay.setDate(currentDay.getDate() + 1);
      }
      if (!cancelled) {
        sidebarPackRevisionRef.current = packKey;
        setSidebarMonthDays(days);
      }
    };

    const idleId =
      typeof requestIdleCallback === 'function'
        ? requestIdleCallback(() => {
            void build();
          }, { timeout: 2500 })
        : 0;
    if (!idleId) void build();

    return () => {
      cancelled = true;
      if (idleId && typeof cancelIdleCallback === 'function') cancelIdleCallback(idleId);
    };
  }, [
    isSidebarEmbed,
    paintReady,
    currentDate,
    analyticsRevision,
    garminData,
    garminDataLoaded,
    activeProgram,
    workoutDayOverride,
    dayKeysIndex,
    enduranceByDateIndex,
    variant
  ]);

  const monthDays = isSidebarEmbed ? sidebarMonthDays : monthDaysSync;

  const monthViewSportPack = useMemo(() => {
    if (variant !== 'sport' || isSidebarEmbed || !monthDays?.length) {
      return { sportStats: null, highlights: {} };
    }
    return {
      sportStats: computeCalendarMonthSportStats(monthDays, allData, garminData, getDateStr),
      highlights: computeCalendarMonthHighlights(monthDays, allData, garminData, getDateStr, {})
    };
  }, [
    variant,
    isSidebarEmbed,
    monthDays,
    allData,
    garminData,
    dataUpdateTrigger
  ]);

  const [yearPack, setYearPack] = useState(() => {
    if (isSidebarEmbed || viewMode !== 'year') return EMPTY_YEAR_PACK;
    // M3 : ne plus attendre Garmin pour peupler l’année — sinon grille vide post-reload.
    return (
      readYearPackSessionCache(
        yearPackCacheProbe({
          year: currentDate.getFullYear(),
          data,
          garminData,
          garminDataLoaded,
          variant,
          activeProgramId: activeProgram?.id ?? null,
          workoutDayOverride
        })
      ) || EMPTY_YEAR_PACK
    );
  });
  const yearMonths = yearPack.months;
  const yearStats = yearPack.yearStats;
  const yearViewYear = currentDate.getFullYear();

  useEffect(() => {
    if (isSidebarEmbed || !paintReady) {
      return undefined;
    }
    /** Sport : charger l’année en arrière-plan dès la vue mois ; sinon seulement en vue année. */
    const prefetchSportYear = variant === 'sport' && !compact;
    if (viewMode !== 'year' && !prefetchSportYear) {
      return undefined;
    }

    const probe = yearPackCacheProbe({
      year: yearViewYear,
      data,
      garminData,
      garminDataLoaded,
      variant,
      activeProgramId: activeProgram?.id ?? null,
      workoutDayOverride
    });
    const cached = readYearPackSessionCache(probe);
    if (cached) {
      setYearPack(cached);
      if (variant === 'sport' && cached.months?.length >= 12) markCalendarViewPrepared();
      return undefined;
    }

    let cancelled = false;
    const year = yearViewYear;
    const buildPack = () => {
      if (cancelled) return;
      const months = [];
      for (let month = 0; month < 12; month += 1) {
        months.push(buildYearMonth(year, month));
      }
      if (cancelled) return;
      const pack = { months, yearStats: accumulateYearStats(months) };
      writeYearPackSessionCache(probe, pack);
      setYearPack(pack);
      if (variant === 'sport') markCalendarViewPrepared();
    };

    if (viewMode === 'year') {
      const rafId = window.requestAnimationFrame(buildPack);
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(rafId);
      };
    }

    /** Mois d’abord : année en idle / timeout pour ne pas bloquer la grille courante. */
    let idleId = null;
    let timeoutId = null;
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(buildPack, { timeout: 2800 });
    } else {
      timeoutId = window.setTimeout(buildPack, 450);
    }
    return () => {
      cancelled = true;
      if (idleId != null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId != null) window.clearTimeout(timeoutId);
    };
  }, [
    isSidebarEmbed,
    compact,
    viewMode,
    yearViewYear,
    paintReady,
    data,
    allData?.reps,
    allData?.checkedExercises,
    allData?.checkedStretches,
    allData?.enduranceData,
    allData?.dayJustifications,
    allData?.restDaySwaps,
    allData?.sessionFeedbacks,
    garminData,
    garminDataLoaded,
    garminKcalMedianRef,
    garminStepsMedianRef,
    activeProgram,
    workoutDayOverride,
    variant,
    questIntensityMap,
    booksIntensityMap,
    learningIntensityMap
  ]);

  const sportRecordHolders = useMemo(() => {
    if (variant !== 'sport' || !yearMonths?.length) return {};
    return computeYearSportRecordHolders(yearMonths);
  }, [variant, yearMonths]);

  /** Figé : capture le plan repos du mois à la première consultation (ne change plus ensuite). */
  useEffect(() => {
    if (variant !== 'sport' || !activeProgram || yearMonths.length !== 12 || typeof updateData !== 'function') {
      return;
    }
    const current = getCurrentData();
    const pending = {};
    yearMonths.forEach((month) => {
      const y = month.date.getFullYear();
      const m = month.date.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      if (current?.calendarMonthPlanSnapshots?.[key]?.plannedRestDates) return;
      const snap = month.monthHighlights?.restPlanSnapshot;
      if (snap?.plannedRestDates) pending[key] = snap;
    });
    const keys = Object.keys(pending);
    if (!keys.length) return;
    updateData((prev) => ({
      ...(prev || {}),
      calendarMonthPlanSnapshots: {
        ...(prev?.calendarMonthPlanSnapshots || {}),
        ...pending
      }
    }));
  }, [variant, activeProgram, yearMonths, allData?.calendarMonthPlanSnapshots, updateData, getCurrentData]);

  /**
   * P3.3 — à l’ouverture / changement de programme : sceller les jours passés sans activité
   * et poser des prévisions provisoires (navigateur fermé ≠ cron).
   */
  const p33ReconcileSigRef = useRef('');
  useEffect(() => {
    if (variant !== 'sport' || typeof updateData !== 'function' || typeof getCurrentData !== 'function') {
      return;
    }
    const todayYmd = getDateStr(new Date());
    const progId = activeProgram?.id ?? 'none';
    const sig = `${todayYmd}|${progId}`;
    if (p33ReconcileSigRef.current === sig) return;
    p33ReconcileSigRef.current = sig;

    const current = getCurrentData() || {};
    // Ne jamais déduire « proven » de la seule proximité calendaire (absence de journal ≠ preuve).
    // reconcile : hier → historical unverified ; plus ancien → indeterminate ; futurs → provisional.
    const resolveIntent = (dateStr) => {
      const [yy, mm, dd] = dateStr.split('-').map(Number);
      const date = new Date(yy, mm - 1, dd);
      const dayName = getDayName(date);
      const effectiveRestDay =
        typeof getEffectiveRestDayForDate === 'function' && activeProgram
          ? getEffectiveRestDayForDate(date, activeProgram, current)
          : null;
      const exercises = getLivePlannedExercisesForCalendarDate({
        date,
        dayName,
        dateStr,
        getTodayWorkout,
        activeProgram
      });

      return buildCaptureIntentFromProgram({
        dateStr,
        activeProgram,
        workoutData: current,
        exercises,
        effectiveRestDay,
        programApplicabilityProven: false
      });
    };

    const result = reconcilePlanCaptureOnAppOpen(current, {
      todayYmd,
      resolveIntent,
      backfillLookbackDays: 14,
      provisionalHorizonDays: 2
    });
    // P3.4 — rupture live ↔ journal après redémarrage / mutation incertaine
    const journalReco = reconcileLiveProgramAgainstJournal(result.workoutData, activeProgram, {
      todayYmd
    });
    const nextData = journalReco.workoutData;
    const changed =
      result.promoted.length > 0 ||
      result.sealed.length > 0 ||
      result.forecasted.length > 0 ||
      journalReco.changed;
    if (!changed) return;
    if (nextData === current) return;
    updateData(() => nextData);
  }, [
    variant,
    activeProgram?.id,
    updateData,
    getCurrentData,
    getTodayWorkout,
    getEffectiveRestDayForDate
  ]);

  /**
   * Couleur case : dégradé direct depuis l’indice composite (sans recalage « teinte » sur la période).
   */
  const getDayColorStyle = (intensity, isToday = false) => {
    if (
      intensity?.isPlannedRestDay &&
      !intensity?.justification &&
      !calendarDayHasWorkoutActivity(intensity)
    ) {
      const todayRing = isToday ? ' ring-2 ring-amber-300/95' : '';
      if (variant === 'sport') {
        return {
          className: `calendar-scorebook-cell-planned-rest${todayRing}`,
          style: undefined,
          dayNumberClass: 'text-[color:var(--csb-b-s)]'
        };
      }
      return {
        className: `bg-black border-2 border-violet-500/85${todayRing}`,
        style: undefined,
        dayNumberClass: 'text-violet-200'
      };
    }
    if (intensity?.justification) {
      const reason = intensity.justification.reason;
      if (reason === JUSTIFICATION_REASONS.REPOS || reason === JUSTIFICATION_REASONS.AUTRE) {
        const todayRing = isToday ? ' ring-2 ring-amber-300/95' : '';
        if (variant === 'sport') {
          return {
            className: `calendar-scorebook-cell-jst${todayRing}`,
            style: scorebookJustificationCellStyle(reason),
            dayNumberClass: 'text-[color:var(--csb-j)]',
            isRestDay: reason === JUSTIFICATION_REASONS.REPOS,
            isAutreDay: reason === JUSTIFICATION_REASONS.AUTRE
          };
        }
        const dayNum =
          JUSTIFICATION_DAY_NUMBER_CLASS[reason] ||
          JUSTIFICATION_DAY_NUMBER_CLASS[JUSTIFICATION_REASONS.AUTRE];
        return {
          className: `${JUSTIFICATION_COLORS[reason]}${todayRing}`,
          style: justificationCellBackgroundStyle(reason),
          dayNumberClass: dayNum,
          isRestDay: reason === JUSTIFICATION_REASONS.REPOS,
          isAutreDay: reason === JUSTIFICATION_REASONS.AUTRE
        };
      }
      if (
        variant === 'sport' &&
        (reason === JUSTIFICATION_REASONS.MALADIE ||
          reason === JUSTIFICATION_REASONS.FLEMME ||
          reason === JUSTIFICATION_REASONS.PAS_LE_TEMPS)
      ) {
        const todayRing = isToday ? ' ring-2 ring-amber-300/95' : '';
        return {
          className: `calendar-scorebook-cell-jst${todayRing}`,
          style: scorebookJustificationCellStyle(reason),
          dayNumberClass: 'text-[color:var(--csb-j)]',
          hasJustification: true,
          justificationReason: reason
        };
      }
      const { justification: _j, ...intensitySansJustif } = intensity;
      const base = getDayColorStyle({ ...intensitySansJustif }, isToday);
      const ringByReason = {
        [JUSTIFICATION_REASONS.MALADIE]: 'ring-2 ring-red-500/70',
        [JUSTIFICATION_REASONS.FLEMME]: 'ring-2 ring-orange-500/70',
        [JUSTIFICATION_REASONS.PAS_LE_TEMPS]: 'ring-2 ring-amber-400/70',
        [JUSTIFICATION_REASONS.AUTRE]: 'ring-2 ring-slate-400/70'
      };
      const justRing = ringByReason[reason] || ringByReason[JUSTIFICATION_REASONS.AUTRE];
      return {
        ...base,
        className: `${base.className} ${justRing}`.trim(),
        hasJustification: true,
        justificationReason: reason
      };
    }
    const level = Math.max(0, Math.min(4, intensity?.level || 0));
    const kcal = intensity?.activeKcal || 0;
    const kref = intensity?.kcalRefMedian || 0;
    const steps = intensity?.steps ?? 0;
    const intMin = intensity?.intensityMinutesTotal ?? 0;
    const vc = intensity?.visualContext;
    const tl = intensity?.trainingLoad ?? 0;

    const hasQuietGarmin =
      kcal >= 22 ||
      steps >= 380 ||
      intMin >= 1 ||
      tl >= 1.2 ||
      (vc && typeof vc.composite01 === 'number' && vc.composite01 >= 0.004);

    let u = typeof vc?.composite01 === 'number' ? Math.min(1, Math.max(0, vc.composite01)) : 0;
    if (hasQuietGarmin && level === 0) {
      u = Math.max(u, 0.12 + Math.min(0.08, steps / 18000) + Math.min(0.06, kcal / 800));
    }
    const levelFloor = (level / 4) * 0.28;
    u = Math.max(u, levelFloor);
    if (kcal > 85 && kref > 55) {
      const kn = Math.min(1.45, kcal / kref);
      const tk = Math.min(1, (level / 4) * 0.52 + (kn / 1.45) * 0.48);
      u = Math.max(u, tk * 0.55);
    }

    u += intensity?.feedbackBoost01 ?? 0;
    const programCompletionBlend = Math.min(1, Math.max(0, intensity?.programCompletionRatio ?? 0));
    if (variant === 'sport' && programCompletionBlend > 0) {
      u = Math.min(1, u + programCompletionBlend * 0.42);
    }
    u = Math.min(1, Math.max(0, u));

    /** Données présentes (Garmin / pas / kcal…) mais aucune séance → bleu clair dédié. */
    const isDataOnlyNoSession =
      variant === 'sport' &&
      level === 0 &&
      !intensity?.justification &&
      hasQuietGarmin &&
      !calendarDayHasWorkoutActivity(intensity);

    if (isDataOnlyNoSession) {
      const todayRing = isToday ? ' ring-2 ring-amber-300/95' : '';
      const bg = CALENDAR_SPORT_DATA_ONLY_COLOR;
      return {
        className: `calendar-scorebook-cell-data${todayRing}`,
        style: {
          backgroundColor: bg,
          backgroundImage: `linear-gradient(155deg, color-mix(in oklab, ${bg}, white 14%), color-mix(in oklab, ${bg}, black 10%))`,
          boxShadow: 'inset 0 1px 0 oklch(1 0 0 / .28)'
        },
        dayNumberClass: compositeDayNumberClass()
      };
    }

    const isRestLike =
      level === 0 &&
      !intensity?.justification &&
      !hasQuietGarmin &&
      u < 0.01 &&
      kcal < 48 &&
      steps < 3600 &&
      intMin < 3 &&
      tl < 1.5;

    if (isRestLike) {
      const todayRing = isToday ? ' ring-2 ring-amber-300/95' : '';
      if (variant === 'quests') {
        return {
          className: `bg-zinc-950 border-2 border-amber-500/55${todayRing}`,
          style: undefined,
          dayNumberClass: 'text-amber-100',
        };
      }
      if (variant === 'apprentissage') {
        return {
          className: `bg-black border-2 border-emerald-600/50${todayRing}`,
          style: undefined,
          dayNumberClass: 'text-emerald-200',
        };
      }
      if (variant === 'books') {
        return {
          className: `bg-zinc-950 border-2 border-[#3A86FF]${todayRing}`,
          style: undefined,
          dayNumberClass: 'text-sky-200',
        };
      }
      return {
        className:
          variant === 'sport'
            ? `calendar-scorebook-cell-empty${todayRing}`
            : `bg-black border-2 border-blue-500/55${todayRing}`,
        style: undefined,
        dayNumberClass: variant === 'sport' ? 'text-[color:var(--csb-lbl)]' : 'text-sky-200/90',
      };
    }

    const ring = isToday ? 'ring-2 ring-amber-300/95' : '';
    const borderTone =
      variant === 'quests'
        ? 'border-2 border-amber-500/45'
        : variant === 'books'
          ? 'border-2 border-[#3A86FF]/55'
          : variant === 'apprentissage'
            ? 'border-2 border-emerald-500/50'
            : variant === 'sport'
              ? 'border border-transparent'
              : 'border-2 border-blue-500/50';

    if (variant === 'sport' && level === 0 && u < 0.08 && !intensity?.justification) {
      return {
        className: `calendar-scorebook-cell-empty ${ring}`.trim(),
        style: undefined,
        dayNumberClass: 'text-[color:var(--csb-lbl)]',
      };
    }

    const bg =
      variant === 'sport'
        ? calendarSportScorebookBackground(u)
        : calendarHeatmapCompositeBackground(u);
    /** Case teintée : chiffres toujours noirs (lisibilité rouge / vert / orange). */
    const useDarkNum =
      variant === 'sport' && !isRestLike && (level >= 1 || u >= 0.055);

    return {
      className: `${borderTone} ${ring}`.trim(),
      style: {
        backgroundColor: bg,
        ...(variant === 'sport'
          ? {
              backgroundImage: `linear-gradient(155deg, color-mix(in oklab, ${bg}, white 16%), color-mix(in oklab, ${bg}, black 12%))`,
              boxShadow: 'inset 0 1px 0 oklch(1 0 0 / .28)',
            }
          : {}),
      },
      dayNumberClass: useDarkNum
        ? compositeDayNumberClass()
        : variant === 'sport'
          ? 'font-bold text-[color:var(--csb-lbl)] tabular-nums leading-none'
          : 'text-sky-200/90',
    };
  };

  const getIntensityLabel = (level) => {
    const labels = {
      4: t('calendar.heatmap.intensityLabels.extreme', 'Extrême'),
      3: t('calendar.heatmap.intensityLabels.intense', 'Intense'),
      2: t('calendar.heatmap.intensityLabels.moderate', 'Modéré'),
      1: t('calendar.heatmap.intensityLabels.light', 'Léger'),
      0: t('calendar.heatmap.intensityLabels.rest', 'Repos')
    };
    return labels[level];
  };

  const dayStripesForDate = (dateStr, intensity = null) => {
    if (!dateStr || variant !== 'sport') return [];
    const manualSteps =
      normalizeManualDailyWalkByDate(allData?.enduranceData?.manualDailyWalkByDate)[dateStr]?.steps ?? 0;
    return buildCalendarDayAllStripes({
      garminData,
      workoutData: allData,
      dateStr,
      manualSteps,
      intensity,
      programs: Array.isArray(programs) ? programs : [],
      nutritionMeals: nutritionMealsByDate[dateStr] || null
    });
  };

  const getDayTooltip = (day, intensity) => {
    if (variant === 'quests' && intensity?.questData) {
      const qd = intensity.questData;
      const dateStr = day.date.toLocaleDateString('fr-FR');
      return `${dateStr} — ${qd.completedUnique ?? 0}/${qd.scheduledTotal ?? 0} quêtes · ${qd.xpTotal ?? 0} XP · ${qd.minutesOccupied ?? 0} min`;
    }
    if ((variant === 'books' || variant === 'apprentissage') && intensity?.bookData) {
      const bd = intensity.bookData;
      const dateStr = day.date.toLocaleDateString('fr-FR');
      return `${dateStr} — ${bd.sessions ?? 0} session(s) · ${bd.pages ?? 0} p. · ${bd.minutes ?? 0} min`;
    }
    const dateStr = day.date.toLocaleDateString('fr-FR');
    const vc = intensity?.visualContext;
    const scoreHint =
      vc != null && vc.visualScore100 != null
        ? ` — ${t('calendar.heatmap.tooltip.visualScore', { score: vc.visualScore100 })}`
        : '';
    const stepsHint =
      intensity?.steps > 0 ? ` — ${t('calendar.heatmap.tooltip.steps', { n: intensity.steps })}` : '';
    const stripeHint =
      variant === 'sport'
        ? (() => {
            const stripeLine = formatCalendarGarminStripesTooltip(
              dayStripesForDate(getDateStr(day.date), intensity),
              t
            );
            return stripeLine ? ` — ${stripeLine}` : '';
          })()
        : '';

    const baseTooltip = `${dateStr} - ${getIntensityLabel(intensity?.level || 0)}${intensity?.duration > 0 ? ` (${intensity.duration}min)` : ''}${intensity?.reps > 0 ? ` - ${intensity.reps} reps` : ''}${stepsHint}${scoreHint}${stripeHint}`;

    if (intensity?.justification) {
      const reasonLabel = t(`justification.${intensity.justification.reason}`) || t('justification.autre');
      const note = intensity.justification.note ? ` : ${intensity.justification.note}` : '';
      return `${baseTooltip}\n${t('justification.button.dayJustified')} : ${reasonLabel}${note}`;
    }

    return baseTooltip;
  };

  const streaks = useMemo(() => {
    if (isSidebarEmbed) {
      return { currentStreak: 0, longestStreak: 0 };
    }
    return calculateStreaks();
  }, [isSidebarEmbed, allData]);

  // Constantes pour l'affichage
  const monthNames = useMemo(() => [
    t('calendar.heatmap.monthNames.january'),
    t('calendar.heatmap.monthNames.february'),
    t('calendar.heatmap.monthNames.march'),
    t('calendar.heatmap.monthNames.april'),
    t('calendar.heatmap.monthNames.may'),
    t('calendar.heatmap.monthNames.june'),
    t('calendar.heatmap.monthNames.july'),
    t('calendar.heatmap.monthNames.august'),
    t('calendar.heatmap.monthNames.september'),
    t('calendar.heatmap.monthNames.october'),
    t('calendar.heatmap.monthNames.november'),
    t('calendar.heatmap.monthNames.december')
  ], [t]);
  
  const weekDays = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  // Grille toujours interactive. Bandeau soft = enrichissement Garmin encore pending
  // (ou erreur). garminDataLoaded settled ≠ autorisation de grille.
  const resolvedGarminStatus =
    garminStatus || (garminDataLoaded ? 'ready' : 'pending');
  const sportGarminPending =
    variant === 'sport' && resolvedGarminStatus === 'pending';
  const sportGarminError = variant === 'sport' && resolvedGarminStatus === 'error';
  const showGarminSoftBanner = sportGarminPending || sportGarminError;

  const isSportScorebook = variant === 'sport' && !isSidebarEmbed;
  const sportMonthSplit =
    isSportScorebook && (viewMode === 'month' || compact);

  return (
    <div
      className={
        isSidebarEmbed
          ? 'space-y-2 min-w-0'
          : isSportScorebook
            ? viewMode === 'year'
              ? 'space-y-8 min-w-0'
              : 'space-y-5 min-w-0'
            : 'space-y-6'
      }
    >
      {/* En-tête avec navigation */}
      <div className={heatmapModuleShell(variant, isSidebarEmbed, 'header')}>
        {!compact && (
          <div className="flex items-center justify-between mb-4">
            <div className={isSportScorebook ? 'calendar-scorebook-seg' : 'flex gap-2'}>
              {(isQuestsOrBooks ? ['month', 'year'] : ['month', 'year', 'streaks']).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  data-testid={`calendar-view-${mode}`}
                  aria-pressed={viewMode === mode}
                  onClick={() => changeViewMode(mode)}
                  className={
                    isSportScorebook
                      ? `calendar-scorebook-seg-btn${viewMode === mode ? ' is-active' : ''}`
                      : `px-4 py-2 rounded-lg transition-all border ${
                    viewMode === mode
                      ? variant === 'quests'
                        ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-semibold'
                        : variant === 'books'
                          ? 'bg-[#3A86FF]/18 border-[#3A86FF] text-sky-100 font-semibold'
                            : variant === 'apprentissage'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-50 font-semibold'
                            : 'border-2 border-blue-400 bg-blue-950/45 font-semibold text-sky-50'
                      : variant === 'quests'
                        ? 'bg-black/50 border-amber-800/45 text-amber-300/90 hover:border-amber-500/55'
                        : variant === 'books'
                          ? 'bg-black/50 border-[#3A86FF]/45 text-sky-200/90 hover:border-[#3A86FF]'
                          : variant === 'apprentissage'
                            ? 'bg-black border-emerald-600/50 text-emerald-200/90 hover:border-emerald-400/80 hover:bg-emerald-950/30'
                            : 'border border-blue-500/50 bg-black text-sky-300 hover:border-sky-400/80 hover:text-sky-50'
                  }`
                  }
                >
                  {mode === 'month'
                    ? t('calendar.heatmap.viewModes.month')
                    : mode === 'year'
                      ? t('calendar.heatmap.viewModes.year')
                      : t('calendar.heatmap.viewModes.streaks')}
                </button>
              ))}
            </div>
          </div>
        )}
        
        <div className="flex items-center justify-between gap-1 min-w-0">
          <button
            type="button"
            onClick={() => navigateDate(-1)}
            className={
              isSportScorebook
                ? 'calendar-scorebook-nav-btn shrink-0'
                : variant === 'apprentissage'
                ? isSidebarEmbed
                  ? 'shrink-0 rounded-md border border-emerald-500/50 bg-black p-1 transition-all hover:border-emerald-400'
                  : 'rounded-lg border-2 border-emerald-500/55 bg-black p-2 transition-all hover:border-emerald-400'
                : variant === 'books'
                  ? isSidebarEmbed
                    ? 'shrink-0 rounded-md border border-[#3A86FF]/55 bg-black p-1 transition-all hover:border-sky-400'
                    : 'rounded-lg border-2 border-[#3A86FF]/60 bg-black p-2 transition-all hover:border-sky-400'
                  : variant === 'quests'
                    ? isSidebarEmbed
                      ? 'shrink-0 rounded-md border border-amber-500/50 bg-black p-1 transition-all hover:border-amber-400'
                      : 'rounded-lg border-2 border-amber-500/55 bg-black p-2 transition-all hover:border-amber-400'
                    : isSidebarEmbed
                      ? 'shrink-0 rounded-md border border-blue-500/50 bg-black p-1 transition-all hover:border-sky-400/70'
                      : 'rounded-lg border-2 border-blue-500/55 bg-black p-2 transition-all hover:border-sky-400/80'
            }
          >
            <ChevronLeft
              size={isSidebarEmbed ? 16 : 20}
              className={
                isSportScorebook
                  ? 'text-[color:var(--csb-accent)]'
                  : variant === 'apprentissage'
                  ? 'text-emerald-200'
                  : variant === 'books'
                    ? 'text-sky-200'
                    : variant === 'quests'
                      ? 'text-amber-200'
                      : 'text-sky-300'
              }
            />
          </button>

          <h3
            className={
              isSportScorebook
                ? 'calendar-scorebook-year-title min-w-0 flex-1 px-2'
                : isSidebarEmbed
                ? `text-xs sm:text-sm font-semibold text-center truncate px-1 min-w-0 flex-1 ${
                    variant === 'quests'
                      ? 'text-amber-50'
                      : variant === 'books'
                        ? 'text-sky-100'
                        : variant === 'apprentissage'
                          ? 'text-emerald-100'
                          : 'text-sky-50'
                  }`
                : `text-xl font-bold ${
                    variant === 'quests'
                      ? 'text-amber-50'
                      : variant === 'books'
                        ? 'text-sky-100'
                        : variant === 'apprentissage'
                          ? 'text-emerald-100'
                          : 'text-sky-50'
                  }`
            }
          >
            {viewMode === 'month' || compact
              ? `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`
              : viewMode === 'year'
              ? currentDate.getFullYear()
              : t('calendar.heatmap.streaksAnalysis')
            }
          </h3>

          <button
            type="button"
            onClick={() => navigateDate(1)}
            className={
              isSportScorebook
                ? 'calendar-scorebook-nav-btn shrink-0'
                : variant === 'apprentissage'
                ? isSidebarEmbed
                  ? 'shrink-0 rounded-md border border-emerald-500/50 bg-black p-1 transition-all hover:border-emerald-400'
                  : 'rounded-lg border-2 border-emerald-500/55 bg-black p-2 transition-all hover:border-emerald-400'
                : variant === 'books'
                  ? isSidebarEmbed
                    ? 'shrink-0 rounded-md border border-[#3A86FF]/55 bg-black p-1 transition-all hover:border-sky-400'
                    : 'rounded-lg border-2 border-[#3A86FF]/60 bg-black p-2 transition-all hover:border-sky-400'
                  : variant === 'quests'
                    ? isSidebarEmbed
                      ? 'shrink-0 rounded-md border border-amber-500/50 bg-black p-1 transition-all hover:border-amber-400'
                      : 'rounded-lg border-2 border-amber-500/55 bg-black p-2 transition-all hover:border-amber-400'
                    : isSidebarEmbed
                      ? 'shrink-0 rounded-md border border-blue-500/50 bg-black p-1 transition-all hover:border-sky-400/70'
                      : 'rounded-lg border-2 border-blue-500/55 bg-black p-2 transition-all hover:border-sky-400/80'
            }
          >
            <ChevronRight
              size={isSidebarEmbed ? 16 : 20}
              className={
                isSportScorebook
                  ? 'text-[color:var(--csb-accent)]'
                  : variant === 'apprentissage'
                  ? 'text-emerald-200'
                  : variant === 'books'
                    ? 'text-sky-200'
                    : variant === 'quests'
                      ? 'text-amber-200'
                      : 'text-sky-300'
              }
            />
          </button>
        </div>
      </div>

      {/* Légende — carnet de scores (maquette : masquée en vue année) ou légende compacte */}
      {isSportScorebook ? (
        viewMode === 'year' ? null : (
        <div className="calendar-scorebook-panel calendar-scorebook-legend-panel" aria-label="Légendes">
          <div className="calendar-scorebook-legend-grid">
            <div>
              <h3 className="calendar-scorebook-accent mb-3 text-[13px] font-semibold">
                {t('calendar.heatmap.intensity')}
              </h3>
              <div className="flex items-start gap-3">
                <div className="calendar-scorebook-label flex flex-col items-center gap-1.5 text-[12px]">
                  <i
                    className="inline-block rounded-lg border border-[color:var(--csb-line)] bg-[color:var(--csb-surface)]"
                    style={{ width: 26, height: 26 }}
                  />
                  Sans données
                </div>
                <div className="calendar-scorebook-label flex flex-col items-center gap-1.5 text-[12px]">
                  <i
                    className="calendar-scorebook-why-data inline-block rounded-lg border"
                    style={{ width: 26, height: 26 }}
                  />
                  Données sans séance
                </div>
                <div className="calendar-scorebook-label flex flex-col items-center gap-1.5 text-[12px]">
                  <i className="calendar-scorebook-legend-rest inline-block" />
                  Repos
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <i
                        key={n}
                        className={`calendar-scorebook-ramp-cell lv${n}`}
                        style={{
                          background: calendarSportScorebookBackground(n / 7),
                          color: 'oklch(0.18 0.04 145)'
                        }}
                      >
                        {n}
                      </i>
                    ))}
                  </div>
                  <div className="calendar-scorebook-label mt-1.5 flex justify-between text-[12px]">
                    <span>Léger</span>
                    <span>Modéré</span>
                    <span>Intense</span>
                    <span>Extrême</span>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <h3 className="calendar-scorebook-accent mb-3 text-[13px] font-semibold">
                {t('calendar.heatmap.stripes.legendTitle')}
              </h3>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                {[
                  ['physical', CALENDAR_PHYSICAL_ACTIVITY_COLOR, 'calendar.heatmap.stripes.physical'],
                  ['gtg', CALENDAR_GTG_STRIPE_COLOR, 'calendar.heatmap.stripes.gtg'],
                  ['stretch', 'var(--csb-b-e)', 'calendar.heatmap.stripes.stretch'],
                  ['walk', 'var(--csb-b-m)', 'calendar.heatmap.stripes.walk'],
                  ['sleep', 'var(--csb-b-s)', 'calendar.heatmap.stripes.sleep'],
                  ['steps', 'var(--csb-b-p)', 'calendar.heatmap.stripes.steps']
                ].map(([kind, color, labelKey]) => (
                  <span key={kind} className="calendar-scorebook-label inline-flex items-center gap-2.5 text-[12.5px]">
                    <i
                      className="inline-block shrink-0 rounded-[3px]"
                      style={{
                        width: 26,
                        height: 4,
                        background: color,
                        boxShadow: `0 0 10px ${color}`
                      }}
                    />
                    {t(labelKey)}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h3 className="calendar-scorebook-accent mb-3 text-[13px] font-semibold">
                {t('calendar.legend.title')}
              </h3>
              <div className="flex flex-wrap gap-2">
                {[
                  [JUSTIFICATION_REASONS.MALADIE, 'oklch(0.7 0.2 22)'],
                  [JUSTIFICATION_REASONS.FLEMME, 'oklch(0.77 0.17 55)'],
                  [JUSTIFICATION_REASONS.PAS_LE_TEMPS, 'oklch(0.88 0.16 95)'],
                  [JUSTIFICATION_REASONS.REPOS, 'oklch(0.73 0.15 245)'],
                  [JUSTIFICATION_REASONS.AUTRE, 'oklch(0.72 0.17 300)']
                ].map(([reason, hue]) => (
                  <span key={reason} className="calendar-scorebook-just-chip" style={{ '--csb-j': hue }}>
                    {JUSTIFICATION_ICONS[reason]} {t(`justification.${reason}`)}
                  </span>
                ))}
              </div>
              <p className="calendar-scorebook-label mt-3 text-xs">
                {t(
                  'calendar.legend.clickHint',
                  'Cliquez sur un jour sans activité dans le calendrier pour le justifier.'
                )}
              </p>
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              role="switch"
              aria-checked={showStats}
              className="calendar-scorebook-switch"
              onClick={() => setShowStats(!showStats)}
            >
              <span className="calendar-scorebook-switch-tr" />
              {showStats
                ? t('calendar.heatmap.hideStats')
                : t('calendar.heatmap.showStats')}
            </button>
          </div>
        </div>
        )
      ) : (
      <div className={heatmapModuleShell(variant, isSidebarEmbed, 'legend')}>
        <div
          className={
            isSidebarEmbed
              ? 'flex flex-col gap-1.5 min-w-0'
              : 'flex items-center justify-between'
          }
        >
          <div
            className={
              isSidebarEmbed
                ? 'flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0'
                : 'flex items-center gap-4'
            }
          >
            <span
              className={
                isSidebarEmbed
                  ? variant === 'apprentissage'
                    ? 'text-[10px] text-emerald-300/80 shrink-0'
                    : 'text-[10px] text-slate-400 shrink-0'
                  : variant === 'apprentissage'
                    ? 'text-emerald-200/85 text-sm'
                    : 'text-slate-300 text-sm'
              }
            >
              {t('calendar.heatmap.intensity')}
            </span>
            <div className={isSidebarEmbed ? 'flex flex-wrap gap-x-1.5 gap-y-0.5 min-w-0' : 'flex flex-wrap gap-2'}>
              {[
                { level: 0, u: 0 },
                { level: 1, u: 0.16 },
                { level: 2, u: 0.42 },
                { level: 3, u: 0.72 },
                { level: 4, u: 1 }
              ].map(({ level, u }) => (
                <div
                  key={level}
                  className={isSidebarEmbed ? 'flex items-center gap-0.5 shrink-0' : 'flex items-center gap-1'}
                >
                  <div
                    className={`rounded border shrink-0 ${
                      variant === 'apprentissage'
                        ? 'border-emerald-500/50'
                        : variant === 'quests' || variant === 'books'
                          ? 'border-slate-600/70'
                          : 'border-blue-500/55'
                    } ${isSidebarEmbed ? 'w-2.5 h-2.5' : 'w-4 h-4'}`}
                    style={{
                      backgroundColor: calendarHeatmapCompositeBackground(u),
                    }}
                  />
                  <span
                    className={
                      isSidebarEmbed
                        ? variant === 'apprentissage'
                          ? 'text-[9px] text-emerald-300/75 leading-none'
                          : variant === 'quests' || variant === 'books'
                            ? 'text-[9px] text-slate-400 leading-none'
                            : 'text-[9px] leading-none text-[#7ab9a8]'
                        : variant === 'apprentissage'
                          ? 'text-xs text-emerald-200/75'
                          : variant === 'quests' || variant === 'books'
                            ? 'text-xs text-slate-400'
                            : 'text-xs text-[#7ab9a8]'
                    }
                  >
                    {getIntensityLabel(level)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          {!isSidebarEmbed && (
            <button
              type="button"
              onClick={() => setShowStats(!showStats)}
              className={
                variant === 'quests'
                  ? 'text-sm text-amber-300 hover:text-amber-200'
                  : variant === 'books'
                    ? 'text-sm text-sky-300 hover:text-sky-200'
                    : variant === 'apprentissage'
                      ? 'text-sm text-emerald-300 hover:text-emerald-200'
                      : 'text-sm text-sky-400 hover:text-sky-200'
              }
            >
              {showStats ? t('calendar.heatmap.hideStats') : t('calendar.heatmap.showStats')}
            </button>
          )}
        </div>
      </div>
      )}

      <div className={sportMonthSplit ? 'calendar-scorebook-mgrid' : 'contents'}>
      {/* Vue mensuelle détaillée */}
      {(viewMode === 'month' || compact) && (
        <div
          className={`${heatmapModuleShell(variant, isSidebarEmbed, 'month')}${isSportScorebook ? ' calendar-scorebook-mcal' : ''}`}
          data-testid="calendar-month-grid"
          data-garmin-pending={sportGarminPending ? 'true' : 'false'}
          data-garmin-status={variant === 'sport' ? resolvedGarminStatus : undefined}
        >
          {showGarminSoftBanner ? (
            <p
              className={`mb-2 text-center text-sky-400/90 ${isSidebarEmbed ? 'text-[10px]' : 'text-xs'}`}
              data-testid="calendar-garmin-pending"
              data-garmin-status={resolvedGarminStatus}
            >
              {sportGarminError
                ? t(
                    'calendar.heatmap.garminUnavailable',
                    'Données Garmin indisponibles — la grille reste utilisable.'
                  )
                : t(
                    'calendar.heatmap.loadingGarminSoft',
                    'Enrichissement Garmin en cours — la grille reste utilisable.'
                  )}
            </p>
          ) : null}
          <>
          {/* En-têtes des jours */}
          <div className={`grid grid-cols-7 ${isSidebarEmbed ? 'gap-0.5 mb-1' : isSportScorebook ? 'gap-[5px] mb-2' : 'gap-2 mb-4'}`}>
            {weekDays.map((day, index) => (
              <div
                key={`weekday-${index}`}
                className={
                  isSidebarEmbed
                    ? `text-center text-[9px] font-medium py-0.5 px-0 ${
                        variant === 'quests'
                          ? 'text-amber-500/80'
                          : variant === 'books'
                            ? 'text-sky-300/90'
                            : variant === 'apprentissage'
                              ? 'text-emerald-400/85'
                              : 'text-[#88c9b4]/90'
                      }`
                    : `text-center text-sm font-medium p-2 ${
                        variant === 'quests'
                          ? 'text-amber-400/85'
                          : variant === 'books'
                            ? 'text-sky-300/90'
                            : variant === 'apprentissage'
                              ? 'text-emerald-300/90'
                              : isSportScorebook
                                ? 'calendar-scorebook-dow'
                                : 'text-[#88c9b4]/90'
                      }`
                }
              >
                {day}
              </div>
            ))}
          </div>

          {/* Grille des jours */}
          <div className={`grid grid-cols-7 ${isSidebarEmbed ? 'gap-0.5' : isSportScorebook ? 'gap-[5px]' : 'gap-2'}`}>
            {monthDays.map((day, index) => {
              const dayDateStr = getDateStr(day.date);
              const intensityForCell = day.isCurrentMonth
                ? mergeLiveJustification(day.intensity, allData, dayDateStr)
                : day.intensity;
              const cellColor = day.isCurrentMonth
                ? getDayColorStyle(intensityForCell, day.isToday)
                : paddingDayCellStyle(variant);
              const dayHasPaint = calendarDayHasPaintSignal(intensityForCell);
              const dayNumTone = cellColor.dayNumberClass ?? heatmapDayNumberTone();
              const questTileCount =
                variant === 'quests'
                  ? day.intensity?.questData?.completedUnique ?? 0
                  : variant === 'books' || variant === 'apprentissage'
                    ? day.intensity?.bookData?.sessions ?? 0
                    : 0;
              const showQuestCountOnTile =
                (variant === 'quests' &&
                  questTileCount > 0 &&
                  (day.intensity?.level > 0 || dayHasPaint)) ||
                ((variant === 'books' || variant === 'apprentissage') &&
                  questTileCount > 0 &&
                  dayHasPaint);
              const hideStripesOnJustifiedDay = isAutreDayJustificationFromIntensity(intensityForCell);
              // P0.9 sidebar : stripes précalculées dans le pack mois (évite 30× buildCalendarDayAllStripes / rendu)
              const dayGarminStripes =
                variant === 'sport' && day.isCurrentMonth && !hideStripesOnJustifiedDay
                  ? isSidebarEmbed
                    ? day.stripes || []
                    : dayStripesForDate(dayDateStr, intensityForCell)
                  : [];
              const isRestDay = day.isCurrentMonth && isRestDayJustificationFromIntensity(intensityForCell);
              const isAutreDay = day.isCurrentMonth && isAutreDayJustificationFromIntensity(intensityForCell);
              const dayTopBadges =
                variant === 'sport' && day.isCurrentMonth
                  ? calendarBadgesForDate(dayDateStr, calendarDayBadges)
                  : [];
              const dayStripeReserve = calendarStripeReservePx(
                isSidebarEmbed,
                dayGarminStripes.length
              );
              const monthBadgeScale = calendarBadgeSizeScale({ isMonthView: true });
              return (
              <div
                key={index}
                data-testid={day.isCurrentMonth ? `calendar-day-${dayDateStr}` : undefined}
                data-date={day.isCurrentMonth ? dayDateStr : undefined}
                onClick={() => {
                  if (!day.isCurrentMonth) return;
                  const dateStr = getDateStr(day.date);
                  setStepsRevealedByDateStr((prev) => ({ ...prev, [dateStr]: true }));
                  if (isQuestsOrBooks) {
                    setSelectedDate(day);
                    setPanelMode('details');
                    setPanelDate(null);
                    return;
                  }
                  if (shouldOpenWorkoutChoicePanel(allData, dateStr, garminData, intensityForCell)) {
                    setPanelDate(day.date);
                    setPanelMode('choice');
                    setSelectedDate(null);
                  } else {
                    setSelectedDate({ ...day, intensity: intensityForCell });
                    setPanelMode('details');
                    setPanelDate(null);
                  }
                }}
                className={`
                  aspect-square ${isSportScorebook ? 'rounded-[10px]' : 'rounded-lg'} ${isSidebarEmbed ? 'border' : isSportScorebook ? 'border' : 'border-2'} cursor-pointer transition-all duration-200 relative min-w-0 overflow-hidden
                  ${cellColor.className}
                  ${day.isCurrentMonth ? (isSportScorebook ? '' : 'border-transparent') : 'border-slate-800/60 opacity-35 pointer-events-none'}
                  ${selectedDate?.date.toDateString() === day.date.toDateString()
                    ? variant === 'quests'
                      ? 'ring-2 ring-amber-400'
                      : variant === 'books'
                        ? 'ring-2 ring-[#3A86FF]'
                        : variant === 'apprentissage'
                          ? 'ring-2 ring-emerald-400'
                          : isSportScorebook
                            ? 'calendar-scorebook-cell-selected'
                            : 'ring-2 ring-blue-400/90'
                    : ''}
                  ${
                    isSidebarEmbed
                      ? variant === 'quests'
                        ? 'hover:ring-1 hover:ring-amber-400/80'
                        : variant === 'books'
                          ? 'hover:ring-1 hover:ring-[#3A86FF]/85'
                          : variant === 'apprentissage'
                            ? 'hover:ring-1 hover:ring-emerald-400/80'
                            : 'hover:ring-1 hover:ring-blue-400/80'
                      : variant === 'quests'
                        ? 'hover:ring-2 hover:ring-amber-400/90 hover:scale-105'
                        : variant === 'books'
                          ? 'hover:ring-2 hover:ring-[#3A86FF] hover:scale-105'
                          : variant === 'apprentissage'
                            ? 'hover:ring-2 hover:ring-emerald-400/90 hover:scale-105'
                            : isSportScorebook
                              ? 'calendar-scorebook-cell-hover'
                              : 'hover:ring-2 hover:ring-sky-400/80 hover:scale-105'
                  }
                `}
                style={cellColor.style}
                  title={getDayTooltip(day, day.intensity)}
              >
                <span className={`${calendarDayNumberLayoutClass(isSidebarEmbed)} ${dayNumTone}`}>
                  {day.isCurrentMonth ? day.date.getDate() : null}
                  {showQuestCountOnTile ? (
                    <span className="ml-0.5 text-[9px] font-normal opacity-90">·{questTileCount}</span>
                  ) : null}
                </span>
                {dayGarminStripes.length > 0 && (
                  <CalendarDayDataStripes stripes={dayGarminStripes} compact={isSidebarEmbed} />
                )}
                {isRestDay && <CalendarRestDayMarker compact={isSidebarEmbed} />}
                {isAutreDay && <CalendarOtherDayMarker compact={isSidebarEmbed} />}
                <CalendarDayTopBadges
                  badges={dayTopBadges}
                  compact={isSidebarEmbed}
                  sizeScale={monthBadgeScale}
                  stripeReservePx={dayStripeReserve}
                  anchor="bottom-left"
                  isMonthView={!isSidebarEmbed}
                />
                {day.isToday && (
                  <div
                    className={`absolute bg-blue-500 rounded-full ${isSidebarEmbed ? 'top-0 right-0 w-1.5 h-1.5' : '-top-1 -right-1 w-3 h-3'}`}
                  />
                )}
              </div>
            );
            })}
          </div>
          
          {/* ✅ NOUVEAU : Compteurs de justifications en bas du mois */}
          {(() => {
            if (isQuestsOrBooks) return null;
            const monthStats = calculateMonthJustificationStats(monthDays, allData);
            const hasJustifications = Object.values(monthStats).some(count => count > 0);
            
            if (!hasJustifications) return null;
            
            return (
              <div className={isSidebarEmbed ? 'mt-2 pt-2 border-t border-slate-700/50' : 'mt-4 pt-4 border-t border-slate-700/50'}>
                <div className={isSidebarEmbed ? 'text-[10px] text-slate-400 mb-1' : 'text-xs text-slate-400 mb-2'}>
                  {t('calendar.heatmap.monthlyJustifications')}
                </div>
                <div className="flex flex-wrap gap-2">
                  {monthStats[JUSTIFICATION_REASONS.MALADIE] > 0 && (
                    <div className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.MALADIE]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.MALADIE]}`}>
                      <span>{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.MALADIE]}</span>
                      <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.MALADIE]}</span>
                      <span className="opacity-85">{t(`justification.${JUSTIFICATION_REASONS.MALADIE}`)}</span>
                    </div>
                  )}
                  {monthStats[JUSTIFICATION_REASONS.FLEMME] > 0 && (
                    <div className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.FLEMME]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.FLEMME]}`}>
                      <span>{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.FLEMME]}</span>
                      <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.FLEMME]}</span>
                      <span className="opacity-85">{t(`justification.${JUSTIFICATION_REASONS.FLEMME}`)}</span>
                    </div>
                  )}
                  {monthStats[JUSTIFICATION_REASONS.PAS_LE_TEMPS] > 0 && (
                    <div className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.PAS_LE_TEMPS]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.PAS_LE_TEMPS]}`}>
                      <span>{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.PAS_LE_TEMPS]}</span>
                      <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.PAS_LE_TEMPS]}</span>
                      <span className="opacity-85">{t(`justification.${JUSTIFICATION_REASONS.PAS_LE_TEMPS}`)}</span>
                    </div>
                  )}
                  {monthStats[JUSTIFICATION_REASONS.REPOS] > 0 && (
                    <div
                      className={
                        isSportScorebook
                          ? 'calendar-scorebook-just-chip text-xs'
                          : `flex items-center gap-1 rounded px-2 py-1 text-xs ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.REPOS]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.REPOS]}`
                      }
                      style={
                        isSportScorebook
                          ? { '--csb-j': 'oklch(0.73 0.15 245)' }
                          : undefined
                      }
                    >
                      <span>{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.REPOS]}</span>
                      <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.REPOS]}</span>
                      <span className="opacity-85">{t(`justification.${JUSTIFICATION_REASONS.REPOS}`)}</span>
                    </div>
                  )}
                  {monthStats[JUSTIFICATION_REASONS.AUTRE] > 0 && (
                    <div
                      className={
                        isSportScorebook
                          ? 'calendar-scorebook-just-chip text-xs'
                          : `flex items-center gap-1 rounded px-2 py-1 text-xs ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.AUTRE]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.AUTRE]}`
                      }
                      style={
                        isSportScorebook
                          ? { '--csb-j': 'oklch(0.72 0.17 300)' }
                          : undefined
                      }
                    >
                      <span>{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.AUTRE]}</span>
                      <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.AUTRE]}</span>
                      <span className="opacity-85">{t(`justification.${JUSTIFICATION_REASONS.AUTRE}`)}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
          </>
        </div>
      )}

      {/* Vue annuelle complète */}
      {!compact && viewMode === 'year' && (
        <div
          className={variant === 'sport' ? 'calendar-scorebook-year-stack' : 'space-y-6'}
          data-testid="calendar-year-grid"
          data-garmin-status={variant === 'sport' ? resolvedGarminStatus : undefined}
        >
          {yearTopSlot ? (
            <div className="calendar-scorebook-year-top">{yearTopSlot}</div>
          ) : null}
          {showGarminSoftBanner ? (
            <p
              className="text-center text-xs text-sky-400/90"
              data-testid="calendar-garmin-pending"
              data-garmin-status={resolvedGarminStatus}
            >
              {sportGarminError
                ? t(
                    'calendar.heatmap.garminUnavailable',
                    'Données Garmin indisponibles — la grille reste utilisable.'
                  )
                : t(
                    'calendar.heatmap.loadingGarminSoft',
                    'Enrichissement Garmin en cours — la grille reste utilisable.'
                  )}
            </p>
          ) : null}
          {yearMonths.length === 0 ? (
            <div
              className={
                variant === 'sport'
                  ? 'calendar-scorebook-panel flex h-40 items-center justify-center text-sm text-[color:var(--csb-lbl)]'
                  : 'flex h-40 items-center justify-center rounded-xl border border-blue-500/40 bg-black/80 text-sm text-sky-400'
              }
            >
              {t('calendar.heatmap.preparingYear', 'Préparation de la vue année…')}
            </div>
          ) : (
          <>
          {/* Résumé annuel (maquette #sum — au-dessus du mois en cours) */}
          {variant === 'sport' ? (
            <section
              className="calendar-scorebook-panel calendar-scorebook-panel-pad"
              data-testid="calendar-year-summary"
            >
              <h3 className="calendar-scorebook-heading m-0 flex items-center gap-2 text-xl">
                <TrendingUp className="text-[color:var(--csb-accent)]" size={20} />
                {t('calendar.heatmap.yearSummary', { year: currentDate.getFullYear() })}
              </h3>
              {(() => {
                const sparkVals = yearMonths.map((m) => m.totalReps || 0);
                const sparkMax = Math.max(1, ...sparkVals);
                const bestMonthIdx = yearStats.bestMonth?.date?.getMonth?.() ?? -1;
                const bestDayLabel = yearStats.bestDay?.date
                  ? yearStats.bestDay.date.toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: '2-digit'
                    })
                  : 'N/A';
                const jumpToBestMonth = () => {
                  if (!yearStats.bestMonth?.date) return;
                  const d = yearStats.bestMonth.date;
                  setCurrentDate(new Date(d.getFullYear(), d.getMonth(), 1));
                  changeViewMode('month');
                };
                return (
                  <div className="calendar-scorebook-sum">
                    <div>
                      <div className="calendar-scorebook-sum-k">{t('calendar.heatmap.bestMonth')}</div>
                      <button type="button" className="calendar-scorebook-sum-jump" onClick={jumpToBestMonth}>
                        <span className="calendar-scorebook-sum-big">
                          {bestMonthIdx >= 0 ? monthNames[bestMonthIdx] : 'N/A'}
                        </span>
                      </button>
                      <div className="calendar-scorebook-sum-u">
                        {yearStats.bestMonth?.totalReps || 0} reps
                      </div>
                      <div className="calendar-scorebook-spark" aria-hidden="true">
                        {sparkVals.map((v, i) => (
                          <i
                            key={i}
                            className={i === bestMonthIdx ? 'top' : undefined}
                            style={{ height: `${Math.max(2, (v / sparkMax) * 100)}%` }}
                            title={`${monthNames[i]} : ${v} reps`}
                          />
                        ))}
                      </div>
                      <div className="calendar-scorebook-spark-l" aria-hidden="true">
                        {monthNames.map((n) => (
                          <span key={n}>{n[0]}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="calendar-scorebook-sum-k">{t('calendar.heatmap.bestDay')}</div>
                      <span className="calendar-scorebook-sum-big">{bestDayLabel}</span>
                      <div className="calendar-scorebook-sum-u">
                        {yearStats.bestDay?.intensity?.reps || 0} reps
                      </div>
                    </div>
                    <div>
                      <div className="calendar-scorebook-sum-k">{t('calendar.heatmap.avgPerSession')}</div>
                      <span className="calendar-scorebook-sum-big">{yearStats.avgIntensity}</span>
                      <div className="calendar-scorebook-sum-u">
                        {t('calendar.heatmap.repsPerSession')}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </section>
          ) : (
          <div className={heatmapModuleShell(variant, isSidebarEmbed, 'wide')}>
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <TrendingUp className="text-amber-400" />
              {t('calendar.heatmap.yearSummary', { year: currentDate.getFullYear() })}
            </h3>

            {variant === 'quests' && questYearAggregates ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-black border border-slate-600 rounded-lg p-4">
                  <div className="text-slate-400 text-sm">
                    {t('quests.calendar.yearBestMonthXp', 'Meilleur mois (XP)')}
                  </div>
                  <div className="text-xl font-bold text-white">
                    {questYearAggregates.bestMonthIdx >= 0 && questYearAggregates.bestMonthXp > 0
                      ? monthNames[questYearAggregates.bestMonthIdx]
                      : 'N/A'}
                  </div>
                  <div className="text-sm text-slate-300">
                    {questYearAggregates.bestMonthXp > 0 ? `${questYearAggregates.bestMonthXp} XP` : '—'}
                  </div>
                </div>
                <div className="bg-black border border-slate-600 rounded-lg p-4">
                  <div className="text-slate-400 text-sm">
                    {t('quests.calendar.yearBestDay', 'Jour le plus chargé')}
                  </div>
                  <div className="text-xl font-bold text-white">
                    {questYearAggregates.bestDay?.dateStr
                      ? new Date(`${questYearAggregates.bestDay.dateStr}T12:00:00`).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                        })
                      : 'N/A'}
                  </div>
                  <div className="text-sm text-slate-300">
                    {questYearAggregates.bestDay?.qd?.xpTotal || 0} XP ·{' '}
                    {questYearAggregates.bestDay?.qd?.completedUnique || 0}{' '}
                    {t('quests.calendar.questsDone', 'quêtes')}
                  </div>
                </div>
                <div className="bg-black border border-slate-600 rounded-lg p-4">
                  <div className="text-slate-400 text-sm">
                    {t('quests.calendar.yearTotals', 'Totaux année')}
                  </div>
                  <div className="text-xl font-bold text-white">{questYearAggregates.totalXp} XP</div>
                  <div className="text-sm text-slate-300">
                    {questYearAggregates.activeDays}{' '}
                    {t('quests.calendar.activeDaysShort', 'jours actifs')} ·{' '}
                    {questYearAggregates.totalMinutes} min
                  </div>
                </div>
              </div>
            ) : variant === 'apprentissage' && learningYearAggregates ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-black border-2 border-emerald-500/55 rounded-lg p-4">
                  <div className="text-emerald-200/70 text-sm">Meilleur mois (temps d&apos;étude)</div>
                  <div className="text-xl font-bold text-emerald-50">
                    {learningYearAggregates.bestMonthIdx >= 0 && learningYearAggregates.bestMonthMinutes > 0
                      ? monthNames[learningYearAggregates.bestMonthIdx]
                      : 'N/A'}
                  </div>
                  <div className="text-sm text-emerald-200/80">
                    {learningYearAggregates.bestMonthMinutes > 0
                      ? `${learningYearAggregates.bestMonthMinutes} min`
                      : '—'}
                  </div>
                </div>
                <div className="bg-black border-2 border-emerald-500/55 rounded-lg p-4">
                  <div className="text-emerald-200/70 text-sm">Jour le plus chargé</div>
                  <div className="text-xl font-bold text-emerald-50">
                    {learningYearAggregates.bestDay?.dateStr
                      ? new Date(`${learningYearAggregates.bestDay.dateStr}T12:00:00`).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                        })
                      : 'N/A'}
                  </div>
                  <div className="text-sm text-emerald-200/80">
                    {(learningYearAggregates.bestDay?.bd?.minutes || 0) +
                      ' min · ' +
                      (learningYearAggregates.bestDay?.bd?.sessions || 0) +
                      ' session(s)'}
                  </div>
                </div>
                <div className="bg-black border-2 border-emerald-500/55 rounded-lg p-4">
                  <div className="text-emerald-200/70 text-sm">Totaux année</div>
                  <div className="text-xl font-bold text-emerald-50">{learningYearAggregates.totalMinutes} min</div>
                  <div className="text-sm text-emerald-200/80">
                    {learningYearAggregates.activeDays} jours avec étude ·{' '}
                    {learningYearAggregates.totalSessions} sessions
                  </div>
                </div>
              </div>
            ) : variant === 'books' && booksYearAggregates ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-black/90 border border-[#3A86FF]/45 rounded-lg p-4">
                  <div className="text-sky-200/80 text-sm">Meilleur mois (pages)</div>
                  <div className="text-xl font-bold text-sky-100">
                    {booksYearAggregates.bestMonthIdx >= 0 && booksYearAggregates.bestMonthPages > 0
                      ? monthNames[booksYearAggregates.bestMonthIdx]
                      : 'N/A'}
                  </div>
                  <div className="text-sm text-sky-200/85">
                    {booksYearAggregates.bestMonthPages > 0
                      ? `${booksYearAggregates.bestMonthPages} p.`
                      : '—'}
                  </div>
                </div>
                <div className="bg-black/90 border border-[#3A86FF]/45 rounded-lg p-4">
                  <div className="text-sky-200/80 text-sm">Jour le plus chargé</div>
                  <div className="text-xl font-bold text-sky-100">
                    {booksYearAggregates.bestDay?.dateStr
                      ? new Date(`${booksYearAggregates.bestDay.dateStr}T12:00:00`).toLocaleDateString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                        })
                      : 'N/A'}
                  </div>
                  <div className="text-sm text-sky-200/85">
                    {(booksYearAggregates.bestDay?.bd?.pages || 0) +
                      ' p. · ' +
                      (booksYearAggregates.bestDay?.bd?.minutes || 0) +
                      ' min'}
                  </div>
                </div>
                <div className="bg-black/90 border border-[#3A86FF]/45 rounded-lg p-4">
                  <div className="text-sky-200/80 text-sm">Totaux année</div>
                  <div className="text-xl font-bold text-sky-100">{booksYearAggregates.totalPages} p.</div>
                  <div className="text-sm text-sky-200/85">
                    {booksYearAggregates.activeDays} jours avec session · {booksYearAggregates.totalMinutes}{' '}
                    min · {booksYearAggregates.totalSessions} sessions
                  </div>
                </div>
              </div>
            ) : (
              <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-lg border-2 border-blue-500/45 bg-black p-4">
                  <div className="text-sm text-sky-500">{t('calendar.heatmap.bestMonth')}</div>
                  <div className="text-xl font-bold text-sky-50">
                    {yearStats.bestMonth ? monthNames[yearStats.bestMonth.date.getMonth()] : 'N/A'}
                  </div>
                  <div className="text-sm text-sky-300/90">
                    {yearStats.bestMonth?.totalReps || 0} reps
                  </div>
                </div>

                <div className="rounded-lg border-2 border-sky-600/40 bg-black p-4">
                  <div className="text-sm text-sky-500">{t('calendar.heatmap.bestDay')}</div>
                  <div className="text-xl font-bold text-sky-50">
                    {yearStats.bestDay
                      ? yearStats.bestDay.date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
                      : 'N/A'}
                  </div>
                  <div className="text-sm text-sky-300/90">
                    {yearStats.bestDay?.intensity.reps || 0} reps
                  </div>
                </div>

                <div className="rounded-lg border-2 border-blue-500/45 bg-black p-4">
                  <div className="text-sm text-sky-500">{t('calendar.heatmap.avgPerSession')}</div>
                  <div className="text-xl font-bold text-sky-50">{yearStats.avgIntensity}</div>
                  <div className="text-sm text-sky-300/90">{t('calendar.heatmap.repsPerSession')}</div>
                </div>
              </div>
            )}
          </div>
          )}

          {/* Mois en cours (maquette — strip intensité k1–k7 + KPI icônes) */}
          {variant === 'sport' && (() => {
            const now = new Date();
            const curYear = now.getFullYear();
            const curMonth = now.getMonth();
            const td = now.getDate();
            if (currentDate.getFullYear() !== curYear) return null;
            const pack = yearMonths[curMonth];
            const s = pack?.sportStats || monthViewSportPack.sportStats;
            const h = pack?.monthHighlights || monthViewSportPack.highlights || {};
            if (!s) return null;
            const dimM = new Date(curYear, curMonth + 1, 0).getDate();
            const pct = Math.round((td / dimM) * 100);
            const days = pack?.days || [];
            const bestDayLabel = h.bestDayReps?.dateYmd
              ? (() => {
                  const dd = Number(h.bestDayReps.dateYmd.slice(8, 10));
                  const mm = Number(h.bestDayReps.dateYmd.slice(5, 7));
                  return `${dd} ${monthNames[mm - 1]?.slice(0, 3)?.toLowerCase() || ''}.`;
                })()
              : null;
            const kpis = [
              {
                tone: 'rec',
                Icon: Calendar,
                v: s.trainingDays,
                l: t('calendar.stats.monthTrainingDays', 'Séances')
              },
              {
                tone: 'mus',
                Icon: Repeat,
                v: s.totalReps?.toLocaleString?.('fr-FR') ?? s.totalReps,
                l: 'Reps'
              },
              {
                tone: 'mus',
                Icon: Target,
                v: s.totalKg?.toLocaleString?.('fr-FR') ?? s.totalKg,
                l: t('calendar.stats.monthKgLifted', 'Kg soulevés')
              },
              {
                tone: 'pas',
                Icon: Footprints,
                v: (s.totalSteps || 0).toLocaleString?.('fr-FR') ?? s.totalSteps,
                l: t('calendar.stats.monthTotalSteps', 'Pas du mois')
              },
              {
                tone: 'run',
                Icon: Flame,
                v: (
                  <>
                    {s.runningKm ?? 0}
                    <small>km</small>
                  </>
                ),
                l: t('calendar.stats.monthRunningKm', 'Course')
              },
              {
                tone: 'rec',
                Icon: Clock,
                v:
                  h.avgSleepHours != null
                    ? `${String(h.avgSleepHours).replace('.', ',')} h`
                    : '—',
                l: t('calendar.stats.monthCardSleep', 'Sommeil moyen')
              },
              {
                tone: 'en',
                Icon: Zap,
                v: h.bestDayReps?.reps ?? '—',
                l: bestDayLabel
                  ? `Meilleur jour · ${bestDayLabel}`
                  : 'Meilleur jour'
              },
              {
                tone: 'rec',
                Icon: HeartPulse,
                v:
                  h.restDaysPlanned != null
                    ? `${h.restDaysChecked || 0}/${h.restDaysPlanned}`
                    : '—',
                l: t('calendar.stats.monthRestChecked', 'Repos cochés')
              }
            ];
            return (
              <section className="calendar-scorebook-panel calendar-scorebook-panel-pad" data-testid="calendar-current-month">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="calendar-scorebook-heading m-0 flex items-center gap-2 text-xl">
                    <Calendar className="text-[color:var(--csb-accent)]" size={20} />
                    {t('calendar.heatmap.currentMonth', 'Mois en cours')}
                  </h3>
                  <button
                    type="button"
                    className="calendar-scorebook-ib"
                    style={{ width: 'auto', padding: '8px 14px', fontSize: 13 }}
                    onClick={() => {
                      setCurrentDate(new Date(curYear, curMonth, td));
                      changeViewMode('month');
                      setSelectedDate({
                        date: new Date(curYear, curMonth, td),
                        intensity: null,
                        isCurrentMonth: true,
                        isToday: true
                      });
                      setPanelMode('details');
                    }}
                  >
                    {t('calendar.heatmap.openMonth', 'Ouvrir')} {monthNames[curMonth]}
                    <ChevronRight size={14} className="ml-1 inline" />
                  </button>
                </div>
                <div className="calendar-scorebook-curg">
                  <div>
                    <div className="calendar-scorebook-title text-[clamp(1.6rem,3vw,2.4rem)]">
                      {monthNames[curMonth]} {curYear}
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[color:var(--csb-line)]">
                      <i
                        className="block h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          background:
                            'linear-gradient(90deg, color-mix(in oklab, var(--csb-accent) 50%, transparent), var(--csb-accent))'
                        }}
                      />
                    </div>
                    <p className="calendar-scorebook-label mt-2 text-xs">
                      Jour {td} sur {dimM} · {pct} % du mois écoulé
                    </p>
                    <div className="calendar-scorebook-strip mt-3" aria-hidden="true">
                      {Array.from({ length: dimM }, (_, i) => {
                        const d = i + 1;
                        const day = days.find(
                          (x) =>
                            x?.isCurrentMonth !== false &&
                            (x.date instanceof Date
                              ? x.date.getDate() === d
                              : Number(String(x.ymd || x.date || '').slice(-2)) === d)
                        );
                        const lv = day?.intensity?.level || 0;
                        const jt = day?.intensity?.justification?.reason;
                        const lvN = lv
                          ? Math.min(7, Math.max(1, Math.round(lv * 1.75)))
                          : 0;
                        const cls = [
                          jt ? 'jst' : lvN ? `on lv${lvN}` : '',
                          d === td ? 'td' : '',
                          d > td ? 'fu' : ''
                        ]
                          .filter(Boolean)
                          .join(' ');
                        return (
                          <i
                            key={d}
                            className={cls}
                            style={
                              jt
                                ? {
                                    '--csb-j':
                                      jt === 'repos'
                                        ? 'oklch(0.73 0.15 245)'
                                        : 'oklch(0.72 0.17 300)'
                                  }
                                : undefined
                            }
                            title={`${d}`}
                          >
                            {d}
                          </i>
                        );
                      })}
                    </div>
                  </div>
                  <div className="calendar-scorebook-curk">
                    {kpis.map((k) => {
                      const Icon = k.Icon;
                      return (
                        <div key={k.l} className="calendar-scorebook-ms" data-tone={k.tone}>
                          <i className="calendar-scorebook-ms-ic">
                            <Icon size={16} strokeWidth={2.25} aria-hidden />
                          </i>
                          <div>
                            <b>{k.v}</b>
                            <span>{k.l}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })()}

          {/* Grille des mois */}
          <div className={heatmapModuleShell(variant, isSidebarEmbed, 'wide')}>
            {variant === 'sport' ? (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm text-slate-400">
                  {t('calendar.heatmap.yearColumnsLabel', 'Colonnes par ligne')}
                </span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setYearViewColumns(n);
                        try {
                          localStorage.setItem(YEAR_VIEW_COLS_KEY, String(n));
                        } catch {
                          /* ignore */
                        }
                      }}
                      className={`min-w-[2.25rem] rounded-lg border px-2.5 py-1 text-sm tabular-nums transition ${
                        yearViewColumns === n
                          ? 'border-sky-400 bg-sky-950/50 font-semibold text-sky-100'
                          : 'border-slate-600/60 bg-black/40 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <div className={`grid ${yearGridColsClass} gap-6`}>
              {yearMonths.map((month, monthIndex) => (
                <div key={monthIndex} className="space-y-3">
                  {variant === 'sport' ? (
                    <div
                      className="calendar-scorebook-mh"
                      data-testid="calendar-year-month-sessions"
                    >
                      <b>{monthNames[month.date.getMonth()]}</b>
                      <span>
                        <em>
                          {month.sportStats?.trainingDays ?? month.sessionsCount ?? 0}
                        </em>{' '}
                        {t('calendar.stats.sessions', 'séances')}
                      </span>
                    </div>
                  ) : (
                  <div className="flex items-center justify-between">
                    <h4
                      className={`font-medium ${
                        variant === 'quests'
                          ? 'text-amber-50'
                          : variant === 'books'
                            ? 'text-sky-100'
                            : variant === 'apprentissage'
                              ? 'text-emerald-100'
                              : 'text-white'
                      }`}
                    >
                      {monthNames[month.date.getMonth()]}
                    </h4>
                    <div
                      className={`text-xs ${
                        variant === 'quests'
                          ? 'text-amber-200/65'
                          : variant === 'books'
                            ? 'text-sky-200/80'
                            : variant === 'apprentissage'
                              ? 'text-emerald-300/75'
                              : 'text-slate-400'
                      }`}
                    >
                      {variant === 'quests'
                        ? `${month.days.filter(
                            (d) =>
                              d.isCurrentMonth &&
                              (d.intensity?.questData?.completedUnique || 0) > 0
                          ).length} jour(s) avec quêtes`
                        : variant === 'books'
                          ? `${month.days.filter(
                              (d) =>
                                d.isCurrentMonth && (d.intensity?.bookData?.sessions || 0) > 0
                            ).length} jour(s) avec lecture`
                          : variant === 'apprentissage'
                            ? `${month.days.filter(
                                (d) =>
                                  d.isCurrentMonth && (d.intensity?.bookData?.sessions || 0) > 0
                              ).length} jour(s) avec étude`
                            : t('calendar.stats.sessions', 'séances')}
                    </div>
                  </div>
                  )}
                  
                  {/* Mini calendrier */}
                  <div className={yearMiniGridShell(variant)}>
                    <div className="grid grid-cols-7 gap-1 mb-1">
                      {weekDays.map((day, index) => (
                        <div
                          key={`year-weekday-${index}`}
                          className={`text-center text-xs ${
                            variant === 'quests'
                              ? 'text-amber-500/85 font-semibold'
                              : variant === 'books'
                                ? 'text-sky-300/90 font-semibold'
                                : variant === 'apprentissage'
                                  ? 'text-emerald-100/90'
                                  : 'text-slate-500'
                          }`}
                        >
                          {day}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {month.days.map((day, dayIndex) => {
                        const yDateStr = getDateStr(day.date);
                        const yIntensity = day.isCurrentMonth
                          ? mergeLiveJustification(day.intensity, allData, yDateStr)
                          : day.intensity;
                        const yCell = day.isCurrentMonth
                          ? getDayColorStyle(yIntensity, false)
                          : paddingDayCellStyle(variant);
                        const yDayNumTone = yCell.dayNumberClass ?? compositeDayNumberClass();
                        const yIsRestDay = day.isCurrentMonth && isRestDayJustificationFromIntensity(yIntensity);
                        const yIsAutreDay = day.isCurrentMonth && isAutreDayJustificationFromIntensity(yIntensity);
                        const yGarminStripes =
                          variant === 'sport' && day.isCurrentMonth && !yIsAutreDay
                            ? dayStripesForDate(yDateStr, yIntensity)
                            : [];
                        const yTopBadges =
                          variant === 'sport' && day.isCurrentMonth
                            ? calendarBadgesForDate(yDateStr, calendarDayBadges)
                            : [];
                        const yYearStripes = filterCalendarStripesForYearView(yGarminStripes);
                        const yStripeReserve = calendarStripeReservePx(true, yYearStripes.length);
                        const yearBadgeScale = calendarBadgeSizeScale({
                          compact: true,
                          yearColumns: yearViewColumns
                        });
                        return (
                        <div
                          key={dayIndex}
                          data-testid={day.isCurrentMonth ? `calendar-day-${yDateStr}` : undefined}
                          data-date={day.isCurrentMonth ? yDateStr : undefined}
                          data-calendar-view="year"
                          className={`
                            aspect-square rounded-sm transition-all text-xs relative overflow-hidden
                            ${yCell.className}
                            ${day.isCurrentMonth ? 'cursor-pointer hover:ring-1 hover:scale-110' : 'pointer-events-none opacity-35'}
                            ${
                              day.isCurrentMonth
                                ? variant === 'quests'
                                  ? 'hover:ring-amber-400/90'
                                  : variant === 'books'
                                    ? 'hover:ring-[#3A86FF]/90'
                                    : variant === 'apprentissage'
                                      ? 'hover:ring-emerald-400/90'
                                      : 'hover:ring-blue-400/90'
                                : ''
                            }
                          `}
                          style={yCell.style}
                          onClick={() => {
                            if (!day.isCurrentMonth) return;
                            const dateStr = getDateStr(day.date);
                            setStepsRevealedByDateStr((prev) => ({ ...prev, [dateStr]: true }));
                            setCurrentDate(new Date(day.date.getFullYear(), day.date.getMonth(), day.date.getDate()));
                            setViewMode('month');
                            setDayPanelTab('res');
                            setRecapDetailRow(null);
                            // Ancre panneau jour : ni trop haut ni trop bas (voir scroll effect).
                            setInternalScrollAnchor('calendar-scorebook-day-panel');
                            if (isQuestsOrBooks) {
                              setSelectedDate(day);
                              setPanelMode('details');
                              setPanelDate(null);
                              return;
                            }
                            if (shouldOpenWorkoutChoicePanel(allData, dateStr, garminData, yIntensity)) {
                              setPanelDate(day.date);
                              setPanelMode('choice');
                              setSelectedDate(null);
                            } else {
                              setSelectedDate({ ...day, intensity: yIntensity });
                              setPanelMode('details');
                              setPanelDate(null);
                            }
                          }}
                          title={day.isCurrentMonth ? getDayTooltip(day, yIntensity) : undefined}
                        >
                          <span
                            className={`${calendarDayNumberLayoutClass(true)} ${
                              day.isCurrentMonth ? yDayNumTone : 'text-transparent select-none'
                            }`}
                          >
                            {day.isCurrentMonth ? day.date.getDate() : null}
                          </span>
                          {yYearStripes.length > 0 && (
                            <CalendarDayDataStripes stripes={yYearStripes} compact />
                          )}
                          {yIsRestDay && (
                            <CalendarRestDayMarker
                              compact
                              corner="top-right"
                            />
                          )}
                          {yIsAutreDay && <CalendarOtherDayMarker compact />}
                          <CalendarDayTopBadges
                            badges={yTopBadges}
                            compact
                            sizeScale={yearBadgeScale}
                            stripeReservePx={yStripeReserve}
                            anchor="bottom-left"
                          />
                        </div>
                      );
                      })}
                    </div>
                  </div>

                  {/* Stats du mois */}
                  {variant === 'quests' && questCalendarContext?.validationsByDate ? (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-black/90 border border-amber-500/40 rounded p-2 text-center text-amber-100">
                        <div className="text-amber-200 font-bold tabular-nums">
                          {sumQuestXpForMonth(
                            month.date.getFullYear(),
                            month.date.getMonth(),
                            questCalendarContext.validationsByDate
                          )}
                        </div>
                        <div className="text-amber-200/60">
                          {t('quests.calendar.monthXp', 'XP ce mois')}
                        </div>
                      </div>
                      <div className="bg-black/90 border border-amber-500/40 rounded p-2 text-center text-amber-100">
                        <div className="text-amber-200 font-bold tabular-nums">
                          {month.days.reduce(
                            (sum, d) =>
                              sum +
                              (d.isCurrentMonth ? d.intensity?.questData?.completedCount || 0 : 0),
                            0
                          )}
                        </div>
                        <div className="text-amber-200/60">
                          {t('quests.calendar.monthChecks', 'Validations')}
                        </div>
                      </div>
                    </div>
                  ) : variant === 'books' && booksCalendarContext?.sessionsByDate ? (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-black/90 border border-[#3A86FF]/40 rounded p-2 text-center text-sky-100">
                        <div className="text-sky-100 font-bold tabular-nums">
                          {sumBooksPagesForMonth(
                            month.date.getFullYear(),
                            month.date.getMonth(),
                            booksCalendarContext.sessionsByDate
                          )}
                        </div>
                        <div className="text-sky-200/80">Pages ce mois</div>
                      </div>
                      <div className="bg-black/90 border border-[#3A86FF]/40 rounded p-2 text-center text-sky-100">
                        <div className="text-sky-100 font-bold tabular-nums">
                          {sumBooksMinutesForMonth(
                            month.date.getFullYear(),
                            month.date.getMonth(),
                            booksCalendarContext.sessionsByDate
                          )}
                          min
                        </div>
                        <div className="text-sky-200/80">Temps lecture</div>
                      </div>
                    </div>
                  ) : variant === 'apprentissage' && learningSessionsByDateResolved ? (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-black border-2 border-emerald-500/50 rounded p-2 text-center">
                        <div className="text-emerald-100 font-bold tabular-nums">
                          {sumLearningSessionsForMonth(
                            month.date.getFullYear(),
                            month.date.getMonth(),
                            learningSessionsByDateResolved
                          )}
                        </div>
                        <div className="text-emerald-300/70">Sessions ce mois</div>
                      </div>
                      <div className="bg-black border-2 border-emerald-500/50 rounded p-2 text-center">
                        <div className="text-emerald-100 font-bold tabular-nums">
                          {sumBooksMinutesForMonth(
                            month.date.getFullYear(),
                            month.date.getMonth(),
                            learningSessionsByDateResolved
                          )}
                          min
                        </div>
                        <div className="text-emerald-300/70">Temps d&apos;étude</div>
                      </div>
                    </div>
                  ) : variant === 'sport' && month.sportStats ? (
                    <CalendarMonthSportTiles
                      sportStats={month.sportStats}
                      highlights={month.monthHighlights || {}}
                      holders={sportRecordHolders}
                      monthIndex={monthIndex}
                      weekLeaders={calendarDayBadges?.weekLeaders}
                      calendarYear={month.date.getFullYear()}
                      calendarMonth={month.date.getMonth()}
                      t={t}
                      onOpenHighlight={openCalendarHighlight}
                    />
                  ) : (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-700/50 rounded p-2 text-center">
                        <div className="text-white font-bold">{month.totalReps}</div>
                        <div className="text-slate-400">{t('calendar.stats.reps_endurance')}</div>
                      </div>
                      <div className="bg-slate-700/50 rounded p-2 text-center">
                        <div className="text-white font-bold">{month.totalDuration}min</div>
                        <div className="text-slate-400">{t('calendar.stats.total_time')}</div>
                      </div>
                    </div>
                  )}

                  {/* ✅ NOUVEAU : Compteurs de justifications en dessous des stats */}
                  {(() => {
                    if (isQuestsOrBooks) return null;
                    const monthStats = calculateMonthJustificationStats(month.days, allData);
                    const hasJustifications = Object.values(monthStats).some(count => count > 0);
                    
                    if (!hasJustifications) return null;
                    
                    return (
                      <div className="mt-2 pt-2 border-t border-slate-700/50">
                        <div className="flex flex-wrap gap-1 justify-center">
                          {monthStats[JUSTIFICATION_REASONS.MALADIE] > 0 && (
                            <div className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.MALADIE]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.MALADIE]}`}>
                              <span className="text-[10px]">{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.MALADIE]}</span>
                              <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.MALADIE]}</span>
                            </div>
                          )}
                          {monthStats[JUSTIFICATION_REASONS.FLEMME] > 0 && (
                            <div className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.FLEMME]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.FLEMME]}`}>
                              <span className="text-[10px]">{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.FLEMME]}</span>
                              <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.FLEMME]}</span>
                            </div>
                          )}
                          {monthStats[JUSTIFICATION_REASONS.PAS_LE_TEMPS] > 0 && (
                            <div className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.PAS_LE_TEMPS]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.PAS_LE_TEMPS]}`}>
                              <span className="text-[10px]">{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.PAS_LE_TEMPS]}</span>
                              <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.PAS_LE_TEMPS]}</span>
                            </div>
                          )}
                          {monthStats[JUSTIFICATION_REASONS.REPOS] > 0 && (
                            <div className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.REPOS]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.REPOS]}`}>
                              <span className="text-[10px]">{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.REPOS]}</span>
                              <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.REPOS]}</span>
                            </div>
                          )}
                          {monthStats[JUSTIFICATION_REASONS.AUTRE] > 0 && (
                            <div className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] ${JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.AUTRE]} ${JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.AUTRE]}`}>
                              <span className="text-[10px]">{JUSTIFICATION_ICONS[JUSTIFICATION_REASONS.AUTRE]}</span>
                              <span className="font-medium">{monthStats[JUSTIFICATION_REASONS.AUTRE]}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ))}
            </div>
          </div>

          {!compact && variant === 'sport' && yearBottomSlot ? (
            <div className="calendar-scorebook-year-bottom mt-5">{yearBottomSlot}</div>
          ) : null}
          </>
          )}
        </div>
      )}

      {/* Vue Streaks */}
      {!compact && viewMode === 'streaks' && !isQuestsOrBooks && (
        <div className="rounded-xl border-2 border-blue-500/55 bg-black p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-sky-600/40 bg-black/80 p-6 text-center">
              <Flame className="mx-auto mb-4 h-12 w-12 text-orange-500" />
              <div className="mb-2 text-3xl font-bold text-sky-50">{streaks.currentStreak}</div>
              <div className="text-sky-300/90">{t('calendar.heatmap.streaks.currentStreak')}</div>
              <div className="mt-2 text-sm text-sky-500">
                {streaks.currentStreak > 0 ? t('calendar.heatmap.streaks.consecutiveDays') : t('calendar.heatmap.streaks.noStreak')}
              </div>
            </div>
            
            <div className="rounded-lg border border-blue-500/45 bg-black/80 p-6 text-center">
              <Award className="mx-auto mb-4 h-12 w-12 text-yellow-500" />
              <div className="mb-2 text-3xl font-bold text-sky-50">{streaks.longestStreak}</div>
              <div className="text-sky-300/90">{t('calendar.heatmap.streaks.longestStreak')}</div>
              <div className="mt-2 text-sm text-sky-500">{t('calendar.heatmap.streaks.longestStreakDesc')}</div>
            </div>
          </div>
        </div>
      )}

      {/* Panneau de détails / choix / saisie — mois uniquement (jamais sous la grille année). */}
      {(viewMode === 'month' || compact) &&
        ((selectedDate && panelMode === 'details') || panelMode === 'choice' || panelMode === 'workout-entry' || panelMode === 'justification') && (() => {
        // Déterminer la date à afficher
        const displayDate = selectedDate?.date || panelDate;
        if (!displayDate) return null;
        
        const dateStr = getDateStr(displayDate);
        const formattedDate = formatLocaleDate(displayDate, { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
        
        // MODE CHOIX : Afficher les options (Justifier OU Saisir)
        if (panelMode === 'choice') {
          return (
            <div
              id="calendar-scorebook-day-panel"
              className={
                isSportScorebook
                  ? 'calendar-scorebook-day-panel calendar-scorebook-panel calendar-scorebook-panel-pad'
                  : 'rounded-xl border-2 border-blue-500/55 bg-black p-6'
              }
            >
              <div className="mb-6 flex items-center justify-between">
                <h3 className={isSportScorebook ? 'calendar-scorebook-title text-2xl' : 'text-lg font-bold text-sky-50'}>
                  {formattedDate}
                </h3>
                <button
                  onClick={() => {
                    setPanelMode('details');
                    setPanelDate(null);
                  }}
                  className="text-2xl leading-none text-sky-500 hover:text-sky-50"
                >
                  ×
                </button>
              </div>
              
              <div className="mb-6 text-center">
                <p className="mb-6 text-sm text-sky-300/90">
                  {t('calendar.workoutChoice.message', 'Que souhaitez-vous faire pour ce jour ?')}
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    setJustificationModalDate(displayDate);
                    setPanelMode('details');
                    setPanelDate(null);
                  }}
                  className="flex flex-col items-center justify-center gap-3 p-6 bg-red-900/30 border-2 border-red-500 rounded-lg hover:bg-red-900/50 hover:border-red-400 transition-colors"
                >
                  <span className="text-4xl">🔴</span>
                  <span className="text-white font-semibold">{t('calendar.workoutChoice.justify', 'Justifier l\'absence')}</span>
                </button>
                
                <button
                  onClick={() => setPanelMode('workout-entry')}
                  className="flex flex-col items-center justify-center gap-3 p-6 bg-emerald-900/30 border-2 border-emerald-500 rounded-lg hover:bg-emerald-900/50 hover:border-emerald-400 transition-colors"
                >
                  <span className="text-4xl">💪</span>
                  <span className="text-white font-semibold">{t('calendar.workoutChoice.enterWorkout', 'Saisir une séance')}</span>
                </button>
              </div>
            </div>
          );
        }
        
        // MODE WORKOUT-ENTRY : Formulaire de saisie inline
        if (panelMode === 'workout-entry') {
          const calendarDayName = getDayName(displayDate);
          const templateDayName = workoutEntryTemplateDay || calendarDayName;
          const programDayOptions = [
            'lundi',
            'mardi',
            'mercredi',
            'jeudi',
            'vendredi',
            'samedi',
            'dimanche'
          ];
          const allDataForEntry = getCurrentData();
          
          // Liste des programmes disponibles (calcul simple, pas de hook)
          const availablePrograms = (() => {
            const programList = [];
            if (isAdmin && isAuthenticated) {
              programList.push({ id: 'default', name: t('calendar.workoutEntry.program.default', 'Programme par défaut') });
            }
            if (programs && programs.length > 0) {
              programs.forEach(program => {
                programList.push({
                  id: program.id,
                  name: program.name || t('calendar.workoutEntry.program.unnamed', 'Programme sans nom'),
                  isActive: program.id === activeProgram?.id
                });
              });
            }
            return programList;
          })();
          
          // ✅ NOUVEAU : Obtenir toutes les variantes disponibles pour ce jour
          const availableVariants = (() => {
            if (!selectedProgramId) return [];
            if (selectedProgramId === 'default' && isAdmin && isAuthenticated) {
              return buildDefaultWorkoutVariants(templateDayName);
            }
            const program = programs?.find((p) => p.id === selectedProgramId);
            if (!program) return [];
            return buildWorkoutVariantsForProgramDay(program, templateDayName, dateStr);
          })();
          
          // ✅ NOUVEAU : Initialiser selectedVariant avec la première variante disponible
          // Utiliser selectedVariant directement, ou la première variante disponible si null
          const effectiveVariant = selectedVariant || (availableVariants.length > 0 ? availableVariants[0].id : null);
          
          // Charger le workout selon la variante sélectionnée
          const currentWorkout = (() => {
            if (!selectedProgramId || !effectiveVariant) return null;
            
            const variant = availableVariants.find(v => v.id === effectiveVariant);
            if (variant) {
              return {
                name: variant.name,
                exercices: variant.exercices || []
              };
            }
            
            return null;
          })();
          
          // Mettre à jour l'état workout si nécessaire (pour useEffect)
          if (currentWorkout && JSON.stringify(currentWorkout) !== JSON.stringify(workout)) {
            setWorkout(currentWorkout);
          }
          
          // Handlers
          const handleRepsChange = (exerciseId, value) => {
            setRepsData(prev => ({ ...prev, [exerciseId]: value }));
            const parsed = parseInt(String(value ?? '').replace(/\s/g, ''), 10);
            if (Number.isFinite(parsed) && parsed > 0) {
              setCheckedExercises((prev) =>
                prev[exerciseId] ? prev : { ...prev, [exerciseId]: true }
              );
            }
          };

          const handleWeightChange = (exerciseId, value) => {
            setWeightsData((prev) => ({ ...prev, [exerciseId]: value }));
            setPerSetWeightsData((prev) => {
              if (!prev[exerciseId]) return prev;
              const next = { ...prev };
              delete next[exerciseId];
              return next;
            });
          };

          const handleMarkedWeightedChange = (exerciseId, checked) => {
            setMarkedWeightedData((prev) => ({ ...prev, [exerciseId]: checked }));
            if (!checked) {
              setWeightsData((prev) => {
                const next = { ...prev };
                delete next[exerciseId];
                return next;
              });
              setWeightPerArmData((prev) => {
                const next = { ...prev };
                delete next[exerciseId];
                return next;
              });
              setPerSetWeightsData((prev) => {
                const next = { ...prev };
                delete next[exerciseId];
                return next;
              });
            }
          };

          const handleWeightPerArmChange = (exerciseId, checked) => {
            setWeightPerArmData((prev) => ({ ...prev, [exerciseId]: checked }));
          };

          const handleSetWeightAtIndex = (exerciseId, setIndex, value, exercise) => {
            const n = inferDefaultSetCount(exercise, 0);
            const count = Math.max(1, n);
            setPerSetWeightsData((prev) => {
              const base = String(weightsData[exerciseId] || '').trim();
              const prevRow = Array.isArray(prev[exerciseId])
                ? prev[exerciseId].slice()
                : Array.from({ length: count }, () => base);
              while (prevRow.length < count) prevRow.push(base);
              prevRow[setIndex] = value;
              return { ...prev, [exerciseId]: prevRow };
            });
          };

          const initSetWeightsFromSeries = (exerciseId, exercise) => {
            const n = inferDefaultSetCount(exercise, 0);
            const count = Math.max(1, n);
            const base = String(weightsData[exerciseId] || '').trim();
            setPerSetWeightsData((prev) => ({
              ...prev,
              [exerciseId]: Array.from({ length: count }, () => base)
            }));
          };

          const clearSetWeightsForExercise = (exerciseId) => {
            setPerSetWeightsData((prev) => {
              const next = { ...prev };
              delete next[exerciseId];
              return next;
            });
          };
          
          const handleToggleCheck = (exerciseId, exercise) => {
            const wasChecked = checkedExercises[exerciseId] || false;
            if (!wasChecked && exercise?.series) {
              const currentValue = repsData[exerciseId] || '';
              if (!currentValue) {
                const exerciseUnit = detectExerciseUnit(exercise);
                if (!exerciseUnit?.isTimeBased) {
                  const autoReps = calculateAutoReps(exercise.series, { round: true });
                  if (autoReps != null) {
                    handleRepsChange(exerciseId, autoReps.toString());
                  }
                }
              }
            }
            setCheckedExercises(prev => ({ ...prev, [exerciseId]: !wasChecked }));
          };
          
          const handleInputFocus = (exerciseId, exercise) => {
            const currentValue = repsData[exerciseId] || '';
            if (!currentValue && exercise.series) {
              const exerciseUnit = detectExerciseUnit(exercise);
              if (exerciseUnit?.isTimeBased) return;
              const autoReps = calculateAutoReps(exercise.series, { round: true });
              if (autoReps != null) {
                handleRepsChange(exerciseId, autoReps.toString());
              }
            }
          };

          const handleWeightInputFocus = (exerciseId, exercise) => {
            if (!exerciseShowsWeightField(exercise, markedWeightedData[exerciseId])) return;
            const displayed = String(weightsData[exerciseId] || '').trim();
            if (displayed) return;
            const ids = [exerciseId, exercise?.originalId].filter((x) => x != null);
            const latest = findLatestExerciseWeightValue(getCurrentData(), ids);
            if (latest) {
              handleWeightChange(exerciseId, latest);
            }
          };
          
          const handleSave = async () => {
            if (!currentWorkout) {
              showError(t('calendar.workoutEntry.errors.noWorkout', 'Aucun programme sélectionné'));
              return;
            }
            
            setIsSaving(true);
            
            try {
              await withSessionSaveTimeout((async () => {
              const latestData = getCurrentData();
              const saveDateStr = getDateStr(displayDate);
              
              const weekSuffix = effectiveVariant === 'salle_semaineA' ? '_semaineA' : 
                                 effectiveVariant === 'salle_semaineB' ? '_semaineB' : '';
              
              const isDebugDate = saveDateStr === '2026-01-17' || saveDateStr.startsWith('2026-01');
              if (isDebugDate) {
                console.log('[DEBUG handleSave] === DÉBUT SAUVEGARDE ===');
                console.log('[DEBUG handleSave] selectedProgramId:', selectedProgramId);
                console.log('[DEBUG handleSave] effectiveVariant:', effectiveVariant);
                console.log('[DEBUG handleSave] weekSuffix:', weekSuffix);
                console.log('[DEBUG handleSave] saveDateStr:', saveDateStr);
                console.log('[DEBUG handleSave] currentWorkout.exercices:', currentWorkout.exercices.map(ex => ({ id: ex.id, name: ex.name, idType: typeof ex.id })));
                console.log('[DEBUG handleSave] repsData keys:', Object.keys(repsData));
                console.log('[DEBUG handleSave] checkedExercises keys:', Object.keys(checkedExercises));
              }
              
              const updatedReps = { ...latestData.reps || {} };
              const updatedCheckedExercises = { ...latestData.checkedExercises || {} };
              const updatedWeights = { ...(latestData.exerciseWeights || {}) };
              const updatedWeightPerArm = { ...(latestData.exerciseWeightPerArm || {}) };
              const updatedSetWeights = { ...(latestData.exerciseSetWeights || {}) };
              const updatedMarkedWeighted = { ...(latestData.exerciseMarkedWeighted || {}) };
              
              // ✅ CORRECTION : Unifier la logique de sauvegarde en utilisant uniquement currentWorkout.exercices
              // Cela garantit que les IDs utilisés correspondent exactement à ceux du workout
              const savedKeys = [];
              currentWorkout.exercices.forEach(exercise => {
                const exerciseId = exercise.id; // ID converti si programme personnalisé
                const reps = repsData[exerciseId] || '';
                const parsedRepsPreview =
                  reps === '' || reps == null ? 0 : parseInt(String(reps), 10);
                const hasReps =
                  Number.isFinite(parsedRepsPreview) && parsedRepsPreview > 0;
                // Reps renseignées ⇒ on enregistre même sans coche manuelle
                const isChecked = Boolean(checkedExercises[exerciseId]) || hasReps;
                
                const baseKey = `${saveDateStr}_${exerciseId}`;
                const key = weekSuffix ? `${baseKey}${weekSuffix}` : baseKey;
                
                if (isDebugDate) {
                  console.log(`[DEBUG handleSave] Exercice: ${exercise.name} (id: ${exerciseId}, type: ${typeof exerciseId}), checked: ${isChecked}, reps: ${reps}, key: ${key}`);
                }
                
                if (isChecked) {
                  const parsedReps =
                    reps === '' || reps == null ? 0 : parseInt(String(reps), 10);
                  const safeReps =
                    Number.isFinite(parsedReps) && parsedReps >= 0 && parsedReps <= 999 ? parsedReps : 0;
                  updatedReps[key] = safeReps;
                  updatedCheckedExercises[key] = true;
                  savedKeys.push(key);

                  const weightStr = String(weightsData[exerciseId] ?? '').trim();
                  if (weightStr) {
                    updatedWeights[key] = weightStr;
                  } else {
                    delete updatedWeights[key];
                  }
                  if (weightPerArmData[exerciseId]) {
                    updatedWeightPerArm[key] = true;
                  } else {
                    delete updatedWeightPerArm[key];
                  }
                  if (markedWeightedData[exerciseId]) {
                    updatedMarkedWeighted[key] = true;
                  } else {
                    delete updatedMarkedWeighted[key];
                  }
                  const setRow = perSetWeightsData[exerciseId];
                  if (
                    Array.isArray(setRow) &&
                    setRow.some((x) => String(x ?? '').trim() !== '')
                  ) {
                    updatedSetWeights[key] = setRow.map((s) => String(s ?? ''));
                  } else {
                    delete updatedSetWeights[key];
                  }

                  if (isDebugDate) {
                    console.log(`[DEBUG handleSave] ✅ Sauvegardé: ${key} = ${safeReps} reps (coché)`);
                  }
                } else {
                  if (
                    updatedReps[key] !== undefined ||
                    updatedCheckedExercises[key] !== undefined ||
                    updatedWeights[key] !== undefined ||
                    updatedWeightPerArm[key] !== undefined ||
                    updatedSetWeights[key] !== undefined ||
                    updatedMarkedWeighted[key] !== undefined
                  ) {
                    delete updatedReps[key];
                    delete updatedCheckedExercises[key];
                    delete updatedWeights[key];
                    delete updatedWeightPerArm[key];
                    delete updatedSetWeights[key];
                    delete updatedMarkedWeighted[key];
                    if (isDebugDate) {
                      console.log(`[DEBUG handleSave] 🗑️ Supprimé: ${key} (variante actuelle uniquement)`);
                    }
                  }
                }
              });
              
              const additionalForDay = latestData.dailyVariations?.[saveDateStr]?.additionalExercises;
              if (Array.isArray(additionalForDay)) {
                additionalForDay.forEach((exercise) => {
                  if (!exercise?.completed || exercise.id == null) return;
                  const key = exceptionalExerciseStorageKey(saveDateStr, exercise.id);
                  const stored = recordedValueForExceptionalExercise(exercise);
                  updatedCheckedExercises[key] = true;
                  if (stored > 0) updatedReps[key] = stored;
                  if (!savedKeys.includes(key)) savedKeys.push(key);
                });
              }

              if (isDebugDate) {
                console.log('[DEBUG handleSave] Clés sauvegardées:', savedKeys);
                console.log('[DEBUG handleSave] updatedReps (après traitement):', Object.keys(updatedReps).filter(k => k.startsWith(saveDateStr)));
                console.log('[DEBUG handleSave] updatedCheckedExercises (après traitement):', Object.keys(updatedCheckedExercises).filter(k => k.startsWith(saveDateStr)));
              }
              
              const payload = {
                ...latestData,
                reps: updatedReps,
                checkedExercises: updatedCheckedExercises,
                exerciseWeights: updatedWeights,
                exerciseWeightPerArm: updatedWeightPerArm,
                exerciseSetWeights: updatedSetWeights,
                exerciseMarkedWeighted: updatedMarkedWeighted
              };

              // Fige le plan du jour à la 1re sauvegarde (ne réécrit pas un snapshot existant).
              const frozen = ensureDayPlanSnapshot(
                payload,
                saveDateStr,
                currentWorkout?.exercices || [],
                {
                  programId: selectedProgramId || activeProgram?.id || null,
                  variant: effectiveVariant || null
                }
              );

              let payloadWithSetLogs = frozen;
              savedKeys.forEach((key) => {
                const exerciseIdPart = key.replace(`${saveDateStr}_`, '').replace(/_semaine[AB]$/, '');
                const exercise = currentWorkout.exercices.find(
                  (ex) => String(ex.id) === String(exerciseIdPart)
                );
                if (!exercise) return;
                const repsVal = parseInt(String(updatedReps[key] ?? ''), 10);
                if (!Number.isFinite(repsVal) || repsVal < 0) return;
                payloadWithSetLogs = syncExerciseSetLogTotalReps(
                  payloadWithSetLogs,
                  key,
                  exercise,
                  repsVal
                );
              });

              const removedKeys = Object.keys(latestData.reps || {}).filter(
                (k) =>
                  k.startsWith(saveDateStr) &&
                  !savedKeys.includes(k) &&
                  (latestData.checkedExercises?.[k] || latestData.reps?.[k] != null)
              );
              if (removedKeys.length > 0) {
                payloadWithSetLogs = stripExerciseSetLogForKeys(payloadWithSetLogs, removedKeys);
              }

              await updateData(payloadWithSetLogs, { strict: true, sessionDay: saveDateStr });

              if (hasUnsavedExercises || hasUnsavedStretches) {
                replaceDraftWorkoutData(payloadWithSetLogs);
              }

              // ✅ NOUVEAU : Invalider le cache d'intensité pour cette date pour forcer le recalcul
              // Invalider de manière agressive pour être sûr
              if (intensityCache.current[saveDateStr]) {
                delete intensityCache.current[saveDateStr];
              }
              // Invalider aussi les variantes possibles au cas où
              const cacheKeysToDelete = Object.keys(intensityCache.current).filter(k => k.startsWith(saveDateStr));
              cacheKeysToDelete.forEach(k => delete intensityCache.current[k]);
              
              if (isDebugDate) {
                console.log('[DEBUG handleSave] Cache invalidé pour:', saveDateStr, 'et variantes');
              }
              
              // Nettoyer les états du formulaire
              setWorkout(null);
              setRepsData({});
              setCheckedExercises({});
              setWeightsData({});
              setWeightPerArmData({});
              setPerSetWeightsData({});
              setMarkedWeightedData({});
              setSelectedProgramId(null);
              setSelectedVariant(null);
              setWorkoutEntryTemplateDay(null);
              setShowCalendarExceptionalModal(false);
              
              // ✅ NOUVEAU : Déclencher un re-render pour que allData soit recalculé avec les nouvelles données
              setDataUpdateTrigger(prev => prev + 1);
              
              if (isDebugDate) {
                console.log('[DEBUG handleSave] dataUpdateTrigger incrémenté, allData sera recalculé');
              }
              
              // ✅ NOUVEAU : Attendre que le contexte soit mis à jour et que le re-render soit fait
              // On utilise plusieurs tentatives pour s'assurer que les données sont bien mises à jour
              const updateSelectedDate = (attempt = 0) => {
                // Récupérer les données fraîches depuis le contexte
                const freshData = getCurrentData();
                
                // ✅ CORRECTION : Vérifier que les données sauvegardées sont bien présentes dans freshData
                // Récupérer toutes les clés pour cette date dans freshData
                const freshDataRepsKeys = Object.keys(freshData.reps || {}).filter(k => k.startsWith(saveDateStr));
                const freshDataCheckedKeys = Object.keys(freshData.checkedExercises || {}).filter(k => k.startsWith(saveDateStr));
                const allKeysForDate = [...new Set([...freshDataRepsKeys, ...freshDataCheckedKeys])];
                
                // Vérifier si les clés sauvegardées sont présentes (ou si toutes les clés ont été supprimées)
                const savedKeysInFreshData = savedKeys.filter(key => {
                  return freshData.reps?.[key] !== undefined || freshData.checkedExercises?.[key] !== undefined;
                });
                
                // Si on a sauvegardé des clés, vérifier qu'elles sont présentes
                // Si on n'a pas sauvegardé de clés (tous exercices décochés), vérifier que les anciennes clés ont été supprimées
                const dataMatches = savedKeys.length > 0 
                  ? savedKeysInFreshData.length === savedKeys.length
                  : allKeysForDate.length === 0; // Si rien n'a été sauvegardé, vérifier que tout a été supprimé
                
                if (isDebugDate) {
                  console.log(`[DEBUG handleSave] Tentative ${attempt + 1}:`, {
                    savedKeys,
                    savedKeysInFreshData,
                    allKeysForDate,
                    freshDataRepsKeys,
                    freshDataCheckedKeys,
                    dataMatches
                  });
                }
                
                // Si les données correspondent (soit sauvegardées, soit supprimées), recalculer l'intensité
                if (dataMatches || attempt >= 4) {
                  // ✅ CORRECTION : Invalider le cache de manière agressive avant de recalculer
                  if (intensityCache.current[saveDateStr]) {
                    delete intensityCache.current[saveDateStr];
                  }
                  // Invalider aussi toutes les variantes possibles
                  const cacheKeysToDelete = Object.keys(intensityCache.current).filter(k => k.startsWith(saveDateStr));
                  cacheKeysToDelete.forEach(k => delete intensityCache.current[k]);
                  
                  if (isDebugDate) {
                    console.log(`[DEBUG handleSave] Cache invalidé avant recalcul (tentative ${attempt + 1})`);
                    console.log(`[DEBUG handleSave] Données fraîches avant recalcul:`, {
                      repsKeys: Object.keys(freshData.reps || {}).filter(k => k.startsWith(saveDateStr)),
                      checkedKeys: Object.keys(freshData.checkedExercises || {}).filter(k => k.startsWith(saveDateStr))
                    });
                  }
                  
                  // Recalculer l'intensité avec le snapshot fraîchement vérifié
                  const dayIntensity = getIntensityForDate(displayDate, freshData);
                  
                  if (isDebugDate) {
                    console.log(`[DEBUG handleSave] Intensité recalculée:`, {
                      completedCount: dayIntensity.completedCount,
                      reps: dayIntensity.reps,
                      level: dayIntensity.level
                    });
                  }
                  
                  // Créer un objet day similaire à celui utilisé dans generateMonthDays
                  const updatedDay = {
                    date: displayDate,
                    intensity: dayIntensity
                  };
                  
                  setSelectedDate(updatedDay);
                  setPanelMode('details');
                  setPanelDate(null);
                } else {
                  // Les données ne correspondent pas encore, réessayer après un délai
                  if (isDebugDate) {
                    console.log(`[DEBUG handleSave] Données pas encore synchronisées, nouvelle tentative dans 200ms...`);
                  }
                  setTimeout(() => updateSelectedDate(attempt + 1), 200);
                }
              };
              
              // Démarrer la mise à jour après un court délai pour laisser le temps au contexte de se mettre à jour
              setTimeout(() => updateSelectedDate(0), 200);
              })());

              showSuccess(t('calendar.workoutEntry.messages.saveSuccess', 'Séance enregistrée avec succès'));
            } catch (error) {
              console.error('[CalendarHeatmap] Erreur lors de la sauvegarde:', error);
              if (isSessionSaveTimeoutError(error)) {
                showError(
                  t(
                    'calendar.workoutEntry.messages.saveTimeout',
                    'La sauvegarde prend trop de temps. Réessaie ou rafraîchis la page.'
                  )
                );
              } else {
                showError(t('calendar.workoutEntry.messages.saveError', 'Erreur lors de la sauvegarde'));
              }
            } finally {
              setIsSaving(false);
            }
          };

          const calendarAdditionalExercises = Array.isArray(
            allDataForEntry?.dailyVariations?.[dateStr]?.additionalExercises
          )
            ? allDataForEntry.dailyVariations[dateStr].additionalExercises
            : [];

          const handleCalendarExceptionalComplete = async (exerciseId, actualReps, actualDuration) => {
            try {
              await markExceptionalExerciseComplete(exerciseId, actualReps, actualDuration, displayDate);
              showSuccess(t('today.messages.exceptionalExerciseCompleted'));
              setDataUpdateTrigger((p) => p + 1);
            } catch (error) {
              console.error('[CalendarHeatmap] Erreur complétion exercice exceptionnel:', error);
              showError(t('today.messages.errorCompleting'), {
                title: t('today.messages.completeFailed'),
                message: error.message || t('today.messages.errorMessage'),
                suggestions: [
                  t('today.messages.suggestions.checkExerciseExists'),
                  t('today.messages.suggestions.tryAgain')
                ]
              });
            }
          };

          const handleCalendarExceptionalRemove = async (exerciseId) => {
            const confirmed = window.confirm(
              t('today.confirmations.removeExceptionalExercise')
            );
            if (!confirmed) return;
            try {
              await removeExceptionalExercise(exerciseId, displayDate);
              showSuccess(t('today.messages.exceptionalExerciseRemoved'));
              setDataUpdateTrigger((p) => p + 1);
            } catch (error) {
              console.error('[CalendarHeatmap] Erreur suppression exercice exceptionnel:', error);
              showError(t('today.messages.errorRemoving'), {
                title: t('today.messages.removeFailed'),
                message: error.message || t('today.messages.errorMessage'),
                suggestions: [
                  t('today.messages.suggestions.checkExerciseExists'),
                  t('today.messages.suggestions.tryAgain')
                ]
              });
            }
          };
          
          return (
            <div className="overflow-hidden rounded-xl border-2 border-blue-500/55 bg-black">
              {/* En-tête fixe */}
              <div className="sticky top-0 z-10 border-b border-blue-500/50 bg-black/95 px-6 py-4 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-lg font-bold text-sky-50">
                      {t('calendar.workoutEntry.title', 'Saisie de séance - {{date}}', { date: formattedDate })}
                    </h3>
                  </div>
                  <button
                    onClick={() => {
                      setPanelMode('details');
                      setPanelDate(null);
                      setWorkout(null);
                      setRepsData({});
                      setCheckedExercises({});
                      setWeightsData({});
                      setWeightPerArmData({});
                      setPerSetWeightsData({});
                      setMarkedWeightedData({});
                      setSelectedProgramId(null);
                      setSelectedVariant(null);
                      setWorkoutEntryTemplateDay(null);
                      setShowCalendarExceptionalModal(false);
                    }}
                    className="ml-4 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded text-2xl leading-none text-sky-500 transition-colors hover:bg-slate-950 hover:text-sky-50"
                    aria-label="Fermer"
                  >
                    ×
                  </button>
                </div>
              </div>
              
              {/* Contenu scrollable */}
              <div className="max-h-[calc(100vh-300px)] space-y-6 overflow-y-auto px-6 py-6">
                {/* Sélection du programme */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-300">
                    {t('calendar.workoutEntry.program.label', 'Programme')}
                  </label>
                  <select
                    value={selectedProgramId || ''}
                    onChange={(e) => {
                      setSelectedProgramId(e.target.value);
                      setSelectedVariant(null); // Réinitialiser la variante quand on change de programme
                    }}
                    disabled={isSaving}
                    className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:opacity-50 transition-all"
                  >
                    <option value="">{t('calendar.workoutEntry.program.select', 'Sélectionner un programme')}</option>
                    {availablePrograms.map(program => (
                      <option key={program.id} value={program.id}>
                        {program.name} {program.isActive ? `(${t('calendar.workoutEntry.program.active', 'Actif')})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedProgramId && (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">
                      {t('calendar.workoutEntry.templateDay.label', 'Jour du programme (modèle)')}
                    </label>
                    <p className="text-xs text-sky-300/75 leading-relaxed">
                      {t(
                        'calendar.workoutEntry.templateDay.hint',
                        'Les exercices affichés viennent du jour choisi. Les coches et reps sont enregistrées pour la date du calendrier ({{calendarDay}}).',
                        { calendarDay: formattedDate }
                      )}
                    </p>
                    <select
                      value={templateDayName}
                      onChange={(e) => {
                        setWorkoutEntryTemplateDay(e.target.value);
                        setSelectedVariant(null);
                      }}
                      disabled={isSaving}
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:opacity-50 transition-all"
                    >
                      {programDayOptions.map((dKey) => (
                        <option key={dKey} value={dKey}>
                          {t(`calendar.workoutEntry.weekdays.${dKey}`, dKey)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                
                {/* ✅ NOUVEAU : Sélection de la variante (Maison / Salle Semaine A / Salle Semaine B) */}
                {selectedProgramId && availableVariants.length > 0 && (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">
                      {t('calendar.workoutEntry.variant.label', 'Variante')}
                    </label>
                    <select
                      value={effectiveVariant || ''}
                      onChange={(e) => setSelectedVariant(e.target.value)}
                      disabled={isSaving}
                      className="w-full px-4 py-3 bg-slate-900/50 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:opacity-50 transition-all"
                    >
                      {availableVariants.map(variant => (
                        <option key={variant.id} value={variant.id}>
                          {variant.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                
                {/* Titre du workout */}
                {currentWorkout && currentWorkout.name && (
                  <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-lg px-4 py-3">
                    <h4 className="text-emerald-300 font-semibold text-base">
                      {currentWorkout.name}
                    </h4>
                  </div>
                )}
                
                {/* Liste des exercices */}
                {currentWorkout && currentWorkout.exercices && currentWorkout.exercices.length > 0 ? (
                  <div className="space-y-3">
                    <h4 className="text-white font-medium text-sm uppercase tracking-wide mb-4">
                      {t('calendar.workoutEntry.exercises.title', 'Exercices')}
                    </h4>
                    <div className="space-y-2">
                      {currentWorkout.exercices.map((exercise) => {
                        const exerciseId = exercise.id;
                        const currentReps = repsData[exerciseId] || '';
                        const isChecked = checkedExercises[exerciseId] || false;
                        const weightUiMode = getExerciseWeightUiMode(exercise);
                        const markedWeighted = markedWeightedData[exerciseId] === true;
                        const showWeightField = exerciseShowsWeightField(exercise, markedWeighted);
                        const weightStr = showWeightField ? (weightsData[exerciseId] || '') : '';
                        const setWeightsRow = showWeightField ? (perSetWeightsData[exerciseId] || null) : null;
                        const exerciseUnit = detectExerciseUnit(exercise);
                        const inputPlaceholder =
                          exerciseUnit?.unit === 'sec' ? 'Sec' : exerciseUnit?.unit === 'min' ? 'Min' : 'Reps';
                        const inputLabel =
                          exerciseUnit?.unit === 'sec' ? 'sec' : exerciseUnit?.unit === 'min' ? 'min' : 'Reps';
                        
                        return (
                          <div 
                            key={exerciseId} 
                            className={`flex flex-col gap-3 p-4 rounded-lg border transition-all ${
                              isChecked 
                                ? 'bg-emerald-900/20 border-emerald-500/50' 
                                : 'bg-slate-900/50 border-slate-700 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <button
                                type="button"
                                onClick={() => handleToggleCheck(exerciseId, exercise)}
                                disabled={isSaving}
                                className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-all mt-0.5 ${
                                  isChecked
                                    ? 'bg-emerald-500 border-emerald-500 shadow-lg shadow-emerald-500/50'
                                    : 'bg-slate-800 border-slate-600 hover:border-slate-500 hover:bg-slate-700'
                                } disabled:opacity-50`}
                                aria-label={isChecked ? 'Décocher' : 'Cocher'}
                              >
                                {isChecked && <Check size={12} className="text-white" />}
                              </button>
                              
                              <div className="flex-1 min-w-0 space-y-1">
                                <h5 className={`font-medium text-sm ${
                                  isChecked ? 'text-emerald-200' : 'text-white'
                                }`}>
                                  {exercise.name}
                                </h5>
                                <div className="flex items-center gap-2 text-xs text-slate-400">
                                  <span className="bg-slate-800/50 px-2 py-0.5 rounded">
                                    {exercise.series}
                                  </span>
                                  {exercise.materiel && (
                                    <span className="text-slate-500">
                                      • {exercise.materiel}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-3 border-t border-slate-700/60 pt-3 pl-8">
                              <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
                                <div className="flex items-center gap-1">
                                  {exerciseUnit?.isTimeBased ? (
                                    <ExerciseTimeInput
                                      unit={exerciseUnit.unit === 'min' ? 'min' : 'sec'}
                                      value={currentReps}
                                      onChange={(next) =>
                                        handleRepsChange(exerciseId, next === '' ? '' : String(next))
                                      }
                                      disabled={isSaving}
                                    />
                                  ) : (
                                    <>
                                      <Input
                                        type="number"
                                        placeholder={inputPlaceholder}
                                        value={currentReps}
                                        onChange={(e) => handleRepsChange(exerciseId, e.target.value)}
                                        onFocus={() => handleInputFocus(exerciseId, exercise)}
                                        disabled={isSaving}
                                        className={`w-20 text-center font-semibold ${
                                          isChecked 
                                            ? 'bg-emerald-600/30 border-emerald-500 text-emerald-200 focus:ring-emerald-500' 
                                            : 'bg-slate-800/50 border-slate-600 text-white'
                                        }`}
                                        min="0"
                                        max="999"
                                      />
                                      <span className="text-slate-400 text-xs whitespace-nowrap">{inputLabel}</span>
                                    </>
                                  )}
                                </div>
                                {weightUiMode?.mode === 'optional' && (
                                  <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                                    <Checkbox
                                      checked={markedWeighted}
                                      onChange={(e) =>
                                        handleMarkedWeightedChange(exerciseId, e.target.checked)
                                      }
                                      className="scale-90 text-violet-400"
                                      name={`cal_weighted_${exerciseId}`}
                                      disabled={isSaving}
                                    />
                                    {t('today.exercises.optionalWeighted', 'Lesté')}
                                  </label>
                                )}
                                {showWeightField && (
                                  <div className="flex items-center gap-1">
                                    <Input
                                      type="text"
                                      inputMode="decimal"
                                      placeholder={t('today.exercises.weightPlaceholder', 'Poids')}
                                      value={weightStr}
                                      onChange={(e) => handleWeightChange(exerciseId, e.target.value)}
                                      onFocus={() => handleWeightInputFocus(exerciseId, exercise)}
                                      disabled={isSaving}
                                      className={`w-[4.5rem] text-center ${
                                        isChecked
                                          ? 'bg-emerald-600/30 border-emerald-500 text-emerald-200'
                                          : 'bg-slate-800/50 border-slate-600 text-white'
                                      }`}
                                    />
                                    <span className="text-slate-400 text-xs whitespace-nowrap">
                                      {t('today.exercises.weightUnit', 'kg')}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {showWeightField && exerciseIsDumbbellEquipment(exercise) && (
                                <label className="flex items-start gap-3 text-sm text-slate-400 cursor-pointer max-w-xl">
                                  <Checkbox
                                    checked={!!weightPerArmData[exerciseId]}
                                    onChange={(e) => handleWeightPerArmChange(exerciseId, e.target.checked)}
                                    className="text-teal-400 mt-0.5 shrink-0"
                                    name={`cal_per_arm_${exerciseId}`}
                                    disabled={isSaving}
                                  />
                                  <span className="leading-snug">{t('today.exercises.weightPerArm')}</span>
                                </label>
                              )}

                              {showWeightField && inferDefaultSetCount(exercise, 0) > 1 && (
                                <div className="flex flex-col gap-2 w-full min-w-0">
                                  {setWeightsRow ? (
                                    <>
                                      <div className="flex flex-wrap gap-x-3 gap-y-2 items-end">
                                        {setWeightsRow.map((sw, idx) => (
                                          <div
                                            key={`${exerciseId}_setw_${idx}`}
                                            className="flex items-center gap-1.5 shrink-0"
                                          >
                                            <span className="text-slate-400 text-xs font-medium whitespace-nowrap">
                                              S{idx + 1}
                                            </span>
                                            <Input
                                              type="text"
                                              inputMode="decimal"
                                              value={sw != null ? String(sw) : ''}
                                              onChange={(e) =>
                                                handleSetWeightAtIndex(exerciseId, idx, e.target.value, exercise)
                                              }
                                              disabled={isSaving}
                                              className={`w-16 text-center text-sm ${
                                                isChecked
                                                  ? 'bg-emerald-600/30 border-emerald-500 text-emerald-200'
                                                  : 'bg-slate-800/50 border-slate-600 text-white'
                                              }`}
                                            />
                                            <span className="text-slate-400 text-xs whitespace-nowrap">
                                              {t('today.exercises.weightUnit', 'kg')}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => clearSetWeightsForExercise(exerciseId)}
                                        disabled={isSaving}
                                        className="text-left text-xs text-teal-500 hover:text-teal-300 underline w-fit"
                                      >
                                        {t('today.exercises.perSetReset')}
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => initSetWeightsFromSeries(exerciseId, exercise)}
                                      disabled={isSaving}
                                      className="text-left text-xs text-teal-500 hover:text-teal-300 underline w-fit"
                                    >
                                      {t('today.exercises.perSetOpen')}
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : currentWorkout ? (
                  <div className="text-center py-12 text-slate-400">
                    <p className="text-sm">{t('calendar.workoutEntry.noExercises', 'Aucun exercice prévu pour ce jour')}</p>
                  </div>
                ) : selectedProgramId ? (
                  <div className="text-center py-12 text-slate-400">
                    <p className="text-sm">{t('calendar.workoutEntry.loading', 'Chargement...')}</p>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <p className="text-sm">{t('calendar.workoutEntry.selectProgram', 'Veuillez sélectionner un programme')}</p>
                  </div>
                )}

                {selectedProgramId && selectedProgramId !== 'default' && (
                  <CircuitsDaySection
                    embedded
                    dayName={templateDayName}
                    dateStr={dateStr}
                    program={programs?.find((p) => p.id === selectedProgramId) || null}
                    title={t('calendar.workoutEntry.circuits.title', 'Circuits prévus')}
                    hint={t('calendar.workoutEntry.circuits.hint', {
                      calendarDay: formattedDate
                    })}
                  />
                )}

                {calendarAdditionalExercises.length > 0 && (
                  <div className="space-y-3 border-t border-amber-500/35 pt-4">
                    <h4 className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                      <span>⭐</span>
                      {t('today.exercises.exceptionalTitle', 'Exercices Exceptionnels')}
                    </h4>
                    <div className="space-y-2">
                      {calendarAdditionalExercises.map((exercise) => {
                        const isCompleted = exercise.completed || false;
                        return (
                          <div
                            key={exercise.id}
                            className="flex items-center gap-3 rounded-lg border border-amber-500/35 bg-slate-900/50 p-4 ring-1 ring-slate-700/40"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 font-medium text-white">
                                <span className="truncate">{exercise.name}</span>
                                <span className="shrink-0 rounded-full bg-amber-500/25 px-2 py-0.5 text-xs text-amber-100">
                                  {t('today.exercises.exceptional', 'Exceptionnel')}
                                </span>
                              </div>
                              <div className="mt-1 text-sm text-slate-400">
                                {exercise.type === 'reps' ? (
                                  <>
                                    {exercise.series} {t('today.exercises.series')}
                                    {exercise.repsPerSeries && exercise.repsPerSeries.length > 0 && (
                                      <span className="ml-2">
                                        ({exercise.repsPerSeries.join(' + ')} {t('today.exercises.reps')})
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    {exercise.duration
                                      ? `${Math.floor(exercise.duration / 60)}min ${exercise.duration % 60}s`
                                      : t('today.exercises.duration')}
                                  </>
                                )}
                                {exercise.materiel && ` • ${exercise.materiel}`}
                                {exercise.notes && ` • ${exercise.notes}`}
                              </div>
                              {exercise.completed && (
                                <div className="mt-1 text-xs text-emerald-300">
                                  {exercise.type === 'reps' && exercise.totalReps ? (
                                    t('today.exercises.completedWithReps', { reps: exercise.totalReps })
                                  ) : exercise.type === 'duration' && exercise.actualDuration ? (
                                    t('today.exercises.completedWithDuration', {
                                      minutes: Math.floor(exercise.actualDuration / 60),
                                      seconds: exercise.actualDuration % 60
                                    })
                                  ) : (
                                    t('today.exercises.completedSimple')
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <Checkbox
                                checked={isCompleted}
                                onChange={() => {
                                  if (!isCompleted) {
                                    if (exercise.type === 'reps') {
                                      handleCalendarExceptionalComplete(
                                        exercise.id,
                                        exercise.repsPerSeries
                                      );
                                    } else {
                                      handleCalendarExceptionalComplete(
                                        exercise.id,
                                        null,
                                        exercise.duration
                                      );
                                    }
                                  }
                                }}
                                className="text-amber-400"
                                name={`cal_exceptional_${exercise.id}`}
                                disabled={isSaving}
                              />
                              <button
                                type="button"
                                onClick={() => handleCalendarExceptionalRemove(exercise.id)}
                                className="rounded-lg border border-slate-600 bg-slate-800/80 p-2 text-slate-200 transition-colors hover:border-rose-500/50 hover:bg-rose-950/30 hover:text-rose-100"
                                title={t('today.exercises.removeExceptionalTitle')}
                                disabled={isSaving}
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="border-t border-slate-700 pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowCalendarExceptionalModal(true)}
                    disabled={isSaving}
                    className="w-full border border-amber-500/40 text-amber-100 hover:bg-amber-950/25"
                    icon={Plus}
                  >
                    {t('today.exercises.addExceptional')}
                  </Button>
                </div>

                <AddExceptionalExerciseModal
                  isOpen={showCalendarExceptionalModal}
                  onClose={() => setShowCalendarExceptionalModal(false)}
                  targetDate={displayDate}
                />
              </div>
              
              {/* Footer fixe avec les boutons */}
              <div className="sticky bottom-0 bg-slate-800/95 backdrop-blur-sm border-t border-slate-700 px-6 py-4 z-10">
                <div className="flex gap-3">
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={() => {
                      setPanelMode('details');
                      setPanelDate(null);
                      setWorkout(null);
                      setRepsData({});
                      setCheckedExercises({});
                      setWeightsData({});
                      setWeightPerArmData({});
                      setPerSetWeightsData({});
                      setMarkedWeightedData({});
                      setSelectedProgramId(null);
                      setSelectedVariant(null);
                      setWorkoutEntryTemplateDay(null);
                      setShowCalendarExceptionalModal(false);
                    }}
                    disabled={isSaving}
                    className="flex-1"
                  >
                    {t('common.cancel', 'Annuler')}
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleSave}
                    disabled={isSaving || !currentWorkout}
                    icon={Save}
                    className="flex-1"
                    loading={isSaving}
                  >
                    {t('common.save', 'Sauvegarder')}
                  </Button>
                </div>
              </div>
            </div>
          );
        }

        if (variant === 'apprentissage' && selectedDate && panelMode === 'details') {
          const bd = selectedDate.intensity?.bookData;
          const entries = bd?.entries || [];
          return (
            <div className={`${heatmapModuleShell(variant, isSidebarEmbed, 'wide')} space-y-4`}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold text-emerald-50">
                  {formatLocaleDate(selectedDate.date, {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  className="text-emerald-300/80 hover:text-emerald-100 text-2xl leading-none"
                >
                  ×
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-black border-2 border-emerald-500/50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-emerald-100">{bd?.sessions ?? 0}</div>
                  <div className="text-xs text-emerald-300/70">Sessions</div>
                </div>
                <div className="bg-black border-2 border-emerald-500/50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-emerald-100">{bd?.minutes ?? 0} min</div>
                  <div className="text-xs text-emerald-300/70">Temps total</div>
                </div>
                <div className="bg-black border-2 border-emerald-500/50 rounded-lg p-3 text-center md:col-span-2">
                  <div className="text-2xl font-bold text-emerald-100">{bd?.uniqueBooks ?? 0}</div>
                  <div className="text-xs text-emerald-300/70">Matières / sujets touchés</div>
                </div>
              </div>
              {entries.length > 0 ? (
                <div>
                  <h4 className="text-emerald-200 font-medium mb-2">Sessions enregistrées</h4>
                  <ul className="space-y-2">
                    {entries.map((row, idx) => (
                      <li
                        key={`${row.sessionId || idx}`}
                        className="flex justify-between gap-2 bg-black border border-emerald-500/45 rounded-lg px-3 py-2 text-sm"
                      >
                        <span className="text-emerald-50 font-medium truncate">{row.bookTitle}</span>
                        <span className="text-emerald-200/80 shrink-0">
                          {row.durationMinutes || 0} min
                          {row.startTime ? ` · ${row.startTime}` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-emerald-200/65 text-sm">Aucune session d&apos;étude ce jour.</p>
              )}
            </div>
          );
        }

        if (variant === 'quests' && selectedDate && panelMode === 'details') {
          const qd = selectedDate.intensity?.questData;
          return (
            <div className={`${heatmapModuleShell(variant, isSidebarEmbed, 'wide')} space-y-4`}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-bold text-white">
                  {formatLocaleDate(selectedDate.date, {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  className="text-slate-400 hover:text-white text-2xl leading-none"
                >
                  ×
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-black/90 border border-amber-500/35 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-amber-50">{qd?.completedUnique ?? 0}</div>
                  <div className="text-xs text-amber-200/55">Quêtes cochées (uniques)</div>
                </div>
                <div className="bg-black/90 border border-amber-500/35 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-amber-50">{qd?.scheduledTotal ?? 0}</div>
                  <div className="text-xs text-amber-200/55">Prévues ce jour</div>
                </div>
                <div className="bg-black/90 border border-amber-500/35 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-amber-50">{qd?.minutesOccupied ?? 0} min</div>
                  <div className="text-xs text-amber-200/55">Temps occupé (durées param.)</div>
                </div>
                <div className="bg-black/90 border border-amber-500/35 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-amber-300">{qd?.xpTotal ?? 0}</div>
                  <div className="text-xs text-amber-200/55">XP ce jour</div>
                </div>
              </div>
              {qd?.completedRows?.length > 0 && (
                <div>
                  <h4 className="text-white font-medium mb-2">Validations</h4>
                  <ul className="space-y-2">
                    {qd.completedRows.map((row, idx) => (
                      <li
                        key={`${row.queteId}-${idx}`}
                        className="flex justify-between gap-2 bg-black/80 border border-amber-600/30 rounded-lg px-3 py-2 text-sm"
                      >
                        <span className="text-white font-medium truncate">{row.nom}</span>
                        <span className="text-slate-300 shrink-0">
                          {row.dureeMinutes} min · {row.xp} XP
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {qd?.scheduledNotDone?.length > 0 && (
                <div>
                  <h4 className="text-slate-300 font-medium mb-2 text-sm">Prévues mais non cochées</h4>
                  <ul className="space-y-1">
                    {qd.scheduledNotDone.map((row) => (
                      <li
                        key={row.queteId}
                        className="text-slate-400 text-xs flex justify-between gap-2"
                      >
                        <span className="truncate">{row.nom}</span>
                        <span className="shrink-0">{row.dureeMinutes} min</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {!qd?.completedRows?.length && !qd?.scheduledNotDone?.length && (
                <p className="text-slate-400 text-sm">Aucune quête prévue ni cochée ce jour.</p>
              )}
            </div>
          );
        }

        if (variant === 'books' && selectedDate && panelMode === 'details') {
          const bd = selectedDate.intensity?.bookData;
          const ds = getDateStr(selectedDate.date);
          const booksList = booksCalendarContext?.books || [];
          const covers = booksCalendarContext?.coverUrls || {};
          const df = booksCalendarContext?.dayFeedbacks?.[ds];
          return (
            <div className={heatmapModuleShell(variant, isSidebarEmbed, 'wide')}>
              <BooksCalendarDayDetailPanel
                dateStr={ds}
                heading={formatLocaleDate(selectedDate.date, {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
                onClose={() => setSelectedDate(null)}
                bd={bd}
                books={booksList}
                coverUrls={covers}
                dayFeedback={df}
                onSaveDayFeedback={booksCalendarContext?.setDayFeedback}
                onUpdateBookSession={booksCalendarContext?.onUpdateBookSession}
              />
            </div>
          );
        }
        
        // MODE DETAILS : Afficher les détails du jour (code existant)
        if (selectedDate && panelMode === 'details') {
          const selectedDateStr = getDateStr(selectedDate.date);
          const enduranceDay = collectEnduranceSessionsForCalendarDay(allData, selectedDateStr);
          const garminByEnduranceId = new Map();
          (garminData?.activities?.cardio || []).forEach((act) => {
            const k = act?.garminId ?? act?.id;
            if (k != null && String(k) !== '') garminByEnduranceId.set(String(k), act);
          });
          const dailyMetrics = garminData?.dailyMetrics?.[selectedDateStr];
          const manualSel = normalizeManualDailyWalkByDate(allData?.enduranceData?.manualDailyWalkByDate)[
            selectedDateStr
          ];
          const mergedDetailSteps = mergedStepsFromDaily(dailyMetrics, manualSel?.steps ?? 0);
          const swimming = (garminData?.activities?.swimming || []).filter(a => a.date === selectedDateStr);
          const jumpRope = (garminData?.activities?.jumpRope || []).filter(a => a.date === selectedDateStr);
          const cardio = (garminData?.activities?.cardio || []).filter(a => a.date === selectedDateStr);
          const garminRecapRows = buildCalendarDayAllRecapRows({
            garminData,
            workoutData: allData,
            dateStr: selectedDateStr,
            manualSteps: manualSel?.steps ?? 0,
            intensity: selectedDate.intensity,
            programs: Array.isArray(programs) ? programs : [],
            classificationCtx: runningClassificationCtx,
            nutritionMeals: nutritionMealsByDate[selectedDateStr] || null,
            t
          });
          // ✅ NOUVEAU : Récupérer la justification pour ce jour
          const justification = selectedDate.intensity?.justification || getDayJustification(allData, selectedDateStr);
          const recordedEffortOnDay = !calendarDayHasEmptyWorkoutStats(selectedDate.intensity);
          const showMinimalDayView =
            !recordedEffortOnDay &&
            (!!justification ||
              calendarDayUsesMinimalDetailView(
                selectedDate.intensity,
                allData,
                selectedDateStr
              ));
          const canJustifyThisDay = shouldOfferDayJustificationInDetail(
            selectedDate.intensity,
            allData,
            selectedDateStr
          );

          const openWorkoutEntryFromDayDetail = () => {
            setPanelMode('workout-entry');
            setPanelDate(selectedDate.date);
            setSelectedDate(null);
          };
          const openJustificationModalFromDayDetail = () => {
            setJustificationModalDate(selectedDate.date);
          };
          const dayQuickActionsProps = {
            dateStr: selectedDateStr,
            selectedDate,
            intensity: selectedDate.intensity,
            workoutData: allData,
            garminData,
            updateData,
            t,
            justification,
            onOpenWorkoutEntry: openWorkoutEntryFromDayDetail,
            onJustifyAbsence: canJustifyThisDay ? openJustificationModalFromDayDetail : null,
            onModifyJustification: justification ? openJustificationModalFromDayDetail : null
          };

          const dayStrengthScore =
            variant === 'sport'
              ? computeCalendarDayStrengthScore(
                  selectedDateStr,
                  allData,
                  getExerciseNameById,
                  strengthScoreRefs
                )
              : { score: null, criteria: [] };
          const dayHolisticScore =
            variant === 'sport'
              ? computeCalendarDayHolisticScore({
                  dateStr: selectedDateStr,
                  workoutData: allData,
                  garminData,
                  getExerciseNameById,
                  strengthRefs: strengthScoreRefs,
                  programs: Array.isArray(programs) ? programs : [],
                  nutritionMeals: nutritionMealsByDate[selectedDateStr] || null,
                  progressEntries: allData?.progressEntries
                })
              : { score: null, criteria: [] };

          const scrollToHolisticDetail = () => {
            const el = holisticDetailRef.current;
            if (el?.scrollIntoView) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          };

          const dayBadgeDetails =
            variant === 'sport'
              ? calendarBadgeDetailsForDate(selectedDateStr, calendarDayBadges)
              : [];
          
          // Calculer les ajustements Garmin pour cette date
          let garminAdjustments = null;
          if (garminData && (selectedDate.intensity?.level ?? 0) > 0) {
            const workoutIntensity = {
              level: selectedDate.intensity.level,
              duration: selectedDate.intensity.duration,
              reps: selectedDate.intensity.reps
            };
            const adjusted = calculateDayIntensityWithGarmin(selectedDateStr, workoutIntensity, garminData);
            if (adjusted.multiplier !== 1.0) {
              garminAdjustments = adjusted;
            }
          }

          return (
            <div
              id="calendar-scorebook-day-panel"
              className={
                isSportScorebook
                  ? 'calendar-scorebook-day-panel calendar-scorebook-panel space-y-5 overflow-hidden'
                  : 'space-y-6 rounded-xl border-2 border-blue-500/55 bg-black p-6'
              }
            >
            {/* En-tête */}
            <div
              className={
                isSportScorebook
                  ? 'calendar-scorebook-dp-top flex items-center justify-between gap-3 px-5 pt-4'
                  : 'mb-4 flex items-center justify-between'
              }
            >
              <h3
                className={
                  isSportScorebook
                    ? 'calendar-scorebook-title flex-1 text-[clamp(1.35rem,2.4vw,2rem)] capitalize'
                    : 'text-lg font-bold text-sky-50'
                }
              >
                {formatLocaleDate(selectedDate.date, { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </h3>
              <button
                onClick={() => setSelectedDate(null)}
                className={
                  isSportScorebook
                    ? 'calendar-scorebook-ib'
                    : 'text-2xl leading-none text-sky-500 hover:text-sky-50'
                }
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            {isSportScorebook ? (
              <div className="calendar-scorebook-dp-tabs px-5 pb-2" role="tablist" aria-label="Détail du jour">
                <div className="calendar-scorebook-seg w-full" style={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: '1fr' }}>
                  {[
                    ['res', t('calendar.heatmap.dayTabs.resume', 'Résumé')],
                    ['sea', t('calendar.heatmap.dayTabs.session', 'Séance')],
                    ['def', t('calendar.heatmap.dayTabs.challenges', 'Défis')],
                    ['not', t('calendar.heatmap.dayTabs.notes', 'Notes')],
                    ['xp', 'XP']
                  ].map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={dayPanelTab === k}
                      className={`calendar-scorebook-seg-btn${dayPanelTab === k ? ' is-active' : ''}`}
                      onClick={() => {
                        setDayPanelTab(k);
                        if (k !== 'res') setRecapDetailRow(null);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className={isSportScorebook ? 'calendar-scorebook-dp-body space-y-5 px-5 pb-5' : 'contents'}>
            
            {(dayPanelTab === 'res' || !isSportScorebook) && championDetail && selectedDateStr === championDayDate && !showMinimalDayView ? (
              <div className="mb-4 rounded-lg border-2 border-amber-500/50 bg-amber-950/30 p-4">
                <div className="mb-2 flex items-center gap-2 font-semibold text-amber-200">
                  <Crown className="h-5 w-5 text-amber-300" aria-hidden />
                  Meilleur jour — vs moyenne des autres jours actifs
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm text-amber-50/95">
                  <div>
                    Reps : <strong>{championDetail.breakdown.reps}</strong>{' '}
                    <span className="text-amber-400">
                      ({formatPctVsAverage(championDetail.vsAverage?.reps)})
                    </span>
                  </div>
                  <div>
                    Volume : <strong>{championDetail.breakdown.volumeKg} kg</strong>{' '}
                    <span className="text-amber-400">
                      ({formatPctVsAverage(championDetail.vsAverage?.volumeKg)})
                    </span>
                  </div>
                  <div>
                    Exercices : <strong>{championDetail.breakdown.exercises}</strong>{' '}
                    <span className="text-amber-400">
                      ({formatPctVsAverage(championDetail.vsAverage?.exercises)})
                    </span>
                  </div>
                  <div>
                    Endurance : <strong>{championDetail.breakdown.enduranceMinutes} min</strong>{' '}
                    <span className="text-amber-400">
                      ({formatPctVsAverage(championDetail.vsAverage?.enduranceMinutes)})
                    </span>
                  </div>
                  <div>
                    Course : <strong>{championDetail.breakdown.runningKm} km</strong>{' '}
                    <span className="text-amber-400">
                      ({formatPctVsAverage(championDetail.vsAverage?.runningKm)})
                    </span>
                  </div>
                  <div>
                    Kcal journée : <strong>{championDetail.breakdown.activeKcal}</strong>{' '}
                    <span className="text-amber-400">
                      ({formatPctVsAverage(championDetail.vsAverage?.activeKcal)})
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            {/* ✅ NOUVEAU : Bandeau de justification si le jour est justifié */}
            {(dayPanelTab === 'res' || !isSportScorebook) && justification && (
              <div className={`mb-4 flex items-start gap-3 rounded-lg border-2 p-4 ${JUSTIFICATION_COLORS[justification.reason] || JUSTIFICATION_COLORS[JUSTIFICATION_REASONS.AUTRE]} ${JUSTIFICATION_TEXT[justification.reason] || JUSTIFICATION_TEXT[JUSTIFICATION_REASONS.AUTRE]}`}>
                <span className="text-2xl" aria-hidden="true">{JUSTIFICATION_ICONS[justification.reason] || '❓'}</span>
                <div className="flex-1">
                  <div className="mb-1 font-semibold">
                    {t(`justification.${justification.reason}`) || t('justification.autre')}
                  </div>
                  {justification.note && (
                    <div className="text-sm opacity-90">
                      {justification.note}
                    </div>
                  )}
                </div>
              </div>
            )}

            {(dayPanelTab === 'res' || !isSportScorebook) && dayBadgeDetails.length > 0 && !showMinimalDayView ? (
              <CalendarDayBadgesExplainer badgeDetails={dayBadgeDetails} t={t} />
            ) : null}

            {(dayPanelTab === 'res' || !isSportScorebook) && !showMinimalDayView ? (
              <CalendarDayWeightBanner weightKg={dayHolisticScore?.weight?.weightKg} t={t} />
            ) : null}

            {(dayPanelTab === 'res' || !isSportScorebook) &&
            variant === 'sport' &&
            dayHolisticScore?.score != null &&
            !showMinimalDayView ? (
              <CalendarDayHolisticScoreChip
                score={dayHolisticScore.score}
                onScrollToDetail={() => {
                  setDayPanelTab('not');
                  requestAnimationFrame(() => scrollToHolisticDetail());
                }}
                t={t}
                stats={
                  selectedDate?.intensity
                    ? [
                        [
                          selectedDate.intensity.reps ?? 0,
                          t('calendar.heatmap.dayDetails.totalReps', 'Répétitions totales')
                        ],
                        [
                          selectedDate.intensity.completedCount ?? 0,
                          t('calendar.heatmap.dayDetails.classicExercises', 'Exercices classiques')
                        ],
                        [
                          `${selectedDate.intensity.duration ?? 0}min`,
                          t('calendar.heatmap.dayDetails.totalDuration', 'Durée totale')
                        ],
                        [
                          getIntensityLabel(selectedDate.intensity.level),
                          t('calendar.heatmap.dayDetails.globalIntensity', 'Intensité globale')
                        ]
                      ]
                    : null
                }
              />
            ) : null}

            {(dayPanelTab === 'res' || !isSportScorebook) &&
            nutritionMealsByDate[selectedDateStr]?.length > 0 &&
            !showMinimalDayView ? (
              <CalendarDayNutritionSummary
                meals={nutritionMealsByDate[selectedDateStr]}
                onOpenNutrition={
                  typeof setActiveTab === 'function' ? () => setActiveTab('nutrition') : undefined
                }
                t={t}
              />
            ) : null}

            {(dayPanelTab === 'res' || !isSportScorebook) && garminRecapRows.length > 0 ? (
              <div className="space-y-2">
                {recapDetailRow ? (
                  <CalendarDayRecapDetailPanel
                    row={recapDetailRow}
                    dateStr={selectedDateStr}
                    garminData={garminData}
                    workoutData={allData}
                    intensity={selectedDate.intensity}
                    programs={Array.isArray(programs) ? programs : []}
                    language={language}
                    t={t}
                    updateData={updateData}
                    onBack={() => setRecapDetailRow(null)}
                  />
                ) : (
                  <>
                    <h4 className="calendar-scorebook-label text-sm font-medium">
                      {t('calendar.heatmap.dayRecap.title', 'Récap du jour')}
                    </h4>
                    <CalendarGarminDayRecap
                      rows={garminRecapRows}
                      onRowClick={(row) => {
                        if (isSportScorebook && row?.kind === 'workout') {
                          setDayPanelTab('sea');
                          setRecapDetailRow(null);
                          requestAnimationFrame(() => {
                            exerciseDetailRef.current?.scrollIntoView?.({
                              behavior: 'smooth',
                              block: 'start'
                            });
                          });
                          return;
                        }
                        setRecapDetailRow(row);
                      }}
                    />
                  </>
                )}
              </div>
            ) : (dayPanelTab === 'res' || !isSportScorebook) && showMinimalDayView ? (
              <div className="rounded-lg border border-[color:var(--csb-line)] bg-[color:var(--csb-surface)] p-4 text-sm text-[color:var(--csb-lbl)]">
                {t(
                  'calendar.heatmap.dayRecap.noWellnessData',
                  'Aucune donnée Garmin pour ce jour (sommeil, pas, fréquence cardiaque…). Tu peux compléter tes pas manuellement ci-dessous.'
                )}
              </div>
            ) : null}

            {dayPanelTab === 'xp' && isSportScorebook ? (
              <div className="calendar-scorebook-xp-slot">
                <CalendarXpInsightsPanel />
              </div>
            ) : null}
            {!isSportScorebook && variant === 'sport' && !showMinimalDayView && !recapDetailRow ? (
              <CalendarXpInsightsPanel />
            ) : null}

            {/* Statistiques d'entraînement — onglet Séance (ou panneau classique hors scorebook) */}
            {(dayPanelTab === 'sea' || !isSportScorebook) && !showMinimalDayView && (
              <div id="calendar-day-exercise-detail" ref={exerciseDetailRef} className="scroll-mt-28">
                <h4
                  className={
                    isSportScorebook
                      ? 'calendar-scorebook-heading mb-3 flex items-center gap-2 text-lg'
                      : 'mb-3 flex items-center font-medium text-sky-100'
                  }
                >
                  <Activity className="mr-2" size={16} />
                  {t('calendar.heatmap.dayDetails.workoutStats')}
                </h4>
                <div
                  className={
                    isSportScorebook
                      ? 'calendar-scorebook-stat4'
                      : 'grid grid-cols-2 gap-4 md:grid-cols-4'
                  }
                >
                  <div id={CALENDAR_DAY_TOTAL_REPS_ID} className={isSportScorebook ? 'scroll-mt-28' : 'rounded-lg border border-blue-500/40 bg-black p-4 text-center scroll-mt-28'}>
                    {isSportScorebook ? (
                      <>
                        <b>{selectedDate.intensity.reps}</b>
                        <span>{t('calendar.heatmap.dayDetails.totalReps')}</span>
                      </>
                    ) : (
                      <>
                        <div className="text-2xl font-bold text-sky-50">{selectedDate.intensity.reps}</div>
                        <div className="text-sm text-sky-500">{t('calendar.heatmap.dayDetails.totalReps')}</div>
                      </>
                    )}
                  </div>
                  <div className={isSportScorebook ? undefined : 'rounded-lg border border-sky-600/35 bg-black p-4 text-center'}>
                    {isSportScorebook ? (
                      <>
                        <b>{selectedDate.intensity.completedCount}</b>
                        <span>{t('calendar.heatmap.dayDetails.classicExercises')}</span>
                      </>
                    ) : (
                      <>
                        <div className="text-2xl font-bold text-sky-50">{selectedDate.intensity.completedCount}</div>
                        <div className="text-sm text-sky-500">{t('calendar.heatmap.dayDetails.classicExercises')}</div>
                      </>
                    )}
                  </div>
                  <div className={isSportScorebook ? undefined : 'rounded-lg border border-blue-500/40 bg-black p-4 text-center'}>
                    {isSportScorebook ? (
                      <>
                        <b>{selectedDate.intensity.duration}min</b>
                        <span>{t('calendar.heatmap.dayDetails.totalDuration')}</span>
                      </>
                    ) : (
                      <>
                        <div className="text-2xl font-bold text-sky-50">{selectedDate.intensity.duration}min</div>
                        <div className="text-sm text-sky-500">{t('calendar.heatmap.dayDetails.totalDuration')}</div>
                      </>
                    )}
                  </div>
                  <div className={isSportScorebook ? undefined : 'rounded-lg border border-sky-600/35 bg-black p-4 text-center'}>
                    {isSportScorebook ? (
                      <>
                        <b>{getIntensityLabel(selectedDate.intensity.level)}</b>
                        <span>{t('calendar.heatmap.dayDetails.globalIntensity')}</span>
                      </>
                    ) : (
                      <>
                        <div className="text-2xl font-bold text-sky-50">{getIntensityLabel(selectedDate.intensity.level)}</div>
                        <div className="text-sm text-sky-500">{t('calendar.heatmap.dayDetails.globalIntensity')}</div>
                      </>
                    )}
                    {garminAdjustments && (
                      <div className="mt-1 text-xs text-green-400">
                        {garminAdjustments.multiplier > 1 ? '⬆' : '⬇'} {t('calendar.heatmap.dayDetails.garminAdjusted')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {(dayPanelTab === 'def' || !isSportScorebook) && !showMinimalDayView && (
              <div className="calendar-scorebook-challenge-stack">
                <h4 className="calendar-scorebook-heading m-0 text-lg">
                  {t('calendar.heatmap.dayDetails.challengesTitle', 'Défis (ce jour)')}
                </h4>
                <PushupChallengeTodayPanel date={selectedDate.date} />
              </div>
            )}

            {(dayPanelTab === 'sea' || !isSportScorebook) && !showMinimalDayView && garminAdjustments && (
              <div className="bg-slate-800/40 border border-amber-500/25 rounded-lg p-4">
                <h4 className="text-amber-300 font-medium mb-2 flex items-center">
                  <Target className="mr-2" size={16} />
                  {t('calendar.heatmap.dayDetails.garminAdjustments')}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  {garminAdjustments.adjustments.timeReal && (
                    <div className="bg-slate-800/50 rounded p-2">
                      <div className="text-slate-300">⏱️ {t('calendar.heatmap.dayDetails.realTime')}</div>
                      <div className="text-white">
                        {garminAdjustments.adjustments.timeReal.réel.toFixed(0)}min ({t('calendar.heatmap.dayDetails.planned')}: {garminAdjustments.adjustments.timeReal.prévu}min)
                      </div>
                    </div>
                  )}
                  {garminAdjustments.adjustments.swimmingRecord && garminAdjustments.adjustments.swimmingRecord.distance > garminAdjustments.adjustments.swimmingRecord.record && (
                    <div className="bg-slate-800/50 rounded p-2">
                      <div className="text-slate-300">🏊 {t('calendar.heatmap.dayDetails.swimmingRecord')}</div>
                      <div className="text-white">
                        {garminAdjustments.adjustments.swimmingRecord.distance}m ({t('calendar.heatmap.dayDetails.record')}: {garminAdjustments.adjustments.swimmingRecord.record}m)
                      </div>
                    </div>
                  )}
                  {garminAdjustments.adjustments.jumpRopeRecord && garminAdjustments.adjustments.jumpRopeRecord.sauts > garminAdjustments.adjustments.jumpRopeRecord.record && (
                    <div className="bg-slate-800/50 rounded p-2">
                      <div className="text-slate-300">🪢 {t('calendar.heatmap.dayDetails.jumpRopeRecord')}</div>
                      <div className="text-white">
                        {garminAdjustments.adjustments.jumpRopeRecord.sauts} {t('calendar.heatmap.dayDetails.jumps')} ({t('calendar.heatmap.dayDetails.record')}: {garminAdjustments.adjustments.jumpRopeRecord.record})
                      </div>
                    </div>
                  )}
                  {garminAdjustments.adjustments.caloriesActive && (
                    <div className="bg-slate-800/50 rounded p-2">
                      <div className="text-slate-300">🔥 {t('calendar.heatmap.dayDetails.activeCalories')}</div>
                      <div className="text-white">
                        {Math.round(garminAdjustments.adjustments.caloriesActive.calories)} ({t('calendar.heatmap.dayDetails.average')}: {Math.round(garminAdjustments.adjustments.caloriesActive.moyenne)})
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* Détail Garmin étendu (si pas déjà couvert par le récap liste) */}
            {(dayPanelTab === 'sea' || !isSportScorebook) &&
              !showMinimalDayView &&
              (swimming.length > 0 || jumpRope.length > 0 || cardio.length > 0 || dailyMetrics) &&
              garminRecapRows.length === 0 && (
              <div>
                <h4 className="text-white font-medium mb-3 flex items-center">
                  <Zap className="mr-2 text-amber-400" size={16} />
                  {t('calendar.heatmap.dayDetails.garminData')}
                </h4>
                <div className="space-y-4">
                  {/* Natation */}
                  {swimming.length > 0 && (
                    <div className="bg-cyan-900/20 border border-cyan-500/30 rounded-lg p-4">
                      <div className="text-cyan-400 font-medium mb-2">🏊 {t('calendar.heatmap.dayDetails.swimming')} ({swimming.length} {swimming.length > 1 ? t('calendar.heatmap.dayDetails.sessions') : t('calendar.heatmap.dayDetails.session')})</div>
                      {swimming.map((act, idx) => (
                        <div key={idx} className="bg-slate-800/50 rounded p-2 mt-2 text-sm">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-slate-400">{t('calendar.heatmap.dayDetails.distance')}:</span>
                              <span className="text-white ml-2">{act.distance || act.totalDistance || 0}m</span>
                            </div>
                            <div>
                              <span className="text-slate-400">Durée:</span>
                              <span className="text-white ml-2">
                                {parseDurationToMinutes(act.duration || act.totalTime || 0, `GarminActivities.Swimming[${idx}]`)}min
                              </span>
                            </div>
                            {act.avgHR && (
                              <div>
                                <span className="text-slate-400">{t('calendar.heatmap.dayDetails.avgHR')}:</span>
                                <span className="text-white ml-2">{act.avgHR} bpm</span>
                              </div>
                            )}
                            {act.calories?.active && (
                              <div>
                                <span className="text-slate-400">Calories:</span>
                                <span className="text-white ml-2">{act.calories.active}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Corde à sauter */}
                  {jumpRope.length > 0 && (
                    <div className="bg-amber-950/30 border border-amber-600/25 rounded-lg p-4">
                      <div className="text-amber-300 font-medium mb-2">🪢 {t('calendar.heatmap.dayDetails.jumpRope')} ({jumpRope.length} {jumpRope.length > 1 ? t('calendar.heatmap.dayDetails.sessions') : t('calendar.heatmap.dayDetails.session')})</div>
                      {jumpRope.map((act, idx) => (
                        <div key={idx} className="bg-slate-800/50 rounded p-2 mt-2 text-sm">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-slate-400">{t('calendar.heatmap.dayDetails.jumps')}:</span>
                              <span className="text-white ml-2">{act.jumps || 0}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">Durée:</span>
                              <span className="text-white ml-2">
                                {parseDurationToMinutes(act.duration || act.totalTime || 0, `GarminActivities.JumpRope[${idx}]`)}min
                              </span>
                            </div>
                            {act.speed && (
                              <div>
                                <span className="text-slate-400">{t('calendar.heatmap.dayDetails.speed')}:</span>
                                <span className="text-white ml-2">{act.speed.toFixed(1)} {t('calendar.heatmap.dayDetails.jumps')}/min</span>
                              </div>
                            )}
                            {act.maxContinuous && (
                              <div>
                                <span className="text-slate-400">{t('calendar.heatmap.dayDetails.maxContinuous')}:</span>
                                <span className="text-white ml-2">{act.maxContinuous}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Cardio */}
                  {cardio.length > 0 && (
                    <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4">
                      <div className="text-red-400 font-medium mb-2">
                        {t('calendar.heatmap.dayDetails.cardioActivities')} ({cardio.length}{' '}
                        {cardio.length > 1 ? t('calendar.heatmap.dayDetails.sessions') : t('calendar.heatmap.dayDetails.session')})
                      </div>
                      {cardio.map((act, idx) => (
                        <div key={idx} className="bg-slate-800/50 rounded p-2 mt-2 text-sm">
                          <div className="text-white font-semibold text-base mb-2">
                            {garminCardioKindEmoji(act)} {garminCardioPrimaryLabel(act, t)}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-slate-400">Durée:</span>
                              <span className="text-white ml-2">
                                {parseDurationToMinutes(act.duration || act.totalTime || 0, `GarminActivities.Cardio[${idx}]`)}min
                              </span>
                            </div>
                            {act.distance != null && Number(act.distance) > 0 && (
                              <div>
                                <span className="text-slate-400">{t('calendar.heatmap.dayDetails.distance')}</span>
                                <span className="text-white ml-2">{Number(act.distance).toFixed(2)} km</span>
                              </div>
                            )}
                            {act.calories?.active && (
                              <div>
                                <span className="text-slate-400">Calories:</span>
                                <span className="text-white ml-2">{act.calories.active}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Métriques quotidiennes (Garmin + saisie manuelle pas du jour) */}
                  {(dailyMetrics || manualSel || mergedDetailSteps > 0) && (
                    <div className="rounded-lg border border-sky-600/40 bg-black p-4">
                      <div className="mb-2 font-medium text-[#7ecbb0]">📊 {t('calendar.heatmap.dayDetails.dailyMetrics')}</div>
                      {manualSel?.steps > 0 ? (
                        <p className="mb-2 text-xs text-sky-200/90">
                          {t('calendar.heatmap.dayDetails.manualStepsNote')}
                        </p>
                      ) : null}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                        {mergedDetailSteps > 0 && (
                          <div className="bg-slate-800/50 rounded p-2">
                            <div className="text-slate-400">{t('calendar.heatmap.dayDetails.steps')}</div>
                            <div className="text-white font-semibold">{mergedDetailSteps.toLocaleString()}</div>
                          </div>
                        )}
                        {(dailyMetrics?.distance ?? 0) > 0 && (
                          <div className="bg-slate-800/50 rounded p-2">
                            <div className="text-slate-400">{t('calendar.heatmap.dayDetails.distance')}</div>
                            <div className="text-white font-semibold">{dailyMetrics.distance.toFixed(1)} km</div>
                          </div>
                        )}
                        {(dailyMetrics?.calories?.active ?? 0) > 0 && (
                          <div className="bg-slate-800/50 rounded p-2">
                            <div className="text-slate-400">{t('calendar.heatmap.dayDetails.activeCalories')}</div>
                            <div className="text-white font-semibold">{Math.round(dailyMetrics.calories.active)}</div>
                          </div>
                        )}
                        {(dailyMetrics?.heartRate?.resting ?? 0) > 0 && (
                          <div className="bg-slate-800/50 rounded p-2">
                            <div className="text-slate-400">{t('calendar.heatmap.dayDetails.restingHR')}</div>
                            <div className="text-white font-semibold">{dailyMetrics.heartRate.resting} bpm</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {(dayPanelTab === 'sea' || !isSportScorebook) &&
              !showMinimalDayView &&
              enduranceDay.rows.length > 0 && (
              <div className="calendar-scorebook-tile rounded-xl border border-[color:var(--csb-line)] p-4">
                <h4 className="mb-3 flex items-center font-medium text-[color:var(--csb-nums)]">
                  <Activity className="mr-2" size={16} />
                  {t('calendar.heatmap.dayDetails.enduranceSessionsDetailTitle')}
                </h4>
                <div className="space-y-3">
                  {enduranceDay.rows.map(({ activityType, session }, idx) => {
                    const gAct =
                      session?.garminId != null || session?.id != null
                        ? garminByEnduranceId.get(String(session.garminId ?? session.id))
                        : null;
                    const notesLine =
                      session.notes && String(session.notes).trim() ? (
                        <div className="mt-2 text-xs text-slate-500">
                          <span className="font-medium text-slate-400">
                            {t('calendar.heatmap.dayDetails.enduranceNotes')}
                          </span>{' '}
                          {session.notes}
                        </div>
                      ) : null;
                    const enduranceDeleteBtn =
                      typeof updateData === 'function' ? (
                        <div className="mt-3 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteEnduranceSessionFromCalendar(activityType, session, idx)
                            }
                            className="inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-950/30 px-2 py-1 text-xs text-red-200 hover:bg-red-900/40"
                          >
                            <Trash2 size={12} />
                            {t('calendar.heatmap.dayDetails.deleteShort', 'Supprimer')}
                          </button>
                        </div>
                      ) : null;

                    if (activityType === 'running') {
                      const isWalk = isWalkingLikeRunningSession(session, gAct);
                      const inferredFromGarmin = gAct
                        ? inferRunningSessionTypeFromGarminActivity(gAct)
                        : undefined;
                      const displayRunType = isWalk
                        ? 'walking'
                        : resolveRunningSessionDisplayType(session, inferredFromGarmin);
                      const paceNum = paceMinPerKmFromSession(session);
                      const paceStr =
                        paceNum != null ? formatPaceMinPerKm(paceNum) : String(session.pace || '—');
                      const dist = parseFloat(String(session.distance ?? '').replace(',', '.')) || 0;
                      const durMin = parseRunningSessionDurationMinutes(session.duration);
                      const speedKmh =
                        durMin > 0 && dist > 0
                          ? dist / (durMin / 60)
                          : parseFloat(String(session.speed ?? '').replace(',', '.')) || null;
                      const speedLabel =
                        speedKmh != null && Number.isFinite(speedKmh)
                          ? `${speedKmh.toFixed(2)} km/h`
                          : session.speed
                            ? `${session.speed} km/h`
                            : '—';

                      return (
                        <div
                          key={`cal-end-${activityType}-${session.id ?? idx}`}
                          className="rounded-xl border border-[#0F4C5C]/50 bg-slate-950/80 p-4"
                        >
                          <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <span
                              className={`text-base font-bold ${
                                displayRunType === 'interval'
                                  ? 'text-amber-200'
                                  : displayRunType === 'walking'
                                    ? 'text-sky-300'
                                    : 'text-emerald-200'
                              }`}
                            >
                              {runningSessionTypeLabel(displayRunType, t)}
                            </span>
                            <span className="text-sm font-medium text-white">{session.date}</span>
                            {session.time ? (
                              <span className="text-sm text-slate-400">{session.time}</span>
                            ) : null}
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
                            <div>
                              <span className="text-slate-400">{t('endurance.running.details.distance')}</span>
                              <span className="ml-2 font-semibold text-white">{session.distance} km</span>
                            </div>
                            <div>
                              <span className="text-slate-400">{t('endurance.running.details.duration')}</span>
                              <span className="ml-2 font-semibold text-white">{session.duration}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">{t('endurance.running.details.pace')}</span>
                              <span className="ml-2 font-semibold text-white">{paceStr}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">{t('endurance.running.details.speed')}</span>
                              <span className="ml-2 font-semibold text-white">{speedLabel}</span>
                            </div>
                          </div>
                          {enduranceDeleteBtn}
                          {notesLine}
                        </div>
                      );
                    }

                    if (activityType === 'swimming') {
                      const swimTotalM =
                        Array.isArray(session.laps) && session.laps.length > 0
                          ? session.laps.reduce(
                              (s, lap) =>
                                s + (parseFloat(String(lap?.distance ?? '').replace(',', '.')) || 0),
                              0
                            )
                          : parseFloat(String(session.distance ?? '').replace(',', '.')) || 0;
                      const swimMin = parseDurationToMinutes(
                        session.duration || session.totalTime || 0,
                        `CalendarHeatmap.swim.${idx}`
                      );
                      return (
                        <div
                          key={`cal-end-${activityType}-${session.id ?? idx}`}
                          className="rounded-xl border border-cyan-600/35 bg-slate-950/80 p-4"
                        >
                          <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <span className="text-base font-bold text-cyan-200">
                              {t('calendar.heatmap.dayDetails.swimming')}
                            </span>
                            <span className="text-sm font-medium text-white">{session.date}</span>
                            {session.time ? (
                              <span className="text-sm text-slate-400">{session.time}</span>
                            ) : null}
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-3">
                            <div>
                              <span className="text-slate-400">{t('calendar.heatmap.dayDetails.distance')}</span>
                              <span className="ml-2 font-semibold text-white">
                                {Math.round(swimTotalM)} m
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400">{t('calendar.heatmap.dayDetails.duration')}</span>
                              <span className="ml-2 font-semibold text-white">
                                {session.duration || (swimMin > 0 ? `${swimMin} min` : '—')}
                              </span>
                            </div>
                            {session.pace100m ? (
                              <div>
                                <span className="text-slate-400">
                                  {t('endurance.swimming.details.pace100m')}
                                </span>
                                <span className="ml-2 font-semibold text-white">{session.pace100m}</span>
                              </div>
                            ) : null}
                          </div>
                          {enduranceDeleteBtn}
                          {notesLine}
                        </div>
                      );
                    }

                    if (activityType === 'jumprope') {
                      const jumps = session.jumps ?? session.reps ?? session.count ?? 0;
                      return (
                        <div
                          key={`cal-end-${activityType}-${session.id ?? idx}`}
                          className="rounded-xl border border-amber-600/35 bg-slate-950/80 p-4"
                        >
                          <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                            <span className="text-base font-bold text-amber-200">
                              {t('calendar.heatmap.dayDetails.jumpRope')}
                            </span>
                            <span className="text-sm font-medium text-white">{session.date}</span>
                            {session.time ? (
                              <span className="text-sm text-slate-400">{session.time}</span>
                            ) : null}
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <span className="text-slate-400">{t('calendar.heatmap.dayDetails.jumps')}</span>
                              <span className="ml-2 font-semibold text-white">{jumps}</span>
                            </div>
                            <div>
                              <span className="text-slate-400">{t('calendar.heatmap.dayDetails.duration')}</span>
                              <span className="ml-2 font-semibold text-white">{session.duration || '—'}</span>
                            </div>
                          </div>
                          {enduranceDeleteBtn}
                          {notesLine}
                        </div>
                      );
                    }

                    const strengthLabel =
                      activityType === 'boxing'
                        ? t('calendar.heatmap.dayDetails.enduranceActBoxing')
                        : activityType === 'gainage'
                          ? t('calendar.heatmap.dayDetails.enduranceActGainage')
                          : activityType === 'pushups'
                            ? t('calendar.heatmap.dayDetails.pushups')
                            : activityType;
                    const repsVal =
                      session.count ?? session.reps ?? session.jumps ?? 0;
                    const pushupHistoryRowId =
                      activityType === 'pushups'
                        ? resolveEnduranceHistoryRowId(allData, session, 'pushups')
                        : null;
                    const enduranceRecordDomId = pushupHistoryRowId
                      ? calendarEnduranceHistoryElementId(pushupHistoryRowId)
                      : null;
                    return (
                      <div
                        key={`cal-end-${activityType}-${session.id ?? idx}`}
                        id={enduranceRecordDomId || undefined}
                        className="rounded-xl border border-slate-600/40 bg-slate-950/80 p-4 scroll-mt-28"
                      >
                        <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="text-base font-bold text-slate-200">{strengthLabel}</span>
                          <span className="text-sm font-medium text-white">{session.date}</span>
                          {session.time ? (
                            <span className="text-sm text-slate-400">{session.time}</span>
                          ) : null}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-slate-400">{t('calendar.heatmap.dayDetails.totalReps')}</span>
                            <span className="ml-2 font-semibold text-white">{repsVal}</span>
                          </div>
                          <div>
                            <span className="text-slate-400">{t('calendar.heatmap.dayDetails.duration')}</span>
                            <span className="ml-2 font-semibold text-white">{session.duration || '—'}</span>
                          </div>
                        </div>
                        {enduranceDeleteBtn}
                        {notesLine}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Données d'endurance détaillées */}
            {(dayPanelTab === 'sea' || !isSportScorebook) &&
              !showMinimalDayView &&
              selectedDate.intensity.enduranceData &&
              selectedDate.intensity.enduranceData.sessions > 0 && (
              <div>
                <h4 className="text-white font-medium mb-3 flex items-center">
                  <Activity className="mr-2" size={16} />
                  {t('calendar.heatmap.dayDetails.enduranceActivities')}
                </h4>
                <div className={`grid gap-4 ${selectedDate.intensity.enduranceData.reps > 0 ? 'grid-cols-2 md:grid-cols-5' : 'grid-cols-2 md:grid-cols-4'}`}>
                  <div className="bg-orange-700/30 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-orange-200">{selectedDate.intensity.enduranceData.sessions}</div>
                    <div className="text-orange-300 text-sm">{t('calendar.heatmap.dayDetails.enduranceSessions')}</div>
                  </div>
                  {selectedDate.intensity.enduranceData.reps > 0 && (
                    <div className="bg-red-700/30 rounded-lg p-3 text-center">
                      <div className="text-lg font-bold text-red-200">{selectedDate.intensity.enduranceData.reps}</div>
                      <div className="text-red-300 text-sm">{t('calendar.heatmap.dayDetails.pushups')}</div>
                    </div>
                  )}
                  <div className="bg-blue-700/30 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-blue-200">
                      {(() => {
                        const parts = [];
                        if (enduranceDay.runningDistanceKm > 0) {
                          const r = enduranceDay.runningDistanceKm;
                          parts.push(r % 1 === 0 ? `${r} km` : `${r.toFixed(1)} km`);
                        }
                        if (enduranceDay.swimmingDistanceM > 0) {
                          parts.push(`${Math.round(enduranceDay.swimmingDistanceM)} m`);
                        }
                        if (parts.length > 0) return parts.join(' · ');
                        const legacy = selectedDate.intensity.enduranceData.distance;
                        if (legacy > 0) {
                          return legacy % 1 === 0 ? `${legacy}` : parseFloat(legacy.toFixed(1)).toString();
                        }
                        return '—';
                      })()}
                    </div>
                    <div className="text-blue-300 text-sm">{t('calendar.heatmap.dayDetails.enduranceDistance')}</div>
                  </div>
                  <div className="bg-amber-900/25 rounded-lg p-3 text-center">
                    <div className="text-lg font-bold text-amber-100">{selectedDate.intensity.enduranceData.jumps}</div>
                    <div className="text-amber-300 text-sm">{t('calendar.heatmap.dayDetails.enduranceJumps')}</div>
                  </div>
                  {Number(selectedDate.intensity.enduranceData.duration) > 0 ? (
                    <div className="rounded-lg border border-[color:var(--csb-line)] bg-[color:var(--csb-surface)] p-3 text-center">
                      <div className="text-lg font-bold tabular-nums text-[color:var(--csb-nums)]">
                        {selectedDate.intensity.enduranceData.duration}min
                      </div>
                      <div className="text-sm text-[color:var(--csb-lbl)]">
                        {t(
                          'calendar.heatmap.dayDetails.enduranceHoldDuration',
                          'Durée holds (gainage, wall sit…)'
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          
            {/* Exercices réalisés - Masquer si jour justifié (sauf repos) */}
            {(dayPanelTab === 'sea' || !isSportScorebook) &&
              !showMinimalDayView &&
              selectedDate.intensity.session &&
              omitGtgOnlyCalendarExercises(
                selectedDate.intensity.session.exercises,
                allData,
                getDateStr(selectedDate.date)
              ).length > 0 && (
              <div>
                <h4 className="text-white font-medium mb-2">{t('calendar.heatmap.dayDetails.exercisesCompleted')}</h4>
                <div className="space-y-2">
                  {omitGtgOnlyCalendarExercises(
                    selectedDate.intensity.session.exercises,
                    allData,
                    getDateStr(selectedDate.date)
                  ).map((exercise, index) => {
                    // Récupérer le nom du programme depuis l'exercice ou via getExerciseNameById
                    const programName = exercise.programName || 'Programme inconnu';
                    const exerciseName = exercise.name || (getExerciseNameById ? getExerciseNameById(exercise.exerciseId || exercise.id) : `Exercice ${exercise.exerciseId || exercise.id}`);
                    const dateStrForRow = getDateStr(selectedDate.date);
                    const rowStorageKey =
                      exercise._storageKey ||
                      `${dateStrForRow}_${exercise.exerciseId ?? exercise.id}`;
                    const isEditingReps = editingRepsStorageKey === rowStorageKey;
                    const coeffData = getCurrentData();
                    const userCoeffs = coeffData?.exerciseIntensityCoeffs || {};
                    const seriesLabel = exercise.series == null ? '' : String(exercise.series);
                    const loadCoeff = resolveExerciseIntensityCoeff(
                      {
                        id: exercise.exerciseId ?? exercise.id,
                        name: exerciseName,
                        nom: exerciseName,
                        series: seriesLabel,
                        type: exercise.type || ''
                      },
                      userCoeffs
                    );
                    const recordedDisplay = formatCalendarExerciseRecordedValue(
                      {
                        name: exerciseName,
                        series: seriesLabel,
                        type: exercise.type || ''
                      },
                      exercise.reps
                    );
                    const editExerciseUnit = detectExerciseUnit({
                      name: exerciseName,
                      series: seriesLabel,
                      type: exercise.type || ''
                    });
                    const weightRaw = coeffData?.exerciseWeights?.[rowStorageKey];
                    const weightKg = weightRaw != null && String(weightRaw).trim() !== ''
                      ? parseFloat(String(weightRaw).replace(',', '.'))
                      : 0;
                    const markedWeighted = coeffData?.exerciseMarkedWeighted?.[rowStorageKey] === true;
                    const weightLabel =
                      Number.isFinite(weightKg) && weightKg > 0
                        ? ` · ${String(weightRaw).trim()} kg`
                        : markedWeighted
                          ? ` · ${t('today.exercises.optionalWeighted', 'Lesté')}`
                          : '';
                    const editUnitLabel =
                      recordedDisplay.unit === 'min'
                        ? t('calendar.heatmap.dayDetails.minutesShort', 'min')
                        : recordedDisplay.unit === 'sec'
                          ? t('calendar.heatmap.dayDetails.secondsShort', 'sec')
                          : t('calendar.heatmap.dayDetails.reps');
                    
                    const exerciseRecordDomId = calendarExerciseRecordElementId(rowStorageKey);

                    return (
                      <div
                        key={rowStorageKey || index}
                        id={exerciseRecordDomId || undefined}
                        className="bg-slate-700/30 rounded p-2 scroll-mt-28"
                      >
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-slate-300 font-medium">{exerciseName}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRepsStorageKey(rowStorageKey);
                                  setEditingRepsDraft(String(exercise.reps ?? ''));
                                }}
                                className="inline-flex shrink-0 rounded border border-slate-500/50 bg-slate-800/60 p-1 text-sky-300 hover:bg-slate-700/80 hover:text-sky-200"
                                title={t(
                                  'calendar.heatmap.dayDetails.editExerciseReps',
                                  'Modifier le nombre de répétitions'
                                )}
                                aria-label={t(
                                  'calendar.heatmap.dayDetails.editExerciseReps',
                                  'Modifier le nombre de répétitions'
                                )}
                              >
                                <Pencil size={14} />
                              </button>
                              <ReferenceDifficultyStars
                                stars={
                                  resolveExerciseScoring({
                                    name: exerciseName,
                                    series: seriesLabel,
                                    id: exercise.exerciseId ?? exercise.id
                                  })?.difficultyStars ?? 3
                                }
                                intensityCoeff={loadCoeff}
                                variant="pill"
                                size="sm"
                                showCoeff
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isEditingReps ? (
                              <div className="flex flex-wrap items-center justify-end gap-1">
                                {editExerciseUnit?.isTimeBased ? (
                                  <ExerciseTimeInput
                                    unit={editExerciseUnit.unit === 'min' ? 'min' : 'sec'}
                                    value={editingRepsDraft}
                                    onChange={(next) =>
                                      setEditingRepsDraft(next === '' ? '' : String(next))
                                    }
                                    compact
                                  />
                                ) : (
                                  <>
                                    <Input
                                      type="number"
                                      min={1}
                                      max={99999}
                                      value={editingRepsDraft}
                                      onChange={(e) => setEditingRepsDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleUpdateExerciseRepsFromCalendar(exercise, editingRepsDraft);
                                        }
                                        if (e.key === 'Escape') {
                                          setEditingRepsStorageKey(null);
                                          setEditingRepsDraft('');
                                        }
                                      }}
                                      className="h-8 w-[4.5rem] px-1 text-center text-sm font-semibold bg-slate-800/80 border-slate-500 text-white"
                                      autoFocus
                                    />
                                    <span className="text-xs text-slate-400">{editUnitLabel}</span>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateExerciseRepsFromCalendar(exercise, editingRepsDraft)
                                  }
                                  className="inline-flex rounded border border-emerald-500/50 bg-emerald-950/30 p-1 text-emerald-200 hover:bg-emerald-900/40"
                                  title={t('calendar.heatmap.dayDetails.saveReps', 'Enregistrer')}
                                >
                                  <Check size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRepsStorageKey(null);
                                    setEditingRepsDraft('');
                                  }}
                                  className="inline-flex rounded border border-slate-500/50 bg-slate-800/60 p-1 text-slate-300 hover:bg-slate-700/80"
                                  title={t('calendar.heatmap.dayDetails.cancelRepsEdit', 'Annuler')}
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <span className="text-white font-medium">
                                {recordedDisplay.displayText ||
                                  `${exercise.reps} ${t('calendar.heatmap.dayDetails.reps')}`}
                                {weightLabel}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteExerciseRecordFromCalendar(exercise)}
                              className="inline-flex items-center gap-1 rounded border border-rose-500/45 bg-rose-950/20 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-900/30"
                              title={t('calendar.heatmap.dayDetails.deleteExerciseRecord', 'Supprimer cet enregistrement')}
                            >
                              <Trash2 size={12} />
                              {t('calendar.heatmap.dayDetails.deleteShort', 'Supprimer')}
                            </button>
                          </div>
                        </div>
                        {programName && (
                          <div className="text-xs text-slate-400 flex items-center gap-1">
                            <span className="text-sky-400">📋</span>
                            <span>{programName}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {(dayPanelTab === 'sea' || !isSportScorebook) && variant === 'sport' ? (
              <CalendarGtgDayModule
                workoutData={allData}
                dateStr={getDateStr(selectedDate.date)}
                profileQuestionnaire={currentUser?.profileQuestionnaire || null}
                t={t}
              />
            ) : null}

            {/* Actions séance / justifier : uniquement onglet Séance (maquette écrans 1–2) */}
            {(dayPanelTab === 'sea' || !isSportScorebook) && (
              <div
                className={
                  showMinimalDayView
                    ? 'mt-4 space-y-3 border-t border-[color:var(--csb-line-soft)] pt-4'
                    : 'mt-6 space-y-4 border-t border-[color:var(--csb-line-soft)] pt-6'
                }
              >
                <CalendarDayQuickActions {...dayQuickActionsProps} />
              </div>
            )}

            {(dayPanelTab === 'not' || !isSportScorebook) &&
              !showMinimalDayView &&
              variant === 'sport' ? (
              <div ref={holisticDetailRef} className="mt-4">
                <CalendarDayTrainingScorePanel
                  strength={dayStrengthScore}
                  holistic={dayHolisticScore}
                  holisticDetailId="calendar-day-holistic-detail"
                  t={t}
                />
              </div>
            ) : null}

            </div>
            </div>
          );
        }
        
        // Si aucun mode ne correspond, retourner null
        return null;
      })()}
      </div>

      {sportMonthSplit &&
        showStats &&
        monthViewSportPack.sportStats &&
        !isSidebarEmbed && (
          <div className="calendar-scorebook-mstats" data-testid="calendar-month-sport-stats">
            <CalendarMonthSportTiles
              presentation="scorebookGrid"
              sportStats={monthViewSportPack.sportStats}
              highlights={monthViewSportPack.highlights}
              holders={sportRecordHolders}
              monthIndex={currentDate.getMonth()}
              weekLeaders={calendarDayBadges?.weekLeaders}
              calendarYear={currentDate.getFullYear()}
              calendarMonth={currentDate.getMonth()}
              t={t}
              onOpenHighlight={openCalendarHighlight}
              defaultExpanded
            />
          </div>
        )}
      
      {/* ✅ NOUVEAU : Modal de justification */}
      {justificationModalDate && (
        <JustificationModal
          isOpen={!!justificationModalDate}
          onClose={() => setJustificationModalDate(null)}
          onSaved={() => {
            intensityCache.current = {};
            setDataUpdateTrigger((n) => n + 1);
            setSelectedDate((prev) => {
              if (!prev?.date) return prev;
              const dateStr = getDateStr(prev.date);
              const intensity = getIntensityForDate(prev.date);
              const live = getDayJustification(getCurrentData(), dateStr);
              return {
                ...prev,
                intensity: live ? { ...intensity, justification: live } : intensity
              };
            });
          }}
          date={justificationModalDate}
          existingJustification={getDayJustification(allData, getDateStr(justificationModalDate))}
        />
      )}
      
    </div>
  );
};

export default CalendarHeatmap;