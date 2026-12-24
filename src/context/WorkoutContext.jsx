import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useWorkoutData } from '../hooks/useWorkoutData';
import { useWorkoutLogic } from '../hooks/useWorkoutLogic';
import { workoutProgram } from '../data/workoutProgram';
import { findExerciseInDatabase, exerciseDatabase } from '../data/exerciseDatabase';
import {
  buildExerciseNameIndexFromPrograms,
  isFallbackExerciseLabel,
  resolveExerciseNameFromIndex
} from '../utils/workoutExerciseIdResolve';
import { configureProgramExerciseLookup } from '../utils/programExerciseRegistry';
import { sameMovementName } from '../utils/sport/recapExerciseIdentity';
import { getDateStr, getDayName, getAutoWeekVariant } from '../utils/dateUtils';
// ✅ PHASE 4 : Import des utilitaires de l'historique
import { 
  getWorkoutHistoryFromData,
  getUniqueExercisesFromData,
  getTodayRepsFromData,
  getTodayExercisesFromData,
  getTodayWorkoutsFromData,
  getWeekWorkoutsFromData,
  getWeekRepsFromData,
  getMonthWorkoutsFromData,
  getMonthRepsFromData,
  getMonthUniqueExercisesFromData,
  getTotalRepsFromData,
} from './WorkoutContext/utils/workoutHistoryUtils';
import {
  isMockEnduranceSession,
  exceptionalExerciseStorageKey,
  recordedValueForExceptionalExercise,
} from '../utils/calendarUtils';
import { JUSTIFICATION_REASONS } from '../utils/dayJustificationUtils';
import { isDayJustificationStoreV2Enabled } from '../services/sport/dayJustificationActivation.js';
import { upsertDayJustification } from '../services/sport/dayJustificationService.js';
// ✅ PHASE 4 : Les utilitaires de justification sont maintenant dans useWorkoutJustifications
import { useAuth } from './AuthContext';
import { registerAppPersistenceFlush } from '../services/persistence/appPersistenceFlush';
import { applyLiveCoachToExercises } from '../features/profileQuestionnaire/quizLiveCoach';
import { sidebarEvents, SIDEBAR_EVENTS } from '../utils/sidebarEvents';
import { publishSportInvalidation } from '../services/sport/sportInvalidationBus.js';

// ✅ PHASE 4 : Hooks personnalisés extraits
import { useWorkoutExercises } from './WorkoutContext/hooks/useWorkoutExercises';
import { useWorkoutPrograms } from './WorkoutContext/hooks/useWorkoutPrograms';
import { useWorkoutExceptionalExercises } from './WorkoutContext/hooks/useWorkoutExceptionalExercises';
import { useWorkoutProgress } from './WorkoutContext/hooks/useWorkoutProgress';
import { useWorkoutJustifications } from './WorkoutContext/hooks/useWorkoutJustifications';
import { useWorkoutHistory } from './WorkoutContext/hooks/useWorkoutHistory';
import { useWorkoutContextStorage } from './WorkoutContext/hooks/useWorkoutContextStorage';
import { DEFAULT_PROGRESS_FORM } from './WorkoutContext/constants';
import { normalizeRepsValue } from './WorkoutContext/utils';
import { filterExercisesForSessionDate } from '../utils/programExerciseScheduling';
import { copyEtirementsForWorkoutView, resolveEtirementsForDay } from '../utils/stretchUtils';
import { buildTemplateProgramsForFirstLaunch } from '../utils/programPersistenceUtils';
import { isAdminUser } from '../utils/accessControl';
import { readServerTokens } from '../utils/serverAuthApi';
import { scheduleSportProgramContextCloudPush } from '../services/sport/sportProgramContextCloud';
import {
  normalizeProgramRestConfig,
  getEffectiveRestDayForDate as resolveEffectiveRestDayForDate,
  getWeekStartKey,
  isValidWeekDay
} from '../utils/restDayUtils';
import {
  normalizeCircuitDefinition,
  upsertCircuitDefinition,
  removeCircuitDefinition as removeCircuitFromState,
  toggleCircuitOnProgramDay,
  incrementRound as incrementCircuitRoundUtil,
  decrementRound as decrementCircuitRoundUtil
} from '../utils/circuits/circuitDefinitionUtils';
import {
  setActiveTab,
  requestOpenEnduranceSubTab,
  requestOpenCalendarDay
} from './NavigationContext';
import {
  prepareProgramMutationBundle,
  markPendingUncertain,
  appendDatedExceptionEvent,
  REVISION_RELIABILITY
} from '../utils/programRevisionJournalP34';

const WorkoutContext = createContext();

// Hook personnalisé pour utiliser le contexte
const useWorkout = () => {
  const context = useContext(WorkoutContext);
  if (!context) {
    throw new Error('useWorkout must be used within a WorkoutProvider');
  }
  return context;
};

