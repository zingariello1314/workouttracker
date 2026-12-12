/**
 * Matrice contractuelle E01–E28 : chaque scénario porte son identifiant dans le titre du test
 * (« E07 — … ») pour une association scénario → test → résultat mécanique
 * (cf. diagnostics/ape-baseline/recette/ape-unit-results.json et docs APE_RAE_MATRIX.md).
 * Flux paramétrés, aucune donnée de profil réel, aucune écriture hors mémoire.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { applyExerciseSetLog } from '../../../exerciseSetLogUtils.js';
import { convertToStableNumericId } from '../../../workoutExerciseIdResolve.js';
import {
  APE_DECISION_ACTION,
  APE_KIND,
  APE_MEMORY_KEY,
  APE_PROOF,
  APE_REASON,
  addedLoad,
  buildApeDiagnosticExport,
  buildProposalRecord,
  buildSessionProvenanceEntry,
  buildSlotId,
  collectEvidenceForOccurrence,
  commitApeAcceptedRevision,
  commitApeAcceptedTrial,
  decideReactiveAdaptation,
  emptyApeDecisionMemory,
  evaluateApeAfterConfirmedSave,
  evaluateApeForOccurrence,
  finalizeApeMutationMemory,
  invalidateProposalsForProgramChange,
  isOccurrenceLocked,
  makeEvidence,
  makeUniformSets,
  mergeSessionProvenance,
  prepareApeProgramMutation,
  readApeDecisionMemory,
  recordDecision,
  resolveProvenanceForMutation,
  scheduleApeEvaluateAfterSave,
  shouldSuppressProposal,
  signatureFromRealization,
  upsertProposal,
  withApeDecisionMemory,
  getAdaptationFacts,
  buildApeAnalyseEnrichment
} from '../index.js';

const OCC = 'e_matrix_occ';
const NUM = convertToStableNumericId(OCC);
const sig = (sets, reps) =>
  signatureFromRealization({ sets: makeUniformSets(sets, reps).map((r) => ({ reps: r })) });

function program(extra = {}) {
  return {
    id: 'pE',
    schedule: {
      lundi: { exercises: [{ id: OCC, name: 'Tractions', series: '4×5', notes: 'n-lun', rest: 90 }] },
      vendredi: { exercises: [{ id: OCC, name: 'Tractions', series: '4×5', notes: 'n-ven', rest: 60 }] }
    },
    ...extra
  };
}

function logData(rows, base = {}) {
  const data = { checkedExercises: {}, reps: {}, exerciseSetLogs: {}, ...base };
  for (const row of rows) {
    const key = `${row.date}_${NUM}${row.variant ? `_${row.variant}` : ''}`;
    if (row.checked !== false) data.checkedExercises[key] = true;
    if (row.total != null) data.reps[key] = row.total;
    if (row.sets) {
      data.exerciseSetLogs[key] = {
        sets: row.sets.map((reps, i) => ({
          reps,
          weight: row.weights ? row.weights[i] : null,
          weightMode: row.weightMode
        })),
        slotId: row.slotId,
        inference: row.inference || { method: 'manual', confidence: 1 }
      };
    }
  }
  return data;
}

const FIVE_BY_FIVE = (dates) => dates.map((date) => ({ date, sets: makeUniformSets(5, 5) }));
const MON_FRI = ['2026-10-05', '2026-10-09', '2026-10-12', '2026-10-16'];

function proposalFor(targets, candidate = sig(5, 5), id = 'prop-e') {
  return {
    id,
    kind: APE_KIND.REACTIVE,
    status: 'active',
    phenomenonId: `ph:${id}`,
    basisSignature: 'a::b::c',
    candidateSignature: candidate,
    targets
  };
}
const T_LUN = { programId: 'pE', slotId: 'slot:lundi|main', exerciseOccurrenceId: OCC };
function seriesOnly(p) {
  return Object.fromEntries(Object.entries(p.schedule).map(([d, v]) => [d, v.exercises.map(({ meta: _m, ...e }) => e)]));
}
const T_VEN = { programId: 'pE', slotId: 'slot:vendredi|main', exerciseOccurrenceId: OCC };

/** Environnement de persistance en mémoire (jamais de vrai profil). */
function makeStore(initialProgram, opts = {}) {
  const state = {
    program: initialProgram,
    durable: JSON.parse(JSON.stringify(initialProgram)),
    workoutData: opts.workoutData || {},
    programWrites: 0
  };
  return {
    state,
    args: {
      persistProgram: async (next) => {
        state.programWrites += 1;
        if (opts.failProgram) throw new Error('idb_write_failed');
        state.program = next;
        if (!opts.durableStale) state.durable = JSON.parse(JSON.stringify(next));
        return { ok: true, journalOk: opts.journalOk ?? true, program: next, revisionId: 'rev-x' };
      },
      persistWorkoutData: async (next) => {
        if (opts.failMemoryAfter != null && (state.memWrites || 0) >= opts.failMemoryAfter) {
          throw new Error('mem_write_failed');
        }
        state.memWrites = (state.memWrites || 0) + 1;
        state.workoutData = next;
      },
      getLatestWorkoutData: () => state.workoutData,
      readDurableProgram: async () => state.durable
    }
  };
}

