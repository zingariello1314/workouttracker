import React, { useMemo, useState } from 'react';
import { ANSWER_STATES, makeAnswer } from '../../utils/sessionFeedbackCatalog';
import {
  EXERCISE_ASSESSMENT_DIM_DEFS,
  emptyExerciseAssessmentItem
} from '../../utils/sessionFeedbackExerciseAssessments';
import FeedbackSegmentControl from './FeedbackSegmentControl';

const EMPTY = makeAnswer(ANSWER_STATES.NOT_ANSWERED, null);

/**
 * Évaluation facultative d’exercices sélectionnés (AF1).
 * Ne copie jamais la note globale de séance sur les exercices.
 */
export default function ExerciseAssessmentPanel({
  exercises = [],
  assessments,
  onChangeItem,
  onClearItem
}) {
  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => {
    const ids = new Set();
    for (const item of Object.values(assessments?.items || {})) {
      if (item?.cleared || item?.clear) continue;
      if (item?.exerciseId) ids.add(String(item.exerciseId));
    }
    return ids;
  });

  const list = useMemo(
    () =>
      (Array.isArray(exercises) ? exercises : []).filter((ex) => ex?.id != null).map((ex) => ({
        id: String(ex.id),
        name: ex.name || String(ex.id),
        storageKey: ex.storageKey || null
      })),
    [exercises]
  );

  if (list.length === 0) return null;

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        onClearItem?.(id);
      } else {
        next.add(id);
        const ex = list.find((e) => e.id === id);
        if (!assessments?.items?.[id]) {
          onChangeItem?.(
            emptyExerciseAssessmentItem(id, {
              storageKey: ex?.storageKey,
              displayNameSnapshot: ex?.name
            })
          );
        }
      }
      return next;
    });
  };

  const setDim = (exerciseId, dimId, cell) => {
    const prev = assessments?.items?.[exerciseId] || emptyExerciseAssessmentItem(exerciseId);
    onChangeItem?.({
      ...prev,
      exerciseId,
      dimensions: {
        ...prev.dimensions,
        [dimId]: cell
      }
    });
  };

  const clearDim = (exerciseId, dimId) => {
    setDim(exerciseId, dimId, EMPTY);
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#0F4C5C]/45 bg-black/25 px-3 py-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left"
      >
        <div>
          <p className="text-sm font-medium text-white">Évaluer certains exercices</p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Facultatif — sélectionne uniquement ceux que tu veux juger
          </p>
        </div>
        <span className="text-xs text-teal-300/80">{open ? 'Masquer' : 'Ouvrir'}</span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-[#0F4C5C]/35 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {list.map((ex) => {
              const active = selectedIds.has(ex.id);
              return (
                <button
                  key={ex.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSelect(ex.id)}
                  className={[
                    'rounded-full border px-3 py-1.5 text-xs transition',
                    active
                      ? 'border-teal-400 bg-teal-500/20 text-teal-100'
                      : 'border-[#0F4C5C]/50 bg-black/30 text-slate-400 hover:text-slate-200'
                  ].join(' ')}
                >
                  {ex.name}
                </button>
              );
            })}
          </div>

          {[...selectedIds].map((id) => {
            const ex = list.find((e) => e.id === id);
            const item =
              assessments?.items?.[id] ||
              Object.values(assessments?.items || {}).find(
                (it) => it && String(it.exerciseId) === id && !it.cleared && !it.clear
              ) ||
              emptyExerciseAssessmentItem(id);
            if (item.cleared || item.clear) return null;
            const dims = item.dimensions || {};
            return (
              <div
                key={id}
                className="space-y-3 rounded-lg border border-[#0F4C5C]/35 bg-[#0F4C5C]/10 px-3 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-teal-100">{ex?.name || id}</p>
                  <button
                    type="button"
                    className="text-[11px] text-slate-500 hover:text-white"
                    onClick={() => toggleSelect(id)}
                  >
                    Retirer
                  </button>
                </div>

                <div className="space-y-2">
                  <p className="text-xs text-slate-400">
                    {EXERCISE_ASSESSMENT_DIM_DEFS.execution_quality.promptFr}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
                      const active =
                        dims.execution_quality?.state === ANSWER_STATES.ANSWERED &&
                        Number(dims.execution_quality.value) === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setDim(id, 'execution_quality', {
                              state: ANSWER_STATES.ANSWERED,
                              value: n
                            })
                          }
                          className={[
                            'min-h-9 min-w-9 rounded-lg border text-sm font-semibold tabular-nums',
                            active
                              ? 'border-teal-400 bg-teal-500/20 text-teal-100'
                              : 'border-[#0F4C5C]/55 bg-black/40 text-slate-300'
                          ].join(' ')}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                  {dims.execution_quality?.state === ANSWER_STATES.ANSWERED && (
                    <button
                      type="button"
                      className="text-[11px] text-slate-500"
                      onClick={() => clearDim(id, 'execution_quality')}
                    >
                      Effacer la note
                    </button>
                  )}
                </div>

                <FeedbackSegmentControl
                  questionId="technique_limiter"
                  cell={dims.technical_difficulty || EMPTY}
                  promptOverride={EXERCISE_ASSESSMENT_DIM_DEFS.technical_difficulty.promptFr}
                  optionsOverride={EXERCISE_ASSESSMENT_DIM_DEFS.technical_difficulty.value.options}
                  onChange={(c) => setDim(id, 'technical_difficulty', c)}
                  onClear={() => clearDim(id, 'technical_difficulty')}
                  compact
                />

                <FeedbackSegmentControl
                  questionId="primary_limiter"
                  cell={dims.limiter || EMPTY}
                  promptOverride={EXERCISE_ASSESSMENT_DIM_DEFS.limiter.promptFr}
                  optionsOverride={EXERCISE_ASSESSMENT_DIM_DEFS.limiter.value.options}
                  onChange={(c) => setDim(id, 'limiter', c)}
                  onClear={() => clearDim(id, 'limiter')}
                  compact
                />

                <label className="block space-y-1">
                  <span className="text-xs text-slate-400">
                    {EXERCISE_ASSESSMENT_DIM_DEFS.comment.promptFr}
                  </span>
                  <textarea
                    rows={2}
                    value={
                      dims.comment?.state === ANSWER_STATES.ANSWERED &&
                      typeof dims.comment.value === 'string'
                        ? dims.comment.value
                        : ''
                    }
                    onChange={(e) => {
                      const text = e.target.value;
                      if (!text.trim()) {
                        clearDim(id, 'comment');
                        return;
                      }
                      setDim(id, 'comment', {
                        state: ANSWER_STATES.ANSWERED,
                        value: text
                      });
                    }}
                    className="w-full rounded-lg border border-[#0F4C5C]/50 bg-black/40 px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600"
                    placeholder="Facultatif"
                  />
                </label>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
