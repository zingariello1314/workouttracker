import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, Save, X, ChevronDown, ChevronUp } from 'lucide-react';
import { getDateStr } from '../utils/dateUtils';
import {
  ANSWER_STATES,
  RAPID_QUESTION_IDS,
  getQuestion,
  makeAnswer
} from '../utils/sessionFeedbackCatalog';
import {
  catalogAnswersFromStored
} from '../utils/sessionFeedbackSchema';
import { hasSignificantCatalogAnswers } from '../utils/sessionFeedbackValidate';
import {
  selectFeedbackQuestions,
  computeInapplicablePatch
} from '../utils/sessionFeedbackSelection';
import {
  assessmentMapKey,
  exerciseAssessmentsFromStored,
  hasSignificantExerciseAssessments
} from '../utils/sessionFeedbackExerciseAssessments';
import { AF2_THRESHOLDS } from '../utils/sessionFeedbackSelectionConfig';
import {
  MEMORY_EVENT_TYPES,
  appendMemoryEvent,
  classifyAnswerSemantics,
  clearQuestionPreference,
  makeMemoryEventId,
  makeUtilityLogicalKey,
  sessionFeedbackMemoryFromStored,
  setQuestionPreference,
  PREFERENCE_KINDS
} from '../utils/sessionFeedbackMemory';
import {
  annotatePersonalization,
  buildAf3HooksFromMemory,
  buildFeedbackContextKey
} from '../utils/sessionFeedbackPersonalization';
import { useTranslation } from '../utils/translations';
import FeedbackScaleControl from './sessionFeedback/FeedbackScaleControl';
import FeedbackSegmentControl from './sessionFeedback/FeedbackSegmentControl';
import FeedbackMultiSelect from './sessionFeedback/FeedbackMultiSelect';
import FeedbackCollapsibleSection from './sessionFeedback/FeedbackCollapsibleSection';
import SessionFeedbackSummaryBar from './sessionFeedback/SessionFeedbackSummaryBar';
import ExerciseAssessmentPanel from './sessionFeedback/ExerciseAssessmentPanel';
import FeedbackUtilityControls from './sessionFeedback/FeedbackUtilityControls';
import FeedbackQuestionVisibility from './sessionFeedback/FeedbackQuestionVisibility';
import FeedbackPreferencesPanel from './sessionFeedback/FeedbackPreferencesPanel';

const EMPTY_CELL = makeAnswer(ANSWER_STATES.NOT_ANSWERED, null);

function cellOrEmpty(answers, id) {
  return answers?.[id] || EMPTY_CELL;
}

function countAnswered(answers, ids) {
  return ids.filter((id) => {
    const c = answers?.[id];
    return (
      c &&
      (c.state === ANSWER_STATES.ANSWERED ||
        c.state === ANSWER_STATES.ABSENT ||
        c.state === ANSWER_STATES.DECLINED)
    );
  }).length;
}

/**
 * Feedback de séance — rapide + détaillé.
 * Logique métier hors React : catalogue + commitCatalogFeedback (via onSave).
 */