describe('E01–E03 saisie libre, charges mixtes, autofill non confirmé', () => {
  const cases = [
    {
      id: 'E01',
      label: 'saisie libre : total seul sans séries ne crée pas de 5×5',
      rows: MON_FRI.map((date) => ({ date, total: 25 })),
      expectPropose: false
    },
    {
      id: 'E01b',
      label: 'saisie libre : séries détaillées 5×5 ×4 consolide',
      rows: FIVE_BY_FIVE(MON_FRI),
      expectPropose: true
    },
    {
      id: 'E02',
      label: 'charges mixtes (0/+5/+10/+15 kg) ne concordent pas comme un même candidat',
      rows: MON_FRI.map((date, i) => ({
        date,
        sets: makeUniformSets(5, 5),
        weights: Array(5).fill(i * 5),
        weightMode: 'added'
      })),
      expectPropose: false
    },
    {
      id: 'E03',
      label: 'autofill non confirmé (non coché) exclu de la preuve',
      rows: MON_FRI.map((date) => ({ date, sets: makeUniformSets(5, 5), checked: false })),
      expectPropose: false,
      expectRows: 0
    },
    {
      id: 'E03b',
      label: 'autofill reconstruit (confiance < 1) ≠ structure confirmée',
      rows: MON_FRI.map((date) => ({
        date,
        sets: makeUniformSets(5, 5),
        inference: { method: 'autofill', confidence: 0.5 }
      })),
      expectPropose: false,
      expectProof: APE_PROOF.RECONSTRUCTED
    }
  ];
  it.each(cases)('$id — $label', ({ rows, expectPropose, expectRows, expectProof }) => {
    const data = logData(rows);
    const collected = collectEvidenceForOccurrence({ workoutData: data, exerciseOccurrenceId: OCC });
    if (expectRows != null) expect(collected).toHaveLength(expectRows);
    if (expectProof) expect(collected.every((r) => r.structureProof === expectProof)).toBe(true);
    const out = evaluateApeForOccurrence({
      program: program(),
      workoutData: data,
      exerciseOccurrenceId: OCC
    });
    const proposes = out.groups.some((g) => g.reactive?.proposeRevision);
    expect(proposes).toBe(expectPropose);
  });
});

describe('E04 post-sauvegarde naturelle', () => {
  it('E04 — évaluation après save : hors chemin critique, mémoire seule, programme intact', async () => {
    const prog = program();
    const data = logData(FIVE_BY_FIVE(MON_FRI));
    const before = JSON.stringify(prog);
    const done = await new Promise((resolve) => {
      scheduleApeEvaluateAfterSave({ workoutData: data, program: prog, sessionDay: '2026-10-16' }, resolve);
    });
    expect(done.proposals.length).toBeGreaterThan(0);
    expect(JSON.stringify(prog)).toBe(before);
    expect(Object.keys(done.workoutData[APE_MEMORY_KEY].proposals).length).toBeGreaterThan(0);
    expect(done.workoutData.checkedExercises).toEqual(data.checkedExercises);
  });

  it('E04 — annulation avant exécution : aucun calcul', async () => {
    const cb = vi.fn();
    const cancel = scheduleApeEvaluateAfterSave({ workoutData: {}, program: program() }, cb);
    cancel();
    await new Promise((r) => setTimeout(r, 20));
    expect(cb).not.toHaveBeenCalled();
  });
});

