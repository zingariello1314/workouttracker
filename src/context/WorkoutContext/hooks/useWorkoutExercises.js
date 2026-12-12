/**
 * Hook pour la gestion des exercices et étirements
 *
 * L’UI lit `tempDataRef` tout de suite (coche / reps / kg).
 * « Enregistrer » écrit ce brouillon. Une sauvegarde déjà en cours ne doit
 * ni être abandonnée ni effacer les reps saisies pendant l’écriture.
 *
 * @module context/WorkoutContext/hooks/useWorkoutExercises
 */

import { useState, useCallback, useRef, useEffect, startTransition } from 'react';
import { getDateStr } from '../../../utils/dateUtils';
import { sidebarEvents, SIDEBAR_EVENTS } from '../../../utils/sidebarEvents';
import { invalidateSportXpCache } from '../../../hooks/useSportXP';
import {
  overlayPersistedDayJustifications
} from '../../../utils/dayJustificationUtils';
import {
  bumpSessionDraft,
  bumpSessionStats,
  bumpExerciseUi,
  bumpSessionCommitEpoch,
  setSessionCommitDirty
} from '../sessionDraftStore';
import { yieldToNextPaint, scheduleTodayCheckIdle } from '../../../utils/todayCheckMeasure';
import { spanTodayDiag } from '../../../dev/todayDiagnostics/todayDiag';
import {
  noteTodayIntegrity,
  summarizeRepsForKeys
} from '../../../dev/todayDiagnostics/todayIntegrityDiag';
import { readServerTokens } from '../../../utils/serverAuthApi';
import { flushWorkoutAggregateCloudPushNow } from '../../../services/workout/workoutAggregateCloudSync';
import {
  buildSessionProvenanceEntry,
  mergeSessionProvenance
} from '../../../utils/sport/ape/apeSessionProvenance.js';
import { scheduleApeEvaluateAfterSave } from '../../../utils/sport/ape/apeScheduleAfterSave.js';
import { APE_MEMORY_KEY } from '../../../utils/sport/ape/apeDecisionStore.js';
import {
  exerciseIdFromStorageKey,
  resolveSessionViewData,
  sessionRealizationFingerprint,
  shouldClearPersistBridge
} from './sessionViewResolve.js';

const AUTO_PERSIST_MS = 2000;

const SESSION_MAP_KEYS = [
  'checkedExercises',
  'reps',
  'exerciseWeights',
  'exerciseWeightPerArm',
  'exerciseSetWeights',
  'exerciseSetLogs',
  'exerciseSessionPerceived',
  'exerciseSessionEffortStars',
  'exerciseSessionPleasureStars',
  'exerciseDisplayNames',
  'exerciseMarkedWeighted'
];

function copySessionMaps(source) {
  const draft = { ...source };
  SESSION_MAP_KEYS.forEach((key) => {
    const value = source?.[key];
    draft[key] = value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {};
  });
  return draft;
}

function cloneDraft(source) {
  try {
    return JSON.parse(JSON.stringify(source));
  } catch {
    return { ...source };
  }
}

/** Retire `undefined` / `false` des maps de coches et reps (décochage propre). */
function normalizeWorkoutDraft(data) {
  if (!data || typeof data !== 'object') return data;
  const next = { ...data };

  if (next.checkedExercises && typeof next.checkedExercises === 'object') {
    const clean = {};
    for (const [key, value] of Object.entries(next.checkedExercises)) {
      if (value === true) clean[key] = true;
    }
    next.checkedExercises = clean;
  }

  if (next.reps && typeof next.reps === 'object') {
    const clean = {};
    for (const [key, value] of Object.entries(next.reps)) {
      if (value !== undefined && value !== null) clean[key] = value;
    }
    next.reps = clean;
  }

  if (next.exerciseWeights && typeof next.exerciseWeights === 'object') {
    const clean = {};
    for (const [key, value] of Object.entries(next.exerciseWeights)) {
      if (value !== undefined && value !== null) clean[key] = value;
    }
    next.exerciseWeights = clean;
  }

  return next;
}

/**
 * Nettoie reps / poids / coches étirements avant écriture.
 * @param {Object} payload
 */
