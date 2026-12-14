/**
 * Lecture des données sportives canoniques (IndexedDB Momentum).
 * Pas de deuxième base — même gateway / repository que WorkoutContext.
 * Scope = identité Auth Momentum (pas le scope « le plus riche »).
 * Mutations live : gated par auth.canMutate / allowPersist.
 */

import { createWorkoutRepository } from '../../services/workout/createWorkoutRepository.js';
import { withEphemeralWorkoutDb, WORKOUT_STORE_NAME } from '../../services/workout/workoutDbGateway.js';
import { CALENDAR_PHYSICAL_ACTIVITY_COLOR } from '../../utils/calendarPhysicalActivityStripes.js';
import {
  describeAtmosphereOrigin,
  buildPreferredAtmosphereLabUrl,
  siblingLoopbackOrigin
} from './atmosphereOrigin.js';
import {
  SPORT_AVAILABILITY,
  describeIdentityMeta,
  resolveWorkoutScopeKey,
  userFacingSportMessage
} from './sportIdentity.js';
import {
  buildTodaySessionFromActiveProgram,
  loadSportProgramContext
} from './sportProgramResolve.js';
import { ymd } from './sport/sportCalendarBuild.js';
import { publishSportInvalidation } from '../../services/sport/sportInvalidationBus.js';
import {
  buildCanonicalTodaySession,
  buildCanonicalChallenges,
  buildCanonicalGtg
} from './sport/sportCanonicalViews.js';

export { CALENDAR_PHYSICAL_ACTIVITY_COLOR, SPORT_AVAILABILITY };
export {
  SPORT_INTENSITY_COLORS,
  ymd,
  buildSportCalendarMonths,
  sportCellStyle
} from './sport/sportCalendarBuild.js';
export {
  buildCanonicalTodaySession,
  buildCanonicalChallenges,
  buildCanonicalGtg
};

async function listWorkoutScopeKeys() {
  try {
    return await withEphemeralWorkoutDb(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction([WORKOUT_STORE_NAME], 'readonly');
          const req = tx.objectStore(WORKOUT_STORE_NAME).getAllKeys();
          req.onsuccess = () => resolve((req.result || []).map(String));
          req.onerror = () => reject(req.error);
        })
    );
  } catch {
    return [];
  }
}

function scoreAggregate(data) {
  if (!data || typeof data !== 'object') return -1;
  const checked = data.checkedExercises || {};
  let n = 0;
  for (const v of Object.values(checked)) {
    if (v === true) n += 1;
  }
  return n;
}

function summarizeHistoryCoverage(data) {
  const checked = data?.checkedExercises || {};
  const dates = [
    ...new Set(
      Object.keys(checked)
        .filter((k) => checked[k] === true)
        .map((k) => k.slice(0, 10))
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    )
  ].sort();
  return {
    checkedTrue: scoreAggregate(data),
    dayCount: dates.length,
    firstDay: dates[0] || null,
    lastDay: dates[dates.length - 1] || null
  };
}

function buildOriginDiag() {
  const origin = describeAtmosphereOrigin();
  return {
    ...origin,
    siblingOrigin: siblingLoopbackOrigin(),
    preferredLabUrl: buildPreferredAtmosphereLabUrl(),
    selectionStrategy: 'auth-identity-scope'
  };
}

/**
 * Charge l'agrégat workout canonique pour le scope d'identité Momentum.
 * @param {{ currentUser?: object|null, isAuthenticated?: boolean, authLoading?: boolean }} [identity]
 */
export async function loadCanonicalSportData(identity = {}) {
  const loadedAt = new Date().toISOString();
  const originDiag = buildOriginDiag();
  const keys = await listWorkoutScopeKeys();
  const scopeKey = resolveWorkoutScopeKey(identity);
  const identityMeta = describeIdentityMeta({ ...identity, scopeKey });

  if (identity.authLoading) {
    return {
      mode: 'loading',
      availability: SPORT_AVAILABILITY.LOADING,
      scopeKey: null,
      data: null,
      error: null,
      loadedAt,
      keysTried: keys,
      identity: identityMeta,
      origin: originDiag,
      userMessage: null
    };
  }

  if (!scopeKey) {
    const error = keys.length ? 'auth_identity_missing' : 'no_workout_row';
    const hint =
      !originDiag.matchesPreferred && originDiag.isLoopback ? 'origin_mismatch_hint' : error;
    return {
      mode: 'unavailable',
      availability: SPORT_AVAILABILITY.AUTH_MISSING,
      scopeKey: null,
      data: null,
      error: hint,
      technicalError: error,
      loadedAt,
      keysTried: keys,
      keyCount: keys.length,
      identity: identityMeta,
      origin: originDiag,
      userMessage: userFacingSportMessage(hint, originDiag)
    };
  }

  if (!keys.length) {
    const hint =
      !originDiag.matchesPreferred && originDiag.isLoopback
        ? 'origin_mismatch_hint'
        : 'no_workout_row';
    return {
      mode: 'unavailable',
      availability: SPORT_AVAILABILITY.SOURCE_UNAVAILABLE,
      scopeKey,
      data: null,
      error: hint,
      technicalError: 'no_workout_row',
      loadedAt,
      keysTried: [],
      keyCount: 0,
      identity: identityMeta,
      origin: originDiag,
      userMessage: userFacingSportMessage(hint, originDiag)
    };
  }

  if (!keys.includes(scopeKey)) {
    return {
      mode: 'unavailable',
      availability: SPORT_AVAILABILITY.SOURCE_UNAVAILABLE,
      scopeKey,
      data: null,
      error: 'no_workout_row',
      technicalError: 'no_workout_row',
      loadedAt,
      keysTried: keys,
      keyCount: keys.length,
      identity: identityMeta,
      origin: originDiag,
      userMessage: userFacingSportMessage('no_workout_row', originDiag)
    };
  }

  try {
    const repo = createWorkoutRepository('local');
    const data = await repo.loadAggregate(scopeKey);
    if (!data) {
      return {
        mode: 'empty',
        availability: SPORT_AVAILABILITY.EMPTY_HISTORY,
        scopeKey,
        data: null,
        error: 'empty_aggregate',
        technicalError: 'empty_aggregate',
        loadedAt,
        keysTried: keys,
        identity: identityMeta,
        origin: originDiag,
        userMessage: userFacingSportMessage('empty_aggregate', originDiag)
      };
    }
    const coverage = summarizeHistoryCoverage(data);
    return {
      mode: 'canonical-readonly',
      availability: SPORT_AVAILABILITY.AVAILABLE,
      scopeKey,
      data,
      error: null,
      loadedAt,
      keysTried: keys,
      checkedCount: coverage.checkedTrue,
      coverage,
      identity: identityMeta,
      origin: originDiag,
      userMessage: null
    };
  } catch (err) {
    return {
      mode: 'error',
      availability: SPORT_AVAILABILITY.ERROR,
      scopeKey,
      data: null,
      error: err?.message || 'load_failed',
      technicalError: err?.message || 'load_failed',
      loadedAt,
      keysTried: keys,
      identity: identityMeta,
      origin: originDiag,
      userMessage: userFacingSportMessage('load_failed', originDiag)
    };
  }
}