describe('E05–E07 refuser / différer / verrouiller', () => {
  function mem() {
    const out = evaluateApeAfterConfirmedSave({
      workoutData: logData(FIVE_BY_FIVE(MON_FRI)),
      program: program()
    });
    return { out, proposal: out.proposals[0] };
  }
  it('E05 — refuser : même base → supprimée ; nouvelle preuve matérielle → réouverte', () => {
    const { out, proposal } = mem();
    let m = readApeDecisionMemory(out.workoutData);
    m = recordDecision(m, {
      id: 'd-decl',
      proposalId: proposal.id,
      phenomenonId: proposal.phenomenonId,
      basisSignature: proposal.basisSignature,
      action: APE_DECISION_ACTION.DECLINE,
      decidedAt: '2026-10-17T10:00:00.000Z',
      coverageAtDecision: { concordant: 2 },
      selectedTargets: []
    });
    expect(m.proposals[proposal.id].status).toBe('declined');
    expect(shouldSuppressProposal(m, { ...proposal, coverage: { concordant: 2 } }).suppress).toBe(true);
    expect(shouldSuppressProposal(m, { ...proposal, coverage: { concordant: 4 } }).suppress).toBe(false);
  });
  it('E06 — différer : statut deferred, aucune mutation programme', () => {
    const { out, proposal } = mem();
    const m = recordDecision(readApeDecisionMemory(out.workoutData), {
      id: 'd-def',
      proposalId: proposal.id,
      action: APE_DECISION_ACTION.DEFER,
      decidedAt: '2026-10-17T10:00:00.000Z',
      selectedTargets: []
    });
    expect(m.proposals[proposal.id].status).toBe('deferred');
    expect(Object.keys(m.operations)).toHaveLength(0);
  });
  it('E07 — verrou : exercice verrouillé → plus de proposition, verrou lisible', () => {
    const { out, proposal } = mem();
    const m = recordDecision(readApeDecisionMemory(out.workoutData), {
      id: 'd-lock',
      proposalId: proposal.id,
      action: APE_DECISION_ACTION.LOCK,
      decidedAt: '2026-10-17T10:00:00.000Z',
      selectedTargets: proposal.targets
    });
    expect(isOccurrenceLocked(m, proposal.targets[0])).toBe(true);
    const again = evaluateApeAfterConfirmedSave({
      workoutData: withApeDecisionMemory(logData(FIVE_BY_FIVE(MON_FRI)), { ...emptyApeDecisionMemory(), locks: m.locks }),
      program: program()
    });
    expect(again.proposals).toHaveLength(0);
    expect(again.skipped.some((s) => s.reason === APE_REASON.LOCKED)).toBe(true);
  });
});

describe('E08 essai ponctuel', () => {
  it('E08 — essai = override du jour, programme et durable non touchés', async () => {
    const store = makeStore(program());
    const apply = vi.fn(async () => {});
    const res = await commitApeAcceptedTrial({
      proposal: { id: 'tr', kind: APE_KIND.ANTICIPATIVE, proposeTrial: true, candidateSignature: sig(5, 5), targets: [{ ...T_LUN, exerciseOccurrenceId: '42' }] },
      workoutData: {},
      dateStr: '2026-12-14',
      applySeriesOverride: apply,
      persistWorkoutData: store.args.persistWorkoutData
    });
    expect(res.ok).toBe(true);
    expect(apply).toHaveBeenCalledWith('2026-12-14', 42, '5×5');
    expect(store.state.programWrites).toBe(0);
    const m = readApeDecisionMemory(store.state.workoutData);
    expect(Object.values(m.trials)[0].status).toBe('trial_accepted');
  });
  it('E08 — override en échec : pas de décision enregistrée', async () => {
    const persist = vi.fn();
    const res = await commitApeAcceptedTrial({
      proposal: { id: 'tr2', proposeTrial: true, candidateSignature: sig(5, 5), targets: [{ ...T_LUN, exerciseOccurrenceId: '42' }] },
      workoutData: {},
      dateStr: '2026-12-14',
      applySeriesOverride: async () => { throw new Error('boom'); },
      persistWorkoutData: persist
    });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('override_failed');
    expect(persist).not.toHaveBeenCalled();
  });
});