const WorkoutProvider = ({ children }) => {
  // État principal
  const [currentDate, setCurrentDate] = useState(new Date());
  const [weekVariant, setWeekVariant] = useState('A');
  const [statsPeriod, setStatsPeriod] = useState('week');
  const [isGymMode, setIsGymMode] = useState(false);
  /**
   * Remplacement du/des jour(s) pour afficher l'entraînement d'un autre jour
   * (ex. faire lundi un vendredi) ou combiner plusieurs séances.
   * null | string | string[] — null = jour calendaire actuel.
   */
  const [workoutDayOverride, setWorkoutDayOverride] = useState(null);
  const lastDateStrRef = useRef(getDateStr(currentDate));

  // Réinitialiser l'override quand le jour calendrier change (ex. après minuit)
  useEffect(() => {
    const dateStr = getDateStr(currentDate);
    if (lastDateStrRef.current !== dateStr) {
      lastDateStrRef.current = dateStr;
      setWorkoutDayOverride(null);
    }
  }, [currentDate]);

  // États des modales
  const [showSettings, setShowSettings] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showChartsModal, setShowChartsModal] = useState(false);
  const [showHeatmapModal, setShowHeatmapModal] = useState(false);
  const [showAdvancedStatsModal, setShowAdvancedStatsModal] = useState(false);
  const [showSessionFeedback, setShowSessionFeedback] = useState(false);
  const [showExerciseVariations, setShowExerciseVariations] = useState(false);
  const [showProgramEditor, setShowProgramEditor] = useState(false);
  const [showTrainingCycles, setShowTrainingCycles] = useState(false);
  
  // États spécifiques
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [sessionData, setSessionData] = useState(null);
  const [editingProgram, setEditingProgram] = useState(null);
  const [customPrograms, setCustomPrograms] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [activeProgram, setActiveProgram] = useState(null);
  const [progressForm, setProgressForm] = useState(() => ({
    ...DEFAULT_PROGRESS_FORM,
    date: getDateStr(new Date()),
  }));

  // Références pour la sauvegarde automatique du contexte
  const isInitialLoadRef = useRef(true);

  // Authentification : déterminer l'utilisateur courant et l'admin
  const { currentUser, isAuthenticated, loading: authLoading } = useAuth();
  const isAdmin = isAdminUser(currentUser);
  const storageKey = useMemo(() => {
    if (isAdmin) return 'main'; // ✅ Les anciennes données "globales" deviennent les données admin
    if (currentUser?.id) return `user-${currentUser.id}`;
    return 'anonymous';
  }, [isAdmin, currentUser?.id]);

  // Hooks personnalisés (données d'entraînement, scindées par utilisateur)
  // 🔒 Important :
  // - plus aucune donnée mockée / de test.
  // - lorsque l'utilisateur est déconnecté, les données sont éphémères (pas de lecture/écriture IndexedDB).
  const {
    data,
    isDataLoading: isWorkoutDataLoading,
    updateData,
    loadFromDB,
    saveToDB,
    saveSessionFeedback,
    cancelPendingAutoSave,
    flushPendingSaveNow,
    getDataSnapshot
  } = useWorkoutData({
    storageKey,
    generateTestData: false,
    // VERT-PERSIST : ne pas rester en deferLoad/ephemeral si l’userId est déjà connu
    // (authLoading coincé laissait isWorkoutDataLoading=true sans jamais loadData).
    ephemeral: currentUser?.id ? false : authLoading || !isAuthenticated,
    deferLoad: authLoading && !currentUser?.id,
  });

  // État pour l'historique des programmes
  const [programHistory, setProgramHistory] = useState([]);

  // ✅ PHASE 4 : Utilisation du hook pour la sauvegarde/chargement du contexte
  const {
    openContextDB,
    saveContextToDB,
    loadContext,
    autoSaveContext,
    flushAutoSave,
    cancelPendingContextSave,
  } = useWorkoutContextStorage(
    setPrograms,
    setActiveProgram,
    setProgramHistory,
    setWeekVariant,
    setIsGymMode,
    storageKey
  );

  const programWriteEpochRef = useRef(0);
  const pendingProgramSnapshotRef = useRef(null);
  const deferredProgramSaveTimerRef = useRef(null);
  const suppressProgramAutoSaveRef = useRef(false);

  const buildProgramPersistSnapshot = useCallback(
    (partial) => ({
      programs: partial.programs,
      activeProgram:
        partial.activeProgram !== undefined ? partial.activeProgram : activeProgram,
      programHistory,
      weekVariant,
      isGymMode
    }),
    [activeProgram, programHistory, weekVariant, isGymMode]
  );

  const persistProgramsPartial = useCallback(
    (partial) => {
      programWriteEpochRef.current += 1;
      const snapshot = buildProgramPersistSnapshot(partial);
      pendingProgramSnapshotRef.current = snapshot;
      if (deferredProgramSaveTimerRef.current) {
        clearTimeout(deferredProgramSaveTimerRef.current);
      }
      deferredProgramSaveTimerRef.current = setTimeout(() => {
        deferredProgramSaveTimerRef.current = null;
        const snap = pendingProgramSnapshotRef.current;
        pendingProgramSnapshotRef.current = null;
        if (!snap) return;
        suppressProgramAutoSaveRef.current = true;
        setTimeout(() => {
          suppressProgramAutoSaveRef.current = false;
        }, 400);
        Promise.resolve(flushAutoSave(snap, { allowEmptyPrograms: true }))
          .then(() => publishSportInvalidation({ kind: 'program' }))
          .catch((error) => {
            console.error('❌ [persistProgramsPartial] Échec persistance différée:', error);
          });
      }, 48);
    },
    [flushAutoSave, buildProgramPersistSnapshot]
  );

  /** Persistance immédiate (APE) — attend IndexedDB, pas seulement le timer 48 ms. */
  const persistProgramsPartialImmediate = useCallback(
    async (partial) => {
      programWriteEpochRef.current += 1;
      if (deferredProgramSaveTimerRef.current) {
        clearTimeout(deferredProgramSaveTimerRef.current);
        deferredProgramSaveTimerRef.current = null;
      }
      pendingProgramSnapshotRef.current = null;
      const snapshot = buildProgramPersistSnapshot(partial);
      suppressProgramAutoSaveRef.current = true;
      setTimeout(() => {
        suppressProgramAutoSaveRef.current = false;
      }, 400);
      await flushAutoSave(snapshot, { allowEmptyPrograms: true });
      publishSportInvalidation({ kind: 'program' });
      return { ok: true, snapshot };
    },
    [flushAutoSave, buildProgramPersistSnapshot]
  );

  // APE : capture override de jour au moment du save confirmé (état React sinon perdu au reload).
  const apeProvenanceCtxRef = useRef({ workoutDayOverride: null, calendarDayKey: null });
  apeProvenanceCtxRef.current = {
    workoutDayOverride,
    calendarDayKey: getDayName(currentDate)
  };
  const getApeSessionProvenanceContext = useCallback(
    () => ({ ...apeProvenanceCtxRef.current }),
    []
  );
  const activeProgramRef = useRef(activeProgram);
  activeProgramRef.current = activeProgram;
  const getApeActiveProgram = useCallback(() => activeProgramRef.current, []);

  // ✅ PHASE 4 : brouillon exercices/étirements — état dans useWorkoutExercises uniquement (pas de miroir : getCurrentData lit le hook au même rendu)
  const {
    hasUnsavedExercises,
    hasUnsavedStretches,
    tempData,
    getWorkoutDataForSession,
    replaceDraftWorkoutData,
    updateTempExerciseData,
    patchSessionExerciseDraft,
    writeExerciseDraftCell,
    updateTempStretchData,
    saveExerciseChanges,
    discardExerciseChanges,
    saveStretchChanges,
    discardStretchChanges,
    cancelExerciseChanges,
    cancelStretchChanges,
    resetDay,
    flushDirtySessionDraft,
  } = useWorkoutExercises(
    data,
    updateData,
    getDateStr(currentDate),
    cancelPendingAutoSave,
    storageKey,
    getApeSessionProvenanceContext,
    getApeActiveProgram
  );

  const getCurrentData = getWorkoutDataForSession;

  const changeSessionCalendarDate = useCallback(
    (nextDate) => {
      const normalized = new Date(nextDate);
      if (Number.isNaN(normalized.getTime())) return;
      normalized.setHours(12, 0, 0, 0);
      const nextStr = getDateStr(normalized);
      const prevStr = getDateStr(currentDate);
      if (nextStr === prevStr) return;
      setCurrentDate(normalized);
    },
    [currentDate]
  );

  /**
   * P3.4 — Persiste seal P3.3 + journal de révisions **avant** la mutation programme.
   * En cas d’échec de sauvegarde : événement uncertain (pas de preuve high inventée).
   */
  const prepareAndPersistBeforeMutation = useCallback(
    async ({
      previousActiveProgram = activeProgram,
      nextActiveProgram = null,
      nextProgramForRevision = null,
      source = 'update',
      mutationKind = null,
      applicableFrom = null
    } = {}) => {
      const todayYmd = getDateStr(new Date());
      const nowIso = new Date().toISOString();
      // dataRef (getDataSnapshot) — pas getCurrentData/React, sinon course avec setState
      // et perte du journal P3.4 au finalize APE suivant.
      const current =
        (typeof getDataSnapshot === 'function' ? getDataSnapshot() : null) ||
        getCurrentData() ||
        {};
      const bundle = prepareProgramMutationBundle({
        workoutData: current,
        previousActiveProgram,
        nextActiveProgram,
        nextProgramForRevision,
        todayYmd,
        nowIso,
        applicableFrom,
        source,
        mutationKind,
        reliability: REVISION_RELIABILITY.RECORDED,
        sealPastDays: 3
      });

      try {
        let nextWorkout = bundle.workoutData;
        // APE : une édition Programme invalide les propositions devenues incompatibles.
        try {
          const { readApeDecisionMemory, withApeDecisionMemory, invalidateProposalsForProgramChange } =
            await import('../utils/sport/ape/apeDecisionStore.js');
          const mem = readApeDecisionMemory(nextWorkout);
          const inv = invalidateProposalsForProgramChange(mem, {
            programId:
              nextProgramForRevision?.id ||
              nextActiveProgram?.id ||
              previousActiveProgram?.id ||
              null,
            structureFingerprint: null
          });
          if (inv.invalidated > 0) {
            nextWorkout = withApeDecisionMemory(nextWorkout, inv.memory);
          }
        } catch (apeInvErr) {
          console.warn('[APE] invalidation propositions après mutation programme:', apeInvErr);
        }
        await updateData(nextWorkout, { strict: true });
        return {
          ok: true,
          revisionWrote: bundle.revisionWrote,
          revisionReason: bundle.revisionReason,
          revisionId: bundle.revision?.revisionId || null
        };
      } catch (error) {
        console.error('❌ [P3.4] Persistance journal/seal échouée — événement uncertain:', error);
        const uncertainData = markPendingUncertain(bundle.workoutData, {
          source,
          mutationKind,
          reason: 'persist_failed_before_program_mutation',
          intendedRevisionId: bundle.revision?.revisionId || null,
          programId:
            nextProgramForRevision?.id ||
            nextActiveProgram?.id ||
            previousActiveProgram?.id ||
            null
        });
        try {
          await updateData(uncertainData);
        } catch (e2) {
          console.error('❌ [P3.4] Impossible de persister pendingUncertain:', e2);
        }
        return { ok: false, uncertain: true, error };
      }
    },
    [activeProgram, getCurrentData, getDataSnapshot, updateData]
  );

  // ✅ PHASE 4 : Utilisation du hook pour les programmes
  const {
    addProgram,
    activateProgram,
    deactivateProgram,
    deleteProgram,
    updateProgram,
    updateProgramAsync,
    calculateRealUsageDays,
  } = useWorkoutPrograms(
    programs,
    setPrograms,
    activeProgram,
    setActiveProgram,
    data,
    persistProgramsPartial,
    prepareAndPersistBeforeMutation,
    persistProgramsPartialImmediate
  );

  const readDurableProgram = useCallback(
    async (programId) => {
      try {
        const { getContextRow } = await import('../services/workout/workoutContextGateway.js');
        const row = await getContextRow(storageKey);
        if (!row) return null;
        const list = Array.isArray(row.programs) ? row.programs : [];
        const fromList = list.find((p) => String(p?.id) === String(programId));
        if (fromList) return fromList;
        if (row.activeProgram && String(row.activeProgram.id) === String(programId)) {
          return row.activeProgram;
        }
        return null;
      } catch (error) {
        console.warn('[APE] relecture durable programme échouée:', error);
        return null;
      }
    },
    [storageKey]
  );

  // ✅ PHASE 4 : Utilisation du hook pour les exercices exceptionnels
  const {
    addExceptionalExercise,
    removeExceptionalExercise,
  } = useWorkoutExceptionalExercises(getCurrentData, updateData);

  // ✅ PHASE 4 : Utilisation du hook pour les progressions
  const {
    addProgressEntry,
    updateProgressEntry,
    deleteProgressEntry,
    deleteProgressEntryField,
    addProgressPhoto,
    updateProgressPhoto,
    deleteProgressPhoto,
  } = useWorkoutProgress(getCurrentData, updateData);

  // ✅ PHASE 4 : Utilisation du hook pour les justifications
  const {
    setDayJustification,
    removeDayJustification,
    getDayJustification,
  } = useWorkoutJustifications(getCurrentData, updateData, storageKey);

  // ✅ PHASE 4 : openContextDB, saveContextToDB, loadContext, autoSaveContext sont maintenant dans useWorkoutContextStorage

  // Ref peuplée après getTodayWorkoutWrapper (évite la dépendance circulaire).
  const getTodayWorkoutForFreezeRef = useRef(null);
  const activeProgramIdRef = useRef(null);
  activeProgramIdRef.current = activeProgram?.id || null;

  // Hooks personnalisés pour la logique et les statistiques
  const workoutLogic = useWorkoutLogic(
    data,
    updateData,
    getCurrentData,
    updateTempExerciseData,
    updateTempStretchData,
    {
      getLiveExercisesForDate: (date) => {
        const fn = getTodayWorkoutForFreezeRef.current;
        if (typeof fn !== 'function') return [];
        const w = fn(date, false);
        return w?.exercices || w?.exercises || [];
      },
      getActiveProgramId: () => activeProgramIdRef.current
    }
  );
  // CORRECTION: Utiliser toujours les données réelles (data) pour les statistiques et badges
  // Les données temporaires (tempData) ne doivent être utilisées que pour l'édition en cours
  // const workoutStats = useWorkoutStats(); // Commenté temporairement pour éviter l'erreur circulaire

  // Mapping pour stocker la correspondance entre IDs numériques et exercices du programme actif
  const exerciseIdMappingRef = useRef(new Map()); // Map<numericId, {name, originalId}>
  const programNameIndexRef = useRef(new Map());

  useEffect(() => {
    programNameIndexRef.current = buildExerciseNameIndexFromPrograms(programs);
  }, [programs]);

  useEffect(() => {
    configureProgramExerciseLookup({
      userPrograms: programs,
      activeProgramId: activeProgram?.id ?? null
    });
  }, [programs, activeProgram?.id]);

  // Fonction utilitaire pour convertir un ID (string ou number) en ID numérique stable
  const convertToStableNumericId = useCallback((id, index = 0) => {
    if (typeof id === 'number') {
      return id;
    }
    if (typeof id === 'string') {
      // Créer un hash déterministe et stable de l'ID string
      // Utiliser un hash plus robuste pour éviter les collisions
      let hash = 0;
      const str = id.toString();
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convertir en entier 32 bits
      }
      // Ajouter un offset pour éviter les conflits avec les IDs du programme par défaut (< 1000)
      return Math.abs(hash) + 10000;
    }
    // Fallback : utiliser l'index + 10000
    return index + 10000;
  }, []);

  const makeUniqueNumericId = useCallback((baseId, usedIds) => {
    let candidate = baseId;
    let offset = 1;
    while (usedIds.has(candidate)) {
      candidate = baseId + offset;
      offset += 1;
    }
    usedIds.add(candidate);
    return candidate;
  }, []);

  // Mettre à jour le mapping des IDs quand le programme actif change
  useEffect(() => {
    exerciseIdMappingRef.current.clear();
    
    if (activeProgram && activeProgram.schedule) {
      const dayNames = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
      
      dayNames.forEach(dayName => {
        const daySchedule = activeProgram.schedule[dayName];
        const usedIds = new Set();
        if (daySchedule && daySchedule.exercises) {
          daySchedule.exercises.forEach((ex, index) => {
            const baseId = convertToStableNumericId(ex.id, index);
            const numericId = makeUniqueNumericId(baseId, usedIds);
            const previous = exerciseIdMappingRef.current.get(numericId);
            if (previous?.name && ex.name && !sameMovementName(previous.name, ex.name)) return;
            exerciseIdMappingRef.current.set(numericId, {
              name: ex.name,
              originalId: ex.id
            });
          });
        }
        if (daySchedule?.salleVariants) {
          ['semaineA', 'semaineB'].forEach((vk) => {
            const list = daySchedule.salleVariants[vk]?.exercises;
            if (Array.isArray(list)) {
              list.forEach((ex, index) => {
                const baseId = convertToStableNumericId(ex.id, index);
                const numericId = makeUniqueNumericId(baseId, usedIds);
                const previous = exerciseIdMappingRef.current.get(numericId);
                if (previous?.name && ex.name && !sameMovementName(previous.name, ex.name)) return;
                exerciseIdMappingRef.current.set(numericId, {
                  name: ex.name,
                  originalId: ex.id
                });
              });
            }
          });
        }
      });
    }
  }, [activeProgram, convertToStableNumericId, makeUniqueNumericId]);

  // Fonction pour récupérer le nom d'un exercice à partir de son ID
  // ⚠️ IMPORTANT : Définie avant useWorkoutHistory pour éviter l'erreur "Cannot access before initialization"
  const getExerciseNameById = useCallback((exerciseId) => {
    const searchId = typeof exerciseId === 'string' ? parseInt(exerciseId) : exerciseId;
    /** Corrige uniquement le faux template dips 503 — conserve les variantes « avec gilet » distinctes. */
    const cleanLabel = (raw) => {
      const s = String(raw || '').trim();
      if (!s) return s;
      if (/^Dips sur barre parallèle avec gilet$/i.test(s)) return 'Dips sur barre parallèle';
      return s;
    };

    const snapName = getCurrentData()?.exerciseDisplayNames?.[String(searchId)];
    if (snapName && !isFallbackExerciseLabel(snapName)) {
      return cleanLabel(snapName);
    }

    const mappedExercise = exerciseIdMappingRef.current.get(searchId);
    if (mappedExercise?.name) {
      return cleanLabel(mappedExercise.name);
    }

    const fromPrograms = resolveExerciseNameFromIndex(searchId, programNameIndexRef.current);
    if (fromPrograms) {
      return cleanLabel(fromPrograms);
    }
    
    // ✅ PRIORITÉ 2 : Chercher dans le programme actif si disponible (fallback)
    if (activeProgram && activeProgram.schedule) {
      const dayNames = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
      
      for (const dayName of dayNames) {
        const daySchedule = activeProgram.schedule[dayName];
        const searchInList = (list) => {
          if (!Array.isArray(list)) return null;
          for (const ex of list) {
            const expectedNumericId = convertToStableNumericId(ex.id);
            if (expectedNumericId === searchId || ex.id === exerciseId || ex.id === searchId) {
              const label = cleanLabel(ex.name);
              exerciseIdMappingRef.current.set(searchId, { name: label, originalId: ex.id });
              return label;
            }
          }
          return null;
        };
        if (daySchedule?.exercises) {
          const found = searchInList(daySchedule.exercises);
          if (found) return found;
        }
        if (daySchedule?.salleVariants) {
          for (const vk of ['semaineA', 'semaineB']) {
            const found = searchInList(daySchedule.salleVariants[vk]?.exercises);
            if (found) return found;
          }
        }
      }
    }
    
    // ✅ PRIORITÉ 2 : Chercher dans le programme par défaut (workoutProgram)
    for (const day of Object.values(workoutProgram)) {
      if (day.exercices) {
        const exercise = day.exercices.find(ex => ex.id === parseInt(exerciseId));
        if (exercise) {
          return cleanLabel(exercise.name);
        }
      }
      
      // Chercher dans les variantes salle
      if (day.salleVariants) {
        for (const variant of Object.values(day.salleVariants)) {
          if (variant.exercices) {
            const exercise = variant.exercices.find(ex => ex.id === parseInt(exerciseId));
            if (exercise) {
              return cleanLabel(exercise.name);
            }
          }
        }
      }
    }
    
    // ✅ PRIORITÉ 3 : Chercher dans la base de données d'exercices
    try {
      const dbExercise = findExerciseInDatabase(`Exercice ${exerciseId}`);
      if (dbExercise) {
        return cleanLabel(dbExercise.name);
      }
    } catch (e) {
      // Ignorer les erreurs
    }
    
    // Dernier fallback
    return `Exercice ${exerciseId}`;
  }, [activeProgram, convertToStableNumericId, getCurrentData]);

  // ✅ PHASE 4 : Utilisation du hook pour l'historique (après getExerciseNameById)
  const {
    getWorkoutHistory,
  } = useWorkoutHistory(getCurrentData, getExerciseNameById);

  const getProgramRestDay = useCallback((program = activeProgram) => {
    if (!program) return null;
    return normalizeProgramRestConfig(program).restConfig?.restDay || null;
  }, [activeProgram]);

  const getEffectiveRestDayForDate = useCallback(
    (date, program = activeProgram, sourceData = getCurrentData()) => {
      if (!program || !date) return null;
      return resolveEffectiveRestDayForDate({ program, data: sourceData, date });
    },
    [activeProgram, getCurrentData]
  );

  const setSwapRestConfirmEnabled = useCallback(
    async (enabled) => {
      const currentData = getCurrentData();
      const nextData = {
        ...currentData,
        trainingPrefs: {
          ...(currentData.trainingPrefs || {}),
          swapRestConfirmEnabled: enabled !== false
        }
      };
      await updateData(nextData);
    },
    [getCurrentData, updateData]
  );

  const setSessionFeedbackAutoOpenEnabled = useCallback(
    async (enabled) => {
      const currentData = getCurrentData();
      const nextData = {
        ...currentData,
        trainingPrefs: {
          ...(currentData.trainingPrefs || {}),
          sessionFeedbackAutoOpen: enabled !== false
        }
      };
      await updateData(nextData);
    },
    [getCurrentData, updateData]
  );

  /** Objectif sportif Analyses (explicite) — ne déduit rien du programme. */
  const setSportObjectivePrefs = useCallback(
    async ({ value = null, clear = false, useQuizGoal = null } = {}) => {
      const currentData = getCurrentData();
      const { buildSportObjectivePrefsPatch } = await import(
        '../utils/sport/p7SportObjective'
      );
      const nextData = {
        ...currentData,
        trainingPrefs: buildSportObjectivePrefsPatch(currentData.trainingPrefs || {}, {
          value,
          clear,
          useQuizGoal,
          asOf: new Date().toISOString().slice(0, 10)
        })
      };
      await updateData(nextData);
    },
    [getCurrentData, updateData]
  );

  const applyWeeklyRestDaySwap = useCallback(
    async ({ programId, date, fromDay, toDay }) => {
      if (!programId || !date || !isValidWeekDay(fromDay) || !isValidWeekDay(toDay) || fromDay === toDay) {
        return false;
      }
      const weekKey = getWeekStartKey(date);
      if (!weekKey) return false;
      const currentData = getCurrentData();
      const swapDateStr = getDateStr(date);
      const dayJustifications = { ...(currentData.dayJustifications || {}) };
      const fromJust = dayJustifications[swapDateStr];
      if (fromJust?.reason === JUSTIFICATION_REASONS.REPOS) {
        const kept = {
          ...fromJust,
          conflict: {
            type: 'rest-swap',
            message: 'Déclaration de repos conservée après déplacement du repos programmé',
            swappedAt: new Date().toISOString()
          }
        };
        dayJustifications[swapDateStr] = kept;
        if (isDayJustificationStoreV2Enabled() && storageKey) {
          await upsertDayJustification(storageKey, swapDateStr, kept);
        }
      }
      const nextData = {
        ...currentData,
        dayJustifications,
        restDaySwaps: {
          ...(currentData.restDaySwaps || {}),
          [programId]: {
            ...((currentData.restDaySwaps || {})[programId] || {}),
            [weekKey]: {
              fromDay,
              toDay,
              updatedAt: new Date().toISOString()
            }
          }
        }
      };
      await updateData(nextData);
      return true;
    },
    [getCurrentData, updateData, storageKey]
  );

  const workoutLogicRef = useRef(workoutLogic);
  workoutLogicRef.current = workoutLogic;

  // Fonction wrapper pour getTodayWorkout qui utilise activeProgram si disponible
  const getTodayWorkoutWrapper = useCallback((requestedDate, isGymMode = false) => {
    const DAY_ORDER = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
    const normalizeOverrideDays = (override) => {
      if (override == null) return [];
      if (Array.isArray(override)) {
        return DAY_ORDER.filter((d) => override.includes(d));
      }
      if (typeof override === 'string' && override) return [override];
      return [];
    };

    const sessionDateStr = getDateStr(requestedDate);
    const todayStr = getDateStr(currentDate);
    const overrideDays = normalizeOverrideDays(workoutDayOverride);
    const useDayOverride = overrideDays.length > 0 && sessionDateStr === todayStr;
    const resolvedDays = useDayOverride ? overrideDays : [getDayName(requestedDate)];

    const buildFromProgramDay = (dayName, { combineLabel = false } = {}) => {
      if (!activeProgram?.schedule) return null;
      const daySchedule = activeProgram.schedule[dayName];
      if (!daySchedule) return null;

      const currentWeekVariant = getAutoWeekVariant(requestedDate);

      if (activeProgram.availabilitySource === 'quiz' && daySchedule.active === false) {
        const hasExercises =
          Array.isArray(daySchedule.exercises) && daySchedule.exercises.length > 0;
        const et = daySchedule.etirements;
        const hasStretches =
          et &&
          typeof et === 'object' &&
          ['matin', 'midi', 'soir'].some((m) => {
            const slot = et[m];
            return Array.isArray(slot) ? slot.length > 0 : Boolean(slot);
          });
        if (!hasExercises && !hasStretches) {
          return {
            name: daySchedule.name || 'Repos',
            focus: daySchedule.focus || '',
            duree: daySchedule.duration || '',
            exercices: [],
            etirements: undefined,
            isGymMode,
            weekVariant: currentWeekVariant,
            sourceDay: dayName,
          };
        }
      }

      let exercisesToUse = daySchedule.exercises || [];
      let variantName = daySchedule.name || '';

      if (isGymMode && daySchedule.salleVariants) {
        const weekVariantKey = currentWeekVariant === 'A' ? 'semaineA' : 'semaineB';
        const gymVariant = daySchedule.salleVariants[weekVariantKey];
        if (
          gymVariant &&
          Array.isArray(gymVariant.exercises) &&
          gymVariant.exercises.length > 0
        ) {
          exercisesToUse = gymVariant.exercises;
          variantName = gymVariant.name || variantName;
        }
      }

      exercisesToUse = filterExercisesForSessionDate(exercisesToUse, sessionDateStr);

      let focus = daySchedule.focus || '';
      if (activeProgram.availabilitySource === 'quiz' && activeProgram.quizGenerationMeta?.liveCoachEnabled !== false) {
        try {
          const live = applyLiveCoachToExercises(
            exercisesToUse.map((ex) => ({
              ...ex,
              originalId: ex.originalId ?? ex.id
            })),
            {
              activeProgram,
              sessionYmd: sessionDateStr,
              snapshot: getCurrentData(),
              trainingEvidence: activeProgram.quizGenerationMeta?.trainingEvidence
            }
          );
          exercisesToUse = live.exercises;
          if (live.coachNotes?.length && !focus.includes('Coach :')) {
            focus = [focus, live.coachNotes[0]].filter(Boolean).join(' · ');
          }
        } catch {
          // coach live optionnel
        }
      }

      const usedIds = new Set();
      const exercises = exercisesToUse.map((ex, index) => {
        const baseId = convertToStableNumericId(ex.id, index);
        const numericId = makeUniqueNumericId(baseId, usedIds);
        const dayTag = combineLabel
          ? ` · ${dayName.charAt(0).toUpperCase()}${dayName.slice(1)}`
          : '';
        return {
          id: numericId,
          name: `${ex.name || ''}${dayTag}`,
          series: ex.series,
          type: ex.type || 'standard',
          materiel: ex.materiel || 'poids du corps',
          notes: ex.notes || '',
          rest: ex.rest || 90,
          intensity: ex.intensity || 'moderate',
          originalId: ex.id,
          sourceDay: dayName,
        };
      });

      return {
        name: variantName,
        focus,
        duree: daySchedule.duration || '',
        exercices: exercises,
        etirements:
          daySchedule.etirements && typeof daySchedule.etirements === 'object'
            ? daySchedule.etirements
            : undefined,
        pliometrie:
          daySchedule.pliometrie && typeof daySchedule.pliometrie === 'object'
            ? daySchedule.pliometrie
            : undefined,
        drillsCourse:
          daySchedule.drillsCourse && typeof daySchedule.drillsCourse === 'object'
            ? daySchedule.drillsCourse
            : undefined,
        isGymMode,
        weekVariant: currentWeekVariant,
        sourceDay: dayName,
      };
    };

    if (activeProgram && activeProgram.schedule) {
      const combine = resolvedDays.length > 1;
      const parts = resolvedDays
        .map((d) => buildFromProgramDay(d, { combineLabel: combine }))
        .filter(Boolean);

      if (parts.length === 1) {
        return parts[0];
      }
      if (parts.length > 1) {
        const usedIds = new Set();
        const mergedExercices = [];
        parts.forEach((part) => {
          (part.exercices || []).forEach((ex) => {
            const numericId = makeUniqueNumericId(ex.id, usedIds);
            mergedExercices.push({ ...ex, id: numericId });
          });
        });
        const names = parts.map((p) => p.name).filter(Boolean);
        return {
          name: names.join(' + ') || 'Séances combinées',
          focus: parts.map((p) => p.focus).filter(Boolean).join(' · '),
          duree: parts.map((p) => p.duree).filter(Boolean).join(' + '),
          exercices: mergedExercices,
          etirements: parts.find((p) => p.etirements)?.etirements,
          pliometrie: parts.find((p) => p.pliometrie)?.pliometrie,
          drillsCourse: parts.find((p) => p.drillsCourse)?.drillsCourse,
          isGymMode,
          weekVariant: parts[0].weekVariant,
          combinedDays: resolvedDays,
        };
      }
    }

    if (workoutLogicRef.current?.getTodayWorkout) {
      const dayToUse = resolvedDays[0] || getDayName(requestedDate);
      const virtualDate = new Date(requestedDate);
      const dayIndex = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'].indexOf(dayToUse);
      if (dayIndex >= 0) {
        virtualDate.setDate(virtualDate.getDate() - virtualDate.getDay() + dayIndex);
        return workoutLogicRef.current.getTodayWorkout(virtualDate, isGymMode);
      }
      return workoutLogicRef.current.getTodayWorkout(requestedDate, isGymMode);
    }

    return {
      name: null,
      focus: null,
      exercices: [],
      etirements: undefined,
      isGymMode: false,
      weekVariant: getAutoWeekVariant(requestedDate)
    };
  }, [activeProgram, convertToStableNumericId, makeUniqueNumericId, workoutDayOverride, currentDate, getCurrentData]);

  getTodayWorkoutForFreezeRef.current = getTodayWorkoutWrapper;

  // ✅ PHASE 4 : addProgressEntry, updateProgressEntry, deleteProgressEntry, deleteProgressEntryField,
  // addProgressPhoto, updateProgressPhoto, deleteProgressPhoto sont maintenant dans useWorkoutProgress


  // ✅ PHASE 4 : Fonctions utilitaires de l'historique sont maintenant dans workoutHistoryUtils.js
  // getWorkoutHistoryFromData, getUniqueExercisesFromData, getTodayRepsFromData, etc.

  // ✅ ============================================
  // PHASE 1.2 : ACTIONS CONTEXT - DAILY VARIATIONS
  // ============================================
  // Fonctions pour gérer les variations journalières (suppression, ajout, modification d'exercices)
  // Toutes ces fonctions sauvegardent immédiatement (pas de système temp pour variations)

  /**
   * Supprime un exercice du programme pour aujourd'hui uniquement
   * @param {number} exerciseId - ID de l'exercice à supprimer
   * @param {string} [reason] - Raison optionnelle de la suppression
   * @returns {Promise<{success: boolean, variation: object}>}
   */
  const suppressExerciseForToday = async (exerciseId, reason) => {
    try {
      // ✅ Validation stricte de l'entrée
      if (typeof exerciseId !== 'number' || isNaN(exerciseId) || exerciseId <= 0) {
        throw new Error('ID d\'exercice invalide');
      }

      const dateStr = getDateStr(new Date());
      const currentData = getCurrentData();
      
      // ✅ Vérifier que l'exercice existe dans le programme
      const exerciseExists = Object.values(workoutProgram).some(day => {
        if (day.exercices) {
          return day.exercices.some(ex => ex.id === exerciseId);
        }
        if (day.salleVariants) {
          return Object.values(day.salleVariants).some(variant =>
            variant.exercices && variant.exercices.some(ex => ex.id === exerciseId)
          );
        }
        return false;
      });

      if (!exerciseExists) {
        throw new Error(`Exercice ${exerciseId} non trouvé dans le programme`);
      }

      // ✅ Récupérer ou créer la variation pour aujourd'hui
      const existingVariation = currentData.dailyVariations?.[dateStr];
      const suppressedExercises = existingVariation?.suppressedExercises || [];

      // ✅ Vérifier si déjà supprimé (idempotence)
      if (suppressedExercises.includes(exerciseId)) {
        console.log(`⚠️ Exercice ${exerciseId} déjà supprimé pour aujourd'hui`);
        return {
          success: true,
          variation: existingVariation,
          message: 'Exercice déjà supprimé'
        };
      }

      // ✅ Créer ou mettre à jour la variation
      const updatedVariation = {
        date: dateStr,
        suppressedExercises: [...suppressedExercises, exerciseId],
        additionalExercises: existingVariation?.additionalExercises || [],
        reason: reason || existingVariation?.reason,
        createdAt: existingVariation?.createdAt || new Date(),
        lastModifiedAt: new Date(),
        modificationCount: (existingVariation?.modificationCount || 0) + 1,
        version: existingVariation?.version || '1.0',
        schemaVersion: existingVariation?.schemaVersion ?? 1,
        lastExceptionalIdCounter: existingVariation?.lastExceptionalIdCounter || 0,
        ...(existingVariation?.exerciseSeriesOverrides &&
        Object.keys(existingVariation.exerciseSeriesOverrides).length > 0
          ? { exerciseSeriesOverrides: { ...existingVariation.exerciseSeriesOverrides } }
          : {}),
        ...(existingVariation?.exerciseTrainingPatterns &&
        Object.keys(existingVariation.exerciseTrainingPatterns).length > 0
          ? { exerciseTrainingPatterns: { ...existingVariation.exerciseTrainingPatterns } }
          : {})
      };

      // ✅ Sauvegarder immédiatement (action critique) — uniquement la variation du jour (pas de cocher auto).
      // P3.4 : exception datée (pas une révision structurelle globale).
      let updatedData = {
        ...currentData,
        dailyVariations: {
          ...(currentData.dailyVariations || {}),
          [dateStr]: updatedVariation
        }
      };
      updatedData = appendDatedExceptionEvent(updatedData, {
        dateStr,
        suppressedExerciseIds: updatedVariation.suppressedExercises,
        additionalExerciseIds: (updatedVariation.additionalExercises || []).map((e) => e.id),
        seriesOverrides: updatedVariation.exerciseSeriesOverrides || null,
        source: 'suppress_exercise'
      }).workoutData;

      await updateData(updatedData);

      console.log(`✅ Exercice ${exerciseId} supprimé pour aujourd'hui`);
      return {
        success: true,
        variation: updatedVariation,
        message: 'Exercice supprimé avec succès'
      };
    } catch (error) {
      console.error('❌ Erreur lors de la suppression de l\'exercice:', error);
      throw error;
    }
  };

  /**
   * Restaure un exercice supprimé pour aujourd'hui
   * @param {number} exerciseId - ID de l'exercice à restaurer
   * @returns {Promise<{success: boolean, variation: object}>}
   */
  const restoreExerciseForToday = async (exerciseId) => {
    try {
      // ✅ Validation stricte de l'entrée
      if (typeof exerciseId !== 'number' || isNaN(exerciseId) || exerciseId <= 0) {
        throw new Error('ID d\'exercice invalide');
      }

      const dateStr = getDateStr(new Date());
      const currentData = getCurrentData();
      const existingVariation = currentData.dailyVariations?.[dateStr];

      // ✅ Vérifier si variation existe
      if (!existingVariation) {
        throw new Error('Aucune variation trouvée pour aujourd\'hui');
      }

      const suppressedExercises = existingVariation.suppressedExercises || [];

      // ✅ Vérifier si exercice est bien supprimé
      if (!suppressedExercises.includes(exerciseId)) {
        console.log(`⚠️ Exercice ${exerciseId} n'est pas supprimé pour aujourd'hui`);
        return {
          success: true,
          variation: existingVariation,
          message: 'Exercice déjà présent'
        };
      }

      // ✅ Retirer l'exercice de la liste des supprimés
      const updatedSuppressedExercises = suppressedExercises.filter(id => id !== exerciseId);

      // ✅ Mettre à jour la variation
      const updatedVariation = {
        ...existingVariation,
        suppressedExercises: updatedSuppressedExercises,
        lastModifiedAt: new Date(),
        modificationCount: (existingVariation.modificationCount || 0) + 1
      };

      // ✅ Si plus aucune variation, supprimer l'entrée
      const hasSeriesOverrides =
        existingVariation.exerciseSeriesOverrides &&
        Object.keys(existingVariation.exerciseSeriesOverrides).length > 0;
      const hasTrainingPatterns =
        existingVariation.exerciseTrainingPatterns &&
        Object.keys(existingVariation.exerciseTrainingPatterns).length > 0;
      const hasOtherVariations =
        updatedSuppressedExercises.length > 0 ||
        (existingVariation.additionalExercises?.length || 0) > 0 ||
        Boolean(hasSeriesOverrides) ||
        Boolean(hasTrainingPatterns);

      let updatedData = {
        ...currentData,
        dailyVariations: {
          ...(currentData.dailyVariations || {}),
          ...(hasOtherVariations ? { [dateStr]: updatedVariation } : {})
        }
      };

      // ✅ Si pas d'autres variations, supprimer complètement l'entrée
      if (!hasOtherVariations) {
        delete updatedData.dailyVariations[dateStr];
      }

      updatedData = appendDatedExceptionEvent(updatedData, {
        dateStr,
        suppressedExerciseIds: updatedVariation.suppressedExercises || [],
        additionalExerciseIds: (updatedVariation.additionalExercises || []).map((e) => e.id),
        seriesOverrides: updatedVariation.exerciseSeriesOverrides || null,
        source: 'restore_exercise'
      }).workoutData;

      // ✅ Sauvegarder immédiatement (action critique)
      await updateData(updatedData);
      
      // Émettre événement pour synchronisation sidebar
      sidebarEvents.emit(SIDEBAR_EVENTS.WORKOUT_UPDATED, { 
        exerciseId,
        date: dateStr,
        action: 'restored'
      });

      console.log(`✅ Exercice ${exerciseId} restauré pour aujourd'hui`);
      return {
        success: true,
        variation: hasOtherVariations ? updatedVariation : null,
        message: 'Exercice restauré avec succès'
      };
    } catch (error) {
      console.error('❌ Erreur lors de la restauration de l\'exercice:', error);
      throw error;
    }
  };

  /**
   * Surcharge le texte « séries × reps » affiché pour un exercice du programme **uniquement ce jour-là**
   * (sans modifier le programme enregistré). Vide la chaîne pour revenir au prévu du programme.
   *
   * @param {string} dateStr - YYYY-MM-DD
   * @param {number} exerciseId - ID numérique affiché dans Aujourd'hui
   * @param {string|null|undefined} seriesText - ex. "5×15" ou "" pour reset
   */
  const updateExerciseSeriesOverrideForDate = async (dateStr, exerciseId, seriesText) => {
    if (!dateStr || typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new Error('Date invalide');
    }
    if (typeof exerciseId !== 'number' || Number.isNaN(exerciseId) || exerciseId <= 0) {
      throw new Error('ID d\'exercice invalide');
    }
    const currentData = getCurrentData();
    const existing = currentData.dailyVariations?.[dateStr];
    const normalizedSeries =
      seriesText != null && String(seriesText).trim() !== ''
        ? String(seriesText).trim().replace(/\s+/g, '').replace(/[xX]/g, '×')
        : '';

    const prevOverrides = { ...(existing?.exerciseSeriesOverrides || {}) };
    const key = String(exerciseId);
    if (!normalizedSeries) {
      delete prevOverrides[key];
    } else {
      prevOverrides[key] = normalizedSeries;
    }

    const hasOverrides = Object.keys(prevOverrides).length > 0;
    const prevPatterns = { ...(existing?.exerciseTrainingPatterns || {}) };

    const updatedVariation = {
      date: dateStr,
      suppressedExercises: existing?.suppressedExercises || [],
      additionalExercises: existing?.additionalExercises || [],
      reason: existing?.reason,
      createdAt: existing?.createdAt || new Date(),
      lastModifiedAt: new Date(),
      modificationCount: (existing?.modificationCount || 0) + 1,
      version: existing?.version || '1.0',
      schemaVersion: existing?.schemaVersion ?? 1,
      lastExceptionalIdCounter: existing?.lastExceptionalIdCounter || 0,
      ...(hasOverrides ? { exerciseSeriesOverrides: prevOverrides } : {}),
      ...(Object.keys(prevPatterns).length > 0 ? { exerciseTrainingPatterns: prevPatterns } : {})
    };
    if (!hasOverrides) {
      delete updatedVariation.exerciseSeriesOverrides;
    }

    const hasAny =
      (updatedVariation.suppressedExercises?.length || 0) > 0 ||
      (updatedVariation.additionalExercises?.length || 0) > 0 ||
      hasOverrides ||
      Object.keys(prevPatterns).length > 0;

    const nextDaily = { ...(currentData.dailyVariations || {}) };
    if (hasAny) {
      nextDaily[dateStr] = updatedVariation;
    } else {
      delete nextDaily[dateStr];
    }

    let nextData = {
      ...currentData,
      dailyVariations: nextDaily
    };
    nextData = appendDatedExceptionEvent(nextData, {
      dateStr,
      suppressedExerciseIds: updatedVariation.suppressedExercises || [],
      additionalExerciseIds: (updatedVariation.additionalExercises || []).map((e) => e.id),
      seriesOverrides: updatedVariation.exerciseSeriesOverrides || null,
      source: 'series_override'
    }).workoutData;

    await updateData(nextData);
  };

  /**
   * Remplace l’affichage / la fiche d’un exercice programme pour un jour (variation banque).
   * @param {string|null} databaseKey — null pour revenir au programme
   */
  const updateExerciseVariationOverrideForDate = async (dateStr, exerciseId, databaseKey) => {
    if (!dateStr || typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new Error('Date invalide');
    }
    if (typeof exerciseId !== 'number' || Number.isNaN(exerciseId) || exerciseId <= 0) {
      throw new Error('ID d\'exercice invalide');
    }
    const currentData = getCurrentData();
    const existing = currentData.dailyVariations?.[dateStr];
    const prevOverrides = { ...(existing?.exerciseVariationOverrides || {}) };
    const key = String(exerciseId);

    if (!databaseKey) {
      delete prevOverrides[key];
    } else {
      const entry = exerciseDatabase[databaseKey];
      if (!entry) throw new Error('Variation inconnue');
      prevOverrides[key] = {
        name: entry.name || databaseKey,
        databaseKey,
        materiel: entry.equipment || undefined
      };
    }

    const hasVar = Object.keys(prevOverrides).length > 0;
    const updatedVariation = {
      date: dateStr,
      suppressedExercises: existing?.suppressedExercises || [],
      additionalExercises: existing?.additionalExercises || [],
      reason: existing?.reason,
      createdAt: existing?.createdAt || new Date(),
      lastModifiedAt: new Date(),
      modificationCount: (existing?.modificationCount || 0) + 1,
      version: existing?.version || '1.0',
      schemaVersion: existing?.schemaVersion ?? 1,
      lastExceptionalIdCounter: existing?.lastExceptionalIdCounter || 0,
      ...(existing?.exerciseSeriesOverrides
        ? { exerciseSeriesOverrides: { ...existing.exerciseSeriesOverrides } }
        : {}),
      ...(existing?.exerciseTrainingPatterns
        ? { exerciseTrainingPatterns: { ...existing.exerciseTrainingPatterns } }
        : {}),
      ...(hasVar ? { exerciseVariationOverrides: prevOverrides } : {})
    };
    if (!hasVar) delete updatedVariation.exerciseVariationOverrides;

    const hasAny =
      (updatedVariation.suppressedExercises?.length || 0) > 0 ||
      (updatedVariation.additionalExercises?.length || 0) > 0 ||
      (updatedVariation.exerciseSeriesOverrides &&
        Object.keys(updatedVariation.exerciseSeriesOverrides).length > 0) ||
      hasVar ||
      (updatedVariation.exerciseTrainingPatterns &&
        Object.keys(updatedVariation.exerciseTrainingPatterns).length > 0);

    const nextDaily = { ...(currentData.dailyVariations || {}) };
    if (hasAny) nextDaily[dateStr] = updatedVariation;
    else delete nextDaily[dateStr];

    await updateData({ ...currentData, dailyVariations: nextDaily });
  };

  /**
   * @param {string} dateStr - Date au format YYYY-MM-DD
   * @param {object} variation - Variation existante (optionnelle)
   * @returns {string} ID unique au format exceptional_YYYY-MM-DD_NNNN
   */
  const generateExceptionalExerciseId = (dateStr, variation) => {
    // ✅ Stratégie incrémentale : Compteur par date (plus simple, prévisible, garanti unique)
    const currentCounter = variation?.lastExceptionalIdCounter || 0;
    const newCounter = currentCounter + 1;

    // ✅ Validation : Si compteur dépasse 9999, utiliser stratégie hybride
    if (newCounter > 9999) {
      console.warn('⚠️ Compteur dépasse 9999, passage en mode hybride');
      const timestamp = Date.now().toString().slice(-6); // 6 derniers chiffres
      return `exceptional_${dateStr}_${String(newCounter).padStart(4, '0')}_${timestamp}`;
    }

    return `exceptional_${dateStr}_${String(newCounter).padStart(4, '0')}`;
  };

  // ✅ PHASE 4 : addExceptionalExercise et removeExceptionalExercise sont maintenant dans useWorkoutExceptionalExercises
  // Les fonctions updateExceptionalExercise, suppressExerciseForToday, restoreExerciseForToday restent ici pour l'instant

  // ✅ Debounce pour modifications fréquentes (updateExceptionalExercise)
  const updateExceptionalExerciseDebounceRef = useRef(null);
  const pendingUpdateRef = useRef(null);

  /**
   * Met à jour un exercice exceptionnel (avec debounce pour modifications fréquentes)
   * @param {string} exerciseId - ID de l'exercice exceptionnel
   * @param {object} updates - Mises à jour à appliquer
   * @returns {Promise<{success: boolean, exercise: object}>}
   */
  const updateExceptionalExercise = async (exerciseId, updates) => {
    try {
      // ✅ Validation stricte de l'entrée
      if (!exerciseId || typeof exerciseId !== 'string' || !exerciseId.startsWith('exceptional_')) {
        throw new Error('ID d\'exercice exceptionnel invalide');
      }

      if (!updates || typeof updates !== 'object') {
        throw new Error('Mises à jour invalides');
      }

      const dateStr = getDateStr(new Date());
      const currentData = getCurrentData();
      const existingVariation = currentData.dailyVariations?.[dateStr];

      // ✅ Vérifier si variation existe
      if (!existingVariation) {
        throw new Error('Aucune variation trouvée pour aujourd\'hui');
      }

      const additionalExercises = existingVariation.additionalExercises || [];
      const exerciseIndex = additionalExercises.findIndex(ex => ex.id === exerciseId);

      // ✅ Vérifier si exercice existe
      if (exerciseIndex === -1) {
        throw new Error(`Exercice exceptionnel ${exerciseId} non trouvé`);
      }

      const existingExercise = additionalExercises[exerciseIndex];

      // ✅ Validation des mises à jour selon le type
      if (updates.type && !['reps', 'duration'].includes(updates.type)) {
        throw new Error('Le type doit être "reps" ou "duration"');
      }

      if (updates.name !== undefined) {
        if (typeof updates.name !== 'string' || updates.name.trim().length < 2) {
          throw new Error('Le nom doit contenir au moins 2 caractères');
        }
        if (updates.name.trim().length > 100) {
          throw new Error('Le nom ne peut pas dépasser 100 caractères');
        }
      }

      // ✅ Appliquer les mises à jour
      const updatedExercise = {
        ...existingExercise,
        ...updates,
        name: updates.name !== undefined ? updates.name.trim() : existingExercise.name,
        notes: updates.notes !== undefined ? (updates.notes?.trim() || undefined) : existingExercise.notes,
        materiel: updates.materiel !== undefined ? (updates.materiel?.trim() || undefined) : existingExercise.materiel,
        lastModifiedAt: new Date(),
        modificationCount: (existingExercise.modificationCount || 0) + 1
      };

      // ✅ Mettre à jour la liste des exercices
      const updatedAdditionalExercises = [...additionalExercises];
      updatedAdditionalExercises[exerciseIndex] = updatedExercise;

      // ✅ Mettre à jour la variation
      const updatedVariation = {
        ...existingVariation,
        additionalExercises: updatedAdditionalExercises,
        lastModifiedAt: new Date(),
        modificationCount: (existingVariation.modificationCount || 0) + 1
      };

      // ✅ Stocker la mise à jour en attente
      pendingUpdateRef.current = {
        dateStr,
        variation: updatedVariation,
        exercise: updatedExercise
      };

      // ✅ Debounce : Annuler le timer précédent
      if (updateExceptionalExerciseDebounceRef.current) {
        clearTimeout(updateExceptionalExerciseDebounceRef.current);
      }

      // ✅ Sauvegarder après 800ms de debounce
      return new Promise((resolve, reject) => {
        updateExceptionalExerciseDebounceRef.current = setTimeout(async () => {
          try {
            const pending = pendingUpdateRef.current;
            if (!pending) {
              resolve({ success: true, exercise: updatedExercise });
              return;
            }

            const currentDataForSave = getCurrentData();
            const updatedData = {
              ...currentDataForSave,
              dailyVariations: {
                ...(currentDataForSave.dailyVariations || {}),
                [pending.dateStr]: pending.variation
              }
            };

            await updateData(updatedData);
            pendingUpdateRef.current = null;

            console.log(`✅ Exercice exceptionnel ${exerciseId} mis à jour`);
            resolve({
              success: true,
              exercise: pending.exercise,
              message: 'Exercice exceptionnel mis à jour avec succès'
            });
          } catch (error) {
            console.error('❌ Erreur lors de la sauvegarde de la mise à jour:', error);
            pendingUpdateRef.current = null;
            reject(error);
          }
        }, 800); // 800ms debounce
      });
    } catch (error) {
      console.error('❌ Erreur lors de la mise à jour de l\'exercice exceptionnel:', error);
      throw error;
    }
  };

  /**
   * Marque un exercice exceptionnel comme complété
   * @param {string} exerciseId - ID de l'exercice exceptionnel
   * @param {number[]} [actualReps] - Reps réellement effectuées (si type === 'reps')
   * @param {number} [actualDuration] - Durée réelle en secondes (si type === 'duration')
   * @returns {Promise<{success: boolean, exercise: object}>}
   */
  const markExceptionalExerciseComplete = async (exerciseId, actualReps, actualDuration, targetDate = null) => {
    try {
      // ✅ Validation stricte de l'entrée
      if (!exerciseId || typeof exerciseId !== 'string' || !exerciseId.startsWith('exceptional_')) {
        throw new Error('ID d\'exercice exceptionnel invalide');
      }

      let dateStr;
      if (targetDate) {
        const d = targetDate instanceof Date ? targetDate : new Date(targetDate);
        dateStr = getDateStr(d);
      } else {
        const m = String(exerciseId).match(/^exceptional_(\d{4}-\d{2}-\d{2})_/);
        dateStr = m ? m[1] : getDateStr(new Date());
      }
      const currentData = getCurrentData();
      const existingVariation = currentData.dailyVariations?.[dateStr];

      // ✅ Vérifier si variation existe
      if (!existingVariation) {
        throw new Error('Aucune variation trouvée pour ce jour');
      }

      const additionalExercises = existingVariation.additionalExercises || [];
      const exerciseIndex = additionalExercises.findIndex(ex => ex.id === exerciseId);

      // ✅ Vérifier si exercice existe
      if (exerciseIndex === -1) {
        throw new Error(`Exercice exceptionnel ${exerciseId} non trouvé`);
      }

      const existingExercise = additionalExercises[exerciseIndex];

      // ✅ Logique intelligente selon le type
      const updatedExercise = {
        ...existingExercise,
        completed: true,
        completedAt: new Date(),
        lastModifiedAt: new Date(),
        modificationCount: (existingExercise.modificationCount || 0) + 1
      };

      if (existingExercise.type === 'reps') {
        // ✅ Si actualReps fourni, utiliser (priorité)
        // Sinon, utiliser repsPerSeries planifiées
        const repsToUse = actualReps || existingExercise.repsPerSeries || [];
        
        // ✅ Validation : s'assurer que toutes les valeurs sont valides
        const validatedReps = repsToUse.filter(r => typeof r === 'number' && r > 0 && r < 10000);
        
        if (validatedReps.length === 0) {
          console.warn('⚠️ Aucune rep valide fournie, utilisation reps planifiées');
          updatedExercise.actualReps = existingExercise.repsPerSeries || [];
        } else {
          updatedExercise.actualReps = validatedReps;
        }
        
        updatedExercise.totalReps = updatedExercise.actualReps.reduce((sum, r) => sum + r, 0);
        
        // ✅ Validation : si actualReps différentes de planifiées, logger pour analytics
        if (actualReps && existingExercise.repsPerSeries && 
            actualReps.length === existingExercise.repsPerSeries.length) {
          const plannedTotal = existingExercise.repsPerSeries.reduce((sum, r) => sum + r, 0);
          const actualTotal = updatedExercise.totalReps;
          const diff = actualTotal - plannedTotal;
          const diffPercent = plannedTotal > 0 ? (diff / plannedTotal * 100) : 0;
          
          if (Math.abs(diff) > 5 || Math.abs(diffPercent) > 20) {
            console.log(`📊 Exercice "${existingExercise.name}" : ${actualTotal} reps effectuées vs ${plannedTotal} planifiées (diff: ${diff > 0 ? '+' : ''}${diff}, ${diffPercent > 0 ? '+' : ''}${diffPercent.toFixed(1)}%)`);
            
            // ✅ Enregistrer dans métadonnées pour analytics
            updatedExercise.performance = {
              ...existingExercise.performance,
              deviationFromPlanned: diff,
              deviationPercent: diffPercent
            };
          }
        }
      } else if (existingExercise.type === 'duration') {
        // ✅ Si actualDuration fourni, utiliser (priorité)
        // Sinon, utiliser duration planifiée
        const durationToUse = actualDuration || existingExercise.duration;
        
        if (!durationToUse || durationToUse <= 0) {
          console.warn('⚠️ Durée invalide, utilisation durée planifiée');
          updatedExercise.actualDuration = existingExercise.duration || 0;
        } else {
          updatedExercise.actualDuration = durationToUse;
        }
        
        // ✅ Validation : si actualDuration très différente de planifiée, logger
        if (actualDuration && existingExercise.duration) {
          const diff = Math.abs(actualDuration - existingExercise.duration);
          const diffPercent = (diff / existingExercise.duration) * 100;
          
          if (diffPercent > 20) {
            const minutes = Math.floor(actualDuration / 60);
            const seconds = actualDuration % 60;
            const plannedMinutes = Math.floor(existingExercise.duration / 60);
            const plannedSeconds = existingExercise.duration % 60;
            
            console.log(`⏱️ Exercice "${existingExercise.name}" : ${minutes}min ${seconds}s effectuées vs ${plannedMinutes}min ${plannedSeconds}s planifiées (${diffPercent.toFixed(0)}% différence)`);
            
            // ✅ Enregistrer dans métadonnées pour analytics
            updatedExercise.performance = {
              ...existingExercise.performance,
              deviationFromPlanned: diff,
              deviationPercent: diffPercent
            };
          }
        }
      }

      // ✅ Mettre à jour la liste des exercices
      const updatedAdditionalExercises = [...additionalExercises];
      updatedAdditionalExercises[exerciseIndex] = updatedExercise;

      // ✅ Mettre à jour la variation
      const updatedVariation = {
        ...existingVariation,
        additionalExercises: updatedAdditionalExercises,
        lastModifiedAt: new Date(),
        modificationCount: (existingVariation.modificationCount || 0) + 1
      };

      const storageKey = exceptionalExerciseStorageKey(dateStr, exerciseId);
      const storedValue = recordedValueForExceptionalExercise(updatedExercise);

      // ✅ Sauvegarder immédiatement (action critique)
      // La liste « exercices accomplis » et le total de reps lisent checkedExercises + reps.
      const updatedData = {
        ...currentData,
        dailyVariations: {
          ...(currentData.dailyVariations || {}),
          [dateStr]: updatedVariation
        },
        checkedExercises: {
          ...(currentData.checkedExercises || {}),
          [storageKey]: true,
        },
        reps: {
          ...(currentData.reps || {}),
          ...(storedValue > 0 ? { [storageKey]: String(storedValue) } : {}),
        },
      };

      await updateData(updatedData, { strict: true, sessionDay: dateStr });

      console.log(`✅ Exercice exceptionnel "${existingExercise.name}" marqué comme complété`);
      return {
        success: true,
        exercise: updatedExercise,
        message: 'Exercice exceptionnel marqué comme complété'
      };
    } catch (error) {
      console.error('❌ Erreur lors de la complétion de l\'exercice exceptionnel:', error);
      throw error;
    }
  };

  // ✅ ============================================
  // FIN PHASE 1.2 : ACTIONS CONTEXT - DAILY VARIATIONS
  // ============================================

  /**
   * ✅ NOUVEAU : Supprime toutes les sessions mock d'endurance de workoutData
   * Identifie et supprime les sessions avec des valeurs suspectes ou impossibles
   * @returns {Promise<{deleted: number, details: object}>} Nombre de sessions supprimées
   */
  const deleteMockEnduranceSessions = useCallback(async () => {
    try {
      const currentData = getCurrentData();
      const enduranceData = currentData?.enduranceData || {};
      const sessions = enduranceData.sessions || {};
      
      let totalDeleted = 0;
      const details = {
        boxing: 0,
        pushups: 0,
        swimming: 0,
        jumprope: 0,
        running: 0
      };
      
      // ✅ PHASE 1 : Utiliser la fonction centralisée depuis calendarUtils
      // isMockSession remplacé par isMockEnduranceSession (importée)
      
      // Filtrer les sessions mock pour chaque type d'activité
      const cleanedSessions = {};
      
      Object.entries(sessions).forEach(([activityType, activitySessions]) => {
        if (Array.isArray(activitySessions)) {
          const validSessions = activitySessions.filter(session => {
            // ✅ PHASE 1 : Utiliser la fonction centralisée
            const isMock = isMockEnduranceSession(session);
            if (isMock) {
              details[activityType] = (details[activityType] || 0) + 1;
              totalDeleted++;
            }
            return !isMock;
          });
          cleanedSessions[activityType] = validSessions;
        } else {
          cleanedSessions[activityType] = activitySessions;
        }
      });
      
      // Sauvegarder les sessions nettoyées
      const updatedData = {
        ...currentData,
        enduranceData: {
          ...enduranceData,
          sessions: cleanedSessions,
          lastUpdated: new Date().toISOString()
        }
      };
      
      await updateData(updatedData);
      
      console.log(`[WorkoutContext] ✅ Supprimé ${totalDeleted} sessions mock d'endurance:`, details);
      
      return {
        deleted: totalDeleted,
        details
      };
    } catch (error) {
      console.error('[WorkoutContext] ❌ Erreur lors de la suppression des sessions mock:', error);
      throw error;
    }
  }, [getCurrentData, updateData]);

  // ✅ NOUVEAU : Fonctions de gestion des justifications des jours sans activité
  // Pattern identique aux autres fonctions de gestion (useCallback pour performance)
  
  // ✅ PHASE 4 : setDayJustification, removeDayJustification, getDayJustification sont maintenant dans useWorkoutJustifications

  // ============================================================
  // CIRCUITS — CRUD définitions + assignation programme + tours
  // ============================================================

  /**
   * Crée ou met à jour une définition de circuit (bibliothèque globale).
   * @param {object} input - Définition partielle (le moteur normalise).
   * @returns {Promise<object>} La définition normalisée et persistée.
   */
  const saveCircuitDefinition = useCallback(async (input) => {
    const normalized = normalizeCircuitDefinition(input);
    const currentData = getCurrentData();
    const updatedDefs = upsertCircuitDefinition(currentData.circuitDefinitions, normalized);
    await updateData(
      {
        ...currentData,
        circuitDefinitions: updatedDefs
      },
      { strict: true }
    );
    return normalized;
  }, [getCurrentData, updateData]);

  /** Persistance atomique de plusieurs définitions (migration circuits legacy). */
  const saveCircuitDefinitionsBatch = useCallback(
    async (definitionsMap) => {
      if (!definitionsMap || typeof definitionsMap !== 'object') return;
      const entries = Object.entries(definitionsMap).filter(([, def]) => def && def.id);
      if (entries.length === 0) return;
      const currentData = getCurrentData();
      const merged = { ...(currentData.circuitDefinitions || {}) };
      entries.forEach(([id, def]) => {
        merged[id] = def;
      });
      await updateData(
        {
          ...currentData,
          circuitDefinitions: merged
        },
        { strict: true }
      );
    },
    [getCurrentData, updateData]
  );

  /**
   * Supprime une définition de circuit + nettoie sa progression et ses
   * références dans les programmes.
   */
  const deleteCircuitDefinition = useCallback(async (circuitId) => {
    if (!circuitId || typeof circuitId !== 'string') return;
    const currentData = getCurrentData();
    const cleaned = removeCircuitFromState(
      {
        circuitDefinitions: currentData.circuitDefinitions || {},
        circuitProgress: currentData.circuitProgress || {}
      },
      circuitId
    );

    await updateData({
      ...currentData,
      circuitDefinitions: cleaned.circuitDefinitions,
      circuitProgress: cleaned.circuitProgress
    });

    // Nettoyer les références dans les programmes
    const allPrograms = Array.isArray(programs) ? programs : [];
    allPrograms.forEach((program) => {
      if (!program?.schedule) return;
      let touched = false;
      const newSchedule = {};
      Object.entries(program.schedule).forEach(([dayName, day]) => {
        const ids = Array.isArray(day?.circuitIds) ? day.circuitIds : [];
        if (ids.includes(circuitId)) {
          touched = true;
          newSchedule[dayName] = {
            ...day,
            circuitIds: ids.filter((id) => id !== circuitId)
          };
        } else {
          newSchedule[dayName] = day;
        }
      });
      if (touched) {
        updateProgram({ ...program, schedule: newSchedule });
      }
    });
  }, [getCurrentData, updateData, programs, updateProgram]);

  /**
   * Assigne (ou retire) un circuit à un jour d'un programme.
   * @param {string} programId
   * @param {string} dayName - "lundi", "mardi", ...
   * @param {string} circuitId
   * @param {boolean} [enabled=true]
   */
  const assignCircuitToProgramDay = useCallback((programId, dayName, circuitId, enabled = true) => {
    if (!programId || !dayName || !circuitId) return;
    const program = (Array.isArray(programs) ? programs : []).find((p) => p?.id === programId)
      || (activeProgram?.id === programId ? activeProgram : null);
    if (!program) {
      console.warn('[WorkoutContext] assignCircuitToProgramDay: programme introuvable', programId);
      return;
    }
    const updated = toggleCircuitOnProgramDay(program, dayName, circuitId, enabled);
    updateProgram(updated);
  }, [programs, activeProgram, updateProgram]);

  /**
   * Incrémente le compteur de tours d'un circuit pour une date donnée.
   * @param {string|Date} date
   * @param {string} circuitId
   * @returns {Promise<{ roundsCompleted: number, finishedAt?: string }>}
   */
  const incrementCircuitRound = useCallback(async (date, circuitId) => {
    if (!circuitId) return null;
    const currentData = getCurrentData();
    const def = currentData.circuitDefinitions?.[circuitId];
    if (!def) {
      console.warn('[WorkoutContext] incrementCircuitRound: circuit introuvable', circuitId);
      return null;
    }
    const nextProgress = incrementCircuitRoundUtil(currentData.circuitProgress, date, circuitId, def);
    await updateData({
      ...currentData,
      circuitProgress: nextProgress
    });
    const dateStr = typeof date === 'string' ? date : getDateStr(date);
    return nextProgress[dateStr]?.[circuitId] || null;
  }, [getCurrentData, updateData]);

  /** Décrémente (sans tomber sous zéro) le compteur de tours. */
  const decrementCircuitRound = useCallback(async (date, circuitId) => {
    if (!circuitId) return null;
    const currentData = getCurrentData();
    const nextProgress = decrementCircuitRoundUtil(currentData.circuitProgress, date, circuitId);
    await updateData({
      ...currentData,
      circuitProgress: nextProgress
    });
    const dateStr = typeof date === 'string' ? date : getDateStr(date);
    return nextProgress[dateStr]?.[circuitId] || null;
  }, [getCurrentData, updateData]);

  const contextValue = {
    // États principaux
    currentDate,
    setCurrentDate,
    changeSessionCalendarDate,
    setActiveTab,
    requestOpenEnduranceSubTab,
    requestOpenCalendarDay,
    weekVariant,
    setWeekVariant,
    statsPeriod,
    setStatsPeriod,
    isGymMode,
    setIsGymMode,
    workoutDayOverride,
    setWorkoutDayOverride,
    getProgramRestDay,
    getEffectiveRestDayForDate,
    applyWeeklyRestDaySwap,
    setSwapRestConfirmEnabled,
    setSessionFeedbackAutoOpenEnabled,
    setSportObjectivePrefs,
    
    // Données et fonctions de données
    data,
    isWorkoutDataLoading,
    updateData,
    loadFromDB,
    saveToDB,
    getCurrentData,
    getDataSnapshot,
    resetDay,
    
    // Gestion des modifications temporaires
    hasUnsavedExercises,
    hasUnsavedStretches,
    tempData,
    updateTempExerciseData,
    patchSessionExerciseDraft,
    writeExerciseDraftCell,
    updateTempStretchData,
    saveExerciseChanges,
    discardExerciseChanges,
    saveStretchChanges,
    discardStretchChanges,
    cancelExerciseChanges,
    cancelStretchChanges,
    replaceDraftWorkoutData,
    
    // États des modales
    showSettings,
    setShowSettings,
    showPhotoModal,
    setShowPhotoModal,
    showProgressModal,
    setShowProgressModal,
    showChartsModal,
    setShowChartsModal,
    showHeatmapModal,
    setShowHeatmapModal,
    showAdvancedStats: showAdvancedStatsModal,
    setShowAdvancedStats: setShowAdvancedStatsModal,
    showSessionFeedback,
    setShowSessionFeedback,
    showExerciseVariations,
    setShowExerciseVariations,
    showProgramEditor,
    setShowProgramEditor,
    showTrainingCycles,
    setShowTrainingCycles,
    
    // États spécifiques
    selectedExercise,
    setSelectedExercise,
    sessionData,
    setSessionData,
    editingProgram,
    setEditingProgram,
    progressForm,
    setProgressForm,
    
    // Fonctions de photos de progression
    addProgressEntry,
    updateProgressEntry,
    deleteProgressEntry,
    deleteProgressEntryField,
    addProgressPhoto,
    updateProgressPhoto, // ✅ PHASE 1.3 : Mise à jour photo par ID
    deleteProgressPhoto,
    
    // Fonctions homepageImages supprimées - maintenant gérées par useHomepageImages indépendant
    
    // Gestion des programmes
    programs,
    setPrograms,
    activeProgram,
    setActiveProgram,
    programHistory,
    setProgramHistory,
    addProgram,
    activateProgram,
    deactivateProgram,
    deleteProgram,
    updateProgram,
    updateProgramAsync,
    readDurableProgram,
    calculateRealUsageDays,
    getExerciseNameById,
    
    // Programmes personnalisés
    customPrograms,
    setCustomPrograms,
    
    // Fonctions de données
    // Hooks personnalisés (spread seulement si défini)
    ...(workoutLogic || {}),
    // ✅ Surcharger getTodayWorkout pour utiliser activeProgram
    getTodayWorkout: getTodayWorkoutWrapper || (workoutLogic?.getTodayWorkout),

    addExceptionalExercise,
    removeExceptionalExercise,
    markExceptionalExerciseComplete,
    suppressExerciseForToday,
    restoreExerciseForToday,
    updateExerciseSeriesOverrideForDate,
    updateExerciseVariationOverrideForDate,
    
    // Fonctions de statistiques
    getWorkoutHistory,
    
    // ✅ NOUVEAU : Fonction pour supprimer les sessions mock d'endurance
    deleteMockEnduranceSessions,
    
    // ✅ NOUVEAU : Gestion des justifications des jours sans activité
    setDayJustification,
    removeDayJustification,
    getDayJustification,
    
    // ✅ Fonction pour sauvegarder les feedbacks de session
    saveSessionFeedback,

    // Circuits (bibliothèque + assignation programme + suivi des tours)
    saveCircuitDefinition,
    saveCircuitDefinitionsBatch,
    deleteCircuitDefinition,
    assignCircuitToProgramDay,
    incrementCircuitRound,
    decrementCircuitRound,
    flushDirtySessionDraft
  };

  // Sauvegarde automatique du contexte
  useEffect(() => {
    if (isInitialLoadRef.current) return;
    if (authLoading || !isAuthenticated) return;
    if (deferredProgramSaveTimerRef.current || pendingProgramSnapshotRef.current) return;
    if (suppressProgramAutoSaveRef.current) {
      suppressProgramAutoSaveRef.current = false;
      return;
    }
    const contextData = {
      programs,
      activeProgram,
      programHistory,
      weekVariant,
      isGymMode
    };
    autoSaveContext(contextData);
  }, [
    programs,
    activeProgram,
    programHistory,
    weekVariant,
    isGymMode,
    autoSaveContext,
    authLoading,
    isAuthenticated
  ]);

  const programsRef = useRef(programs);
  // activeProgramRef déjà déclaré plus haut (APE) — ne pas redéclarer.
  const programHistoryRef = useRef(programHistory);
  const weekVariantRef = useRef(weekVariant);
  const isGymModeRef = useRef(isGymMode);
  useEffect(() => {
    programsRef.current = programs;
    activeProgramRef.current = activeProgram;
    programHistoryRef.current = programHistory;
    weekVariantRef.current = weekVariant;
    isGymModeRef.current = isGymMode;
  }, [programs, activeProgram, programHistory, weekVariant, isGymMode]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    return registerAppPersistenceFlush(async () => {
      if (deferredProgramSaveTimerRef.current) {
        clearTimeout(deferredProgramSaveTimerRef.current);
        deferredProgramSaveTimerRef.current = null;
      }
      const pending = pendingProgramSnapshotRef.current;
      pendingProgramSnapshotRef.current = null;
      cancelPendingAutoSave?.();
      await flushPendingSaveNow({ forcePersist: true });
      await flushAutoSave(
        pending || {
          programs: programsRef.current,
          activeProgram: activeProgramRef.current,
          programHistory: programHistoryRef.current,
          weekVariant: weekVariantRef.current,
          isGymMode: isGymModeRef.current,
        },
        pending ? { allowEmptyPrograms: true } : undefined
      );
    });
  }, [isAuthenticated, flushAutoSave, cancelPendingAutoSave, flushPendingSaveNow]);

  useEffect(() => {
    if (isInitialLoadRef.current) return;
    if (!isAuthenticated) return;
    const { accessToken } = readServerTokens();
    scheduleSportProgramContextCloudPush({
      accessToken,
      programs,
      activeProgram,
      weekVariant,
      isGymMode
    });
  }, [isAuthenticated, programs, activeProgram, weekVariant, isGymMode]);

  // ✅ NORMALISATION: Migration automatique photos existantes (convertir photo → url)
  useEffect(() => {
    const migratePhotos = async () => {
      if (!data?.progressPhotos || data.progressPhotos.length === 0) {
        return;
      }

      // Vérifier si migration nécessaire
      const needsMigration = data.progressPhotos.some(photo => 
        photo.photo && (!photo.url || photo.version !== '2.0')
      );

      if (!needsMigration) {
        return; // Déjà normalisé
      }

      try {
        const { migratePhotoEntries } = await import('../components/BodyTracking/utils/photoNormalizer');
        const migratedPhotos = migratePhotoEntries(data.progressPhotos);

        // Si photos migrées, sauvegarder
        if (migratedPhotos.length !== data.progressPhotos.length || 
            migratedPhotos.some((p, i) => p !== data.progressPhotos[i])) {
          const updatedData = {
            ...data,
            progressPhotos: migratedPhotos
          };
          await updateData(updatedData);
          console.log('✅ Migration photos: structure normalisée (photo → url)');
        }
      } catch (error) {
        console.error('❌ Erreur migration photos:', error);
      }
    };

    migratePhotos();
  }, [data?.progressPhotos, updateData]);

  // Nouveau programme Musculation - Haut Pectoraux & Épaules
  const newMusculationProgram = {
    id: 'musculation-haut-pecs-epaules',
    name: "Programme Musculation - Haut Pectoraux & Épaules",
    description: "Programme d'entraînement axé sur le développement du haut des pectoraux, des épaules et des bras",
    duration: 4,
    goal: "Développement musculaire ciblé - Haut de pecs, épaules, dos, jambes",
    createdAt: new Date('2025-01-20').toISOString(),
    updatedAt: new Date('2025-01-20').toISOString(),
    status: 'inactive',
    schedule: {
      lundi: {
        name: "HAUT DES PECS + ÉPAULES (PRIORITÉ)",
        focus: "Haut de pecs + deltoïde latéral",
        duration: "60-75 min",
        notes: "",
        etirements: {
          matin: { name: "Étirements matinaux", duration: "5-7 min", instructions: "" },
          midi: { name: "Pause active", duration: "4-6 min", instructions: "" },
          soir: { name: "Récupération", duration: "5-7 min", instructions: "" }
        },
        exercises: [
          { id: "pompes_declinees", name: "Pompes déclinées sur poignées", series: "4×8–15", reps: "", rest: 90, intensity: "heavy", notes: "tempo 4–1–1", materiel: "poignées", type: "standard" },
          { id: "developpe_sol_unilateral", name: "Développé au sol unilatéral (angle claviculaire)", series: "4×10–12", reps: "", rest: 90, intensity: "heavy", notes: "/ bras", materiel: "haltères", type: "standard" },
          { id: "ecartes_elastique", name: "Écartés élastique bas → haut", series: "4×15–25", reps: "", rest: 60, intensity: "moderate", notes: "pause 2s en haut", materiel: "élastique", type: "standard" },
          { id: "elevations_laterales_haltères", name: "Élévations latérales haltère strictes", series: "5×12–15", reps: "", rest: 45, intensity: "moderate", notes: "repos 45s", materiel: "haltères", type: "standard" },
          { id: "elevations_laterales_elastique", name: "Élévations latérales élastique (tension continue)", series: "3×20–25", reps: "", rest: 45, intensity: "moderate", notes: "", materiel: "élastique", type: "standard" },
          { id: "circuit_abdos_lundi", name: "Circuit abdos", series: "2 TOURS", reps: "", rest: 30, intensity: "moderate", notes: "", materiel: "poids du corps", type: "circuit" },
          { id: "finisher_pompes_lundi", name: "Finisher - 100 pompes", series: "5×20 ou 10×10", reps: "", rest: 60, intensity: "moderate", notes: "pas de corde ce jour-là", materiel: "poids du corps", type: "finisher" }
        ]
      },
      mardi: {
        name: "DOS LARGEUR + BICEPS",
        focus: "V-taper + bras pleins",
        duration: "60-75 min",
        notes: "",
        etirements: {
          matin: { name: "Étirements matinaux", duration: "5-7 min", instructions: "" },
          midi: { name: "Pause active", duration: "4-6 min", instructions: "" },
          soir: { name: "Récupération", duration: "5-7 min", instructions: "" }
        },
        exercises: [
          { id: "tirage_elastique_bras_tendus", name: "Tirage élastique bras tendus", series: "4×15–20", reps: "", rest: 60, intensity: "moderate", notes: "", materiel: "élastique", type: "standard" },
          { id: "tractions_australiennes", name: "Tractions australiennes (barres parallèles)", series: "4×8–12", reps: "", rest: 90, intensity: "heavy", notes: "", materiel: "barres parallèles", type: "standard" },
          { id: "rowing_elastique_lourd", name: "Rowing élastique lourd", series: "5×10–15", reps: "", rest: 90, intensity: "heavy", notes: "pause 2s", materiel: "élastique", type: "standard" },
          { id: "curl_incline_sol", name: "Curl incliné au sol (lent)", series: "4×10–12", reps: "", rest: 60, intensity: "moderate", notes: "", materiel: "haltères", type: "standard" },
          { id: "curl_marteau_elastique", name: "Curl marteau élastique", series: "3×12–15", reps: "", rest: 60, intensity: "moderate", notes: "", materiel: "élastique", type: "standard" },
          { id: "circuit_abdos_mardi", name: "Circuit abdos", series: "1 TOUR", reps: "", rest: 30, intensity: "moderate", notes: "", materiel: "poids du corps", type: "circuit" },
          { id: "cardio_corde_mardi", name: "Corde à sauter", series: "8–10 min", reps: "", rest: 0, intensity: "moderate", notes: "rythme modéré - pas de pompes ce jour-là", materiel: "corde à sauter", type: "cardio" }
        ]
      },
      mercredi: {
        name: "JAMBES + ABDOS",
        focus: "Hormones + équilibre + gainage",
        duration: "60-75 min",
        notes: "",
        etirements: {
          matin: { name: "Étirements matinaux", duration: "5-7 min", instructions: "" },
          midi: { name: "Pause active", duration: "4-6 min", instructions: "" },
          soir: { name: "Récupération", duration: "5-7 min", instructions: "" }
        },
        exercises: [
          { id: "squat_gobelet_lourd", name: "Squat gobelet lourd", series: "4×10–15", reps: "", rest: 90, intensity: "heavy", notes: "", materiel: "haltère", type: "standard" },
          { id: "fentes_arriere_longues", name: "Fentes arrière longues", series: "4×10–12", reps: "", rest: 90, intensity: "moderate", notes: "/ jambe", materiel: "poids du corps", type: "standard" },
          { id: "pont_fessier_charge", name: "Pont fessier au sol chargé", series: "4×15–20", reps: "", rest: 60, intensity: "moderate", notes: "pause 2s", materiel: "haltère", type: "standard" },
          { id: "mollets_debout_haltère", name: "Mollets debout haltère", series: "5×15–25", reps: "", rest: 45, intensity: "moderate", notes: "", materiel: "haltère", type: "standard" },
          { id: "circuit_abdos_mercredi", name: "Circuit abdos", series: "3 TOURS", reps: "", rest: 30, intensity: "moderate", notes: "jour principal abdos", materiel: "poids du corps", type: "circuit" },
          { id: "cardio_corde_mercredi", name: "Corde à sauter", series: "8 min", reps: "", rest: 0, intensity: "moderate", notes: "", materiel: "corde à sauter", type: "cardio" }
        ]
      },
      jeudi: {
        name: "REPOS TOTAL",
        focus: "Récupération",
        duration: "0 min",
        notes: "Récupération obligatoire",
        etirements: {
          matin: { name: "Étirements matinaux", duration: "5-7 min", instructions: "Marche légère / mobilité si envie" },
          midi: { name: "Pause active", duration: "4-6 min", instructions: "" },
          soir: { name: "Récupération", duration: "5-7 min", instructions: "" }
        },
        exercises: []
      },
      vendredi: {
        name: "ÉPAULES + BRAS (TRICEPS PRIORITÉ)",
        focus: "Largeur d'épaules + bras plus épais",
        duration: "60-75 min",
        notes: "",
        etirements: {
          matin: { name: "Étirements matinaux", duration: "5-7 min", instructions: "" },
          midi: { name: "Pause active", duration: "4-6 min", instructions: "" },
          soir: { name: "Récupération", duration: "5-7 min", instructions: "" }
        },
        exercises: [
          { id: "elevations_laterales_mecaniques", name: "Élévations latérales mécaniques", series: "3 rounds", reps: "", rest: 60, intensity: "moderate", notes: "12 strictes → 10 partielles → 20 rapides", materiel: "haltères", type: "standard" },
          { id: "oiseau_elastique", name: "Oiseau élastique", series: "4×15–20", reps: "", rest: 60, intensity: "moderate", notes: "", materiel: "élastique", type: "standard" },
          { id: "dips_barres_paralleles", name: "Dips aux barres parallèles (buste droit)", series: "4×8–12", reps: "", rest: 90, intensity: "heavy", notes: "", materiel: "barres parallèles", type: "standard" },
          { id: "extension_triceps_tete", name: "Extension triceps au-dessus de la tête (haltère)", series: "4×10–12", reps: "", rest: 60, intensity: "moderate", notes: "", materiel: "haltère", type: "standard" },
          { id: "curl_concentration", name: "Curl concentration", series: "3×12", reps: "", rest: 60, intensity: "moderate", notes: "/ bras", materiel: "haltère", type: "standard" },
          { id: "circuit_abdos_vendredi", name: "Circuit abdos", series: "1 TOUR", reps: "", rest: 30, intensity: "moderate", notes: "", materiel: "poids du corps", type: "circuit" },
          { id: "finisher_pompes_vendredi", name: "Finisher - 100 pompes", series: "100", reps: "", rest: 60, intensity: "moderate", notes: "pas de corde", materiel: "poids du corps", type: "finisher" }
        ]
      },
      samedi: {
        name: "DOS ÉPAISSEUR + LOMBAIRES",
        focus: "Dos dense et solide",
        duration: "60-75 min",
        notes: "",
        etirements: {
          matin: { name: "Étirements matinaux", duration: "5-7 min", instructions: "" },
          midi: { name: "Pause active", duration: "4-6 min", instructions: "" },
          soir: { name: "Récupération", duration: "5-7 min", instructions: "" }
        },
        exercises: [
          { id: "rowing_elastique_prise_basse", name: "Rowing élastique prise basse", series: "5×8–12", reps: "", rest: 90, intensity: "heavy", notes: "", materiel: "élastique", type: "standard" },
          { id: "tirage_elastique_prise_neutre", name: "Tirage élastique prise neutre", series: "4×12–15", reps: "", rest: 60, intensity: "moderate", notes: "pause 2s", materiel: "élastique", type: "standard" },
          { id: "face_pull_elastique", name: "Face pull élastique", series: "4×15–20", reps: "", rest: 60, intensity: "moderate", notes: "", materiel: "élastique", type: "standard" },
          { id: "extensions_lombaires_sol", name: "Extensions lombaires au sol", series: "3×15–20", reps: "", rest: 60, intensity: "moderate", notes: "", materiel: "poids du corps", type: "standard" },
          { id: "gainage_lateral_statique", name: "Gainage latéral statique", series: "3×40s", reps: "", rest: 60, intensity: "moderate", notes: "/ côté", materiel: "poids du corps", type: "standard" },
          { id: "cardio_corde_samedi", name: "Corde à sauter", series: "8–10 min", reps: "", rest: 0, intensity: "moderate", notes: "", materiel: "corde à sauter", type: "cardio" }
        ]
      },
      dimanche: {
        name: "PECS COMPLETS + RAPPELS",
        focus: "Volume pecs + rappel épaules / triceps",
        duration: "60-75 min",
        notes: "",
        etirements: {
          matin: { name: "Étirements matinaux", duration: "5-7 min", instructions: "" },
          midi: { name: "Pause active", duration: "4-6 min", instructions: "" },
          soir: { name: "Récupération", duration: "5-7 min", instructions: "" }
        },
        exercises: [
          { id: "pompes_lentes_poignees", name: "Pompes lentes sur poignées", series: "4×max propre", reps: "", rest: 90, intensity: "moderate", notes: "", materiel: "poignées", type: "standard" },
          { id: "developpe_haltère_sol", name: "Développé haltère au sol", series: "4×8–12", reps: "", rest: 90, intensity: "heavy", notes: "", materiel: "haltères", type: "standard" },
          { id: "ecartes_elastique_lents", name: "Écartés élastique lents", series: "3×20", reps: "", rest: 60, intensity: "moderate", notes: "", materiel: "élastique", type: "standard" },
          { id: "elevations_laterales_legeres", name: "Élévations latérales légères", series: "3×25", reps: "", rest: 45, intensity: "light", notes: "", materiel: "haltères", type: "standard" },
          { id: "extension_triceps_elastique", name: "Extension triceps élastique", series: "3×15–20", reps: "", rest: 60, intensity: "moderate", notes: "", materiel: "élastique", type: "standard" },
          { id: "circuit_abdos_dimanche", name: "Circuit abdos", series: "2 TOURS", reps: "", rest: 30, intensity: "moderate", notes: "", materiel: "poids du corps", type: "circuit" },
          { id: "cardio_corde_dimanche", name: "Corde à sauter", series: "8 min", reps: "", rest: 0, intensity: "moderate", notes: "pas de 100 pompes (elles sont déjà incluses via l'entraînement)", materiel: "corde à sauter", type: "cardio" }
        ]
      }
    }
  };

  useEffect(() => {
    if (authLoading) return undefined;

    if (!isAuthenticated || !currentUser) {
      // Vue déconnectée : vider la mémoire sans écrire cette liste vide en base.
      cancelPendingContextSave();
      isInitialLoadRef.current = true;
      setPrograms([]);
      setActiveProgram(null);
      setProgramHistory([]);
      return undefined;
    }

    let cancelled = false;
    const epochAtStart = programWriteEpochRef.current;
    isInitialLoadRef.current = true;
    cancelPendingContextSave();

    const initializeContext = async () => {
      try {
        const loaded = await loadContext({
          isSuperseded: () => cancelled || programWriteEpochRef.current !== epochAtStart
        });
        if (cancelled) return;
        if (!loaded || loaded.status === 'error' || loaded.superseded) {
          isInitialLoadRef.current = false;
          return;
        }

        const saved = loaded.context;
        const ph = saved?.programHistory ?? [];
        const wv = saved?.weekVariant ?? 'A';
        const gm = saved?.isGymMode ?? false;

        let programsSnapshot = Array.isArray(saved?.programs)
          ? saved.programs.map((p) => normalizeProgramRestConfig(p))
          : [];
        let activeSnapshot = saved?.activeProgram ? normalizeProgramRestConfig(saved.activeProgram) : null;
        let mutated = false;
        if (Array.isArray(saved?.programs)) {
          mutated = saved.programs.some((p) => !p?.restConfig?.restDay);
        }
        if (saved?.activeProgram && !saved.activeProgram?.restConfig?.restDay) {
          mutated = true;
        }

        if (cancelled || programWriteEpochRef.current !== epochAtStart) {
          isInitialLoadRef.current = false;
          return;
        }

        if (programsSnapshot.length === 0) {
          if (isAdmin && loaded.status === 'empty') {
            const { defaultProgram, optimizedProgram } = buildTemplateProgramsForFirstLaunch();
            programsSnapshot = [defaultProgram, optimizedProgram];
            activeSnapshot = defaultProgram;
            mutated = true;
          } else {
            // Compte sans programme, ou ligne déjà vide : ne pas réinjecter le Cycle 3+1.
            programsSnapshot = [];
            activeSnapshot = null;
          }
          setPrograms(programsSnapshot);
          setActiveProgram(activeSnapshot);
        }

        if (isAdmin && programsSnapshot.length > 0) {
          const exists = programsSnapshot.some(
            (p) => p.id === newMusculationProgram.id || p.name === newMusculationProgram.name
          );
          if (!exists) {
            programsSnapshot = [newMusculationProgram, ...programsSnapshot];
            setPrograms(programsSnapshot);
            mutated = true;
          }
        }

        if (cancelled || programWriteEpochRef.current !== epochAtStart) {
          isInitialLoadRef.current = false;
          return;
        }

        if (mutated) {
          try {
            await flushAutoSave({
              programs: programsSnapshot,
              activeProgram: activeSnapshot,
              programHistory: ph,
              weekVariant: wv,
              isGymMode: gm,
            });
          } catch (persistErr) {
            console.error('❌ Erreur sauvegarde initiale des programmes:', persistErr);
          }
        }

        isInitialLoadRef.current = false;
      } catch (error) {
        console.error('❌ Erreur lors de l\'initialisation du contexte:', error);
        if (!cancelled) isInitialLoadRef.current = false;
      }
    };

    initializeContext();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, currentUser, isAuthenticated, isAdmin, loadContext, cancelPendingContextSave, flushAutoSave]);

  // Pont de recette P8 (Playwright isolé uniquement) — pas d’architecture parallèle.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.__P8_RECIPE_ENABLE__) return undefined;

    /** QuietQuest canonique : updateUserXP via __QUIET_QUEST__ (pas le bridge atm-iso-xp-). */
    const awardQuietQuestForNewChecks = async (beforeChecked, afterChecked, origin) => {
      const newly = Object.keys(afterChecked || {}).filter(
        (k) => afterChecked[k] === true && !(beforeChecked || {})[k]
      );
      if (!newly.length) return null;
      const t0 = Date.now();
      while (
        (!window.__QUIET_QUEST__?.awardSportSessionXp || window.__QUIET_QUEST__?.isLoading) &&
        Date.now() - t0 < 20000
      ) {
        await new Promise((r) => setTimeout(r, 50));
      }
      const qq = window.__QUIET_QUEST__;
      if (!qq?.awardSportSessionXp) {
        return { ok: false, reason: 'quietquest_engine_missing' };
      }
      const byDate = {};
      for (const key of newly) {
        const day = key.slice(0, 10);
        if (!byDate[day]) byDate[day] = [];
        byDate[day].push(key);
      }
      const awards = [];
      for (const [dateStr, keys] of Object.entries(byDate)) {
        // eslint-disable-next-line no-await-in-loop -- awards séquentiels pour dédup + persist IDB
        awards.push(
          await qq.awardSportSessionXp({
            dateStr,
            amount: 10,
            sourceKey: `check:${keys.sort().join('|')}`,
            origin
          })
        );
      }
      return { ok: awards.every((a) => a?.ok), awards, engineGlobal: Boolean(window.__QUIET_QUEST__) };
    };

    const recipeUpdateData = async (...args) => {
      const before = { ...(getDataSnapshot()?.checkedExercises || {}) };
      const result = await updateData(...args);
      const after = getDataSnapshot()?.checkedExercises || {};
      const quietQuest = await awardQuietQuestForNewChecks(before, after, 'recipe-updateData');
      if (quietQuest) {
        window.__P8_RECIPE_LAST_QQ__ = quietQuest;
      }
      return result;
    };

    const recipeSaveExerciseChanges = async (...args) => {
      const before = { ...(getDataSnapshot()?.checkedExercises || {}) };
      const result = await saveExerciseChanges(...args);
      const after = getDataSnapshot()?.checkedExercises || {};
      const quietQuest = await awardQuietQuestForNewChecks(before, after, 'recipe-saveExerciseChanges');
      if (quietQuest) {
        window.__P8_RECIPE_LAST_QQ__ = quietQuest;
      }
      return result;
    };

    window.__P8_RECIPE__ = {
      storageKey,
      isAuthenticated: Boolean(isAuthenticated),
      userId: currentUser?.id || null,
      isWorkoutDataLoading: Boolean(isWorkoutDataLoading),
      /** Agrégat React (peut être en retard d’un rendu). */
      getPersistedData: () => data,
      /** Lecture synchrone post-updateData (dataRef). */
      getDataSnapshot,
      updateData: recipeUpdateData,
      getCurrentData,
      setSportObjectivePrefs,
      setActiveTab,
      flushPendingSaveNow,
      /** Persist explicite du brouillon séance (équivalent bouton Enregistrer). */
      saveExerciseChanges: recipeSaveExerciseChanges,
      /** Brouillon séance + flags dirty — requis pour déclenchement APE naturel post-save. */
      writeExerciseDraftCell,
      updateTempExerciseData,
      patchSessionExerciseDraft,
      /** Navigation calendrier séance (recettes isolées). */
      changeSessionCalendarDate,
      /** État programme (séparé du blob workout) — requis pour Today. */
      getActiveProgram: () => activeProgram,
      getPrograms: () => programs,
      setPrograms,
      setActiveProgram,
      persistProgramsPartial,
      activateProgram,
      getPubTrace: () =>
        Array.isArray(window.__f70iPub) ? window.__f70iPub.slice(-80) : [],
      clearPubTrace: () => {
        window.__f70iPub = [];
      }
    };
    return () => {
      if (window.__P8_RECIPE__) delete window.__P8_RECIPE__;
    };
  }, [
    storageKey,
    isAuthenticated,
    currentUser?.id,
    isWorkoutDataLoading,
    data,
    getDataSnapshot,
    updateData,
    getCurrentData,
    setSportObjectivePrefs,
    flushPendingSaveNow,
    saveExerciseChanges,
    writeExerciseDraftCell,
    updateTempExerciseData,
    patchSessionExerciseDraft,
    changeSessionCalendarDate,
    activeProgram,
    programs,
    setPrograms,
    setActiveProgram,
    persistProgramsPartial,
    activateProgram
  ]);

  // S'assurer que contextValue est toujours défini avant de rendre
  if (!contextValue) {
    console.error('❌ Erreur: contextValue non défini dans WorkoutProvider');
    // Fournir un contexte minimal pour éviter le crash
    const fallbackValue = {
      data: {},
      updateData: async () => {},
      setActiveTab,
      requestOpenEnduranceSubTab,
      requestOpenCalendarDay,
      // ... autres valeurs minimales si nécessaire
    };
    return (
      <WorkoutContext.Provider value={fallbackValue}>
        {children}
      </WorkoutContext.Provider>
    );
  }

  return (
    <WorkoutContext.Provider value={contextValue}>
      {children}
    </WorkoutContext.Provider>
  );
};

export { WorkoutContext, useWorkout, WorkoutProvider };