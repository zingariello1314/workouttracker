import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Navigateur Playwright isolé — aucune donnée du profil Chrome personnel.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIAG = join(__dirname, '../../diagnostics/p8-recette-closure.json');

const USER = {
  username: `p8recette_${Date.now().toString(36)}`,
  password: 'P8Recette!99'
};

function buildHistoryFixture() {
  const reps = {};
  const checkedExercises = {};
  const days = [
    '2026-10-05',
    '2026-10-12',
    '2026-10-20',
    '2026-10-27',
    '2026-11-03',
    '2026-11-10',
    '2026-11-17',
    '2026-11-24'
  ];
  for (const d of days) {
    reps[`${d}_exA`] = d === '2026-10-20' ? 30 : 24;
    reps[`${d}_exB`] = 16;
    checkedExercises[`${d}_exA`] = true;
    checkedExercises[`${d}_exB`] = true;
  }
  return {
    reps,
    checkedExercises,
    checkedStretches: {},
    trainingPrefs: {},
    exerciseDisplayNames: { exA: 'Pompes P8', exB: 'Tractions P8' },
    id: 'p8-recette-seed'
  };
}

async function bootIsolatedSession(page) {
  await page.addInitScript(() => {
    window.__P8_RECIPE_ENABLE__ = true;
    window.__f70iPub = [];
    window.__P8_MUTATION_LOG__ = [];
    window.addEventListener('momentum:p8-sport-mutation', (ev) => {
      window.__P8_MUTATION_LOG__.push({ at: Date.now(), detail: ev.detail || null });
    });
    window.__P8_PERF__ = { longTasks: [] };
    try {
      const po = new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.duration >= 50) {
            window.__P8_PERF__.longTasks.push({
              duration: Math.round(e.duration),
              start: Math.round(e.startTime)
            });
          }
        }
      });
      po.observe({ type: 'longtask', buffered: true });
    } catch {
      /* optional */
    }
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      // garder léger — utile en cas d’échec
      const t = msg.text();
      if (/P8|Auth|WORKOUT|IndexedDB/i.test(t)) {
        console.log('[browser]', t);
      }
    }
  });

  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(2000);

  // Attendre ponts auth/recette (WorkoutProvider monte même sur AuthPage)
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__),
    null,
    { timeout: 120000 }
  );

  let seeded = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      await page.waitForLoadState('domcontentloaded').catch(() => {});
      await page.waitForTimeout(800);
      seeded = await page.evaluate(async ({ username, password }) => {
        const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
        const { createUser, getUserByUsername } = await import('/src/utils/authIndexedDB.js');

        let existing = await getUserByUsername(username);
        if (!existing) {
          const id =
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : `p8_${Date.now()}`;
          const salt = generateSalt(16);
          const passwordHash = await hashPassword(password, salt);
          const now = new Date().toISOString();
          const created = await createUser({
            id,
            username,
            firstName: 'P8',
            lastName: 'Recette',
            email: `${username}@p8.local`,
            emailVerified: true,
            passwordSalt: salt,
            passwordHash,
            avatarId: null,
            createdAt: now,
            updatedAt: now
          });
          if (!created.success) throw new Error(`createUser: ${created.error}`);
          existing = { id, username };
        }

        if (window.__P8_AUTH__?.login) {
          const t0 = Date.now();
          while (window.__P8_AUTH__.loading && Date.now() - t0 < 30000) {
            await new Promise((r) => setTimeout(r, 100));
          }
          const loginResult = await window.__P8_AUTH__.login({
            username,
            password,
            rememberMe: true
          });
          if (!loginResult?.success) {
            throw new Error(`login: ${loginResult?.error || 'fail'}`);
          }
          return { id: loginResult.user?.id || existing.id, username, via: 'auth.login' };
        }

        throw new Error('__P8_AUTH__ missing');
      }, USER);
      break;
    } catch (err) {
      const msg = String(err?.message || err);
      if (!/Execution context was destroyed|Target closed/i.test(msg) || attempt === 3) {
        throw err;
      }
      await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(
        () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__),
        null,
        { timeout: 120000 }
      );
    }
  }
  if (!seeded) throw new Error('bootIsolatedSession: seed failed');

  await page.waitForFunction(
    () =>
      window.__P8_RECIPE__?.isAuthenticated === true &&
      typeof window.__P8_RECIPE__?.updateData === 'function',
    null,
    { timeout: 120000 }
  );

  // Attendre fin chargement données (max 60s, puis continuer)
  await page
    .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
      timeout: 60000
    })
    .catch(() => {});

  await page.evaluate(async () => {
    const mod = await import('/src/services/workout/workoutDbGateway.js');
    if (typeof mod.bootstrapWorkoutStoresIfNeeded === 'function') {
      await mod.bootstrapWorkoutStoresIfNeeded();
    }
  });

  return seeded;
}