describe('E09–E13 destinations, variantes A/B, emprunt, multi-sélection', () => {
  const ab = () => ({
    id: 'pE',
    schedule: {
      lundi: {
        salleVariants: {
          semaineA: { exercises: [{ id: OCC, series: '4×5', notes: 'A' }] },
          semaineB: { exercises: [{ id: OCC, series: '4×5', notes: 'B' }] }
        },
        exercises: []
      },
      vendredi: { exercises: [{ id: OCC, series: '4×5' }] }
    }
  });
  const flows = [
    { id: 'E09', label: 'lundi seul', prog: program(), targets: [T_LUN], changed: ['lundi'], untouched: ['vendredi'] },
    {
      id: 'E10',
      label: 'multi-destinations formats distincts',
      prog: program(),
      patches: [
        { target: T_LUN, signature: sig(5, 5) },
        { target: T_VEN, signature: sig(4, 6), userChosen: true }
      ],
      expectSeries: { lundi: '5×5', vendredi: '4×6' }
    },
    {
      id: 'E11',
      label: 'variante A seule, B préservée',
      prog: ab(),
      targets: [{ programId: 'pE', slotId: 'slot:lundi|semaineA', exerciseOccurrenceId: OCC }],
      variantCheck: true
    }
  ];
  it.each(flows)('$id — $label', async (f) => {
    const store = makeStore(f.prog);
    const proposal = proposalFor(f.targets || f.patches.map((p) => p.target));
    const res = await commitApeAcceptedRevision({
      program: f.prog,
      proposal,
      workoutData: {},
      selectedTargets: f.targets || null,
      slotPatches: f.patches || null,
      ...store.args
    });
    expect(res.status).toBe('committed');
    const p = store.state.durable;
    if (f.expectSeries) {
      expect(p.schedule.lundi.exercises[0].series).toBe(f.expectSeries.lundi);
      expect(p.schedule.vendredi.exercises[0].series).toBe(f.expectSeries.vendredi);
    }
    if (f.untouched) expect(p.schedule.vendredi.exercises[0].series).toBe('4×5');
    if (f.variantCheck) {
      expect(p.schedule.lundi.salleVariants.semaineA.exercises[0].series).toBe('5×5');
      expect(p.schedule.lundi.salleVariants.semaineB.exercises[0].series).toBe('4×5');
      expect(p.schedule.vendredi.exercises[0].series).toBe('4×5');
    }
  });

  it('E12 — emprunt (override de jour) : provenance persistée requise ; non persistée ou combinée = pas de cible', () => {
    const entry = buildSessionProvenanceEntry({ dateStr: '2026-12-09', workoutDayOverride: 'lundi', calendarDayKey: 'mercredi' });
    const persisted = mergeSessionProvenance({}, '2026-12-09', entry);
    expect(resolveProvenanceForMutation(persisted, '2026-12-09').canTargetMutation).toBe(true);
    expect(resolveProvenanceForMutation({}, '2026-12-09', { fallbackCalendarDay: 'mercredi' }).canTargetMutation).toBe(false);
    const combo = mergeSessionProvenance({}, '2026-12-09', buildSessionProvenanceEntry({ dateStr: '2026-12-09', workoutDayOverride: ['lundi', 'vendredi'], calendarDayKey: 'mercredi' }));
    expect(resolveProvenanceForMutation(combo, '2026-12-09').ambiguous).toBe(true);
  });

  it.each([
    ['aucun', [], 'no_targets'],
    ['un seul', [T_VEN], null],
    ['les deux', [T_LUN, T_VEN], null]
  ])('E13 — multi-sélection (%s)', (_l, selected, reason) => {
    const prep = prepareApeProgramMutation({
      program: program(),
      proposal: { ...proposalFor([T_LUN, T_VEN]), targets: selected.length ? [T_LUN, T_VEN] : [] },
      selectedTargets: selected
    });
    if (reason) {
      expect(prep.ok).toBe(false);
      expect(prep.reason).toBe(reason);
    } else {
      expect(prep.ok).toBe(true);
      expect(prep.intent.changed).toHaveLength(selected.length);
      const lun = prep.intent.nextProgram.schedule.lundi.exercises[0].series;
      expect(lun).toBe(selected.length === 2 ? '5×5' : '4×5');
    }
  });
});

