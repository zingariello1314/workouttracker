import React, { useMemo, useState } from 'react';
import { PREFERENCE_KINDS } from '../../utils/sessionFeedbackMemory';
import { getQuestion } from '../../utils/sessionFeedbackCatalog';

/**
 * Accès minimal aux préférences explicites (désactivation / réactivation).
 * Ne dépend pas de la réapparition automatique d’une question.
 */
export default function FeedbackPreferencesPanel({
  preferences = {},
  onReactivate,
  onClearPreference,
  projections = {}
}) {
  const [open, setOpen] = useState(false);

  const rows = useMemo(() => {
    return Object.entries(preferences || {})
      .filter(([, pref]) => pref && pref.enabled !== false)
      .map(([questionId, pref]) => ({
        questionId,
        pref,
        prompt: getQuestion(questionId)?.promptFr || questionId,
        learnedState: projections?.[questionId]?.adaptiveState || null
      }))
      .sort((a, b) => a.questionId.localeCompare(b.questionId));
  }, [preferences, projections]);

  const disabled = rows.filter((r) => r.pref.kind === PREFERENCE_KINDS.AUTO_DISABLE);
  const enabled = rows.filter((r) => r.pref.kind === PREFERENCE_KINDS.AUTO_ENABLE);

  if (disabled.length === 0 && enabled.length === 0) {
    return (
      <div className="rounded-lg border border-[#0F4C5C]/30 bg-black/20 px-3 py-2">
        <p className="text-[11px] text-slate-500">
          Aucune préférence explicite enregistrée pour le feedback.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#0F4C5C]/40 bg-black/25 px-3 py-2">
      <button
        type="button"
        className="flex w-full items-center justify-between text-left"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
          Préférences feedback ({disabled.length} désactivée
          {disabled.length > 1 ? 's' : ''})
        </span>
        <span className="text-[10px] text-slate-500">{open ? 'Masquer' : 'Voir'}</span>
      </button>

      {open && (
        <ul className="mt-2 space-y-2 border-t border-[#0F4C5C]/30 pt-2">
          {disabled.map((row) => (
            <li key={row.questionId} className="space-y-1">
              <p className="text-xs text-slate-200">{row.prompt}</p>
              <p className="text-[10px] text-slate-500">
                {row.questionId}
                {row.learnedState ? ` · mémoire apprise : ${row.learnedState}` : ''}
                {row.pref.scope && row.pref.scope !== 'global' ? ` · scope ${row.pref.scope}` : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                {typeof onReactivate === 'function' && (
                  <button
                    type="button"
                    className="text-[10px] text-teal-300 underline hover:text-teal-100"
                    onClick={() => onReactivate(row.questionId)}
                  >
                    Réactiver les propositions
                  </button>
                )}
                {typeof onClearPreference === 'function' && (
                  <button
                    type="button"
                    className="text-[10px] text-slate-500 underline hover:text-slate-300"
                    onClick={() => onClearPreference(row.questionId)}
                  >
                    Retirer la préférence
                  </button>
                )}
              </div>
            </li>
          ))}
          {enabled.map((row) => (
            <li key={`en-${row.questionId}`} className="space-y-1">
              <p className="text-xs text-slate-300">{row.prompt}</p>
              <p className="text-[10px] text-slate-500">Réactivation manuelle enregistrée</p>
              {typeof onClearPreference === 'function' && (
                <button
                  type="button"
                  className="text-[10px] text-slate-500 underline hover:text-slate-300"
                  onClick={() => onClearPreference(row.questionId)}
                >
                  Retirer la préférence
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