function sanitizeDraftForPersist(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Données temporaires invalides');
  }

  const { checkedExercises, reps, exerciseWeights, checkedStretches } = payload;

  if (checkedExercises && typeof checkedExercises !== 'object') {
    throw new Error('Format invalide pour checkedExercises');
  }
  if (reps && typeof reps !== 'object') {
    throw new Error('Format invalide pour reps');
  }
  if (exerciseWeights && typeof exerciseWeights !== 'object') {
    throw new Error('Format invalide pour exerciseWeights');
  }
  if (checkedStretches && typeof checkedStretches !== 'object') {
    throw new Error('Format invalide pour checkedStretches');
  }

  if (reps) {
    for (const [key, value] of Object.entries(reps)) {
      if (value !== '' && value !== undefined && value !== null) {
        const numValue = parseInt(value, 10);
        if (Number.isNaN(numValue) || numValue < 0 || numValue > 999) {
          console.warn(`Valeur de répétition invalide pour ${key}: ${value}`);
          payload.reps[key] = '';
        }
      }
    }
  }

  if (exerciseWeights) {
    for (const [key, value] of Object.entries(exerciseWeights)) {
      if (value === '' || value === undefined || value === null) continue;
      const normalized = String(value).trim().replace(',', '.');
      const numValue = parseFloat(normalized);
      if (Number.isNaN(numValue) || numValue < 0 || numValue > 999) {
        console.warn(`Valeur de poids invalide pour ${key}: ${value}`);
        payload.exerciseWeights[key] = '';
      }
    }
  }

  if (checkedStretches) {
    for (const [key, value] of Object.entries(checkedStretches)) {
      if (typeof value !== 'boolean' && value !== undefined && value !== null) {
        console.warn(`Valeur d'étirement invalide pour ${key}: ${value}`);
        payload.checkedStretches[key] = Boolean(value);
      }
    }
  }
}

/**
 * @param {Object} persistedData - Données persistées (`data` du provider) pour resetDay sans dépendre d’un état miroir retardé
 * @param {Function} updateData
 * @param {string} sessionCalendarDateStr
 * @param {Function} [cancelPendingAutoSave]
 * @param {string} [storageKey]
 * @param {Function} [getSessionProvenanceContext]
 * @param {Function} [getActiveProgram] — () => programme actif (APE post-save idle)
 */