describe('E14 obsolescence', () => {
  it.each([
    ['superseded', { status: 'superseded' }, {}],
    ['declined', { status: 'declined' }, {}],
    ['empreinte programme changée', {}, { expectedStructureFingerprint: 'fp-old', currentStructureFingerprint: 'fp-new' }]
  ])('E14 — proposition obsolète : %s refusée sans écriture', async (_l, patch, fp) => {
    const store = makeStore(program());
    const res = await commitApeAcceptedRevision({
      program: program(),
      proposal: { ...proposalFor([T_LUN]), ...patch },
      workoutData: {},
      selectedTargets: [T_LUN],
      ...fp,
      ...store.args
    });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe(APE_REASON.STALE_REVISION);
    expect(store.state.programWrites).toBe(0);
  });
  it('E14 — invalidation par changement de structure', () => {
    let m = emptyApeDecisionMemory();
    m = upsertProposal(m, { ...proposalFor([T_LUN]), expectedStructureFingerprint: 'old' }).memory;
    const { memory, invalidated } = invalidateProposalsForProgramChange(m, { programId: 'pE', structureFingerprint: 'new' });
    expect(invalidated).toBe(1);
    expect(Object.values(memory.proposals)[0].status).toBe('superseded');
  });
});

describe('E15 concurrence / double-clic', () => {
  it('E15 — deux acceptations simultanées : une seule mutation durable utile, pas de double décision committed', async () => {
    const store = makeStore(program());
    const proposal = proposalFor([T_LUN]);
    const run = () =>
      commitApeAcceptedRevision({ program: program(), proposal, workoutData: store.state.workoutData, selectedTargets: [T_LUN], ...store.args });
    const [a, b] = await Promise.all([run(), run()]);
    // Garde moteur : un seul des deux clics aboutit, l'autre est refusé (opération en cours).
    const statuses = [a, b].map((r) => r.status === 'committed' ? 'committed' : r.reason).sort();
    expect(statuses).toEqual(['committed', 'operation_pending_or_uncertain']);
    expect(store.state.durable.schedule.lundi.exercises[0].series).toBe('5×5');
    expect(store.state.durable.schedule.vendredi.exercises[0].series).toBe('4×5');
    const m = readApeDecisionMemory(store.state.workoutData);
    expect(Object.values(m.operations)).toHaveLength(1);
    expect(Object.values(m.decisions)).toHaveLength(1);
  });
  it('E15 — rejeu séquentiel sur opération pending/uncertain refusé', async () => {
    const store = makeStore(program());
    const mem = registerPending();
    const res = await commitApeAcceptedRevision({
      program: program(), proposal: proposalFor([T_LUN]), workoutData: mem, selectedTargets: [T_LUN], ...store.args
    });
    expect(res.reason).toBe('operation_pending_or_uncertain');
    expect(store.state.programWrites).toBe(0);
  });
});

function registerPending(status = 'pending') {
  return withApeDecisionMemory({}, {
    ...emptyApeDecisionMemory(),
    operations: { 'op-1': { operationId: 'op-1', status, proposalId: 'prop-e' } }
  });
}

describe('E16 échecs de persistance réels', () => {
  const flows = [
    { label: 'écriture programme rejetée', opts: { failProgram: true }, status: 'failed', program: '4×5' },
    { label: 'écriture OK mais relecture durable stale (écriture locale non visible)', opts: { durableStale: true }, status: 'uncertain', program: '5×5' },
    { label: 'journal P3.4 KO malgré programme OK', opts: { journalOk: false }, status: 'uncertain', program: '5×5' }
  ];
  it.each(flows)('E16 — $label → $status, jamais de faux succès', async ({ opts, status, program: expected }) => {
    const store = makeStore(program(), opts);
    const res = await commitApeAcceptedRevision({
      program: program(), proposal: proposalFor([T_LUN]), workoutData: {}, selectedTargets: [T_LUN], ...store.args
    });
    expect(res.status).toBe(status);
    expect(res.showSuccess).toBe(false);
    const stored = opts.failProgram ? store.state.durable : store.state.program;
    expect(stored.schedule.lundi.exercises[0].series).toBe(expected);
    const op = Object.values(readApeDecisionMemory(store.state.workoutData).operations)[0];
    expect(op.status).toBe(status);
  });
  it('E16 — mémoire APE finale non persistable → incertain', async () => {
    const store = makeStore(program(), { failMemoryAfter: 1 });
    const res = await commitApeAcceptedRevision({
      program: program(), proposal: proposalFor([T_LUN]), workoutData: {}, selectedTargets: [T_LUN], ...store.args
    });
    expect(res.status).toBe('uncertain');
    expect(res.showSuccess).toBe(false);
    expect(res.reason).toBe(APE_REASON.PERSIST_UNCERTAIN);
  });
  it('E16 — échec de la mémoire « pending » initiale : aucune écriture programme', async () => {
    const store = makeStore(program(), { failMemoryAfter: 0 });
    const res = await commitApeAcceptedRevision({
      program: program(), proposal: proposalFor([T_LUN]), workoutData: {}, selectedTargets: [T_LUN], ...store.args
    });
    expect(res.reason).toBe('memory_pending_persist_failed');
    expect(store.state.programWrites).toBe(0);
  });
});

