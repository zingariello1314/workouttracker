/**
 * Mutations Atmosphere — portes d'autorisation explicites.
 * Ne force jamais canMutate/allowPersist à true.
 * Environnement isolé : MemoryWorkoutRepository (aucun écriture profil personnel).
 */

import { MemoryWorkoutRepository } from '../../services/workout/MemoryWorkoutRepository.js';

/**
 * @param {{ allowPersist?: boolean, canMutate?: boolean, reason?: string }} auth
 */
export function assertMutationAllowed(auth = {}) {
  if (!auth.canMutate) {
    return { ok: false, code: 'mutate_denied', reason: auth.reason || 'canMutate=false' };
  }
  return { ok: true };
}

const ISOLATED_SCOPE = 'test-isolated';

/**
 * Host expérimental sous providers Memory — scope jamais égal au profil utilisateur.
 * Flag UI : atmosphereMutateIsolated=1 (ne bascule pas canMutate sur le bundle live).
 */
export function isIsolatedMutationHostEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get('atmosphereMutateIsolated') === '1') return true;
    return localStorage.getItem('momentum.atmosphere.mutateIsolated') === '1';
  } catch {
    return false;
  }
}

/**
 * Harness isolé pour preuves d'équivalence (pas le profil utilisateur).
 * MemoryWorkoutRepository uniquement — zéro IndexedDB.
 */
export function createIsolatedSportMutationHarness(seedAggregate = {}) {
  const repo = new MemoryWorkoutRepository();
  const scopeKey = ISOLATED_SCOPE;
  let auth = {
    canMutate: true,
    allowPersist: true,
    reason: 'isolated-memory-harness'
  };
  let draftSnapshot = null;
  let xpLog = [];

  const ready = repo.saveAggregate(scopeKey, {
    ...seedAggregate,
    checkedExercises: { ...(seedAggregate.checkedExercises || {}) },
    reps: { ...(seedAggregate.reps || {}) },
    weights: { ...(seedAggregate.weights || {}) },
    dailyVariations: { ...(seedAggregate.dailyVariations || {}) },
    gtgData: { ...(seedAggregate.gtgData || {}) },
    challenges: { ...(seedAggregate.challenges || {}) }
  });

  async function load() {
    await ready;
    return (await repo.loadAggregate(scopeKey)) || {};
  }

  async function save(next) {
    await ready;
    if (!auth.allowPersist) {
      return { ok: true, persisted: false, draft: next, reason: 'allowPersist=false' };
    }
    await repo.saveAggregate(scopeKey, next);
    return { ok: true, persisted: true };
  }

  return {
    scopeKey,
    repo,
    getAuth: () => ({ ...auth }),
    setAuth(next) {
      auth = { ...auth, ...next };
    },
    getXpLog: () => [...xpLog],

    async toggleCheck(dateStr, exerciseId, checked) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const key = `${dateStr}_${exerciseId}`;
      const checkedExercises = { ...(data.checkedExercises || {}), [key]: Boolean(checked) };
      const res = await save({ ...data, checkedExercises });
      if (!res.persisted) return { ...res, key, checked: Boolean(checked) };
      return { ok: true, persisted: true, key, checked: Boolean(checked) };
    },

    async setReps(dateStr, exerciseId, repsValue) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const key = `${dateStr}_${exerciseId}`;
      const reps = { ...(data.reps || {}), [key]: String(repsValue) };
      const res = await save({ ...data, reps });
      return { ...res, key, reps: String(repsValue) };
    },

    async setWeight(dateStr, exerciseId, weight) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const key = `${dateStr}_${exerciseId}`;
      const weights = { ...(data.weights || {}), [key]: weight };
      const res = await save({ ...data, weights });
      return { ...res, key, weight };
    },

    async setDuration(dateStr, exerciseId, seconds) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const key = `${dateStr}_${exerciseId}`;
      const reps = { ...(data.reps || {}), [key]: String(seconds) };
      const meta = { ...(data.exerciseMeta || {}), [key]: { ...(data.exerciseMeta?.[key] || {}), unit: 'sec' } };
      const res = await save({ ...data, reps, exerciseMeta: meta });
      return { ...res, key, seconds };
    },

    async addExceptional(dateStr, exercise) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const dv = { ...(data.dailyVariations || {}) };
      const day = { ...(dv[dateStr] || {}), additionalExercises: [...(dv[dateStr]?.additionalExercises || [])] };
      const row = {
        id: exercise?.id || `ex-${Date.now()}`,
        name: exercise?.name || 'Exceptionnel',
        type: exercise?.type || 'reps',
        series: exercise?.series || 1,
        repsPerSeries: exercise?.repsPerSeries || [0],
        duration: exercise?.duration || 0,
        completed: false
      };
      day.additionalExercises.push(row);
      dv[dateStr] = day;
      const res = await save({ ...data, dailyVariations: dv });
      return { ...res, exercise: row };
    },

    async saveDraftSnapshot() {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      draftSnapshot = await load();
      return { ok: true, draftSaved: true };
    },

    async restoreDraft() {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      if (!draftSnapshot) return { ok: false, code: 'no_draft' };
      const res = await save(draftSnapshot);
      return { ...res, restored: true };
    },

    async completeSession(dateStr, { awardXp = true } = {}) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      // Un seul award XP par date dans ce harness
      if (awardXp && !xpLog.some((e) => e.dateStr === dateStr && e.kind === 'session')) {
        xpLog.push({ dateStr, kind: 'session', at: Date.now(), amount: 10 });
      }
      const completions = { ...(data.sessionCompletions || {}), [dateStr]: true };
      const res = await save({ ...data, sessionCompletions: completions });
      return { ...res, xpEntries: xpLog.filter((e) => e.dateStr === dateStr) };
    },

    async gtgAddPass(dateStr, exerciseId, reps = 1) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const gtgData = { ...(data.gtgData || {}) };
      const day = { ...(gtgData[dateStr] || {}) };
      const list = [...(day.passes || [])];
      list.push({ exerciseId, reps, at: new Date().toISOString() });
      day.passes = list;
      gtgData[dateStr] = day;
      const res = await save({ ...data, gtgData });
      return { ...res, passes: list.length };
    },

    async challengeTick(challengeId, delta = 1) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const challenges = { ...(data.challenges || {}) };
      const row = { ...(challenges[challengeId] || { id: challengeId, progress: 0, auto: false }) };
      if (row.auto) {
        return { ok: false, code: 'auto_challenge', reason: 'challenge automatique non mutable manuellement' };
      }
      row.progress = Math.max(0, (Number(row.progress) || 0) + delta);
      challenges[challengeId] = row;
      const res = await save({ ...data, challenges });
      return { ...res, challenge: row };
    },

    async readRaw() {
      return load();
    }
  };
}

/**
 * Auth bundle pour host isolé Memory — n’affecte jamais le profil live.
 * Pour IndexedDB réel isolé : voir sportCanonicalMutations.js (MUT-01).
 */
export function isolatedMutationAuth() {
  return {
    canMutate: true,
    allowPersist: true,
    reason: 'isolated-memory-host',
    scopeKey: ISOLATED_SCOPE,
    repository: 'MemoryWorkoutRepository',
    isolated: true
  };
}

export { createIsolatedIdbSportMutationHarness, isolatedIdbMutationAuth } from './sportCanonicalMutations.js';
