/**
 * Frontière d’accès aux opérations sportives canoniques (MUT-01).
 * Ne réimplémente pas la logique TodayTab — patch d’agrégat via WorkoutRepository.
 *
 * Scope isolé obligatoire : préfixe `atm-iso-` uniquement.
 * Jamais `main` / admin / id utilisateur personnel.
 */

import { createWorkoutRepository } from '../../services/workout/createWorkoutRepository.js';
import { publishSportInvalidation } from '../../services/sport/sportInvalidationBus.js';
import { assertMutationAllowed } from './sportMutationGateway.js';

export const ISOLATED_IDB_SCOPE_PREFIX = 'atm-iso-';
export const DEFAULT_ISOLATED_IDB_SCOPE = 'atm-iso-r017';

const FORBIDDEN_SCOPES = new Set(['main', 'admin', 'default', '']);

export function assertIsolatedScope(scopeKey) {
  const s = String(scopeKey || '');
  if (!s.startsWith(ISOLATED_IDB_SCOPE_PREFIX) || FORBIDDEN_SCOPES.has(s)) {
    return {
      ok: false,
      code: 'scope_forbidden',
      reason: `scope must start with ${ISOLATED_IDB_SCOPE_PREFIX}`
    };
  }
  return { ok: true };
}

/**
 * Harness IndexedDB réel (LocalWorkoutRepository) — profil de test isolé.
 * @param {{ scopeKey?: string, seed?: object }} opts
 */
export function createIsolatedIdbSportMutationHarness(opts = {}) {
  const scopeKey = opts.scopeKey || DEFAULT_ISOLATED_IDB_SCOPE;
  const scopeGate = assertIsolatedScope(scopeKey);
  if (!scopeGate.ok) throw new Error(scopeGate.reason);

  const repo = createWorkoutRepository('local');
  let auth = {
    canMutate: true,
    allowPersist: true,
    reason: 'isolated-idb-harness',
    scopeKey,
    repository: 'LocalWorkoutRepository'
  };
  let xpLog = [];
  let ready = Promise.resolve();

  if (opts.seed && typeof opts.seed === 'object') {
    ready = repo.saveAggregate(scopeKey, {
      checkedExercises: {},
      reps: {},
      exerciseWeights: {},
      dailyVariations: {},
      ...opts.seed
    });
  }

  async function load() {
    await ready;
    return (await repo.loadAggregate(scopeKey)) || {};
  }

  async function persist(next, invalidateKinds = ['session']) {
    await ready;
    if (!auth.allowPersist) {
      return { ok: true, persisted: false, draft: next, reason: 'allowPersist=false' };
    }
    await repo.saveAggregate(scopeKey, next);
    try {
      publishSportInvalidation({
        kind: invalidateKinds[0] || 'session',
        scopeKey,
        source: 'atmosphere-isolated-idb'
      });
    } catch {
      /* bus optional in unit env */
    }
    return { ok: true, persisted: true, repository: 'LocalWorkoutRepository', scopeKey };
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
      const checkedExercises = { ...(data.checkedExercises || {}) };
      const reps = { ...(data.reps || {}) };
      if (checked) {
        checkedExercises[key] = true;
        // Autofill canonique à la coche : si pas de reps, proposer prescription stockée
        if (!reps[key] && opts.seed?.prescriptions?.[key]) {
          reps[key] = String(opts.seed.prescriptions[key]);
        }
      } else {
        delete checkedExercises[key];
      }
      const res = await persist({ ...data, checkedExercises, reps });
      return { ...res, key, checked: Boolean(checked) };
    },

    async setReps(dateStr, exerciseId, repsValue) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const key = `${dateStr}_${exerciseId}`;
      const reps = { ...(data.reps || {}), [key]: String(repsValue) };
      const res = await persist({ ...data, reps });
      return { ...res, key, reps: String(repsValue) };
    },

    async setWeight(dateStr, exerciseId, weight) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const key = `${dateStr}_${exerciseId}`;
      const exerciseWeights = { ...(data.exerciseWeights || {}), [key]: String(weight) };
      const res = await persist({ ...data, exerciseWeights });
      return { ...res, key, weight };
    },

    async addExceptional(dateStr, exercise) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const dailyVariations = { ...(data.dailyVariations || {}) };
      const day = {
        ...(dailyVariations[dateStr] || {}),
        additionalExercises: [...(dailyVariations[dateStr]?.additionalExercises || [])]
      };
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
      dailyVariations[dateStr] = day;
      const res = await persist({ ...data, dailyVariations });
      return { ...res, exercise: row };
    },

    async gtgAddPass(dateStr, exerciseId, reps = 1) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      const data = await load();
      const enduranceData = {
        ...(data.enduranceData || {}),
        sessions: { ...(data.enduranceData?.sessions || {}) }
      };
      const gtgKey = `${dateStr}_gtg`;
      const prev = enduranceData.sessions[gtgKey] || { passes: [] };
      const passes = [...(prev.passes || []), { exerciseId, reps, at: new Date().toISOString() }];
      enduranceData.sessions[gtgKey] = { ...prev, passes };
      const res = await persist({ ...data, enduranceData }, ['gtg']);
      return { ...res, passes: passes.length };
    },

    /**
     * XP — journal local + QuietQuest isolé si quietQuestUserId fourni (MUT-05).
     * Jamais sur le compte personnel.
     */
    async noteSessionXp(dateStr, amount = 10, { quietQuestUserId = null } = {}) {
      const gate = assertMutationAllowed(auth);
      if (!gate.ok) return gate;
      if (!xpLog.some((e) => e.dateStr === dateStr && e.kind === 'session')) {
        xpLog.push({ dateStr, kind: 'session', amount, at: Date.now(), quietQuest: Boolean(quietQuestUserId) });
      }
      let qq = null;
      if (quietQuestUserId) {
        try {
          const { awardIsolatedSessionXp } = await import('./quietQuestXpBridge.js');
          qq = await awardIsolatedSessionXp({
            userId: quietQuestUserId,
            dateStr,
            amount,
            sourceKey: 'session',
            origin: 'atmosphere-isolated'
          });
        } catch (e) {
          qq = { ok: false, reason: String(e?.message || e) };
        }
      }
      return {
        ok: true,
        xpEntries: xpLog.filter((e) => e.dateStr === dateStr),
        quietQuest: qq
      };
    },

    async readRaw() {
      return load();
    },

    async wipeIsolatedScope() {
      await repo.saveAggregate(scopeKey, {
        checkedExercises: {},
        reps: {},
        exerciseWeights: {},
        dailyVariations: {},
        enduranceData: { sessions: {}, challenges: [] }
      });
      return { ok: true, wiped: scopeKey };
    }
  };
}

/**
 * Auth pour host IDB isolé — ne force jamais canMutate sur le bundle live utilisateur.
 */
export function isolatedIdbMutationAuth(scopeKey = DEFAULT_ISOLATED_IDB_SCOPE) {
  const gate = assertIsolatedScope(scopeKey);
  return {
    canMutate: gate.ok,
    allowPersist: gate.ok,
    reason: gate.ok ? 'isolated-idb' : gate.reason,
    scopeKey,
    repository: 'LocalWorkoutRepository',
    isolated: true
  };
}