describe('E17 réconciliation', () => {
  it('E17 — incertain bloque le rejeu ; après réconciliation (committed enregistré) l’état est terminal', async () => {
    const store = makeStore(program(), { durableStale: true });
    const first = await commitApeAcceptedRevision({
      program: program(), proposal: proposalFor([T_LUN]), workoutData: {}, selectedTargets: [T_LUN], ...store.args
    });
    expect(first.status).toBe('uncertain');
    const blocked = await commitApeAcceptedRevision({
      program: program(), proposal: proposalFor([T_LUN]), workoutData: store.state.workoutData, selectedTargets: [T_LUN], ...store.args
    });
    expect(blocked.reason).toBe('operation_pending_or_uncertain');
    // Réconciliation : le durable relu correspond désormais → finalisation committed.
    const memory = readApeDecisionMemory(store.state.workoutData);
    const reconciled = finalizeApeMutationMemory(memory, first.intent, 'committed', { revisionId: 'rev-x' });
    expect(Object.values(reconciled.memory.operations)[0].status).toBe('committed');
    expect(Object.values(reconciled.memory.decisions).pop().persistStatus).toBe('committed');
  });
});

describe('E18 annulation (undo)', () => {
  it('E18 — retour à la prescription précédente via snapshot beforeProgram, autres slots intacts', async () => {
    const store = makeStore(program());
    const res = await commitApeAcceptedRevision({
      program: program(), proposal: proposalFor([T_LUN]), workoutData: {}, selectedTargets: [T_LUN], ...store.args
    });
    expect(store.state.durable.schedule.lundi.exercises[0].series).toBe('5×5');
    const undoProposal = { ...proposalFor([T_LUN], sig(4, 5), 'prop-undo') };
    const undo = await commitApeAcceptedRevision({
      program: store.state.durable, proposal: undoProposal, workoutData: store.state.workoutData, selectedTargets: [T_LUN], ...store.args
    });
    expect(undo.status).toBe('committed');
    expect(res.intent.beforeProgram.schedule.lundi.exercises[0].series).toBe('4×5');
    expect(seriesOnly(store.state.durable)).toEqual(seriesOnly(program()));
  });
});

describe('E19 import / export / restore', () => {
  it('E19 — mémoire APE survit à un aller-retour JSON (export → restore) et à un export diagnostic', async () => {
    const store = makeStore(program());
    await commitApeAcceptedRevision({
      program: program(), proposal: proposalFor([T_LUN]), workoutData: {}, selectedTargets: [T_LUN], ...store.args
    });
    const restored = JSON.parse(JSON.stringify(store.state.workoutData));
    expect(readApeDecisionMemory(restored)).toEqual(readApeDecisionMemory(store.state.workoutData));
    const diag = buildApeDiagnosticExport({ workoutData: restored, program: store.state.durable });
    expect(diag.memorySummary.decisions).toBe(1);
    expect(diag.mutationStates[0].status).toBe('committed');
  });
  it('E19 — ancien export sans clé APE : mémoire vide, pas de crash', () => {
    expect(readApeDecisionMemory({ checkedExercises: {} })).toEqual(emptyApeDecisionMemory());
    expect(() => buildApeDiagnosticExport({ workoutData: {}, program: null })).not.toThrow();
  });
});

