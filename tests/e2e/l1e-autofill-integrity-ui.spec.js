import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * L1E — scénario A (Aujourd’hui) : 4×12 autofill → 2×12 réalisé.
 * Profil isolé — aucune donnée personnelle.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIAG_DIR = join(__dirname, '../../diagnostics');
const REPORT_PATH = join(DIAG_DIR, 'l1e-autofill-today-ui-report.json');

const USER = {
  username: `l1e_${Date.now().toString(36)}`,
  password: 'L1ERecette!99'
};

const EX_ID = 'l1e_hyper_412';
const EX_NAME = 'Hyperextension L1E';

function todayYmdLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function frenchWeekdayKey(ymd) {
  const d = new Date(`${ymd}T12:00:00`);
  return ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][d.getDay()];
}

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
  });
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__),
    null,
    { timeout: 120000 }
  );

  const seeded = await page.evaluate(async ({ username, password }) => {
    const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
    const { createUser, getUserByUsername } = await import('/src/utils/authIndexedDB.js');
    let existing = await getUserByUsername(username);
    if (!existing) {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `l1e_${Date.now()}`;
      const salt = generateSalt(16);
      const passwordHash = await hashPassword(password, salt);
      const now = new Date().toISOString();
      const created = await createUser({
        id,
        username,
        firstName: 'L1E',
        lastName: 'Recette',
        email: `${username}@l1e.local`,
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

  await page.waitForFunction(
    () =>
      window.__P8_RECIPE__?.isAuthenticated === true &&
      typeof window.__P8_RECIPE__?.updateData === 'function',
    null,
    { timeout: 120000 }
  );
  await page
    .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
      timeout: 90000
    })
    .catch(() => {});
  await page.waitForTimeout(1000);
  return seeded;
}

test.describe('L1E autofill integrity Today', () => {
  test('A — 4×12 autofill → retirer 2 séries → 2×12 / reps=24 persistés', async ({ page }) => {
    test.setTimeout(360000);
    mkdirSync(DIAG_DIR, { recursive: true });
    const report = {
      profile: 'playwright-isolated-l1e',
      url: 'http://localhost:3015/',
      personalChrome: false,
      startedAt: new Date().toISOString(),
      steps: {},
      blockers: []
    };

    const seeded = await bootIsolatedSession(page);
    report.userId = seeded.id;
    report.username = seeded.username;

    const ymd = todayYmdLocal();
    const dayKey = frenchWeekdayKey(ymd);
    const numericExId = convertToStableNumericId(EX_ID);
    let storageKey = `${ymd}_${numericExId}`;

    // Programme d’abord (évite timeout IDB sur gros updateData concurrent)
    await page.evaluate(
      async ({ dayKey, exId, exName }) => {
        const r = window.__P8_RECIPE__;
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
          name: 'Jour L1E',
          exercises: [
            {
              id: exId,
              storageId: exId,
              originalId: exId,
              name: exName,
              series: '4×12',
              type: 'standard',
              materiel: 'machine'
            }
          ]
        };
        const program = {
          id: 'l1e_prog',
          name: 'Programme L1E isolé',
          status: 'active',
          startDate: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          schedule
        };
        r.setPrograms([program]);
        r.setActiveProgram(program);
        if (typeof r.persistProgramsPartial === 'function') {
          await Promise.resolve(
            r.persistProgramsPartial({ programs: [program], activeProgram: program })
          );
        }
      },
      { dayKey, exId: EX_ID, exName: EX_NAME }
    );
    await page.waitForTimeout(500);
    let dataOk = false;
    for (let attempt = 0; attempt < 3 && !dataOk; attempt += 1) {
      try {
        await page.evaluate(
          async ({ exId, exName, numericExId }) => {
            const r = window.__P8_RECIPE__;
            const before = (r.getDataSnapshot || r.getCurrentData)() || {};
            await r.updateData(
              {
                ...before,
                isGymMode: false,
                reps: {},
                checkedExercises: {},
                exerciseSetLogs: {},
                exerciseDisplayNames: {
                  ...(before.exerciseDisplayNames || {}),
                  [exId]: exName,
                  [String(numericExId)]: exName
                }
              },
              { strict: true }
            );
          },
          { exId: EX_ID, exName: EX_NAME, numericExId }
        );
        dataOk = true;
      } catch (err) {
        report.blockers.push({ step: 'updateData', attempt, detail: String(err?.message || err) });
        await page.waitForTimeout(1500);
      }
    }
    if (!dataOk) throw new Error('updateData fixture failed after retries');
    report.steps.fixture = { ok: true, prescription: '4×12', dayKey };

    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('today'));
    await page.waitForTimeout(2500);
    await page.waitForFunction(
      (name) => document.body?.innerText?.includes(name),
      EX_NAME,
      { timeout: 30000 }
    );

    const checkInput = page.locator(`#today-ex-check-${numericExId}`);
    await expect(checkInput).toBeVisible({ timeout: 15000 });
    await checkInput.click({ force: true });
    await page.waitForTimeout(800);

    storageKey = await page.evaluate(
      ({ ymd, numericExId, exId }) => {
        const d = (window.__P8_RECIPE__.getCurrentData || window.__P8_RECIPE__.getDataSnapshot)() || {};
        const keys = [
          ...Object.keys(d.checkedExercises || {}),
          ...Object.keys(d.reps || {})
        ];
        return (
          keys.find((k) => k.startsWith(`${ymd}_`) && (k.includes(String(numericExId)) || k.includes(exId))) ||
          `${ymd}_${numericExId}`
        );
      },
      { ymd, numericExId, exId: EX_ID }
    );

    const afterCheck = await page.evaluate(({ key }) => {
      const d = window.__P8_RECIPE__.getCurrentData();
      const log = d.exerciseSetLogs?.[key];
      return {
        reps: d.reps?.[key] ?? null,
        setCount: log?.sets?.length ?? 0,
        setReps: (log?.sets || []).map((s) => s.reps),
        method: log?.inference?.method || null
      };
    }, { key: storageKey });
    report.steps.afterAutofillCheck = afterCheck;

    await page.getByTestId('exercise-set-detail-open').click({ force: true });
    await expect(page.getByTestId('exercise-set-detail-panel')).toBeVisible({ timeout: 10000 });

    // Retirer S4 puis S3 → 2×12
    const remove3 = page.getByTestId('exercise-set-remove-3');
    const remove2 = page.getByTestId('exercise-set-remove-2');
    if (await remove3.count()) await remove3.click({ force: true });
    await page.waitForTimeout(300);
    if (await remove2.count()) await remove2.click({ force: true });
    await page.waitForTimeout(500);

    const afterRemove = await page.evaluate(({ key }) => {
      const d = window.__P8_RECIPE__.getCurrentData();
      const log = d.exerciseSetLogs?.[key];
      const setReps = (log?.sets || []).map((s) => Number(s.reps) || 0);
      return {
        reps: d.reps?.[key] ?? null,
        setCount: setReps.length,
        setReps,
        sum: setReps.reduce((a, b) => a + b, 0),
        method: log?.inference?.method || null
      };
    }, { key: storageKey });
    report.steps.afterRemoveSets = afterRemove;

    // Produit : brouillon → bouton Enregistrer (testid L1C)
    const saveBtn = page.getByTestId('today-session-save-exercises');
    await expect(saveBtn).toBeVisible({ timeout: 15000 });
    await saveBtn.click();
    await page.waitForTimeout(1500);

    const afterSave = await page.evaluate(({ key }) => {
      const r = window.__P8_RECIPE__;
      const draft = (r.getCurrentData && r.getCurrentData()) || {};
      const persisted = (r.getDataSnapshot && r.getDataSnapshot()) || r.getPersistedData?.() || {};
      const d =
        Number(persisted?.reps?.[key]) > 0 || (persisted?.exerciseSetLogs?.[key]?.sets || []).length
          ? persisted
          : draft;
      const setReps = (d.exerciseSetLogs?.[key]?.sets || []).map((s) => Number(s.reps) || 0);
      return {
        reps: d.reps?.[key] ?? null,
        setCount: setReps.length,
        setReps,
        sum: setReps.reduce((a, b) => a + b, 0),
        method: d.exerciseSetLogs?.[key]?.inference?.method || null,
        source: d === persisted ? 'persisted' : 'draft'
      };
    }, { key: storageKey });
    report.steps.afterSave = afterSave;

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
    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('today'));
    await page.waitForTimeout(1000);

    const afterReload = await page.evaluate(({ key }) => {
      const d =
        (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)() || {};
      const log = d.exerciseSetLogs?.[key];
      const setReps = (log?.sets || []).map((s) => Number(s.reps) || 0);
      return {
        reps: d.reps?.[key] ?? null,
        setCount: setReps.length,
        setReps,
        sum: setReps.reduce((a, b) => a + b, 0),
        method: log?.inference?.method || null
      };
    }, { key: storageKey });
    report.steps.afterReload = afterReload;
    report.finishedAt = new Date().toISOString();
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

    expect(Number(afterRemove.reps)).toBe(24);
    expect(afterRemove.setCount).toBe(2);
    expect(afterRemove.sum).toBe(24);
    expect(afterRemove.method).toBe('manual');
    expect(Number(afterReload.reps)).toBe(24);
    expect(afterReload.setCount).toBe(2);
    expect(afterReload.sum).toBe(24);
  });
});