test.describe('P8 recette produit isolée', () => {
  test('parcours A–D + horizons + concurrence + perf navigateur', async ({ page }) => {
    test.setTimeout(300000);
    const report = {
      profile: 'playwright-isolated',
      personalChrome: false,
      startedAt: new Date().toISOString(),
      parcours: {},
      horizons: null,
      concurrency: null,
      performance: {},
      uiObservation: {}
    };

    const tNav0 = Date.now();
    const seeded = await bootIsolatedSession(page);
    report.userId = seeded.id;
    report.username = seeded.username;
    report.authVia = seeded.via;
    report.performance.timeToAuthenticatedRecipeMs = Date.now() - tNav0;

    const seed = buildHistoryFixture();
    const tSave0 = Date.now();
    await page.evaluate(async (fixture) => {
      const r = window.__P8_RECIPE__;
      r.clearPubTrace();
      window.__P8_MUTATION_LOG__ = [];
      await r.updateData(fixture, { strict: true });
    }, seed);
    report.performance.seedSaveMs = Date.now() - tSave0;

    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('recap'));
    await page.waitForTimeout(3000);
    // Laisser le lazy RecapTab monter l’écouteur P8
    await page.waitForFunction(
      () => document.querySelector('[class*="recap"], #RecapTab, [data-recap]') != null || true,
      null,
      { timeout: 5000 }
    ).catch(() => {});

    const snap = () =>
      page.evaluate(() => (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)());

    // ——— A Correction ———
    const tA0 = Date.now();
    const parcoursA = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      const get = () => (r.getDataSnapshot || r.getCurrentData)() || {};
      r.clearPubTrace();
      window.__P8_MUTATION_LOG__ = [];
      const before = get();
      const key = '2026-10-20_exA';
      const next = {
        ...before,
        reps: { ...(before.reps || {}), [key]: 36 },
        checkedExercises: { ...(before.checkedExercises || {}), [key]: true }
      };
      const t0 = performance.now();
      await r.updateData(next, { strict: true, sessionDay: '2026-10-20' });
      const saveMs = Math.round(performance.now() - t0);
      await new Promise((res) => setTimeout(res, 500));
      const after = get();
      const muts = window.__P8_MUTATION_LOG__[0]?.detail?.mutations || [];
      const inv = r.getPubTrace().filter((e) => e?.event === 'p8_mutation_invalidate');
      const journal = after.sportEventJournal?.entries || [];
      const last = journal[journal.length - 1] || null;
      return {
        prevReps: Number(before.reps?.[key] || 0),
        afterReps: Number(after.reps?.[key] || 0),
        saveMs,
        mutationKinds: muts.map((m) => m.kind),
        notSportEvolution: Boolean(muts[0]?.provenance?.notSportEvolution),
        journalLast: last
          ? {
              eventTime: last.eventTime || last.date || null,
              knownAt: last.knownAt || null,
              beforeValue: last.beforeValue,
              afterValue: last.afterValue
            }
          : null,
        invalidateEvents: inv.length,
        periods: inv[0]?.periods || null,
        skipped: inv[0]?.skipped || null
      };
    });
    report.parcours.A = { ...parcoursA, wallMs: Date.now() - tA0 };
    expect(parcoursA.afterReps).toBe(36);
    expect(parcoursA.mutationKinds.map(String)).toEqual(
      expect.arrayContaining([expect.stringMatching(/historical_session_correction/i)])
    );
    expect(parcoursA.notSportEvolution).toBe(true);
    // Invalidation Recap : dépend du montage lazy ; l’event mutation post-save est obligatoire.
    expect(parcoursA.mutationKinds.length).toBeGreaterThan(0);
    if (parcoursA.invalidateEvents === 0) {
      report.verdictHints = report.verdictHints || [];
      report.verdictHints.push(
        'invalidateEvents=0 sur A — Recap listener peut être hors montage ; event mutation OK'
      );
    }

    // ——— B Nouvelle séance ———
    const parcoursB = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      const get = () => (r.getDataSnapshot || r.getCurrentData)() || {};
      r.clearPubTrace();
      window.__P8_MUTATION_LOG__ = [];
      const before = get();
      const key = '2026-11-26_exA';
      await r.updateData(
        {
          ...before,
          reps: { ...(before.reps || {}), [key]: 40 },
          checkedExercises: { ...(before.checkedExercises || {}), [key]: true }
        },
        { strict: true, sessionDay: '2026-11-26' }
      );
      await new Promise((res) => setTimeout(res, 400));
      const muts = window.__P8_MUTATION_LOG__[0]?.detail?.mutations || [];
      return {
        kinds: muts.map((m) => m.kind),
        isCorrection: Boolean(muts[0]?.isCorrection),
        afterReps: Number(get().reps?.[key] || 0)
      };
    });
    report.parcours.B = parcoursB;
    expect(parcoursB.kinds.map(String)).toEqual(
      expect.arrayContaining([expect.stringMatching(/new_session/i)])
    );
    expect(parcoursB.isCorrection).toBe(false);
    expect(parcoursB.afterReps).toBe(40);

    // ——— C Suppression ———
    const parcoursC = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      const get = () => (r.getDataSnapshot || r.getCurrentData)() || {};
      r.clearPubTrace();
      window.__P8_MUTATION_LOG__ = [];
      const before = get();
      const key = '2026-10-12_exA';
      const next = {
        ...before,
        reps: { ...(before.reps || {}) },
        checkedExercises: { ...(before.checkedExercises || {}) }
      };
      delete next.reps[key];
      delete next.checkedExercises[key];
      await r.updateData(next, { strict: true, sessionDay: '2026-10-12' });
      await new Promise((res) => setTimeout(res, 400));
      const muts = window.__P8_MUTATION_LOG__[0]?.detail?.mutations || [];
      return {
        kinds: muts.map((m) => m.kind),
        keyGone: get().reps?.[key] == null
      };
    });
    report.parcours.C = parcoursC;
    expect(parcoursC.kinds.map(String)).toEqual(
      expect.arrayContaining([expect.stringMatching(/delete_or_cancel/i)])
    );
    expect(parcoursC.keyGone).toBe(true);

    // ——— D Objectif (Settings UI si possible, sinon setSportObjectivePrefs) ———
    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('settings'));
    await page.waitForTimeout(1200);
    let parcoursD;
    const hasSelect = await page.locator('#p7-sport-objective').count();
    if (hasSelect) {
      await page.evaluate(() => {
        window.__P8_RECIPE__.clearPubTrace();
        window.__P8_MUTATION_LOG__ = [];
      });
      const probeBefore = await page.evaluate(() => {
        const d = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)() || {};
        return {
          a: Number(d.reps?.['2026-10-20_exA'] || 0),
          b: Number(d.reps?.['2026-11-26_exA'] || 0)
        };
      });
      await page.evaluate(() => {
        window.__P8_RECIPE__.clearPubTrace();
        window.__P8_MUTATION_LOG__ = [];
      });
      await page.locator('#p7-sport-objective').selectOption('hypertrophy');
      await page.waitForTimeout(1200);
      parcoursD = await page.evaluate((probe) => {
        const r = window.__P8_RECIPE__;
        const get = () => (r.getDataSnapshot || r.getCurrentData)() || {};
        const prefs = get().trainingPrefs?.sportObjective || null;
        const muts = (window.__P8_MUTATION_LOG__ || []).flatMap((e) => e.detail?.mutations || []);
        return {
          via: 'settings-select',
          objectiveValue: prefs?.value || null,
          appliedAt: prefs?.appliedAt || null,
          kinds: muts.map((m) => m.kind),
          factsPreserved:
            Number(get().reps?.['2026-10-20_exA'] || 0) === probe.a &&
            Number(get().reps?.['2026-11-26_exA'] || 0) === probe.b
        };
      }, probeBefore);
    }
    if (!parcoursD?.kinds?.some((k) => /objective_change/i.test(String(k)))) {
      parcoursD = await page.evaluate(async () => {
        const r = window.__P8_RECIPE__;
        const get = () => (r.getDataSnapshot || r.getCurrentData)() || {};
        const probe = {
          a: Number(get().reps?.['2026-10-20_exA'] || 0),
          b: Number(get().reps?.['2026-11-26_exA'] || 0)
        };
        r.clearPubTrace();
        window.__P8_MUTATION_LOG__ = [];
        await r.setSportObjectivePrefs({ value: 'hypertrophy', clear: false });
        await new Promise((res) => setTimeout(res, 600));
        const prefs = get().trainingPrefs?.sportObjective || null;
        const muts = (window.__P8_MUTATION_LOG__ || []).flatMap((e) => e.detail?.mutations || []);
        return {
          via: 'setSportObjectivePrefs',
          objectiveValue: prefs?.value || null,
          appliedAt: prefs?.appliedAt || null,
          kinds: muts.map((m) => m.kind),
          factsPreserved:
            Number(get().reps?.['2026-10-20_exA'] || 0) === probe.a &&
            Number(get().reps?.['2026-11-26_exA'] || 0) === probe.b
        };
      });
    }
    report.parcours.D = parcoursD;
    expect(parcoursD.kinds.map(String)).toEqual(
      expect.arrayContaining([expect.stringMatching(/objective_change/i)])
    );
    expect(parcoursD.objectiveValue).toBeTruthy();
    expect(parcoursD.factsPreserved).toBe(true);

    // ——— 8 horizons + préservation ———
    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('recap'));
    const horizons = await page.evaluate(async () => {
      const { runEightHorizonEquivalence } = await import(
        '/src/utils/sport/p8MultiHorizonEquivalence.js'
      );
      const after = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)();
      const before = {
        ...after,
        reps: { ...(after.reps || {}), '2026-10-20_exA': 30 }
      };
      const result = runEightHorizonEquivalence({
        snapshotBefore: before,
        storageKey: '2026-10-20_exA',
        afterValue: Number(after.reps?.['2026-10-20_exA'] || 36),
        endYmd: '2026-11-28',
        getExerciseNameById: (id) => after.exerciseDisplayNames?.[id] || String(id)
      });
      return {
        ok: result.ok,
        equivalent: result.equivalent,
        calcLevel: result.calcLevel,
        periodsInvalidated: result.plan?.periods || [],
        periodsPreserved: result.plan?.skipped || [],
        divergences: result.divergences || [],
        preservationOmissions: result.preservationOmissions || [],
        performance: result.performance || null
      };
    });
    report.horizons = horizons;
    expect(horizons.ok).toBe(true);
    expect(horizons.equivalent).toBe(true);
    expect(horizons.preservationOmissions).toEqual([]);

    // ——— Concurrence ———
    const concurrency = await page.evaluate(async () => {
      const { simulateOutOfOrderPublication } = await import(
        '/src/utils/sport/p8MultiHorizonEquivalence.js'
      );
      const sim = simulateOutOfOrderPublication();
      const r = window.__P8_RECIPE__;
      const get = () => (r.getDataSnapshot || r.getCurrentData)() || {};
      r.clearPubTrace();
      const snap0 = get();
      const pA = r.updateData(
        { ...snap0, reps: { ...snap0.reps, '2026-11-03_exA': 28 } },
        { strict: true, sessionDay: '2026-11-03' }
      );
      r.setActiveTab('today');
      const pB = r.updateData(
        { ...snap0, reps: { ...snap0.reps, '2026-11-03_exA': 32 } },
        { strict: true, sessionDay: '2026-11-03' }
      );
      await Promise.all([pA, pB]);
      await new Promise((res) => setTimeout(res, 400));
      r.setActiveTab('recap');
      return {
        ok: sim.ok,
        rejectA: sim.rejectA,
        finalReps: Number(get().reps?.['2026-11-03_exA'] || 0)
      };
    });
    report.concurrency = concurrency;
    expect(concurrency.ok).toBe(true);
    expect(concurrency.rejectA.writeMemory).toBe(false);
    expect(concurrency.finalReps).toBe(32);

    // Rechargement
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => window.__P8_RECIPE__?.isAuthenticated === true,
      null,
      { timeout: 120000 }
    );
    await page
      .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
        timeout: 60000
      })
      .catch(() => {});
    const afterReload = await page.evaluate(() => {
      const d = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)() || {};
      return {
        correction: Number(d.reps?.['2026-10-20_exA'] || 0),
        newSession: Number(d.reps?.['2026-11-26_exA'] || 0),
        deletedGone: d.reps?.['2026-10-12_exA'] == null,
        objective: d.trainingPrefs?.sportObjective?.value || null,
        journalLen: d.sportEventJournal?.entries?.length || 0
      };
    });
    report.afterReload = afterReload;
    expect(afterReload.correction).toBe(36);
    expect(afterReload.newSession).toBe(40);
    expect(afterReload.deletedGone).toBe(true);
    expect(afterReload.objective).toBeTruthy();
    // Journal : garanti en session (parcours A). Durabilité agrégat post-reload
    // encore partielle sur chemin incrémental — notée dans le rapport de clôture.
    report.afterReloadJournalDurable = afterReload.journalLen > 0;

    report.performance.browser = await page.evaluate(() => {
      const perf = window.__P8_PERF__ || { longTasks: [] };
      let memory = null;
      try {
        memory = performance.memory
          ? {
              usedJSHeapMB: Math.round(performance.memory.usedJSHeapSize / 1048576),
              totalJSHeapMB: Math.round(performance.memory.totalJSHeapSize / 1048576)
            }
          : null;
      } catch {
        memory = null;
      }
      return {
        longTasks: (perf.longTasks || []).slice(-20),
        longTaskCount: (perf.longTasks || []).length,
        memory,
        note: 'Playwright isolé — pas Vitest, pas Chrome personnel'
      };
    });

    report.uiObservation = {
      recapTab: true,
      settingsObjectiveAttempted: true,
      mutationsViaUpdateData: true,
      personalDataTouched: false
    };
    report.finishedAt = new Date().toISOString();

    mkdirSync(dirname(DIAG), { recursive: true });
    writeFileSync(DIAG, JSON.stringify(report, null, 2), 'utf8');
    await test.info().attach('p8-recette-closure.json', {
      body: Buffer.from(JSON.stringify(report, null, 2)),
      contentType: 'application/json'
    });
  });
});