describe('E20 projections futures et jours entamés', () => {
  it('E20 — séances futures / jour entamé non coché : jamais preuve ; effectiveFrom futur propagé', () => {
    const rows = [
      ...FIVE_BY_FIVE(['2026-10-05', '2026-10-09']),
      { date: '2026-12-21', sets: makeUniformSets(5, 5), checked: false }, // futur projeté
      { date: '2026-12-12', sets: makeUniformSets(5, 5), checked: false } // jour entamé, non validé
    ];
    const ev = collectEvidenceForOccurrence({ workoutData: logData(rows), exerciseOccurrenceId: OCC });
    expect(ev.map((r) => r.date)).toEqual(['2026-10-05', '2026-10-09']);
    const prep = prepareApeProgramMutation({
      program: program(), proposal: proposalFor([T_LUN]), selectedTargets: [T_LUN], effectiveFrom: '2026-12-21'
    });
    expect(prep.intent.effectiveFrom).toBe('2026-12-21');
  });
});

describe('E21 préservation des champs non ciblés', () => {
  it('E21 — seule `series` du slot ciblé change ; nom, notes, repos, autres slots identiques', () => {
    const before = program();
    const prep = prepareApeProgramMutation({ program: before, proposal: proposalFor([T_LUN]), selectedTargets: [T_LUN] });
    const next = prep.intent.nextProgram;
    const { meta: _m, ...lun } = next.schedule.lundi.exercises[0];
    expect(lun).toEqual({ ...before.schedule.lundi.exercises[0], series: '5×5' });
    expect(next.schedule.vendredi).toEqual(before.schedule.vendredi);
    expect(next.schedule.vendredi.exercises[0]).toBe(before.schedule.vendredi.exercises[0]);
    expect(before.schedule.lundi.exercises[0].series).toBe('4×5'); // entrée non mutée
  });
});

describe('E22–E28 comportement moteur sous contrainte (sélection de scénarios contractuels)', () => {
  const T = [{ programId: 'p', slotId: buildSlotId('lundi', 'main'), exerciseOccurrenceId: OCC }];
  const ev = (date, sets, reps, x = {}) => makeEvidence({ date, slotDay: 'lundi', sets: makeUniformSets(sets, reps), ...x });
  const base = [ev('2026-10-05', 5, 5), ev('2026-10-12', 5, 5), ev('2026-10-19', 5, 5)];
  const flows = [
    { id: 'E22', label: 'identité ambiguë exclue', rows: base.map((r) => ({ ...r, identityAmbiguous: true })), propose: false },
    { id: 'E23', label: 'plan historique non reconstructible exclu', rows: base.map((r) => ({ ...r, planUnproven: true })), propose: false },
    { id: 'E24', label: 'travail max / complément ne consolide pas', rows: base.map((r) => ({ ...r, workType: 'max' })), propose: false },
        { id: 'E25', label: 'une seule déviation → observation silencieuse', rows: [ev('2026-10-05', 5, 5)], propose: false },
    { id: 'E26', label: 'trois 5×5 concordants → proposition', rows: base, propose: true },
    { id: 'E27', label: 'retour explicite au plan suspend', rows: [...base, ev('2026-10-26', 4, 5, { relation: 'returns_to_plan' })], propose: false },
    { id: 'E28', label: 'charges ajoutées identiques restent comparables', rows: base.map((r) => ({ ...r, load: addedLoad(10) })), propose: true }
  ];
  it.each(flows)('$id — $label', ({ rows, propose }) => {
    const d = decideReactiveAdaptation({ prescriptionSeries: '4×5', targets: T, evidence: rows });
    expect(Boolean(d.proposeRevision)).toBe(propose);
  });
});





