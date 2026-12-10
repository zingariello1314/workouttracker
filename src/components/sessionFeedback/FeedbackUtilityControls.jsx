import React from 'react';
import { UTILITY_VOTES } from '../../utils/sessionFeedbackMemory';

/**
 * Vote d’utilité discret AF3 — utile / inutile ici / trop répétitif.
 * Pas de panneau diagnostic.
 */
export default function FeedbackUtilityControls({
  questionId,
  currentVote = null,
  onVote,
  onClearVote,
  compact = true
}) {
  if (!questionId || typeof onVote !== 'function') return null;

  const btn = (vote, label) => {
    const active = currentVote === vote;
    return (
      <button
        key={vote}
        type="button"
        aria-pressed={active}
        onClick={() => (active && onClearVote ? onClearVote(questionId) : onVote(questionId, vote))}
        className={[
          'rounded-md border px-2 py-0.5 text-[10px] transition',
          active
            ? 'border-teal-400/60 bg-teal-500/15 text-teal-100'
            : 'border-[#0F4C5C]/40 bg-transparent text-slate-500 hover:border-teal-500/30 hover:text-slate-300'
        ].join(' ')}
      >
        {label}
      </button>
    );
  };

  return (
    <div
      className={compact ? 'mt-1 flex flex-wrap items-center gap-1' : 'mt-2 flex flex-wrap gap-1.5'}
      role="group"
      aria-label={`Utilité de la question ${questionId}`}
    >
      <span className="mr-1 text-[10px] uppercase tracking-wide text-slate-600">Cette question</span>
      {btn(UTILITY_VOTES.USEFUL, 'Utile')}
      {btn(UTILITY_VOTES.USELESS_IN_CONTEXT, 'Inutile ici')}
      {btn(UTILITY_VOTES.TOO_REPETITIVE, 'Trop répétitive')}
    </div>
  );
}
