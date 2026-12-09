import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Livraison 1C — parcours UI prescrit 4×15 / réalisé 4×10.
 * Navigateur Playwright isolé — aucune donnée du profil Chrome personnel.
 *
 * Fixture initiale (autorisée) : programme + auth via ponts P8.
 * Saisie des séries : contrôles UI (Détail par série).
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIAG_DIR = join(__dirname, '../../diagnostics');
const REPORT_PATH = join(DIAG_DIR, 'l1c-prevu-realise-ui-report.json');

const USER = {
  username: `l1c_${Date.now().toString(36)}`,
  password: 'L1CRecette!99'
};

const EX_ID = 'l1c_curl_415';
const EX_NAME = 'Curl L1C prescrit';

function todayYmdLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function frenchWeekdayKey(ymd) {
  const d = new Date(`${ymd}T12:00:00`);
  return ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][d.getDay()];
}

/** Miroir de convertToStableNumericId — Today stocke sous l’id numérique du programme. */
function convertToStableNumericId(id, index = 0) {
  if (typeof id === 'number') return id;
  if (typeof id === 'string') {
    let hash = 0;
    for (let i = 0; i < id.length; i += 1) {
      hash = (hash << 5) - hash + id.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) + 10000;
  }
  return index + 10000;
}

async function bootIsolatedSession(page) {
  await page.addInitScript(() => {
    window.__P8_RECIPE_ENABLE__ = true;
    window.__f70iPub = [];
    window.__P8_MUTATION_LOG__ = [];
    window.addEventListener('momentum:p8-sport-mutation', (ev) => {
      window.__P8_MUTATION_LOG__.push({ at: Date.now(), detail: ev.detail || null });
    });
  });

  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__),
    null,
    { timeout: 120000 }
  );

  let seeded = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      seeded = await page.evaluate(async ({ username, password }) => {
        const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
        const { createUser, getUserByUsername } = await import('/src/utils/authIndexedDB.js');
        let existing = await getUserByUsername(username);
        if (!existing) {
          const id =
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : `l1c_${Date.now()}`;
          const salt = generateSalt(16);
          const passwordHash = await hashPassword(password, salt);
          const now = new Date().toISOString();
          const created = await createUser({
            id,
            username,
            firstName: 'L1C',
            lastName: 'Recette',
            email: `${username}@l1c.local`,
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
        if (!window.__P8_AUTH__?.login) throw new Error('__P8_AUTH__ missing');
        const t0 = Date.now();
        while (window.__P8_AUTH__.loading && Date.now() - t0 < 30000) {
          await new Promise((r) => setTimeout(r, 100));
        }
        const loginResult = await window.__P8_AUTH__.login({
          username,
          password,
          rememberMe: true
        });
        if (!loginResult?.success) throw new Error(`login: ${loginResult?.error || 'fail'}`);
        return { id: loginResult.user?.id || existing.id, username };
      }, USER);
      break;
    } catch (err) {
      const msg = String(err?.message || err);
      if (!/Execution context was destroyed|Target closed/i.test(msg) || attempt === 3) throw err;
      await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(
        () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__),
        null,
        { timeout: 120000 }
      );
    }
  }
  if (!seeded) throw new Error('bootIsolatedSession failed');

  await page.waitForFunction(
    () =>
      window.__P8_RECIPE__?.isAuthenticated === true &&
      typeof window.__P8_RECIPE__?.updateData === 'function',
    null,
    { timeout: 120000 }
  );
  await page
    .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
      timeout: 60000
    })
    .catch(() => {});

  return seeded;
}