describe('Diagnostic V2 — échantillon d’export vérifiable (APE_WRITE_DIAG_SAMPLE=1 pour l’écrire)', () => {
  it('export V2 : valeurs comparées, charges, pseudonymes, fenêtre, exclusions, mutation, consommation Analyse', async () => {
    const W = makeUniformSets(5, 5);
    const rows = [
      ...['2026-10-05', '2026-10-09', '2026-10-12', '2026-10-16'].map((date) => ({
        date, sets: W, weights: Array(5).fill(10), weightMode: 'added'
      })),
      { date: '2026-10-19', sets: W, checked: false }, // autofill non coché
      { date: '2026-10-23', total: 25 }, // total seul
      { date: '2026-10-26', sets: W, inference: { method: 'autofill', confidence: 0.5 } }, // reconstruit
      { date: '2026-12-21', sets: W, checked: false } // futur projeté
    ];
    const prog = program();
    const evaluated = evaluateApeAfterConfirmedSave({ workoutData: logData(rows), program: prog, sessionDay: '2026-10-16' });
    expect(evaluated.skipped).toEqual([]);
    expect(evaluated.proposals.length).toBeGreaterThan(0);
    const proposal = evaluated.proposals[0];
    const store = makeStore(prog, { workoutData: evaluated.workoutData });
    const res = await commitApeAcceptedRevision({
      program: prog, proposal, workoutData: evaluated.workoutData, selectedTargets: [proposal.targets.find((t) => t.slotId === 'slot:lundi|main')],
      ...store.args
    });
    expect(res.status).toBe('committed');

    const exportV2 = buildApeDiagnosticExport({
      workoutData: store.state.workoutData,
      program: store.state.durable,
      sessionDay: '2026-10-16',
      lastEvaluateResult: evaluated
    });
    const text = JSON.stringify(exportV2);
    expect(text).not.toContain(OCC); // pseudonymisation
    expect(text).not.toContain('Tractions'); // aucun nom
    expect(exportV2.schema).toBe('momentum.apeDiagnostic.v2');
    expect(exportV2.mutationStates.map((m) => m.status)).toEqual(['committed']);
    expect(exportV2.proposals[0].compared.after.display).toBe('5×5');
    expect(exportV2.proposals[0].compared.before).toBeTruthy();
    const audit = exportV2.evidenceAudit[0];
    expect(audit.windowSize).toBe(4);
    const reasons = audit.rows.filter((r) => !r.included).map((r) => r.exclusionReason).sort();
    expect(reasons).toEqual(['total_without_sets', 'unconfirmed_source', 'unconfirmed_source', 'unconfirmed_structure']);
    expect(audit.rows.filter((r) => r.inWindow)).toHaveLength(4);
    const first = audit.rows.find((r) => r.date === '2026-10-05');
    expect(first.signature.sets).toBe(5);
    expect(first.signature.repsPerSet).toBe(5);
    expect(first.load).toMatchObject({ weight: 10 });
    expect(exportV2.analyse.candidateCount).toBeGreaterThan(0);

    // Contrat lecture seule Trinity/Analyse : le paquet est dérivé sans muter la mémoire.
    const frozen = JSON.stringify(store.state.workoutData);
    const packet = getAdaptationFacts(store.state.workoutData);
    const enrichment = buildApeAnalyseEnrichment(store.state.workoutData, { period: '30d', program: store.state.durable });
    expect(JSON.stringify(store.state.workoutData)).toBe(frozen);
    expect(packet.facts.every((f) => f.epistemic?.isRecommendation === false)).toBe(true);

    if (process.env.APE_WRITE_DIAG_SAMPLE === '1') {
      const out = resolve(process.cwd(), 'diagnostics/ape-baseline/recette/APE-DIAGNOSTIC-V2-SAMPLE.json');
      mkdirSync(dirname(out), { recursive: true });
      const sampleText = JSON.stringify(
          {
            note: 'Échantillon généré depuis des données synthétiques isolées (aucun profil réel). Pipeline réel : evaluate → commit (persistance simulée en mémoire) → export V2.',
            scenario: {
              seededRows: rows.map((r) => ({ date: r.date, sets: r.sets || null, total: r.total ?? null, checked: r.checked !== false, weight: r.weights?.[0] ?? null, inference: r.inference || null })),
              commit: { status: res.status, durableMatches: res.durableMatches, untouchedPreserved: res.untouchedPreserved },
              durableAfter: { lundi: store.state.durable.schedule.lundi.exercises[0].series, vendredi: store.state.durable.schedule.vendredi.exercises[0].series }
            },
            export: exportV2,
            trinityReadOnlyPacket: { schemaVersion: packet.schemaVersion, families: packet.families, factCount: packet.facts.length, facts: packet.facts },
            analyseConsumption: {
              candidates: enrichment.candidates.map((c) => ({ id: c.id, family: c.family, period: c.period, source: c.source, textLength: c.text.length })),
              publishedFamilies: enrichment.publishedFamilies
            }
          },
          null,
          2
        );
      const pseudo = exportV2.evidenceAudit[0].exerciseOccurrenceId;
      const safeText = sampleText.split(OCC).join(pseudo);
      expect(safeText).not.toContain(OCC);
      writeFileSync(out, safeText);
    }
  });
});
