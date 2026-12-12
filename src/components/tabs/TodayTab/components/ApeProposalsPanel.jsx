/**
 * Panneau APE §§9.3–9.5 / 10 — édition, sélection destinations, impact, confirmations.
 */

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWorkout } from '../../../../context/WorkoutContext';
import { useToast } from '../../../ui/Toast';
import {
  APE_DECISION_ACTION,
  APE_KIND,
  readApeDecisionMemory,
  withApeDecisionMemory,
  recordDecision,
  seriesTextFromSignature,
  commitApeAcceptedRevision,
  commitApeAcceptedTrial,
  createProposalDraft,
  buildDraftSlotPatches,
  previewDraftDiff,
  previewDraftImpact,
  estimateFirstAffectedOccurrence,
  editorToSignature,
  addUserChosenTarget,
  buildSlotId
} from '../../../../utils/sport/ape/index.js';
import ApePrescriptionFields from './ApePrescriptionFields.jsx';
import './ApeProposalsPanel.css';

function formatSig(sig) {
  const r = seriesTextFromSignature(sig);
  return r.ok ? r.series : '—';
}

function ApeProposalsPanel({ dateStr, compact = false }) {
  const {
    data,
    getCurrentData,
    getDataSnapshot,
    updateData,
    activeProgram,
    updateProgramAsync,
    readDurableProgram,
    updateExerciseSeriesOverrideForDate,
    getExerciseNameById
  } = useWorkout();
  const { showSuccess, showError } = useToast();
  const [openId, setOpenId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [drafts, setDrafts] = useState({});
  const opLockRef = useRef(null);

  const snapshot = getCurrentData?.() || data || {};
  const memory = useMemo(() => readApeDecisionMemory(snapshot), [snapshot]);
  const active = useMemo(
    () =>
      Object.values(memory.proposals || {}).filter(
        (p) => p.status === 'active' || p.status === 'presented' || p.status === 'deferred'
      ),
    [memory]
  );

  useEffect(() => {
    setDrafts((prev) => {
      const next = { ...prev };
      for (const p of active) {
        if (!next[p.id]) next[p.id] = createProposalDraft(p, { program: activeProgram });
      }
      return next;
    });
  }, [active, activeProgram]);

  const persistWorkout = useCallback(
    async (next) => {
      // Fusionner sur le snapshot dataRef pour ne pas écraser programRevisionLog (P3.4).
      const base =
        (typeof getDataSnapshot === 'function' ? getDataSnapshot() : null) ||
        getCurrentData?.() ||
        data ||
        {};
      let payload = next;
      if (next && typeof next === 'object') {
        payload = { ...base, ...next };
        // `...next` peut écraser avec undefined — réimposer le journal présent.
        const journal = next.programRevisionLog || base.programRevisionLog;
        if (journal) payload.programRevisionLog = journal;
      }
      await updateData(payload, { skipCloud: true, strict: true });
    },
    [updateData, getDataSnapshot, getCurrentData, data]
  );

  const latestWorkout = useCallback(
    () =>
      (typeof getDataSnapshot === 'function' ? getDataSnapshot() : null) ||
      getCurrentData?.() ||
      data ||
      {},
    [getDataSnapshot, getCurrentData, data]
  );

  const decideSoft = useCallback(
    async (proposal, action) => {
      if (opLockRef.current) return;
      opLockRef.current = proposal.id;
      setBusyId(proposal.id);
      try {
        const current = getCurrentData?.() || data || {};
        let mem = readApeDecisionMemory(current);
        const draft = drafts[proposal.id];
        mem = recordDecision(mem, {
          id: `dec:${action}:${proposal.id}:${Date.now()}`,
          proposalId: proposal.id,
          phenomenonId: proposal.phenomenonId,
          basisSignature: proposal.basisSignature,
          action,
          decidedAt: new Date().toISOString(),
          selectedTargets: (draft?.targets || proposal.targets || []).filter((t) => t.selected !== false),
          coverageAtDecision: proposal.coverage || {}
        });
        await persistWorkout(withApeDecisionMemory(current, mem));
        const labels = {
          [APE_DECISION_ACTION.DECLINE]: 'Proposition refusée',
          [APE_DECISION_ACTION.DEFER]: 'Proposition reportée',
          [APE_DECISION_ACTION.LOCK]: 'Adaptations verrouillées pour cette occurrence'
        };
        showSuccess(labels[action] || 'Décision enregistrée');
        setOpenId(null);
      } catch (error) {
        showError(String(error?.message || error));
      } finally {
        setBusyId(null);
        opLockRef.current = null;
      }
    },
    [getCurrentData, data, drafts, persistWorkout, showSuccess, showError]
  );

  const acceptRevision = useCallback(
    async (proposal) => {
      if (opLockRef.current || !activeProgram) return;
      if (typeof updateProgramAsync !== 'function') {
        showError('Mutation Programme indisponible');
        return;
      }
      opLockRef.current = proposal.id;
      setBusyId(proposal.id);
      try {
        const draft = drafts[proposal.id] || createProposalDraft(proposal, { program: activeProgram });
        const slotPatches = buildDraftSlotPatches(draft);
        if (!slotPatches.length) {
          showError('Sélectionnez au moins une occurrence');
          return;
        }
        const current = latestWorkout();
        const result = await commitApeAcceptedRevision({
          program: activeProgram,
          proposal,
          workoutData: current,
          getLatestWorkoutData: latestWorkout,
          slotPatches,
          editedSignature: editorToSignature(draft.editor),
          effectiveFrom: draft.effectiveFrom,
          persistProgram: async (nextProgram) =>
            updateProgramAsync(nextProgram, {
              applicableFrom: draft.effectiveFrom || undefined
            }),
          persistWorkoutData: persistWorkout,
          readDurableProgram:
            typeof readDurableProgram === 'function'
              ? readDurableProgram
              : async () => null
        });

        if (result.showSuccess) {
          showSuccess('Programme mis à jour (vérifié en stockage durable)');
          setOpenId(null);
        } else if (result.status === 'uncertain') {
          showError(result.message || 'État de persistance incertain — vérifiez Programme');
        } else {
          showError(result.message || result.reason || 'Mutation non confirmée');
        }
      } catch (error) {
        showError(String(error?.message || error));
      } finally {
        setBusyId(null);
        opLockRef.current = null;
      }
    },
    [
      activeProgram,
      drafts,
      latestWorkout,
      updateProgramAsync,
      readDurableProgram,
      persistWorkout,
      showSuccess,
      showError
    ]
  );

  const acceptTrial = useCallback(
    async (proposal) => {
      if (opLockRef.current) return;
      opLockRef.current = proposal.id;
      setBusyId(proposal.id);
      try {
        const draft = drafts[proposal.id];
        const edited = draft ? editorToSignature(draft.editor) : null;
        const current = getCurrentData?.() || data || {};
        const result = await commitApeAcceptedTrial({
          proposal: edited
            ? { ...proposal, candidateSignature: edited, trialSignature: edited }
            : proposal,
          workoutData: current,
          dateStr,
          applySeriesOverride: updateExerciseSeriesOverrideForDate,
          persistWorkoutData: persistWorkout
        });
        if (result.ok) {
          showSuccess(`Essai du jour : ${result.series}`);
          setOpenId(null);
        } else {
          showError(result.reason || 'Essai non appliqué');
        }
      } catch (error) {
        showError(String(error?.message || error));
      } finally {
        setBusyId(null);
        opLockRef.current = null;
      }
    },
    [
      drafts,
      getCurrentData,
      data,
      dateStr,
      updateExerciseSeriesOverrideForDate,
      persistWorkout,
      showSuccess,
      showError
    ]
  );

  if (!active.length) return null;

  return (
    <section className={`ape-panel${compact ? ' ape-panel--compact' : ''}`} aria-label="Propositions d'adaptation" data-ape-panel="true">
      <header className="ape-panel__head">
        <span className="ape-panel__eyebrow">Adaptation</span>
        <span className="ape-panel__count">{active.length}</span>
      </header>
      <ul className="ape-panel__list">
        {active.map((p) => {
          const draft = drafts[p.id] || createProposalDraft(p, { program: activeProgram });
          const name =
            (typeof getExerciseNameById === 'function' &&
              getExerciseNameById(p.targets?.[0]?.exerciseOccurrenceId)) ||
            p.targets?.[0]?.exerciseOccurrenceId ||
            'Exercice';
          const isOpen = openId === p.id;
          const busy = busyId === p.id;
          const isTrial = p.kind === APE_KIND.ANTICIPATIVE || p.proposeTrial;
          const diff = previewDraftDiff(draft, activeProgram);
          const impact = previewDraftImpact(draft, activeProgram);
          const firstOcc = estimateFirstAffectedOccurrence(draft, {
            fromYmd: draft.effectiveFrom,
            program: activeProgram
          });
          const beforeSeries =
            draft.targets.find((t) => t.selected)?.beforeSeries ||
            formatSig(p.recommendedSignature || null) ||
            '—';

          return (
            <li key={p.id} className={`ape-panel__item${isOpen ? ' is-open' : ''}`} data-ape-proposal-id={p.id}>
              <button
                type="button"
                className="ape-panel__summary"
                onClick={() => setOpenId(isOpen ? null : p.id)}
                disabled={busy}
              >
                <span className="ape-panel__title">{name}</span>
                <span className="ape-panel__meta">
                  {isTrial ? 'Essai proposé' : 'Révision proposée'} · {formatSig(p.candidateSignature)}
                </span>
              </button>
              {isOpen ? (
                <div className="ape-panel__detail">
                  <p className="ape-panel__explain">
                    {isTrial
                      ? 'Expérimentation pour la séance du jour (variation quotidienne), sans modifier le programme permanent.'
                      : 'Modifiez le format, choisissez les destinations, prévisualisez le diff et l’impact avant confirmation.'}
                  </p>

                  <div className="ape-panel__rows">
                    <div>
                      <span className="ape-panel__label">Initial (moteur)</span>
                      <strong>{formatSig(p.candidateSignature)}</strong>
                    </div>
                    <div>
                      <span className="ape-panel__label">Prescription actuelle (ex.)</span>
                      <strong>{beforeSeries}</strong>
                    </div>
                    <div>
                      <span className="ape-panel__label">Applicabilité</span>
                      <strong>{draft.effectiveFrom}</strong>
                    </div>
                    <div>
                      <span className="ape-panel__label">1ʳᵉ occurrence estimée</span>
                      <strong>{firstOcc || '—'}</strong>
                    </div>
                  </div>

                  <ApePrescriptionFields
                    editor={draft.editor}
                    onChange={(editor) =>
                      setDrafts((prev) => ({ ...prev, [p.id]: { ...draft, editor } }))
                    }
                  />

                  <fieldset className="ape-panel__targets">
                    <legend>Occurrences / variantes</legend>
                    {(draft.targets || []).map((t) => (
                      <label key={t.slotId} className="ape-panel__check">
                        <input
                          type="checkbox"
                          checked={t.selected !== false}
                          onChange={(e) => {
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: {
                                ...draft,
                                targets: draft.targets.map((row) =>
                                  row.slotId === t.slotId
                                    ? { ...row, selected: e.target.checked }
                                    : row
                                )
                              }
                            }));
                          }}
                        />
                        <span>
                          {t.slotId}
                          {t.userAdded ? (
                            <em className="ape-panel__user-tag"> · choix utilisateur</em>
                          ) : null}
                          {t.beforeSeries ? ` · actuel ${t.beforeSeries}` : null}
                        </span>
                      </label>
                    ))}
                    <label className="ape-panel__check ape-panel__check--opt">
                      <input
                        type="checkbox"
                        checked={draft.allowPerTargetFormats}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...draft, allowPerTargetFormats: e.target.checked }
                          }))
                        }
                      />
                      <span>Formats distincts par destination</span>
                    </label>
                    {draft.allowPerTargetFormats
                      ? (draft.targets || [])
                          .filter((t) => t.selected !== false)
                          .map((t) => (
                            <label key={`ov-${t.slotId}`} className="ape-panel__override">
                              Override {t.slotId}
                              <input
                                type="text"
                                placeholder="ex. 4×6"
                                value={t.overrideSeries || ''}
                                onChange={(e) =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [p.id]: {
                                      ...draft,
                                      targets: draft.targets.map((row) =>
                                        row.slotId === t.slotId
                                          ? { ...row, overrideSeries: e.target.value || null }
                                          : row
                                      )
                                    }
                                  }))
                                }
                              />
                            </label>
                          ))
                      : null}
                    {activeProgram?.schedule ? (
                      <details className="ape-panel__add-dest">
                        <summary>Ajouter une destination (choix utilisateur)</summary>
                        <div className="ape-panel__add-dest-list">
                          {Object.keys(activeProgram.schedule).map((dayKey) => {
                            const slotId = buildSlotId(dayKey, 'main');
                            const already = (draft.targets || []).some((t) => t.slotId === slotId);
                            if (already) return null;
                            return (
                              <button
                                key={dayKey}
                                type="button"
                                className="ape-panel__btn ape-panel__btn--ghost"
                                onClick={() =>
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [p.id]: addUserChosenTarget(draft, {
                                      programId: activeProgram.id,
                                      slotId,
                                      exerciseOccurrenceId:
                                        p.targets?.[0]?.exerciseOccurrenceId
                                    })
                                  }))
                                }
                              >
                                + {dayKey}
                              </button>
                            );
                          })}
                        </div>
                      </details>
                    ) : null}
                  </fieldset>

                  <div className="ape-panel__diff" data-ape-diff="true">
                    <span className="ape-panel__label">Diff exact</span>
                    <ul>
                      {diff.rows.map((row) => (
                        <li key={row.slotId}>
                          <code>{row.slotId}</code> : {row.beforeSeries} → <strong>{row.afterSeries}</strong>
                          {row.userChosen ? ' (choix utilisateur)' : ''}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="ape-panel__impact" data-ape-impact="true">
                    <span className="ape-panel__label">Impact (arithmétique, non physiologique)</span>
                    <p>
                      Séance : reps {impact.perSession?.dimensions?.reps?.delta ?? '—'} · séries{' '}
                      {impact.perSession?.dimensions?.sets?.delta ?? '—'}
                    </p>
                    <p>
                      Cycle (× destinations) : reps {impact.perCycle?.dimensions?.reps?.delta ?? '—'} · séries{' '}
                      {impact.perCycle?.dimensions?.sets?.delta ?? '—'}
                    </p>
                  </div>

                  <label className="ape-panel__date">
                    Date d&apos;applicabilité
                    <input
                      type="date"
                      value={draft.effectiveFrom}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, effectiveFrom: e.target.value }
                        }))
                      }
                    />
                  </label>

                  <div className="ape-panel__actions">
                    {isTrial ? (
                      <button
                        type="button"
                        className="ape-panel__btn ape-panel__btn--primary"
                        disabled={busy}
                        onClick={() => acceptTrial(p)}
                      >
                        Essayer aujourd&apos;hui
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="ape-panel__btn ape-panel__btn--primary"
                        disabled={busy}
                        data-ape-accept="true"
                        onClick={() => acceptRevision(p)}
                      >
                        Appliquer au programme
                      </button>
                    )}
                    <button
                      type="button"
                      className="ape-panel__btn"
                      disabled={busy}
                      onClick={() => decideSoft(p, APE_DECISION_ACTION.DEFER)}
                    >
                      Reporter
                    </button>
                    <button
                      type="button"
                      className="ape-panel__btn ape-panel__btn--ghost"
                      disabled={busy}
                      onClick={() => decideSoft(p, APE_DECISION_ACTION.DECLINE)}
                    >
                      Refuser
                    </button>
                    <button
                      type="button"
                      className="ape-panel__btn ape-panel__btn--ghost"
                      disabled={busy}
                      onClick={() => decideSoft(p, APE_DECISION_ACTION.LOCK)}
                    >
                      Verrouiller
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default memo(ApeProposalsPanel);