const SessionFeedback = ({ isOpen, onClose, onSave, sessionData }) => {
  const t = useTranslation();
  const [answers, setAnswers] = useState(() =>
    catalogAnswersFromStored(sessionData?.existingFeedback)
  );
  const [assessments, setAssessments] = useState(() =>
    exerciseAssessmentsFromStored(sessionData?.existingFeedback)
  );
  const [dirtyKeys, setDirtyKeys] = useState(() => new Set());
  const [assessmentsDirty, setAssessmentsDirty] = useState(false);
  const [engagedConditionalIds, setEngagedConditionalIds] = useState([]);
  const [memory, setMemory] = useState(() =>
    sessionFeedbackMemoryFromStored(sessionData?.sessionFeedbackMemory)
  );
  const [memoryDirty, setMemoryDirty] = useState(false);
  const [utilityVotes, setUtilityVotes] = useState(() => ({}));
  const exposedIdsRef = React.useRef(new Set());
  const [showDetailed, setShowDetailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sections, setSections] = useState({
    recovery: true,
    technique: false,
    performance: false,
    mental: false,
    bilan: false,
    intent: false,
    pain: true,
    context: false,
    notes: false
  });

  useEffect(() => {
    if (!isOpen) return;
    setAnswers(catalogAnswersFromStored(sessionData?.existingFeedback));
    setAssessments(exerciseAssessmentsFromStored(sessionData?.existingFeedback));
    setDirtyKeys(new Set());
    setAssessmentsDirty(false);
    setEngagedConditionalIds([]);
    setMemory(sessionFeedbackMemoryFromStored(sessionData?.sessionFeedbackMemory));
    setMemoryDirty(false);
    setUtilityVotes({});
    exposedIdsRef.current = new Set();
    setShowDetailed(false);
    setSaving(false);
    setSections({
      recovery: true,
      technique: false,
      performance: false,
      mental: false,
      bilan: false,
      intent: false,
      pain: true,
      context: false,
      notes: false
    });
  }, [isOpen, sessionData]);

  const sportContext = sessionData?.sportContext || null;
  const sessionDateStr = sessionData?.date
    ? typeof sessionData.date === 'string'
      ? sessionData.date
      : getDateStr(new Date(sessionData.date))
    : getDateStr(new Date());

  const memoryContextKey = useMemo(
    () =>
      buildFeedbackContextKey({
        answers,
        sport: sportContext
      }),
    [answers, sportContext]
  );

  const af3Hooks = useMemo(
    () =>
      buildAf3HooksFromMemory(memory, {
        referenceDate: sessionDateStr,
        now: new Date().toISOString()
      }),
    [memory, sessionDateStr]
  );

  const exerciseOptions = useMemo(() => {
    const list = Array.isArray(sessionData?.exercises) ? sessionData.exercises : [];
    return list
      .filter((ex) => ex?.id != null)
      .map((ex) => ({
        value: String(ex.id),
        labelFr: ex.name || String(ex.id)
      }));
  }, [sessionData?.exercises]);

  const allowedExerciseIds = useMemo(
    () => exerciseOptions.map((o) => o.value),
    [exerciseOptions]
  );

  const conditionalSelection = useMemo(() => {
    const raw = selectFeedbackQuestions({
      sportContext,
      answers,
      exerciseAssessments: assessments,
      allowedExerciseIds,
      previouslySelectedIds: engagedConditionalIds,
      budget: AF2_THRESHOLDS.BUDGET_DEFAULT,
      af3Hooks,
      referenceDate: sessionDateStr,
      memoryContextKey
    });
    return annotatePersonalization(raw, memory, {
      answers,
      sport: sportContext,
      coverage: { tags: new Set(raw.coverageTags || []) },
      referenceDate: sessionDateStr,
      memoryContextKey
    });
  }, [
    sportContext,
    answers,
    assessments,
    allowedExerciseIds,
    engagedConditionalIds,
    af3Hooks,
    sessionDateStr,
    memoryContextKey,
    memory
  ]);

  useEffect(() => {
    const ids = (conditionalSelection.selected || []).map((q) => q.id);
    if (!ids.length) return;
    setEngagedConditionalIds((prev) => {
      let changed = false;
      const merged = [...prev];
      for (const id of ids) {
        if (!merged.includes(id)) {
          merged.push(id);
          changed = true;
        }
      }
      return changed ? merged : prev;
    });
  }, [conditionalSelection.selected]);

  /** Exposition observable (IntersectionObserver) — ≠ sélection moteur. */
  const recordObservableExposure = useCallback(
    (questionId, proof = 'intersection') => {
      if (!questionId || exposedIdsRef.current.has(questionId)) return;
      exposedIdsRef.current.add(questionId);
      const opportunityKey = `${sessionDateStr}:${questionId}:exposed`;
      setMemory((prev) => {
        const res = appendMemoryEvent(prev, {
          id: makeMemoryEventId({
            type: MEMORY_EVENT_TYPES.EXPOSED,
            questionId,
            sessionDate: sessionDateStr,
            opportunityKey
          }),
          type: MEMORY_EVENT_TYPES.EXPOSED,
          questionId,
          sessionDate: sessionDateStr,
          businessDate: sessionDateStr,
          opportunityKey,
          at: new Date().toISOString(),
          payload: { surface: 'contextual', proof }
        });
        if (res.ok && !res.deduped) setMemoryDirty(true);
        return res.memory;
      });
    },
    [sessionDateStr]
  );

  const setCell = useCallback((id, cell) => {
    setAnswers((prev) => {
      const next = { ...prev, [id]: cell };
      if (id === 'pain_presence') {
        const patch = computeInapplicablePatch(next);
        for (const [depId, depCell] of Object.entries(patch)) {
          next[depId] = {
            state: depCell.state,
            value: null
          };
          setDirtyKeys((d) => {
            const nd = new Set(d);
            nd.add(depId);
            return nd;
          });
        }
      }
      return next;
    });
    setDirtyKeys((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const clearCell = useCallback(
    (id) => {
      setCell(id, makeAnswer(ANSWER_STATES.NOT_ANSWERED, null));
    },
    [setCell]
  );

  const painPresence = cellOrEmpty(answers, 'pain_presence');
  const showPainDetails =
    painPresence.state === ANSWER_STATES.ANSWERED && painPresence.value === 'yes';

  const sessionIntent = cellOrEmpty(answers, 'session_intent');
  const showIntentAttained =
    sessionIntent.state === ANSWER_STATES.ANSWERED &&
    sessionIntent.value !== 'none' &&
    sessionIntent.value !== 'unknown';

  const equipmentChanged = cellOrEmpty(answers, 'equipment_changed');
  const showEquipmentNote =
    equipmentChanged.state === ANSWER_STATES.ANSWERED && equipmentChanged.value === 'yes';

  const canSave = useMemo(() => {
    const hasExisting = Boolean(sessionData?.existingFeedback);
    if (memoryDirty) return true;
    if (assessmentsDirty) {
      if (hasSignificantExerciseAssessments(assessments) || hasExisting) return true;
    }
    if (dirtyKeys.size === 0) return false;
    const patch = {};
    for (const key of dirtyKeys) {
      patch[key] = answers[key] || EMPTY_CELL;
    }
    if (hasSignificantCatalogAnswers(patch)) return true;
    return hasExisting && dirtyKeys.size > 0;
  }, [
    answers,
    dirtyKeys,
    assessments,
    assessmentsDirty,
    memoryDirty,
    sessionData?.existingFeedback
  ]);

  const recordUtilityVote = useCallback(
    (questionId, vote) => {
      setUtilityVotes((prev) => ({ ...prev, [questionId]: vote }));
      recordObservableExposure(questionId, 'direct_interaction');
      const at = new Date().toISOString();
      const logicalKey = makeUtilityLogicalKey(questionId, sessionDateStr);
      setMemory((prev) => {
        const res = appendMemoryEvent(prev, {
          id: makeMemoryEventId({
            type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
            questionId,
            sessionDate: sessionDateStr,
            opportunityKey: logicalKey,
            suffix: at
          }),
          type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
          questionId,
          sessionDate: sessionDateStr,
          businessDate: sessionDateStr,
          opportunityKey: logicalKey,
          at,
          payload: {
            vote,
            logicalKey,
            contextKey: memoryContextKey
          }
        });
        return res.memory;
      });
      setMemoryDirty(true);
    },
    [sessionDateStr, memoryContextKey, recordObservableExposure]
  );

  const clearUtilityVote = useCallback(
    (questionId) => {
      setUtilityVotes((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
      const at = new Date().toISOString();
      const logicalKey = makeUtilityLogicalKey(questionId, sessionDateStr);
      setMemory((prev) => {
        const res = appendMemoryEvent(prev, {
          id: makeMemoryEventId({
            type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
            questionId,
            sessionDate: sessionDateStr,
            opportunityKey: logicalKey,
            suffix: `clear:${at}`
          }),
          type: MEMORY_EVENT_TYPES.UTILITY_VOTE,
          questionId,
          sessionDate: sessionDateStr,
          businessDate: sessionDateStr,
          opportunityKey: logicalKey,
          at,
          payload: { cleared: true, logicalKey, contextKey: memoryContextKey }
        });
        return res.memory;
      });
      setMemoryDirty(true);
    },
    [sessionDateStr, memoryContextKey]
  );

  /**
   * Préférences globales explicites : persistance immédiate (indépendante du
   * bouton Enregistrer des réponses). Fermer sans save ne perd pas la pref.
   */
  const persistMemoryOnly = useCallback(
    async (nextMemory) => {
      if (typeof onSave !== 'function') return;
      await onSave({
        date: sessionDateStr,
        sessionFeedbackMemoryDraft: nextMemory,
        persistOnly: true,
        useCatalogCommit: false,
        catalogDraft: {}
      });
    },
    [onSave, sessionDateStr]
  );

  const disableQuestionAuto = useCallback(
    (questionId) => {
      setMemory((prev) => {
        const res = setQuestionPreference(prev, questionId, {
          kind: PREFERENCE_KINDS.AUTO_DISABLE,
          enabled: true,
          reason: 'user_explicit',
          scope: 'global'
        });
        const next = res.memory;
        void persistMemoryOnly(next).catch((err) => {
          console.error('AF3.1: persistance préférence disable échouée', err);
          setMemoryDirty(true);
        });
        return next;
      });
    },
    [persistMemoryOnly]
  );

  const enableQuestionAuto = useCallback(
    (questionId) => {
      setMemory((prev) => {
        const res = setQuestionPreference(prev, questionId, {
          kind: PREFERENCE_KINDS.AUTO_ENABLE,
          enabled: true,
          reason: 'user_explicit_reactivate',
          scope: 'global'
        });
        const next = res.memory;
        void persistMemoryOnly(next).catch((err) => {
          console.error('AF3.1: persistance préférence enable échouée', err);
          setMemoryDirty(true);
        });
        return next;
      });
    },
    [persistMemoryOnly]
  );

  const clearPreferenceOnly = useCallback(
    (questionId) => {
      setMemory((prev) => {
        const next = clearQuestionPreference(prev, questionId).memory;
        void persistMemoryOnly(next).catch((err) => {
          console.error('AF3.1: persistance clear préférence échouée', err);
          setMemoryDirty(true);
        });
        return next;
      });
    },
    [persistMemoryOnly]
  );

  const rapidAnswered = countAnswered(answers, RAPID_QUESTION_IDS);

  /** Douleur déjà couverte par le bloc rapide dédié — pas de doublon conditionnel. */
  const contextualQuestions = useMemo(() => {
    const painDetailIds = new Set([
      'pain_intensity',
      'pain_region',
      'pain_side',
      'pain_onset',
      'pain_effect',
      'pain_exercise'
    ]);
    return (conditionalSelection.selected || []).filter((q) => !painDetailIds.has(q.id));
  }, [conditionalSelection.selected]);

  const exerciseMultiOptions = useMemo(() => {
    const staticOpts = [
      { value: 'none', labelFr: 'Aucun' },
      { value: 'unknown', labelFr: 'Je ne sais pas' }
    ];
    return [...exerciseOptions, ...staticOpts];
  }, [exerciseOptions]);

  const upsertAssessmentItem = useCallback((item) => {
    if (!item?.exerciseId) return;
    const key = assessmentMapKey(item) || String(item.exerciseId);
    setAssessments((prev) => ({
      ...prev,
      schemaVersion: prev.schemaVersion || 1,
      items: {
        ...(prev.items || {}),
        [key]: { ...item, cleared: undefined }
      }
    }));
    setAssessmentsDirty(true);
  }, []);

  const clearAssessmentItem = useCallback((exerciseIdOrKey) => {
    setAssessments((prev) => {
      const nextItems = { ...(prev.items || {}) };
      const existing =
        nextItems[String(exerciseIdOrKey)] ||
        Object.values(nextItems).find(
          (it) => it && String(it.exerciseId) === String(exerciseIdOrKey)
        );
      const key =
        (existing && assessmentMapKey(existing)) ||
        String(exerciseIdOrKey);
      nextItems[key] = {
        exerciseId: existing?.exerciseId || String(exerciseIdOrKey),
        storageKey: existing?.storageKey || null,
        occurrenceKey: existing?.occurrenceKey || null,
        clear: true,
        dimensions: {}
      };
      return { ...prev, items: nextItems };
    });
    setAssessmentsDirty(true);
  }, []);

  const handleSave = async () => {
    if (!canSave || saving) return;
    const sessionDate = sessionData?.date
      ? typeof sessionData.date === 'string'
        ? sessionData.date
        : getDateStr(new Date(sessionData.date))
      : getDateStr(new Date());

    const catalogDraft = {};
    for (const key of dirtyKeys) {
      catalogDraft[key] = answers[key] || EMPTY_CELL;
    }

    const hasLoadSnapshot =
      sessionData?.workoutLoadSnapshot && typeof sessionData.workoutLoadSnapshot === 'object';

    // Événements réponses (une obs / question dirty — pas par slider tick).
    // Une réponse constitue aussi une preuve d’exposition.
    let memoryToSave = memory;
    if (dirtyKeys.size > 0) {
      const at = new Date().toISOString();
      for (const qid of dirtyKeys) {
        const cell = answers[qid] || EMPTY_CELL;
        const semantic = classifyAnswerSemantics(qid, cell);
        if (!exposedIdsRef.current.has(qid)) {
          exposedIdsRef.current.add(qid);
          const expKey = `${sessionDate}:${qid}:exposed`;
          const expRes = appendMemoryEvent(memoryToSave, {
            id: makeMemoryEventId({
              type: MEMORY_EVENT_TYPES.EXPOSED,
              questionId: qid,
              sessionDate,
              opportunityKey: expKey
            }),
            type: MEMORY_EVENT_TYPES.EXPOSED,
            questionId: qid,
            sessionDate,
            businessDate: sessionDate,
            opportunityKey: expKey,
            at,
            payload: { surface: 'answer_proof', proof: 'direct_interaction' }
          });
          memoryToSave = expRes.memory;
        }
        const res = appendMemoryEvent(memoryToSave, {
          id: makeMemoryEventId({
            type: MEMORY_EVENT_TYPES.ANSWERED,
            questionId: qid,
            sessionDate,
            opportunityKey: `answer:${sessionDate}:${qid}`
          }),
          type: MEMORY_EVENT_TYPES.ANSWERED,
          questionId: qid,
          sessionDate,
          businessDate: sessionDate,
          at,
          payload: {
            semantic,
            value: cell.state === ANSWER_STATES.ANSWERED ? cell.value : null,
            state: cell.state,
            contextKey: memoryContextKey
          }
        });
        memoryToSave = res.memory;
      }
    }

    const payload = {
      date: sessionDate,
      catalogDraft,
      catalogContext: { allowedExerciseIds },
      useCatalogCommit: dirtyKeys.size > 0,
      ...(memoryDirty || memoryToSave !== memory
        ? { sessionFeedbackMemoryDraft: memoryToSave }
        : {}),
      ...(assessmentsDirty
        ? {
            exerciseAssessmentsDraft: {
              schemaVersion: assessments.schemaVersion || 1,
              items: assessments.items || {}
            }
          }
        : {}),
      sessionPayloadVersion: hasLoadSnapshot ? 3 : 2,
      sessionId: sessionData?.id || Date.now(),
      sessionDuration: sessionData?.duration ?? null,
      totalReps:
        typeof sessionData?.totalReps === 'number'
          ? sessionData.totalReps
          : sessionData?.exercises?.reduce((sum, ex) => sum + (parseInt(ex.reps, 10) || 0), 0) ||
            0,
      totalExercises: sessionData?.exercises?.length || 0,
      exercisesSnapshot: Array.isArray(sessionData?.exercises)
        ? sessionData.exercises.map((ex) => ({
            id: ex.id,
            name: ex.name,
            reps: ex.reps,
            completed: ex.completed,
            ...(ex.storageKey ? { storageKey: ex.storageKey } : {}),
            ...(ex.weightEntered != null && String(ex.weightEntered).trim() !== ''
              ? { weightEntered: ex.weightEntered }
              : {}),
            ...(ex.perArm === true ? { perArm: true } : {}),
            ...(Array.isArray(ex.setWeights) && ex.setWeights.length
              ? { setWeights: [...ex.setWeights] }
              : {}),
            ...(Number.isFinite(Number(ex.volumeKg)) ? { volumeKg: Number(ex.volumeKg) } : {})
          }))
        : [],
      ...(hasLoadSnapshot ? { workoutLoadSnapshot: sessionData.workoutLoadSnapshot } : {})
    };

    setSaving(true);
    try {
      await onSave(payload);
    } finally {
      setSaving(false);
    }
  };

  const toggleSection = (key) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 px-3 pb-4 pt-16 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-feedback-title"
        className="flex w-full max-h-[min(92vh,760px)] max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#0F4C5C]/70 bg-[#05080a] shadow-2xl shadow-black/60"
      >
        <header className="flex items-center justify-between gap-3 border-b border-[#0F4C5C]/40 px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2
              id="session-feedback-title"
              className="flex items-center gap-2 text-lg font-semibold text-white sm:text-xl"
            >
              <MessageSquare className="shrink-0 text-teal-400" size={20} />
              <span className="truncate">{t('sessionFeedback.title', 'Feedback de séance')}</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {showDetailed ? 'Détaillé' : 'Rapide'}
              {rapidAnswered > 0
                ? ` · ${rapidAnswered}/${RAPID_QUESTION_IDS.length} rapides`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#0F4C5C]/45 p-2 text-slate-300 transition hover:border-teal-500/40 hover:bg-[#0F4C5C]/20"
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <SessionFeedbackSummaryBar sessionData={sessionData} />

          <div className="mb-4">
            <FeedbackPreferencesPanel
              preferences={memory.preferences}
              projections={memory.projections}
              onReactivate={enableQuestionAuto}
              onClearPreference={clearPreferenceOnly}
            />
          </div>

          <div className="space-y-5">
            <section className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-teal-400/90">
                Feedback rapide
              </h3>
              <FeedbackScaleControl
                questionId="experience"
                cell={cellOrEmpty(answers, 'experience')}
                onChange={(c) => setCell('experience', c)}
                onClear={() => clearCell('experience')}
              />
              <FeedbackScaleControl
                questionId="execution_quality"
                cell={cellOrEmpty(answers, 'execution_quality')}
                onChange={(c) => setCell('execution_quality', c)}
                onClear={() => clearCell('execution_quality')}
              />
              <FeedbackScaleControl
                questionId="effort"
                cell={cellOrEmpty(answers, 'effort')}
                onChange={(c) => setCell('effort', c)}
                onClear={() => clearCell('effort')}
              />
              <FeedbackScaleControl
                questionId="energy_before"
                cell={cellOrEmpty(answers, 'energy_before')}
                onChange={(c) => setCell('energy_before', c)}
                onClear={() => clearCell('energy_before')}
              />
              <FeedbackSegmentControl
                questionId="pain_presence"
                cell={cellOrEmpty(answers, 'pain_presence')}
                onChange={(c) => setCell('pain_presence', c)}
                onClear={() => clearCell('pain_presence')}
                compact
              />
              <FeedbackScaleControl
                questionId="personal_rating"
                cell={cellOrEmpty(answers, 'personal_rating')}
                onChange={(c) => setCell('personal_rating', c)}
                onClear={() => clearCell('personal_rating')}
              />
            </section>

            {contextualQuestions.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-teal-400/90">
                  Questions contextuelles
                </h3>
                {contextualQuestions.map((q) => {
                  const controlType = getQuestion(q.id)?.type;
                  return (
                    <FeedbackQuestionVisibility
                      key={q.id}
                      questionId={q.id}
                      enabled={isOpen}
                      sectionOpen
                      onExposed={(id) => recordObservableExposure(id, 'intersection')}
                      className="space-y-2 rounded-xl border border-teal-500/25 bg-teal-500/5 px-3 py-3"
                    >
                      {q.justificationFr && (
                        <p className="text-[11px] text-teal-300/80">{q.justificationFr}</p>
                      )}
                      {controlType === 'scale' ? (
                        <FeedbackScaleControl
                          questionId={q.id}
                          cell={cellOrEmpty(answers, q.id)}
                          onChange={(c) => setCell(q.id, c)}
                          onClear={() => clearCell(q.id)}
                        />
                      ) : controlType === 'multi_enum' ? (
                        <FeedbackMultiSelect
                          questionId={q.id}
                          cell={cellOrEmpty(answers, q.id)}
                          onChange={(c) => setCell(q.id, c)}
                          onClear={() => clearCell(q.id)}
                          optionsOverride={
                            getQuestion(q.id)?.optionsFromSessionExercises
                              ? exerciseMultiOptions
                              : null
                          }
                        />
                      ) : (
                        <FeedbackSegmentControl
                          questionId={q.id}
                          cell={cellOrEmpty(answers, q.id)}
                          promptOverride={q.promptFr}
                          onChange={(c) => setCell(q.id, c)}
                          onClear={() => clearCell(q.id)}
                        />
                      )}
                      {Array.isArray(q.limits) && q.limits[0] && (
                        <p className="text-[11px] text-slate-500">{q.limits[0]}</p>
                      )}
                      {q.personalization?.reactivation?.reactivate && (
                        <p className="text-[11px] text-amber-200/80">
                          Question réexaminée : contexte inhabituel.
                        </p>
                      )}
                      <FeedbackUtilityControls
                        questionId={q.id}
                        currentVote={utilityVotes[q.id] || null}
                        onVote={recordUtilityVote}
                        onClearVote={clearUtilityVote}
                      />
                      {memory.preferences?.[q.id]?.kind === PREFERENCE_KINDS.AUTO_DISABLE ? (
                        <button
                          type="button"
                          className="text-[10px] text-slate-500 underline hover:text-slate-300"
                          onClick={() => enableQuestionAuto(q.id)}
                        >
                          Réactiver les propositions auto
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="text-[10px] text-slate-600 underline hover:text-slate-400"
                          onClick={() => disableQuestionAuto(q.id)}
                        >
                          Ne plus proposer automatiquement
                        </button>
                      )}
                    </FeedbackQuestionVisibility>
                  );
                })}
              </section>
            )}

            {showPainDetails && !showDetailed && (
              <section className="space-y-3 rounded-xl border border-orange-500/20 bg-orange-500/5 px-3 py-3">
                <p className="text-[11px] text-orange-200/80">
                  Douleur déclarée — précisions facultatives
                </p>
                <FeedbackScaleControl
                  questionId="pain_intensity"
                  cell={cellOrEmpty(answers, 'pain_intensity')}
                  onChange={(c) => setCell('pain_intensity', c)}
                  onClear={() => clearCell('pain_intensity')}
                />
                <FeedbackSegmentControl
                  questionId="pain_region"
                  cell={cellOrEmpty(answers, 'pain_region')}
                  onChange={(c) => setCell('pain_region', c)}
                  onClear={() => clearCell('pain_region')}
                  compact
                />
                <FeedbackSegmentControl
                  questionId="pain_effect"
                  cell={cellOrEmpty(answers, 'pain_effect')}
                  onChange={(c) => setCell('pain_effect', c)}
                  onClear={() => clearCell('pain_effect')}
                  compact
                />
              </section>
            )}

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowDetailed((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl border border-[#0F4C5C]/50 bg-[#0F4C5C]/10 px-4 py-3 text-sm font-medium text-teal-100 transition hover:bg-[#0F4C5C]/20"
              >
                <span>{showDetailed ? 'Masquer les détails' : 'Ajouter des détails'}</span>
                {showDetailed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>

            {showDetailed && (
              <div className="space-y-3">
                <FeedbackCollapsibleSection
                  id="fb-recovery"
                  title="État initial et récupération"
                  open={sections.recovery}
                  onToggle={() => toggleSection('recovery')}
                >
                  <FeedbackScaleControl
                    questionId="motivation_before"
                    cell={cellOrEmpty(answers, 'motivation_before')}
                    onChange={(c) => setCell('motivation_before', c)}
                    onClear={() => clearCell('motivation_before')}
                  />
                  <FeedbackScaleControl
                    questionId="energy_after"
                    cell={cellOrEmpty(answers, 'energy_after')}
                    onChange={(c) => setCell('energy_after', c)}
                    onClear={() => clearCell('energy_after')}
                  />
                  <FeedbackScaleControl
                    questionId="sleep_prev"
                    cell={cellOrEmpty(answers, 'sleep_prev')}
                    onChange={(c) => setCell('sleep_prev', c)}
                    onClear={() => clearCell('sleep_prev')}
                  />
                  <FeedbackSegmentControl
                    questionId="fed_enough"
                    cell={cellOrEmpty(answers, 'fed_enough')}
                    onChange={(c) => setCell('fed_enough', c)}
                    onClear={() => clearCell('fed_enough')}
                  />
                  <FeedbackSegmentControl
                    questionId="hydrated_enough"
                    cell={cellOrEmpty(answers, 'hydrated_enough')}
                    onChange={(c) => setCell('hydrated_enough', c)}
                    onClear={() => clearCell('hydrated_enough')}
                  />
                </FeedbackCollapsibleSection>

                <FeedbackCollapsibleSection
                  id="fb-technique"
                  title="Exécution technique"
                  open={sections.technique}
                  onToggle={() => toggleSection('technique')}
                >
                  <FeedbackMultiSelect
                    questionId="technical_aspects"
                    cell={cellOrEmpty(answers, 'technical_aspects')}
                    onChange={(c) => setCell('technical_aspects', c)}
                    onClear={() => clearCell('technical_aspects')}
                  />
                  <FeedbackSegmentControl
                    questionId="technique_maintained"
                    cell={cellOrEmpty(answers, 'technique_maintained')}
                    onChange={(c) => setCell('technique_maintained', c)}
                    onClear={() => clearCell('technique_maintained')}
                    compact
                  />
                  <FeedbackSegmentControl
                    questionId="technique_sacrificed"
                    cell={cellOrEmpty(answers, 'technique_sacrificed')}
                    onChange={(c) => setCell('technique_sacrificed', c)}
                    onClear={() => clearCell('technique_sacrificed')}
                    compact
                  />
                  <FeedbackSegmentControl
                    questionId="technique_limiter"
                    cell={cellOrEmpty(answers, 'technique_limiter')}
                    onChange={(c) => setCell('technique_limiter', c)}
                    onClear={() => clearCell('technique_limiter')}
                  />
                  <FeedbackSegmentControl
                    questionId="muscle_feel"
                    cell={cellOrEmpty(answers, 'muscle_feel')}
                    onChange={(c) => setCell('muscle_feel', c)}
                    onClear={() => clearCell('muscle_feel')}
                    compact
                  />
                  {exerciseOptions.length > 0 && (
                    <>
                      <FeedbackMultiSelect
                        questionId="execution_strong_exercises"
                        cell={cellOrEmpty(answers, 'execution_strong_exercises')}
                        onChange={(c) => setCell('execution_strong_exercises', c)}
                        onClear={() => clearCell('execution_strong_exercises')}
                        optionsOverride={exerciseMultiOptions}
                      />
                      <FeedbackMultiSelect
                        questionId="execution_hard_exercises"
                        cell={cellOrEmpty(answers, 'execution_hard_exercises')}
                        onChange={(c) => setCell('execution_hard_exercises', c)}
                        onClear={() => clearCell('execution_hard_exercises')}
                        optionsOverride={exerciseMultiOptions}
                      />
                      <FeedbackMultiSelect
                        questionId="technique_improved_exercises"
                        cell={cellOrEmpty(answers, 'technique_improved_exercises')}
                        onChange={(c) => setCell('technique_improved_exercises', c)}
                        onClear={() => clearCell('technique_improved_exercises')}
                        optionsOverride={exerciseMultiOptions}
                      />
                    </>
                  )}
                </FeedbackCollapsibleSection>

                <FeedbackCollapsibleSection
                  id="fb-performance"
                  title="Performance et difficulté"
                  open={sections.performance}
                  onToggle={() => toggleSection('performance')}
                >
                  <FeedbackSegmentControl
                    questionId="effort_margin"
                    cell={cellOrEmpty(answers, 'effort_margin')}
                    onChange={(c) => setCell('effort_margin', c)}
                    onClear={() => clearCell('effort_margin')}
                    compact
                  />
                  <FeedbackSegmentControl
                    questionId="voluntary_holdback"
                    cell={cellOrEmpty(answers, 'voluntary_holdback')}
                    onChange={(c) => setCell('voluntary_holdback', c)}
                    onClear={() => clearCell('voluntary_holdback')}
                    compact
                  />
                  <FeedbackSegmentControl
                    questionId="performance_surprise"
                    cell={cellOrEmpty(answers, 'performance_surprise')}
                    onChange={(c) => setCell('performance_surprise', c)}
                    onClear={() => clearCell('performance_surprise')}
                    compact
                  />
                  <FeedbackSegmentControl
                    questionId="difficulty_moment"
                    cell={cellOrEmpty(answers, 'difficulty_moment')}
                    onChange={(c) => setCell('difficulty_moment', c)}
                    onClear={() => clearCell('difficulty_moment')}
                    compact
                  />
                  <FeedbackSegmentControl
                    questionId="premature_fatigue"
                    cell={cellOrEmpty(answers, 'premature_fatigue')}
                    onChange={(c) => setCell('premature_fatigue', c)}
                    onClear={() => clearCell('premature_fatigue')}
                    compact
                  />
                  {exerciseOptions.length > 0 && (
                    <>
                      <FeedbackMultiSelect
                        questionId="unusual_hard_exercises"
                        cell={cellOrEmpty(answers, 'unusual_hard_exercises')}
                        onChange={(c) => setCell('unusual_hard_exercises', c)}
                        onClear={() => clearCell('unusual_hard_exercises')}
                        optionsOverride={exerciseMultiOptions}
                      />
                      <FeedbackMultiSelect
                        questionId="unusual_easy_exercises"
                        cell={cellOrEmpty(answers, 'unusual_easy_exercises')}
                        onChange={(c) => setCell('unusual_easy_exercises', c)}
                        onClear={() => clearCell('unusual_easy_exercises')}
                        optionsOverride={exerciseMultiOptions}
                      />
                    </>
                  )}
                </FeedbackCollapsibleSection>

                <FeedbackCollapsibleSection
                  id="fb-mental"
                  title="Concentration et état mental"
                  open={sections.mental}
                  onToggle={() => toggleSection('mental')}
                >
                  <FeedbackScaleControl
                    questionId="concentration_quality"
                    cell={cellOrEmpty(answers, 'concentration_quality')}
                    onChange={(c) => setCell('concentration_quality', c)}
                    onClear={() => clearCell('concentration_quality')}
                  />
                  <FeedbackSegmentControl
                    questionId="concentration_maintained"
                    cell={cellOrEmpty(answers, 'concentration_maintained')}
                    onChange={(c) => setCell('concentration_maintained', c)}
                    onClear={() => clearCell('concentration_maintained')}
                    compact
                  />
                  <FeedbackMultiSelect
                    questionId="focus_disruptors"
                    cell={cellOrEmpty(answers, 'focus_disruptors')}
                    onChange={(c) => setCell('focus_disruptors', c)}
                    onClear={() => clearCell('focus_disruptors')}
                  />
                  <FeedbackSegmentControl
                    questionId="motivation_shift"
                    cell={cellOrEmpty(answers, 'motivation_shift')}
                    onChange={(c) => setCell('motivation_shift', c)}
                    onClear={() => clearCell('motivation_shift')}
                    compact
                  />
                  <FeedbackSegmentControl
                    questionId="frustration_level"
                    cell={cellOrEmpty(answers, 'frustration_level')}
                    onChange={(c) => setCell('frustration_level', c)}
                    onClear={() => clearCell('frustration_level')}
                    compact
                  />
                  <FeedbackScaleControl
                    questionId="pride_level"
                    cell={cellOrEmpty(answers, 'pride_level')}
                    onChange={(c) => setCell('pride_level', c)}
                    onClear={() => clearCell('pride_level')}
                  />
                </FeedbackCollapsibleSection>

                <FeedbackCollapsibleSection
                  id="fb-bilan"
                  title="Bilan personnel"
                  open={sections.bilan}
                  onToggle={() => toggleSection('bilan')}
                >
                  <FeedbackSegmentControl
                    questionId="main_satisfaction"
                    cell={cellOrEmpty(answers, 'main_satisfaction')}
                    onChange={(c) => setCell('main_satisfaction', c)}
                    onClear={() => clearCell('main_satisfaction')}
                  />
                  <FeedbackSegmentControl
                    questionId="main_regret"
                    cell={cellOrEmpty(answers, 'main_regret')}
                    onChange={(c) => setCell('main_regret', c)}
                    onClear={() => clearCell('main_regret')}
                  />
                  <FeedbackSegmentControl
                    questionId="improve_next"
                    cell={cellOrEmpty(answers, 'improve_next')}
                    onChange={(c) => setCell('improve_next', c)}
                    onClear={() => clearCell('improve_next')}
                  />
                  <FeedbackSegmentControl
                    questionId="want_repeat"
                    cell={cellOrEmpty(answers, 'want_repeat')}
                    onChange={(c) => setCell('want_repeat', c)}
                    onClear={() => clearCell('want_repeat')}
                    compact
                  />
                  <FeedbackTextField
                    questionId="personal_learning"
                    cell={cellOrEmpty(answers, 'personal_learning')}
                    onChange={(c) => setCell('personal_learning', c)}
                    onClear={() => clearCell('personal_learning')}
                    rows={2}
                  />
                </FeedbackCollapsibleSection>

                <FeedbackCollapsibleSection
                  id="fb-intent"
                  title="Objectif et déroulement"
                  open={sections.intent}
                  onToggle={() => toggleSection('intent')}
                >
                  <FeedbackSegmentControl
                    questionId="session_intent"
                    cell={cellOrEmpty(answers, 'session_intent')}
                    onChange={(c) => setCell('session_intent', c)}
                    onClear={() => clearCell('session_intent')}
                  />
                  {showIntentAttained && (
                    <FeedbackSegmentControl
                      questionId="intent_attained"
                      cell={cellOrEmpty(answers, 'intent_attained')}
                      onChange={(c) => setCell('intent_attained', c)}
                      onClear={() => clearCell('intent_attained')}
                      compact
                    />
                  )}
                </FeedbackCollapsibleSection>

                <ExerciseAssessmentPanel
                  exercises={sessionData?.exercises || []}
                  assessments={assessments}
                  onChangeItem={upsertAssessmentItem}
                  onClearItem={clearAssessmentItem}
                />

                {showPainDetails && (
                  <FeedbackCollapsibleSection
                    id="fb-pain"
                    title="Douleur"
                    open={sections.pain}
                    onToggle={() => toggleSection('pain')}
                    badge="déclarée"
                  >
                    <FeedbackScaleControl
                      questionId="pain_intensity"
                      cell={cellOrEmpty(answers, 'pain_intensity')}
                      onChange={(c) => setCell('pain_intensity', c)}
                      onClear={() => clearCell('pain_intensity')}
                    />
                    <FeedbackSegmentControl
                      questionId="pain_region"
                      cell={cellOrEmpty(answers, 'pain_region')}
                      onChange={(c) => setCell('pain_region', c)}
                      onClear={() => clearCell('pain_region')}
                    />
                    <FeedbackSegmentControl
                      questionId="pain_side"
                      cell={cellOrEmpty(answers, 'pain_side')}
                      onChange={(c) => setCell('pain_side', c)}
                      onClear={() => clearCell('pain_side')}
                      compact
                    />
                    <FeedbackSegmentControl
                      questionId="pain_onset"
                      cell={cellOrEmpty(answers, 'pain_onset')}
                      onChange={(c) => setCell('pain_onset', c)}
                      onClear={() => clearCell('pain_onset')}
                    />
                    <FeedbackSegmentControl
                      questionId="pain_effect"
                      cell={cellOrEmpty(answers, 'pain_effect')}
                      onChange={(c) => setCell('pain_effect', c)}
                      onClear={() => clearCell('pain_effect')}
                    />
                    {exerciseOptions.length > 0 && (
                      <FeedbackSegmentControl
                        questionId="pain_exercise"
                        cell={cellOrEmpty(answers, 'pain_exercise')}
                        onChange={(c) => setCell('pain_exercise', c)}
                        onClear={() => clearCell('pain_exercise')}
                        optionsOverride={exerciseOptions}
                      />
                    )}
                  </FeedbackCollapsibleSection>
                )}

                <FeedbackCollapsibleSection
                  id="fb-context"
                  title="Contexte"
                  open={sections.context}
                  onToggle={() => toggleSection('context')}
                >
                  <FeedbackSegmentControl
                    questionId="place"
                    cell={cellOrEmpty(answers, 'place')}
                    onChange={(c) => setCell('place', c)}
                    onClear={() => clearCell('place')}
                    compact
                  />
                  <FeedbackSegmentControl
                    questionId="equipment_changed"
                    cell={cellOrEmpty(answers, 'equipment_changed')}
                    onChange={(c) => setCell('equipment_changed', c)}
                    onClear={() => clearCell('equipment_changed')}
                    compact
                  />
                  {showEquipmentNote && (
                    <FeedbackTextField
                      questionId="equipment_changed_note"
                      cell={cellOrEmpty(answers, 'equipment_changed_note')}
                      onChange={(c) => setCell('equipment_changed_note', c)}
                      onClear={() => clearCell('equipment_changed_note')}
                    />
                  )}
                  <FeedbackSegmentControl
                    questionId="rest_band"
                    cell={cellOrEmpty(answers, 'rest_band')}
                    onChange={(c) => setCell('rest_band', c)}
                    onClear={() => clearCell('rest_band')}
                    compact
                  />
                  <FeedbackSegmentControl
                    questionId="partner"
                    cell={cellOrEmpty(answers, 'partner')}
                    onChange={(c) => setCell('partner', c)}
                    onClear={() => clearCell('partner')}
                    compact
                  />
                  <FeedbackMultiSelect
                    questionId="context_tags"
                    cell={cellOrEmpty(answers, 'context_tags')}
                    onChange={(c) => setCell('context_tags', c)}
                    onClear={() => clearCell('context_tags')}
                  />
                </FeedbackCollapsibleSection>

                <FeedbackCollapsibleSection
                  id="fb-notes"
                  title="Notes et informations secondaires"
                  open={sections.notes}
                  onToggle={() => toggleSection('notes')}
                >
                  <FeedbackTextField
                    questionId="notes"
                    cell={cellOrEmpty(answers, 'notes')}
                    onChange={(c) => setCell('notes', c)}
                    onClear={() => clearCell('notes')}
                    rows={3}
                  />
                  <FeedbackTextField
                    questionId="music"
                    cell={cellOrEmpty(answers, 'music')}
                    onChange={(c) => setCell('music', c)}
                    onClear={() => clearCell('music')}
                  />
                  <FeedbackSegmentControl
                    questionId="weather"
                    cell={cellOrEmpty(answers, 'weather')}
                    onChange={(c) => setCell('weather', c)}
                    onClear={() => clearCell('weather')}
                    compact
                  />
                </FeedbackCollapsibleSection>

              </div>
            )}

          </div>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-[#0F4C5C]/40 bg-black/50 px-4 py-3 sm:px-5">
          <p className="text-[11px] text-slate-500">
            {canSave
              ? 'Enregistrement dès qu’une réponse est renseignée'
              : 'Une réponse suffit pour enregistrer'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#0F4C5C]/50 px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
            >
              Fermer
            </button>
            <button
              type="button"
              disabled={!canSave || saving}
              onClick={handleSave}
              className={[
                'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition',
                canSave && !saving
                  ? 'bg-teal-500 text-black hover:bg-teal-400'
                  : 'cursor-not-allowed bg-slate-800 text-slate-500'
              ].join(' ')}
            >
              <Save size={15} />
              {saving ? '…' : 'Enregistrer'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

function FeedbackTextField({ questionId, cell, onChange, onClear, rows = 1 }) {
  const question = getQuestion(questionId);
  if (!question) return null;
  const value =
    cell?.state === ANSWER_STATES.ANSWERED && typeof cell.value === 'string' ? cell.value : '';

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-white leading-snug">{question.promptFr}</p>
        {value && (
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 rounded-md px-2 py-1 text-[11px] text-slate-400 hover:bg-white/5 hover:text-white"
          >
            Effacer
          </button>
        )}
      </div>
      {rows > 1 ? (
        <textarea
          value={value}
          rows={rows}
          maxLength={question.value?.maxLength || 2000}
          onChange={(e) => {
            const text = e.target.value;
            if (!text.trim()) {
              onChange(makeAnswer(ANSWER_STATES.NOT_ANSWERED, null));
              return;
            }
            onChange(makeAnswer(ANSWER_STATES.ANSWERED, text));
          }}
          className="w-full rounded-lg border border-[#0F4C5C]/50 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-teal-500/50 focus:outline-none"
          placeholder="Facultatif"
        />
      ) : (
        <input
          type="text"
          value={value}
          maxLength={question.value?.maxLength || 200}
          onChange={(e) => {
            const text = e.target.value;
            if (!text.trim()) {
              onChange(makeAnswer(ANSWER_STATES.NOT_ANSWERED, null));
              return;
            }
            onChange(makeAnswer(ANSWER_STATES.ANSWERED, text));
          }}
          className="w-full rounded-lg border border-[#0F4C5C]/50 bg-black/50 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:border-teal-500/50 focus:outline-none"
          placeholder="Facultatif"
        />
      )}
    </div>
  );
}

export default SessionFeedback;
