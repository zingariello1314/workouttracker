/**
 * Sonde Chromium isolée (MUT-04 / MUT-07) — assertions métier explicites.
 *
 * Prérequis :
 * - scope `atm-iso-*` uniquement
 * - isolation vérifiée (stores listés) avant wipe
 * - wipe UNIQUEMENT si profil éphémère explicitement vérifié
 *   (`ephemeralProfileVerified` / `window.__ATM_EPHEMERAL_USER_DATA_DIR__`)
 *   — JAMAIS via query-string seule (`?atmosphereMutateIdb=1`)
 * - date locale déterministe (pas UTC midnight)
 *
 * Ce n’est PAS encore le parcours vertical Atmosphere→Sport UI.
 * Résultats : window.__ATM_MUTATION_PROBE__
 */

import { createIsolatedIdbSportMutationHarness } from './sportCanonicalMutations.js';

const DEFAULT_SCOPE = 'atm-iso-r020';

const REQUIRED_ISOLATION_MARKERS = [
  'WorkoutTrackerDB',
  'WorkoutTrackerContextDB',
  'QuietQuestDB'
];

function localYmd(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function listIdbNames() {
  if (typeof indexedDB?.databases !== 'function') return null;
  const dbs = await indexedDB.databases();
  return (dbs || []).map((d) => d.name).filter(Boolean);
}

/**
 * Signal Playwright-only : userDataDir temp lancé hors profil Chrome personnel.
 * Query-string `atmosphereMutateIdb` ne doit JAMAIS poser ce flag.
 */
export function markEphemeralUserDataDirVerified(verified = true) {
  if (typeof window === 'undefined') return false;
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = Boolean(verified);
  return window.__ATM_EPHEMERAL_USER_DATA_DIR__;
}

export function isEphemeralUserDataDirVerified(explicit) {
  if (explicit === true) return true;
  if (typeof window !== 'undefined' && window.__ATM_EPHEMERAL_USER_DATA_DIR__ === true) {
    return true;
  }
  return false;
}

/**
 * Vérifie qu’aucun store personnel non préfixé n’est la cible du wipe.
 *
 * Contraction R021 corrigée (R022) :
 * - `isolation.ok=false` + `wipeAllowed=true` est interdit.
 * - Wipe avec stores produit présents seulement si
 *   `ephemeralProfileVerified` (userDataDir éphémère) est vrai.
 * - `allowWipe` legacy est ignoré s’il n’est pas accompagné du flag éphémère
 *   (évite le bypass query-string / call-site naïf).
 */
export async function assertMutationIsolation({
  scopeKey,
  allowWipe = false,
  ephemeralProfileVerified = undefined
} = {}) {
  if (!String(scopeKey || '').startsWith('atm-iso-')) {
    return {
      ok: false,
      reason: 'scope-forbidden',
      scopeKey,
      wipeAllowed: false,
      ephemeralProfileVerified: false
    };
  }

  const ephemeralOk = isEphemeralUserDataDirVerified(ephemeralProfileVerified);
  // Legacy allowWipe seul : refusé. Doit être couplé au flag userDataDir éphémère.
  const wipeOverrideRequested = allowWipe === true;
  const wipeOverrideHonored = wipeOverrideRequested && ephemeralOk;

  const names = await listIdbNames();
  const report = {
    ok: true,
    scopeKey,
    indexedDbNames: names,
    requiredMarkers: REQUIRED_ISOLATION_MARKERS,
    productStoresPresent: null,
    wipeAllowed: false,
    ephemeralProfileVerified: ephemeralOk,
    allowWipeRequested: wipeOverrideRequested,
    allowWipeHonored: wipeOverrideHonored,
    note: null
  };

  if (names == null) {
    report.ok = false;
    report.wipeAllowed = false;
    report.reason = 'indexeddb-databases-api-unavailable';
    report.note =
      'Impossible de lister les bases — wipe refusé (MUT-07). Utiliser un profil Chromium éphémère.';
    return report;
  }

  const product = names.filter(
    (n) =>
      REQUIRED_ISOLATION_MARKERS.some((m) => n === m || n.startsWith(`${m}`)) &&
      !n.includes('atm-iso') &&
      !n.includes(scopeKey)
  );
  report.productStoresPresent = product;

  if (product.length === 0) {
    report.wipeAllowed = true;
    report.note = ephemeralOk
      ? 'Profil éphémère vérifié ; aucune DB produit listée.'
      : 'Aucune DB produit listée — wipe scope atm-iso-* autorisé.';
    return report;
  }

  // Stores produit présents (souvent shells vides créés au boot).
  if (ephemeralOk) {
    report.ok = true;
    report.wipeAllowed = true;
    report.reason = null;
    report.note =
      'Stores produit présents mais userDataDir éphémère explicitement vérifié — shells ≠ profil personnel ; wipe scope atm-iso-* autorisé.';
    return report;
  }

  if (wipeOverrideRequested && !ephemeralOk) {
    report.ok = false;
    report.wipeAllowed = false;
    report.reason = 'ephemeral-profile-unverified';
    report.note =
      'allowWipe ignoré : wipe refusé sans flag userDataDir éphémère (jamais query-string seule).';
    return report;
  }

  report.ok = false;
  report.wipeAllowed = false;
  report.reason = 'product-stores-present';
  report.note =
    'Stores Momentum personnels détectés dans ce profil. Wipe isolé refusé — lancer un Chromium éphémère et poser __ATM_EPHEMERAL_USER_DATA_DIR__.';
  return report;
}

function assertEq(actual, expected, label) {
  if (actual !== expected) {
    const err = new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    err.code = 'assertion';
    throw err;
  }
}

function assertDefined(value, label) {
  if (value === undefined) {
    const err = new Error(`${label}: undefined (relecture absente ≠ succès)`);
    err.code = 'assertion';
    throw err;
  }
}

export async function runChromiumIsolatedMutationProbe({
  scopeKey = DEFAULT_SCOPE,
  dateStr = null,
  exerciseId = 'ex-probe-1',
  expectReps = 8,
  expectWeight = 20,
  expectXp = 10,
  /** @deprecated use ephemeralProfileVerified — allowWipe seul ne suffit plus */
  allowWipeWhenProductStores = false,
  ephemeralProfileVerified = undefined
} = {}) {
  if (typeof window === 'undefined') {
    return { ok: false, reason: 'browser-only' };
  }
  if (!String(scopeKey).startsWith('atm-iso-')) {
    return { ok: false, reason: 'scope-forbidden', scopeKey };
  }

  const day = dateStr || localYmd();
  const ephemeralOk = isEphemeralUserDataDirVerified(ephemeralProfileVerified);
  const isolation = await assertMutationIsolation({
    scopeKey,
    // Ne transmet allowWipe que si le profil éphémère est déjà vérifié.
    allowWipe: allowWipeWhenProductStores === true && ephemeralOk,
    ephemeralProfileVerified: ephemeralOk
  });

  const steps = [];
  const push = (entry) => {
    steps.push({ ...entry, at: new Date().toISOString() });
  };

  const step = async (name, fn, assertFn) => {
    const started = Date.now();
    try {
      const result = await fn();
      if (typeof assertFn === 'function') {
        assertFn(result);
      }
      push({ name, ok: true, ms: Date.now() - started, result: summarize(result) });
      return result;
    } catch (e) {
      push({
        name,
        ok: false,
        ms: Date.now() - started,
        error: String(e?.message || e),
        code: e?.code || 'error'
      });
      throw e;
    }
  };

  const summarize = (v) => {
    if (v == null) return v;
    if (typeof v !== 'object') return v;
    try {
      return JSON.parse(JSON.stringify(v));
    } catch {
      return String(v);
    }
  };

  // Invariant R022 : jamais ok=false avec wipeAllowed=true
  if (isolation.ok === false && isolation.wipeAllowed === true) {
    isolation.wipeAllowed = false;
    isolation.contradictionFixed = true;
    isolation.note = `${isolation.note || ''} | contradiction ok=false/wipeAllowed=true forcée à wipeAllowed=false`;
  }

  push({ name: 'isolation', ok: isolation.ok, result: isolation });

  if (!isolation.ok || !isolation.wipeAllowed) {
    const report = {
      ok: false,
      reason: isolation.reason || 'isolation-failed',
      scopeKey,
      dateStr: day,
      isolation,
      steps,
      at: new Date().toISOString(),
      note: 'MUT-07/08 — pas de wipe ni mutations sans isolation éphémère démontrée (userDataDir flag)'
    };
    window.__ATM_MUTATION_PROBE__ = report;
    return report;
  }

  const harness = createIsolatedIdbSportMutationHarness({ scopeKey });

  try {
    await step('wipe', () => harness.wipeIsolatedScope());

    await step(
      'toggleCheck',
      () => harness.toggleCheck(day, exerciseId, true),
      (r) => {
        assertDefined(r, 'toggleCheck result');
      }
    );

    await step(
      'setReps',
      () => harness.setReps(day, exerciseId, expectReps),
      (r) => {
        assertDefined(r, 'setReps result');
        if (r?.reps != null) assertEq(String(r.reps), String(expectReps), 'reps persisted return');
      }
    );

    await step(
      'setWeight',
      () => harness.setWeight(day, exerciseId, expectWeight),
      (r) => {
        assertDefined(r, 'setWeight result');
        if (r?.weight != null) assertEq(Number(r.weight), expectWeight, 'weight persisted return');
      }
    );

    const xp = await step(
      'noteSessionXp',
      () =>
        harness.noteSessionXp(day, expectXp, {
          quietQuestUserId: `atm-iso-xp-${scopeKey}`
        }),
      (r) => {
        assertDefined(r, 'noteSessionXp result');
        if (r && typeof r === 'object' && 'xp' in r) {
          assertEq(Number(r.xp), expectXp, 'xp awarded');
        } else if (typeof r === 'number') {
          assertEq(r, expectXp, 'xp awarded');
        }
        // Si le pont ne renvoie que {ok:true} sans montant, ce n’est pas une preuve QQ
      }
    );

    // Idempotence : second toggleCheck true ne doit pas casser
    await step('toggleCheckIdempotent', () => harness.toggleCheck(day, exerciseId, true));

    // Relecture — undefined ≠ succès
    const readBack = await step(
      'readBack',
      async () => {
        if (typeof harness.readRaw === 'function') return harness.readRaw();
        if (typeof harness.load === 'function') return harness.load();
        return { missingReader: true };
      },
      (r) => {
        assertDefined(r, 'readBack');
        if (r?.missingReader) {
          const err = new Error('readBack: pas de méthode de relecture sur le harness');
          err.code = 'assertion';
          throw err;
        }
      }
    );

    if (readBack && typeof readBack === 'object' && !readBack.missingReader) {
      await step('assertPersistedCheck', async () => {
        const checked = readBack.checkedExercises || {};
        const key = `${day}_${exerciseId}`;
        assertEq(checked[key], true, 'checkedExercises');
        return { key, checked: true };
      });

      await step('assertPersistedReps', async () => {
        const reps = readBack.reps || {};
        const key = `${day}_${exerciseId}`;
        assertEq(String(reps[key]), String(expectReps), 'reps');
        return { key, reps: reps[key] };
      });

      await step('assertPersistedWeight', async () => {
        const weights = readBack.weights || readBack.exerciseWeights || {};
        const key = `${day}_${exerciseId}`;
        const w = weights[key];
        assertDefined(w, 'weight');
        assertEq(Number(w), expectWeight, 'weight');
        return { key, weight: w };
      });
    }

    const report = {
      ok: steps.every((s) => s.ok !== false),
      scopeKey,
      dateStr: day,
      isolation,
      steps,
      xp: summarize(xp),
      readBack: summarize(readBack),
      at: new Date().toISOString(),
      note:
        'Assertions locales IDB isolées — MUT-04 parcours Atmosphere→Sport UI Chromium reste ouvert si auth/isolation profil agent'
    };
    window.__ATM_MUTATION_PROBE__ = report;
    return report;
  } catch (e) {
    const report = {
      ok: false,
      scopeKey,
      dateStr: day,
      isolation,
      steps,
      error: String(e?.message || e),
      at: new Date().toISOString(),
      note: 'Échec conservé dans steps — absence d’exception ≠ succès'
    };
    window.__ATM_MUTATION_PROBE__ = report;
    return report;
  }
}

if (typeof window !== 'undefined') {
  window.__ATM_RUN_MUTATION_PROBE__ = runChromiumIsolatedMutationProbe;
  window.__ATM_ASSERT_MUTATION_ISOLATION__ = assertMutationIsolation;
  window.__ATM_MARK_EPHEMERAL_USER_DATA_DIR__ = markEphemeralUserDataDirVerified;
}