/**
 * Export diagnostic lecture seule (comparaison Sport / Atmosphere).
 * N'inclut pas de contenu personnel ni de dump IDB.
 */
export async function buildAtmosphereSportDiagnosticExport(identity = {}, surface = 'atmosphere') {
  const loaded = await loadCanonicalSportData(identity);
  return {
    revision: 'a3.3-context-align',
    surface,
    capturedAt: new Date().toISOString(),
    origin: loaded.origin || buildOriginDiag(),
    availability: loaded.availability,
    mode: loaded.mode,
    authorization: {
      isAuthenticated: Boolean(identity.isAuthenticated),
      authLoading: Boolean(identity.authLoading),
      canMutate: false,
      allowPersist: false
    },
    repository: 'LocalWorkoutRepository',
    schema: {
      database: 'WorkoutTrackerDB',
      objectStore: WORKOUT_STORE_NAME
    },
    scope: {
      selected: loaded.scopeKey,
      keysPresentCount: Array.isArray(loaded.keysTried) ? loaded.keysTried.length : 0,
      selectedPresent: Boolean(loaded.scopeKey && loaded.keysTried?.includes(loaded.scopeKey)),
      strategy: 'auth-identity-scope'
    },
    identity: loaded.identity || describeIdentityMeta(identity),
    result: {
      error: loaded.error || null,
      technicalError: loaded.technicalError || null,
      checkedCount: loaded.checkedCount ?? null,
      coverage: loaded.coverage || null
    },
    userMessage: loaded.userMessage || null
  };
}

/**
 * Bundle sport Atmosphere : canonique si IDB + identité dispo.
 * Indisponibilité ≠ absence de séance (DATA-06).
 */
export async function loadAtmosphereSportBundle(dateStr = ymd(new Date()), identity = {}) {
  const loaded = await loadCanonicalSportData(identity);
  if (loaded.mode === 'loading') {
    return {
      ...loaded,
      session: null,
      challenges: null,
      gtg: null,
      programContext: null,
      auth: { canMutate: false, allowPersist: false, reason: 'auth_loading' }
    };
  }
  if (loaded.mode !== 'canonical-readonly' || !loaded.data) {
    return {
      ...loaded,
      session: null,
      challenges: null,
      gtg: null,
      programContext: null,
      auth: { canMutate: false, allowPersist: false, reason: loaded.mode }
    };
  }
  const programContext = await loadSportProgramContext(loaded.scopeKey);
  const session = buildTodaySessionFromActiveProgram(loaded.data, dateStr, {
    ...programContext,
    isGymMode: programContext.isGymMode,
    weekVariant: programContext.weekVariant
  });

  let garminData = null;
  let garminStatus = 'absent';
  try {
    const { peekGarminAllDataCache, loadAllData } = await import('../../hooks/garminDataLoad.js');
    garminData = peekGarminAllDataCache();
    if (garminData) {
      const n = garminData?.dailyMetrics ? Object.keys(garminData.dailyMetrics).length : 0;
      garminStatus = n > 0 ? 'ready' : 'empty';
    } else {
      garminStatus = 'loading';
      // Une seule invalidation si le cache se remplit réellement — pas de boucle à vide.
      void loadAllData(true)
        .then((loadedGarmin) => {
          const n = loadedGarmin?.dailyMetrics ? Object.keys(loadedGarmin.dailyMetrics).length : 0;
          if (n > 0) publishSportInvalidation({ reason: 'garmin-cache-ready' });
        })
        .catch(() => {});
    }
  } catch {
    garminStatus = 'error';
    garminData = null;
  }

  return {
    ...loaded,
    programContext: {
      source: programContext.source,
      programId: programContext.activeProgram?.id || null,
      programName: programContext.activeProgram?.name || null,
      lastSaved: programContext.lastSaved || null,
      programCount: programContext.programs?.length || 0
    },
    garminData,
    garminStatus,
    session,
    challenges: buildCanonicalChallenges(loaded.data, dateStr),
    gtg: buildCanonicalGtg(loaded.data, dateStr),
    auth: {
      canMutate: false,
      allowPersist: false,
      reason: 'canonical-readonly-until-mutation-gate'
    }
  };
}