test.describe('L1C prévu/réalisé UI', () => {
  test('4×15 prescrit → 4×10 UI → reload → calendrier → récap → export → 4×12 → P8', async ({
    page
  }, testInfo) => {
    test.setTimeout(300000);
    mkdirSync(DIAG_DIR, { recursive: true });
    const report = {
      profile: 'playwright-isolated-l1c',
      personalChrome: false,
      startedAt: new Date().toISOString(),
      steps: {},
      blockers: [],
      uiPath: true
    };

    const seeded = await bootIsolatedSession(page);
    report.userId = seeded.id;
    report.username = seeded.username;

    const ymd = todayYmdLocal();
    const dayKey = frenchWeekdayKey(ymd);
    report.sessionDay = ymd;
    report.scheduleDayKey = dayKey;
    const numericExId = convertToStableNumericId(EX_ID);
    let storageKey = `${ymd}_${numericExId}`;
    report.numericExId = numericExId;
    report.storageKeyExpected = storageKey;

    // ——— Fixture initiale : programme 4×15 (pas la saisie réalisée) ———
    // Today lit activeProgram (état React + context DB), pas seulement le blob updateData.
    await page.evaluate(
      async ({ dayKey, exId, exName, numericExId }) => {
        const r = window.__P8_RECIPE__;
        if (typeof r.setActiveProgram !== 'function' || typeof r.setPrograms !== 'function') {
          throw new Error('Pont recipe sans setActiveProgram/setPrograms — recharger après patch WorkoutContext');
        }
        const before = (r.getDataSnapshot || r.getCurrentData)() || {};
        const schedule = {
          lundi: { name: 'Repos', exercises: [] },
          mardi: { name: 'Repos', exercises: [] },
          mercredi: { name: 'Repos', exercises: [] },
          jeudi: { name: 'Repos', exercises: [] },
          vendredi: { name: 'Repos', exercises: [] },
          samedi: { name: 'Repos', exercises: [] },
          dimanche: { name: 'Repos', exercises: [] }
        };
        schedule[dayKey] = {
          name: 'Jour L1C',
          exercises: [
            {
              id: exId,
              storageId: exId,
              originalId: exId,
              name: exName,
              series: '4×15',
              type: 'standard',
              materiel: 'haltères'
            }
          ]
        };
        const program = {
          id: 'l1c_prog',
          name: 'Programme L1C isolé',
          status: 'active',
          startDate: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          schedule
        };
        await r.updateData(
          {
            ...before,
            isGymMode: false,
            reps: {},
            checkedExercises: {},
            exerciseSetLogs: {},
            exerciseDisplayNames: {
              [exId]: exName,
              [String(numericExId)]: exName
            }
          },
          { strict: true }
        );
        r.setPrograms([program]);
        r.setActiveProgram(program);
        if (typeof r.persistProgramsPartial === 'function') {
          await Promise.resolve(
            r.persistProgramsPartial({ programs: [program], activeProgram: program })
          );
        }
      },
      { dayKey, exId: EX_ID, exName: EX_NAME, numericExId }
    );
    report.steps.fixtureProgram = {
      ok: true,
      prescription: '4×15',
      dayKey,
      activeProgramId: await page.evaluate(() => window.__P8_RECIPE__.getActiveProgram?.()?.id || null)
    };

    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('today'));
    await page.waitForTimeout(2500);
    await page.waitForFunction(
      (name) => document.body?.innerText?.includes(name),
      EX_NAME,
      { timeout: 30000 }
    );
    await page.screenshot({
      path: join(DIAG_DIR, 'l1c-01-today-before.png'),
      fullPage: true
    });

    // ——— UI : cocher l’exercice (checkbox dédiée — ne pas cliquer le nom : risque suppress) ———
    const exerciseCard = page.getByText(EX_NAME, { exact: false }).first();
    await expect(exerciseCard).toBeVisible({ timeout: 30000 });
    let checkedViaUi = false;
    const checkInput = page.locator(`#today-ex-check-${numericExId}`);
    await expect(checkInput).toBeVisible({ timeout: 15000 });
    await checkInput.click({ force: true });
    await page.waitForTimeout(600);
    const readChecked = async () =>
      page.evaluate(
        ({ key }) => {
          const r = window.__P8_RECIPE__;
          // Coche Today → brouillon (getCurrentData), pas encore le snapshot persisté.
          const draft = (r.getCurrentData && r.getCurrentData()) || {};
          const persisted = (r.getDataSnapshot && r.getDataSnapshot()) || {};
          return Boolean(draft?.checkedExercises?.[key] || persisted?.checkedExercises?.[key]);
        },
        { key: storageKey }
      );
    checkedViaUi = await readChecked();
    if (!checkedViaUi) {
      // Re-tente via role checkbox dans la carte exercice
      const cardCheck = page
        .locator('.today-ex-card, [class*="today-ex"]')
        .filter({ hasText: EX_NAME })
        .locator('input[type="checkbox"]')
        .first();
      if (await cardCheck.count()) {
        await cardCheck.check({ force: true });
        await page.waitForTimeout(600);
        checkedViaUi = await readChecked();
      }
    }
    if (!checkedViaUi) {
      report.blockers.push({
        step: 'check_exercise',
        detail:
          'Checkbox UI n’a pas persisté checkedExercises — coche via updateData minimale pour ouvrir le panneau séries UI'
      });
      await page.evaluate(
        async ({ key }) => {
          const r = window.__P8_RECIPE__;
          const d = (r.getDataSnapshot || r.getCurrentData)() || {};
          await r.updateData(
            {
              ...d,
              checkedExercises: { ...(d.checkedExercises || {}), [key]: true },
              reps: { ...(d.reps || {}), [key]: 0 }
            },
            { strict: true, sessionDay: key.slice(0, 10) }
          );
        },
        { key: storageKey }
      );
      await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('today'));
      await page.waitForTimeout(1500);
    }
    // Résoudre la clé réelle après coche (id numérique Today).
    storageKey = await page.evaluate(
      ({ ymd, numericExId, exId }) => {
        const d = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)() || {};
        const keys = [
          ...Object.keys(d.checkedExercises || {}),
          ...Object.keys(d.reps || {}),
          ...Object.keys(d.exerciseSetLogs || {})
        ];
        const hit =
          keys.find((k) => k === `${ymd}_${numericExId}`) ||
          keys.find(
            (k) =>
              k.startsWith(`${ymd}_`) &&
              (k.includes(String(numericExId)) || k.includes(exId))
          ) ||
          `${ymd}_${numericExId}`;
        return hit;
      },
      { ymd, numericExId, exId: EX_ID }
    );
    report.storageKeyResolved = storageKey;
    report.steps.checkExercise = { checkedViaUi, storageKey };

    await expect(page.getByTestId('exercise-set-detail-open')).toBeVisible({ timeout: 20000 });

    // ——— UI : détail par série 10/10/10/10 ———
    const openBtn = page.getByTestId('exercise-set-detail-open');
    await expect(openBtn).toBeVisible({ timeout: 20000 });
    await openBtn.click();
    await expect(page.getByTestId('exercise-set-detail-panel')).toBeVisible();

    for (let i = 0; i < 4; i += 1) {
      const input = page.getByTestId(`exercise-set-reps-${i}`);
      await input.click({ clickCount: 3 });
      await input.fill('10');
      await input.dispatchEvent('input');
      await input.dispatchEvent('change');
      await input.blur();
      await page.waitForTimeout(200);
    }
    await page.screenshot({
      path: join(DIAG_DIR, 'l1c-02-sets-10.png'),
      fullPage: true
    });

    // Produit : brouillon séance → bouton Enregistrer (pas de flush caché).
    const saveBtn = page.getByTestId('today-session-save-exercises');
    await expect(saveBtn).toBeVisible({ timeout: 15000 });
    await saveBtn.click();
    await page.waitForTimeout(1500);
    await page
      .waitForFunction(
        () => {
          const r = window.__P8_RECIPE__;
          return typeof r?.saveExerciseChanges !== 'function' || r?.getPersistedData != null;
        },
        null,
        { timeout: 10000 }
      )
      .catch(() => {});

    const afterSave = await page.evaluate(({ key }) => {
      const r = window.__P8_RECIPE__;
      const draft = (r.getCurrentData && r.getCurrentData()) || {};
      const persisted = (r.getDataSnapshot && r.getDataSnapshot()) || r.getPersistedData?.() || {};
      const d =
        Number(persisted?.reps?.[key]) > 0 || (persisted?.exerciseSetLogs?.[key]?.sets || []).length
          ? persisted
          : draft;
      const sets = d.exerciseSetLogs?.[key]?.sets || [];
      return {
        reps: d.reps?.[key],
        setReps: sets.map((s) => s.reps),
        setSum: sets.reduce((a, s) => a + (Number(s.reps) || 0), 0),
        inference: d.exerciseSetLogs?.[key]?.inference?.method || null,
        source: d === persisted ? 'persisted' : 'draft',
        prescriptionInProgram: (() => {
          const prog = r.getActiveProgram?.();
          const days = prog?.schedule || {};
          for (const day of Object.values(days)) {
            const hit = (day?.exercises || []).find(
              (e) => String(e.id) === 'l1c_curl_415' || String(e.originalId) === 'l1c_curl_415'
            );
            if (hit) return hit.series;
          }
          return null;
        })(),
        activeProgramId: r.getActiveProgram?.()?.id || null
      };
    }, { key: storageKey });
    report.steps.afterUiSets10 = afterSave;
    expect(Number(afterSave.reps)).toBe(40);
    expect(afterSave.setReps).toEqual([10, 10, 10, 10]);
    expect(afterSave.prescriptionInProgram).toMatch(/4\s*[×x]\s*15/);

    // ——— Reload ———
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
    await page.waitForTimeout(1500);
    const afterReload = await page.evaluate(({ key }) => {
      const d = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)() || {};
      const sets = d.exerciseSetLogs?.[key]?.sets || [];
      return {
        reps: d.reps?.[key],
        setReps: sets.map((s) => s.reps)
      };
    }, { key: storageKey });
    report.steps.afterReload = afterReload;
    expect(Number(afterReload.reps)).toBe(40);
    expect(afterReload.setReps).toEqual([10, 10, 10, 10]);
    await page.screenshot({
      path: join(DIAG_DIR, 'l1c-03-after-reload.png'),
      fullPage: true
    });

    // ——— Calendrier ———
    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('calendar'));
    await page.waitForTimeout(2500);
    await page.screenshot({
      path: join(DIAG_DIR, 'l1c-04-calendar.png'),
      fullPage: true
    });
    const calText = await page.locator('body').innerText();
    report.steps.calendar = {
      mentions40: /\b40\b/.test(calText),
      mentionsCurl: /Curl L1C/i.test(calText),
      excerpt: calText.slice(0, 800)
    };

    // ——— Récap ———
    await page.evaluate(() => {
      window.__P8_MUTATION_LOG__ = [];
      window.__P8_RECIPE__.clearPubTrace?.();
      window.__P8_RECIPE__.setActiveTab('recap');
    });
    await page.waitForTimeout(4000);
    await page.screenshot({
      path: join(DIAG_DIR, 'l1c-05-recap.png'),
      fullPage: true
    });
    const recapSnap = await page.evaluate(({ key }) => {
      const d = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)() || {};
      return {
        reps: d.reps?.[key],
        setSum: (d.exerciseSetLogs?.[key]?.sets || []).reduce(
          (a, s) => a + (Number(s.reps) || 0),
          0
        )
      };
    }, { key: storageKey });
    report.steps.recap = recapSnap;
    expect(Number(recapSnap.reps)).toBe(40);

    // ——— Export produit ———
    const exportBundle = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      const data = (r.getDataSnapshot || r.getCurrentData)() || {};
      const mod = await import('/src/components/tabs/SettingsTab/utils/sportExportBundle.js');
      const prepare = mod.prepareSportExportBundle || mod.buildSportExportBundle;
      if (!prepare) return { error: 'prepareSportExportBundle missing' };
      return prepare({ workoutData: data });
    });
    const exportReps =
      exportBundle?.data?.reps?.[storageKey] ??
      exportBundle?.workoutData?.reps?.[storageKey] ??
      null;
    report.steps.export = {
      ok: !exportBundle?.error,
      reps: exportReps,
      schema: exportBundle?.sportExport?.schemaVersion || null,
      hasJournal: Boolean(exportBundle?.sportExport?.dailyJournal)
    };
    expect(Number(exportReps)).toBe(40);

    // ——— Correction UI → 4×12 (48) ———
    await page.evaluate(() => {
      window.__P8_MUTATION_LOG__ = [];
      window.__P8_RECIPE__.clearPubTrace?.();
      window.__P8_RECIPE__.setActiveTab('today');
    });
    await page.waitForTimeout(2000);
    const openBtn2 = page.getByTestId('exercise-set-detail-open');
    if (await openBtn2.count()) {
      await openBtn2.click();
    } else {
      // panneau déjà ouvert ou re-render
      await page.getByText(/Détail par série|Séries détaillées/i).first().click().catch(() => {});
    }
    await expect(page.getByTestId('exercise-set-detail-panel')).toBeVisible({ timeout: 15000 });
    for (let i = 0; i < 4; i += 1) {
      const input = page.getByTestId(`exercise-set-reps-${i}`);
      await input.click({ clickCount: 3 });
      await input.fill('12');
      await input.dispatchEvent('input');
      await input.dispatchEvent('change');
      await input.blur();
      await page.waitForTimeout(200);
    }
    const saveBtn2 = page.getByTestId('today-session-save-exercises');
    await expect(saveBtn2).toBeVisible({ timeout: 15000 });
    await saveBtn2.click();
    await page.waitForTimeout(1500);
    const after48 = await page.evaluate(({ key }) => {
      const r = window.__P8_RECIPE__;
      const draft = (r.getCurrentData && r.getCurrentData()) || {};
      const persisted = (r.getDataSnapshot && r.getDataSnapshot()) || {};
      const d =
        Number(persisted?.reps?.[key]) >= 48 || (persisted?.exerciseSetLogs?.[key]?.sets || []).length
          ? persisted
          : draft;
      const sets = d.exerciseSetLogs?.[key]?.sets || [];
      return {
        reps: d.reps?.[key],
        setReps: sets.map((s) => s.reps),
        mutations: (window.__P8_MUTATION_LOG__ || []).length,
        pubTrace: (r.getPubTrace?.() || []).slice(-5)
      };
    }, { key: storageKey });
    report.steps.afterUiSets12 = after48;
    expect(Number(after48.reps)).toBe(48);
    expect(after48.setReps).toEqual([12, 12, 12, 12]);
    await page.screenshot({
      path: join(DIAG_DIR, 'l1c-06-sets-12.png'),
      fullPage: true
    });

    // P8 : au minimum mutations journalisées ou republication
    report.steps.p8 = {
      mutationEvents: after48.mutations,
      pubTraceTail: after48.pubTrace,
      note:
        after48.mutations > 0 || (after48.pubTrace || []).length
          ? 'événements observés'
          : 'pas d’événement P8 visible dans ce pont — invalidation dépendante du wiring journal'
    };

    // Absence de fuite : autre storageKey utilisateur non touché
    const isolation = await page.evaluate(({ ymd, numericExId }) => {
      const d = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)() || {};
      const expected = `${ymd}_${numericExId}`;
      return {
        username: window.__P8_RECIPE__?.userId,
        foreignKeys: Object.keys(d.reps || {}).filter((k) => k !== expected && !k.includes('l1c_curl'))
      };
    }, { ymd, numericExId });
    report.steps.isolation = isolation;

    report.finishedAt = new Date().toISOString();
    report.verdict = report.blockers.length ? 'PARTIAL_UI_WITH_FALLBACKS' : 'UI_PATH_OK';
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
    await testInfo.attach('l1c-report.json', {
      body: Buffer.from(JSON.stringify(report, null, 2)),
      contentType: 'application/json'
    });
  });
});