export const useWorkoutExercises = (
  persistedData,
  updateData,
  sessionCalendarDateStr = '',
  cancelPendingAutoSave = null,
  storageKey = '',
  /** () => ({ workoutDayOverride, calendarDayKey }) — capturé au save confirmé uniquement */
  getSessionProvenanceContext = null,
  getActiveProgram = null
) => {
  const [hasUnsavedExercises, setHasUnsavedExercises] = useState(false);
  const [hasUnsavedStretches, setHasUnsavedStretches] = useState(false);
  const [tempData, setTempData] = useState(null);
  const tempDataRef = useRef(null);
  const dirtyFlagsRef = useRef({ exercises: false, stretches: false });
  const isPersistingSessionRef = useRef(false);
  const persistFullDraftRef = useRef(async () => {});
  const pendingDraftBumpRef = useRef(0);
  const autoPersistTimerRef = useRef(null);
  const persistTailRef = useRef(Promise.resolve());
  const draftRevisionRef = useRef(0);
  const apeEvalCancelRef = useRef(null);
  /** Pont post-save : payload confirmé servi tant que React `persistedData` n’a pas rattrapé (skipReact). */
  const lastConfirmedPersistRef = useRef(null);
  /** Dernier jour de session du pont (évite clear/cross-date). */
  const lastConfirmedSessionDayRef = useRef('');
  /** Écriture IDB réussie sur la tentative courante (même si stale UI ensuite). */
  const lastWriteAckedPayloadRef = useRef(null);

  const scheduleSessionDraftBump = useCallback(() => {
    if (pendingDraftBumpRef.current) return;
    pendingDraftBumpRef.current = requestAnimationFrame(() => {
      pendingDraftBumpRef.current = 0;
      bumpSessionDraft();
    });
  }, []);

  const scheduleAutoPersist = useCallback((delayMs = AUTO_PERSIST_MS) => {
    if (autoPersistTimerRef.current) window.clearTimeout(autoPersistTimerRef.current);
    autoPersistTimerRef.current = window.setTimeout(() => {
      autoPersistTimerRef.current = null;
      void persistFullDraftRef.current({});
    }, delayMs);
  }, []);

  /**
   * Notification brouillon.
   * - `silent: true` : pas de bump global (listes / XP) — usage légitime frappe rapide.
   * - `exerciseId` / `storageKey` : bump carte même si silent (évite total stale après séries).
   * Sans id : silent = aucune notif UI (ex. poids par série au fil de la frappe).
   */
  const notifyExerciseDraftMutation = useCallback((options = {}) => {
    draftRevisionRef.current += 1;
    dirtyFlagsRef.current = { ...dirtyFlagsRef.current, exercises: true };
    setSessionCommitDirty({ exercises: true });
    const exId =
      options.exerciseId != null && String(options.exerciseId) !== ''
        ? String(options.exerciseId)
        : options.storageKey
          ? exerciseIdFromStorageKey(options.storageKey)
          : '';
    const silent = options.silent === true;
    const urgentXp = options.urgentXp === true;
    // Différer les bumps UI : un bump sync pendant un setState (séries) provoquait
    // re-entrancy / courses avec Enregistrer (stale → SESSION_DRAFT_STILL_DIRTY).
    queueMicrotask(() => {
      if (exId) {
        bumpExerciseUi(exId);
        bumpSessionStats();
      }
      if (!silent) {
        bumpSessionDraft({ urgentXp });
      }
    });
    noteTodayIntegrity('draft_mutate', {
      exerciseId: exId || undefined,
      storageKey: options.storageKey,
      origin: options.origin,
      notify: exId
        ? silent
          ? 'card+stats'
          : 'card+global+stats'
        : silent
          ? 'none'
          : 'global+stats',
      draftRev: draftRevisionRef.current
    });
  }, []);

  const clearDraftState = useCallback(() => {
    if (autoPersistTimerRef.current) {
      window.clearTimeout(autoPersistTimerRef.current);
      autoPersistTimerRef.current = null;
    }
    tempDataRef.current = null;
    lastConfirmedPersistRef.current = null;
    lastConfirmedSessionDayRef.current = '';
    lastWriteAckedPayloadRef.current = null;
    dirtyFlagsRef.current = { exercises: false, stretches: false };
    setHasUnsavedExercises(false);
    setHasUnsavedStretches(false);
    setTempData(null);
    setSessionCommitDirty({ exercises: false, stretches: false });
    bumpSessionCommitEpoch();
    bumpSessionDraft();
  }, []);

  useEffect(() => {
    clearDraftState();
  }, [storageKey, clearDraftState]);

  /** Lâche le pont quand React a rattrapé la réalisation (reps+séries+charges), pas seulement les totaux. */
  useEffect(() => {
    const bridge = lastConfirmedPersistRef.current;
    const day = lastConfirmedSessionDayRef.current;
    if (!bridge || !persistedData || !day) return;
    if (shouldClearPersistBridge(bridge, persistedData, day)) {
      lastConfirmedPersistRef.current = null;
      lastConfirmedSessionDayRef.current = '';
      noteTodayIntegrity('persist_bridge_cleared', {
        origin: 'react_caught_up',
        dateStr: day,
        sampleKeys: Object.keys(bridge.reps || {})
          .filter((k) => String(k).startsWith(`${day}_`))
          .slice(0, 8)
      });
    }
  }, [persistedData]);

  /** Données affichées : brouillon sale, sinon pont post-save, sinon persisté React. */
  const getWorkoutDataForSession = useCallback(() => {
    return resolveSessionViewData({
      dirty: dirtyFlagsRef.current,
      draft: tempDataRef.current,
      persisted: persistedData,
      lastConfirmed: lastConfirmedPersistRef.current,
      overlay: overlayPersistedDayJustifications
    });
  }, [persistedData]);

  const persistFullDraft = useCallback(
    async (options = {}) => {
      const { emitType, force, snapshot, sessionDayOverride } = options;
      const dirtyAtStart = { ...dirtyFlagsRef.current };
      const td = snapshot ?? tempDataRef.current;
      if (!td) return 'empty';
      if (!force && !dirtyAtStart.exercises && !dirtyAtStart.stretches) return 'clean';

      const previous = persistTailRef.current;
      let releaseTail = () => {};
      const gate = new Promise((resolve) => {
        releaseTail = resolve;
      });
      persistTailRef.current = gate;
      await previous.catch(() => {});

      isPersistingSessionRef.current = true;
      if (autoPersistTimerRef.current) {
        window.clearTimeout(autoPersistTimerRef.current);
        autoPersistTimerRef.current = null;
      }
        try {
        cancelPendingAutoSave?.();
        await yieldToNextPaint();
        const prepareSpan = spanTodayDiag('state', 'Préparation des données');
        let payload = overlayPersistedDayJustifications(
          force ? normalizeWorkoutDraft(td) : td,
          persistedData
        );
        if (payload?.reps) payload.reps = { ...payload.reps };
        if (payload?.exerciseWeights) payload.exerciseWeights = { ...payload.exerciseWeights };
        sanitizeDraftForPersist(payload);
        prepareSpan.end();
        const sessionDay =
          sessionDayOverride && /^\d{4}-\d{2}-\d{2}$/.test(sessionDayOverride)
            ? sessionDayOverride
            : sessionCalendarDateStr && /^\d{4}-\d{2}-\d{2}$/.test(sessionCalendarDateStr)
              ? sessionCalendarDateStr
              : getDateStr(new Date());
        // APE : persister la provenance d'emprunt uniquement sur enregistrement confirmé (force).
        // workoutDayOverride React est éphémère — sans ceci, pas de mutation ciblée fiable après reload.
        if (force && typeof getSessionProvenanceContext === 'function') {
          try {
            const ctx = getSessionProvenanceContext() || {};
            const entry = buildSessionProvenanceEntry({
              dateStr: sessionDay,
              workoutDayOverride: ctx.workoutDayOverride ?? null,
              calendarDayKey: ctx.calendarDayKey ?? null
            });
            payload = mergeSessionProvenance(payload, sessionDay, entry);
          } catch (provenanceError) {
            console.warn('[APE] provenance séance non attachée:', provenanceError);
          }
        }
        const revisionAtWrite = draftRevisionRef.current;
        const integrityKeys = Object.keys(payload?.reps || {}).filter((k) =>
          String(k).startsWith(String(sessionDay))
        );
        noteTodayIntegrity('save_payload', {
          origin: force ? 'force_save' : 'auto_persist',
          dateStr: sessionDay,
          draftRev: revisionAtWrite,
          sampleKeys: integrityKeys,
          ...(() => {
            const sample = summarizeRepsForKeys(payload, integrityKeys.slice(0, 4));
            const firstKey = integrityKeys[0];
            const first = firstKey ? sample[firstKey] : null;
            return first
              ? {
                  storageKey: firstKey,
                  repsAfter: first.reps,
                  setsSum: first.setsSum,
                  setCount: first.setCount
                }
              : {};
          })()
        });
        const writeSpan = spanTodayDiag('storage', 'Écriture locale');
        await updateData(payload, {
          strict: true,
          sessionDay,
          skipReact: true,
          skipCloud: true,
          applyReactAfterPaint: force
        });
        writeSpan.end();
        lastWriteAckedPayloadRef.current = payload;
        noteTodayIntegrity('save_acked', {
          origin: force ? 'force_save' : 'auto_persist',
          dateStr: sessionDay,
          draftRev: draftRevisionRef.current,
          persistResult: 'acked'
        });

        const drifted =
          draftRevisionRef.current !== revisionAtWrite ||
          (tempDataRef.current != null && tempDataRef.current !== td);

        let treatAsCleanForce = force && !drifted;
        if (drifted) {
          // IDB a déjà le payload : pont immédiat. Brouillon dirty seulement si réalisation diffère.
          lastConfirmedPersistRef.current = payload;
          lastConfirmedSessionDayRef.current = sessionDay;
          const current = tempDataRef.current || td;
          const sameRealization =
            sessionRealizationFingerprint(current, sessionDay) ===
            sessionRealizationFingerprint(payload, sessionDay);
          noteTodayIntegrity('save_stale', {
            origin: force ? 'force_save' : 'auto_persist',
            dateStr: sessionDay,
            draftRev: draftRevisionRef.current,
            persistResult: sameRealization ? 'stale_same_realization' : 'stale_after_ack'
          });
          if (force && sameRealization) {
            treatAsCleanForce = true;
          } else {
            return 'stale';
          }
        }

        if (treatAsCleanForce) {
          // Pont : éviter de réafficher l’ancien persisted React avant applyReactAfterPaint.
          lastConfirmedPersistRef.current = payload;
          lastConfirmedSessionDayRef.current = sessionDay;
          tempDataRef.current = null;
          dirtyFlagsRef.current = { exercises: false, stretches: false };
          setHasUnsavedExercises(false);
          setHasUnsavedStretches(false);
          setTempData(null);
          setSessionCommitDirty({ exercises: false, stretches: false });
          bumpSessionCommitEpoch();
          bumpSessionDraft();
          noteTodayIntegrity('save_rehydrate_bridge', {
            origin: 'force_save',
            dateStr: sessionDay,
            sampleKeys: integrityKeys.slice(0, 8)
          });
          const emitTypeResolved =
            emitType ||
            (dirtyAtStart.exercises && dirtyAtStart.stretches
              ? 'session'
              : dirtyAtStart.exercises
                ? 'exercises'
                : 'stretches');
          scheduleTodayCheckIdle(() => {
            invalidateSportXpCache();
            sidebarEvents.emit(SIDEBAR_EVENTS.WORKOUT_UPDATED, {
              date: sessionDay,
              type: emitTypeResolved
            });
            if (storageKey && storageKey !== 'anonymous') {
              const { accessToken } = readServerTokens();
              void flushWorkoutAggregateCloudPushNow({
                accessToken,
                storageKey,
                row: { ...payload, id: storageKey, lastSaved: new Date().toISOString() }
              });
            }
          }, 800);

          // APE : évaluation hors chemin critique (idle), uniquement après save confirmé.
          if (typeof getActiveProgram === 'function') {
            const program = getActiveProgram();
            if (program?.id && program?.schedule) {
              if (typeof apeEvalCancelRef.current === 'function') {
                apeEvalCancelRef.current();
              }
              apeEvalCancelRef.current = scheduleApeEvaluateAfterSave(
                {
                  workoutData: payload,
                  program,
                  sessionDay
                },
                (result) => {
                  if (result?.error) {
                    console.warn('[APE] évaluation post-save:', result.error);
                    return;
                  }
                  if (!result?.proposals?.length) return;
                  const nextMem = result?.workoutData?.[APE_MEMORY_KEY];
                  if (!nextMem) return;
                  // Fusionner uniquement la mémoire APE sur l'état courant —
                  // ne jamais réécrire le payload de save (risque d'écraser une saisie post-idle).
                  const latest =
                    (typeof getWorkoutDataForSession === 'function'
                      ? getWorkoutDataForSession()
                      : null) || persistedData || payload;
                  if (latest?.[APE_MEMORY_KEY] === nextMem) return;
                  const merged = { ...latest, [APE_MEMORY_KEY]: nextMem };
                  void updateData(merged, {
                    skipReact: false,
                    skipCloud: true,
                    sessionDay
                  }).catch((err) => {
                    console.warn('[APE] persistance mémoire propositions:', err);
                  });
                  try {
                    window.__MOMENTUM_APE_DIAG_SNAPSHOT__ = {
                      workoutData: merged,
                      program,
                      sessionDay,
                      lastEvaluate: {
                        proposals: result.proposals,
                        skipped: result.skipped,
                        timing: result.timing,
                        globalArbitration: result.globalArbitration || null
                      }
                    };
                    window.dispatchEvent(
                      new CustomEvent('momentum:ape-proposals', {
                        detail: {
                          sessionDay,
                          count: result.proposals.length,
                          timing: result.timing || null
                        }
                      })
                    );
                  } catch {
                    /* ignore */
                  }
                }
              );
            }
          }
        }
        return 'saved';
      } catch (error) {
        console.error('❌ Erreur lors de la persistance du brouillon séance:', error);
        startTransition(() => {
          if (dirtyAtStart.exercises) setHasUnsavedExercises(true);
          if (dirtyAtStart.stretches) setHasUnsavedStretches(true);
        });
        throw error;
      } finally {
        isPersistingSessionRef.current = false;
        releaseTail();
      }
    },
    [
      updateData,
      sessionCalendarDateStr,
      cancelPendingAutoSave,
      persistedData,
      storageKey,
      getActiveProgram,
      getSessionProvenanceContext,
      getWorkoutDataForSession
    ]
  );

  persistFullDraftRef.current = persistFullDraft;

  /** Enregistrement explicite : toujours le ref en priorité (évite closure React périmée sur le clic). */
  const saveSessionDraft = useCallback(async () => {
    lastWriteAckedPayloadRef.current = null;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const dirtyAtClick = { ...dirtyFlagsRef.current };
      const snapshot = tempDataRef.current ?? tempData ?? null;

      if (!dirtyAtClick.exercises && !dirtyAtClick.stretches) {
        clearDraftState();
        return;
      }

      if (!snapshot) {
        console.warn('[useWorkoutExercises] Enregistrer : brouillon manquant malgré modifications signalées.');
        // Si une écriture a déjà été acquittée, ne pas effacer à tort l’état confirmé.
        if (lastWriteAckedPayloadRef.current) {
          lastConfirmedPersistRef.current = lastWriteAckedPayloadRef.current;
          dirtyFlagsRef.current = { exercises: false, stretches: false };
          setSessionCommitDirty({ exercises: false, stretches: false });
          bumpSessionCommitEpoch();
          bumpSessionDraft();
          return;
        }
        clearDraftState();
        return;
      }

      const result = await persistFullDraft({
        force: true,
        snapshot,
        emitType: 'session'
      });
      if (result !== 'stale') return;
    }
    if (dirtyFlagsRef.current.exercises || dirtyFlagsRef.current.stretches) {
      // Écriture IDB réussie mais dérive UI persistante : servir le dernier payload ack, garder brouillon.
      if (lastWriteAckedPayloadRef.current) {
        lastConfirmedPersistRef.current = lastWriteAckedPayloadRef.current;
        bumpSessionCommitEpoch();
        bumpSessionDraft();
        const err = new Error('SESSION_DRAFT_STILL_DIRTY_AFTER_ACK');
        err.cause = { persistAcked: true };
        noteTodayIntegrity('save_error', {
          origin: 'force_save',
          persistResult: 'still_dirty_after_ack',
          draftRev: draftRevisionRef.current
        });
        throw err;
      }
      noteTodayIntegrity('save_error', {
        origin: 'force_save',
        persistResult: 'still_dirty',
        draftRev: draftRevisionRef.current
      });
      throw new Error('SESSION_DRAFT_STILL_DIRTY');
    }
  }, [tempData, persistFullDraft, clearDraftState]);

  const saveExerciseChanges = saveSessionDraft;
  const saveStretchChanges = saveSessionDraft;

  /** Flush uniquement pour Enregistrer (plus de sauvegarde cachée). */
  const flushDirtySessionDraft = useCallback(async () => {
    return undefined;
  }, []);

  const lastSessionDateRef = useRef(sessionCalendarDateStr);
  useEffect(() => {
    if (lastSessionDateRef.current === sessionCalendarDateStr) return;
    lastSessionDateRef.current = sessionCalendarDateStr;
    const dirty = dirtyFlagsRef.current;
    if (!isPersistingSessionRef.current && !dirty.exercises && !dirty.stretches) {
      clearDraftState();
    }
  }, [sessionCalendarDateStr, clearDraftState]);

  /** Répare un indicateur UI « non enregistré » sans brouillon réellement sale. */
  useEffect(() => {
    if (!hasUnsavedExercises && !hasUnsavedStretches) return;
    const dirty = dirtyFlagsRef.current;
    if (!dirty.exercises && !dirty.stretches) {
      clearDraftState();
    }
  }, [hasUnsavedExercises, hasUnsavedStretches, clearDraftState]);

  const persistMapsRef = useRef(persistedData);
  persistMapsRef.current = persistedData;

  const ensureMutableExerciseDraft = useCallback(() => {
    const persisted = persistMapsRef.current || {};
    const dirty = dirtyFlagsRef.current;
    if (!tempDataRef.current || !dirty.exercises) {
      const copySpan = spanTodayDiag('state', 'Copie des cartes de séance');
      const draft = copySessionMaps(tempDataRef.current || persisted);
      copySpan.end();
      tempDataRef.current = draft;
      return draft;
    }
    const draft = tempDataRef.current;
    SESSION_MAP_KEYS.forEach((key) => {
      const current = draft[key];
      if (!current || typeof current !== 'object' || Array.isArray(current) || current === persisted[key]) {
        draft[key] = {
          ...((current && typeof current === 'object' && !Array.isArray(current) ? current : null) ||
            persisted[key] ||
            {})
        };
      }
    });
    return draft;
  }, []);

  const writeExerciseDraftCell = useCallback(
    (mapKey, storageKey, value) => {
      if (!storageKey) return;
      const persisted = persistMapsRef.current || {};
      if (!tempDataRef.current || !dirtyFlagsRef.current.exercises) {
        tempDataRef.current = { ...(tempDataRef.current || persisted) };
      }
      const draft = tempDataRef.current;
      let map = draft[mapKey];
      if (!map || typeof map !== 'object' || Array.isArray(map) || map === persisted[mapKey]) {
        const source =
          map && typeof map === 'object' && !Array.isArray(map) ? map : persisted[mapKey];
        map = { ...(source && typeof source === 'object' && !Array.isArray(source) ? source : {}) };
        draft[mapKey] = map;
      }
      if (String(map[storageKey] ?? '') === String(value ?? '')) return;
      const repsBefore = mapKey === 'reps' ? map[storageKey] : undefined;
      map[storageKey] = value;
      // Cellule unitaire : dirty sans bump carte (frappe) — appelants chauds restent silencieux.
      draftRevisionRef.current += 1;
      dirtyFlagsRef.current = { ...dirtyFlagsRef.current, exercises: true };
      setSessionCommitDirty({ exercises: true });
      noteTodayIntegrity('draft_cell', {
        storageKey,
        origin: `writeCell:${mapKey}`,
        repsBefore: repsBefore != null ? String(repsBefore) : undefined,
        repsAfter: mapKey === 'reps' ? String(value ?? '') : undefined,
        draftRev: draftRevisionRef.current,
        notify: 'none'
      });
    },
    []
  );

  const patchSessionExerciseDraft = useCallback(
    (mutator, options = {}) => {
      const draft = ensureMutableExerciseDraft();
      const changed = mutator(draft);
      if (changed === false) return draft;
      notifyExerciseDraftMutation({
        exerciseId: options.exerciseId,
        storageKey: options.storageKey,
        silent: options.silent === true,
        urgentXp: options.urgentXp === true,
        origin: options.origin || 'patchSessionExerciseDraft'
      });
      return draft;
    },
    [ensureMutableExerciseDraft, notifyExerciseDraftMutation]
  );

  const updateTempExerciseData = useCallback(
    (newData, options = {}) => {
      tempDataRef.current = newData;
      notifyExerciseDraftMutation({
        exerciseId: options.exerciseId,
        storageKey: options.storageKey,
        silent: options.silent === true,
        urgentXp: options.urgentXp === true,
        origin: options.origin || 'updateTempExerciseData'
      });
    },
    [notifyExerciseDraftMutation]
  );

  const updateTempStretchData = useCallback((newData, options = {}) => {
    tempDataRef.current = newData;
    draftRevisionRef.current += 1;
    dirtyFlagsRef.current = { ...dirtyFlagsRef.current, stretches: true };
    setSessionCommitDirty({ stretches: true });
    if (!options.silent) {
      bumpSessionDraft();
    }
  }, []);

  /**
   * Remplace le brouillon par un snapshot déjà aligné sur la persistance (ex. calendrier après `updateData`).
   * Remet les indicateurs « non enregistré » à zéro pour éviter une barre fantôme.
   */
  const replaceDraftWorkoutData = useCallback((snapshot) => {
    if (!snapshot || typeof snapshot !== 'object') return;
    tempDataRef.current = snapshot;
    lastConfirmedPersistRef.current = null;
    lastConfirmedSessionDayRef.current = '';
    lastWriteAckedPayloadRef.current = null;
    dirtyFlagsRef.current = { exercises: false, stretches: false };
    setTempData(snapshot);
    setHasUnsavedExercises(false);
    setHasUnsavedStretches(false);
    setSessionCommitDirty({ exercises: false, stretches: false });
    bumpSessionCommitEpoch();
    bumpSessionDraft();
  }, []);

  const discardExerciseChanges = useCallback(() => {
    try {
      clearDraftState();
    } catch (error) {
      console.error("❌ Erreur lors de l'annulation des exercices:", error);
    }
  }, [clearDraftState]);

  const discardStretchChanges = useCallback(() => {
    try {
      clearDraftState();
    } catch (error) {
      console.error("❌ Erreur lors de l'annulation des étirements:", error);
    }
  }, [clearDraftState]);

  const cancelExerciseChanges = useCallback(() => {
    clearDraftState();
  }, [clearDraftState]);

  const cancelStretchChanges = useCallback(() => {
    clearDraftState();
  }, [clearDraftState]);

  const resetDay = useCallback(
    (dateStr) => {
      const dirty = dirtyFlagsRef.current;
      const draft =
        (dirty.exercises || dirty.stretches) && (tempDataRef.current ?? tempData)
          ? (tempDataRef.current ?? tempData)
          : null;
      const currentData = draft ? { ...draft } : { ...(persistedData || {}) };
      const newData = { ...currentData };

      Object.keys(newData.checkedExercises || {}).forEach((key) => {
        if (key.startsWith(dateStr)) {
          delete newData.checkedExercises[key];
        }
      });

      Object.keys(newData.reps || {}).forEach((key) => {
        if (key.startsWith(dateStr)) {
          delete newData.reps[key];
        }
      });

      Object.keys(newData.exerciseWeights || {}).forEach((key) => {
        if (key.startsWith(dateStr)) {
          delete newData.exerciseWeights[key];
        }
      });

      if (!newData.exerciseWeightPerArm) newData.exerciseWeightPerArm = {};
      Object.keys(newData.exerciseWeightPerArm).forEach((key) => {
        if (key.startsWith(dateStr)) delete newData.exerciseWeightPerArm[key];
      });

      if (!newData.exerciseSetWeights) newData.exerciseSetWeights = {};
      Object.keys(newData.exerciseSetWeights).forEach((key) => {
        if (key.startsWith(dateStr)) delete newData.exerciseSetWeights[key];
      });

      if (!newData.exerciseSessionPleasureStars) newData.exerciseSessionPleasureStars = {};
      Object.keys(newData.exerciseSessionPleasureStars).forEach((key) => {
        if (key.startsWith(dateStr)) delete newData.exerciseSessionPleasureStars[key];
      });

      if (!newData.exerciseSessionEffortStars) newData.exerciseSessionEffortStars = {};
      Object.keys(newData.exerciseSessionEffortStars).forEach((key) => {
        if (key.startsWith(dateStr)) delete newData.exerciseSessionEffortStars[key];
      });

      if (!newData.exerciseSessionPerceived) newData.exerciseSessionPerceived = {};
      Object.keys(newData.exerciseSessionPerceived).forEach((key) => {
        if (key.startsWith(dateStr)) delete newData.exerciseSessionPerceived[key];
      });

      Object.keys(newData.checkedStretches || {}).forEach((key) => {
        if (key.startsWith(dateStr)) {
          delete newData.checkedStretches[key];
        }
      });

      if (!newData.stretchSessionEffortStars) newData.stretchSessionEffortStars = {};
      Object.keys(newData.stretchSessionEffortStars).forEach((key) => {
        if (key.startsWith(dateStr)) delete newData.stretchSessionEffortStars[key];
      });

      updateData(newData);
    },
    [persistedData, tempData, updateData]
  );

  return {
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
    flushDirtySessionDraft
  };
};
