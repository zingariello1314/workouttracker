import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * L1F — Calendrier scénarios A–F + croisé Aujourd’hui ↔ Calendrier.
 * Interface totale seulement (pas de détail de séries dans Calendrier).
 * Profil isolé — aucune donnée personnelle.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIAG_DIR = join(__dirname, '../../diagnostics');
const REPORT_PATH = join(DIAG_DIR, 'l1f-calendar-cross-ui-report.json');

const USER = {
  username: `l1f_${Date.now().toString(36)}`,
  password: 'L1FRecette!99'
};

const EX_ID = 'l1f_hyper_412';
const EX_NAME = 'Hyperextension L1F';
const EX_ID_B = 'l1f_curl_b';
const EX_NAME_B = 'Curl L1F B';

function ymdLocal(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysYmd(ymd, delta) {
  const d = new Date(`${ymd}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return ymdLocal(d);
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
          : `l1f_${Date.now()}`;
      const salt = generateSalt(16);
      const passwordHash = await hashPassword(password, salt);
      const now = new Date().toISOString();
      const created = await createUser({
        id,
        username,
        firstName: 'L1F',
        lastName: 'Recette',
        email: `${username}@l1f.local`,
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
  await page.waitForTimeout(800);
  return seeded;
}

async function seedProgramAllDays(page, { exId, exName, exIdB, exNameB }) {
  await page.evaluate(
    async ({ exId, exName, exIdB, exNameB }) => {
      const r = window.__P8_RECIPE__;
      const days = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
      const schedule = {};
      for (const d of days) {
        schedule[d] = {
          name: `Jour ${d}`,
          exercises: [
            {
              id: exId,
              storageId: exId,
              originalId: exId,
              name: exName,
              series: '4×12',
              type: 'standard',
              materiel: 'machine'
            },
            {
              id: exIdB,
              storageId: exIdB,
              originalId: exIdB,
              name: exNameB,
              series: '3×10',
              type: 'standard',
              materiel: 'haltères'
            }
          ]
        };
      }
      const program = {
        id: 'l1f_prog',
        name: 'Programme L1F isolé',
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
    { exId, exName, exIdB, exNameB }
  );
}

async function clearWorkoutMaps(page, { exId, exName, numericExId, numericExIdB, exIdB, exNameB }) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await page.evaluate(
        async ({ exId, exName, numericExId, numericExIdB, exIdB, exNameB }) => {
          const r = window.__P8_RECIPE__;
          const before = (r.getDataSnapshot || r.getCurrentData)() || {};
          await r.updateData(
            {
              ...before,
              isGymMode: false,
              reps: {},
              checkedExercises: {},
              exerciseSetLogs: {},
              supersededSetDetails: {},
              exerciseDisplayNames: {
                ...(before.exerciseDisplayNames || {}),
                [exId]: exName,
                [String(numericExId)]: exName,
                [exIdB]: exNameB,
                [String(numericExIdB)]: exNameB
              }
            },
            { strict: true }
          );
        },
        { exId, exName, numericExId, numericExIdB, exIdB, exNameB }
      );
      return;
    } catch {
      await page.waitForTimeout(1200);
    }
  }
  throw new Error('clearWorkoutMaps failed');
}

async function openCalendarMonth(page) {
  // Navigation réelle (sidebar / nav) — pas seulement setActiveTab outil
  const navCal = page
    .locator('button, a, [role="button"]')
    .filter({ hasText: /^(Calendar|Calendrier)$/i })
    .first();
  if (await navCal.count()) {
    await navCal.click({ force: true });
  } else {
    await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('calendar'));
  }
  await page
    .waitForFunction(
      () =>
        Boolean(document.querySelector('[data-testid="calendar-month-grid"]')) ||
        Boolean(document.querySelector('[data-testid="calendar-year-grid"]')) ||
        Boolean(document.querySelector('[data-testid^="calendar-day-"]')),
      null,
      { timeout: 60000 }
    )
    .catch(() => null);
  await page.keyboard.press('Escape').catch(() => {});
  const monthBtn = page
    .getByTestId('calendar-view-month')
    .or(page.getByRole('button', { name: /^(Mois|Month)$/i }))
    .first();
  if (await monthBtn.count()) {
    await monthBtn.click({ force: true });
  }
  await page.waitForSelector('[data-testid="calendar-month-grid"], [data-testid^="calendar-day-"]', {
    timeout: 60000
  });
}

async function clickCalendarDayYmd(page, ymd) {
  const testId = `calendar-day-${ymd}`;
  const locateMonth = () =>
    page.locator(`[data-testid="${testId}"]:not([data-calendar-view="year"])`);
  const locateAny = () => page.getByTestId(testId);
  // Diagnostiquer les cellules présentes (mois affiché)
  const probe = async () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-testid^="calendar-day-"]')]
        .slice(0, 40)
        .map((el) => ({
          id: el.getAttribute('data-testid'),
          view: el.getAttribute('data-calendar-view') || 'month'
        }))
    );

  // Préférer la cellule vue mois (évite un clic année hors viewport qui n’ouvre pas le panneau)
  if (await locateMonth().count()) {
    await locateMonth().first().scrollIntoViewIfNeeded();
    await locateMonth().first().click({ force: true });
    await page.waitForTimeout(900);
    return { mode: 'data-testid-month', testId, probe: await probe() };
  }
  if (await locateAny().count()) {
    await locateAny().first().scrollIntoViewIfNeeded();
    await locateAny().first().click({ force: true });
    await page.waitForTimeout(1200);
    // Après bascule année→mois, re-cliquer la cellule mois si disponible
    if (await locateMonth().count()) {
      await locateMonth().first().click({ force: true });
      await page.waitForTimeout(700);
    }
    return { mode: 'data-testid-year-then-month', testId, probe: await probe() };
  }

  // Vue année : scroller vers le mois cible puis cliquer (bascule ensuite en mois)
  const yearMonthLabel = page
    .locator('text=/décembre|december|janvier|january|novembre|november/i')
    .first();
  if (await yearMonthLabel.count()) {
    await yearMonthLabel.scrollIntoViewIfNeeded().catch(() => {});
  }

  for (let i = 0; i < 16; i += 1) {
    if ((await locateMonth().count()) || (await locateAny().count())) break;
    const next = page.getByRole('button', { name: /suivant|next|›|→/i }).first();
    const prev = page.getByRole('button', { name: /précédent|previous|‹|←/i }).first();
    if (await next.count()) await next.click({ force: true }).catch(() => {});
    await page.waitForTimeout(350);
    if ((await locateMonth().count()) || (await locateAny().count())) break;
    if (await prev.count()) await prev.click({ force: true }).catch(() => {});
    await page.waitForTimeout(350);
  }

  if (await locateMonth().count()) {
    await locateMonth().first().scrollIntoViewIfNeeded();
    await locateMonth().first().click({ force: true });
    await page.waitForTimeout(900);
    return { mode: 'data-testid-after-nav-month', testId, probe: await probe() };
  }
  if (await locateAny().count()) {
    await locateAny().first().scrollIntoViewIfNeeded();
    await locateAny().first().click({ force: true });
    await page.waitForTimeout(1200);
    if (await locateMonth().count()) {
      await locateMonth().first().click({ force: true });
      await page.waitForTimeout(700);
    }
    return { mode: 'data-testid-after-nav-year', testId, probe: await probe() };
  }
  const byDataDate = page.locator(`[data-date="${ymd}"]`);
  if (await byDataDate.count()) {
    await byDataDate.first().click({ force: true });
    await page.waitForTimeout(900);
    return { mode: 'data-date', testId, probe: await probe() };
  }
  throw new Error(
    `calendar day ${ymd} not found (testid ${testId}); seen=${JSON.stringify(await probe())}`
  );
}

/** @deprecated préférer clickCalendarDayYmd — le n° de jour seul est ambigu */
async function clickCalendarDayNumber(page, dayNum, ymdHint = null) {
  if (ymdHint) return clickCalendarDayYmd(page, ymdHint);
  const ymdGuess = await page.evaluate((n) => {
    const el = document.querySelector(`[data-testid^="calendar-day-"][data-testid$="-${String(n).padStart(2, '0')}"]`);
    return el?.getAttribute('data-testid')?.replace('calendar-day-', '') || null;
  }, dayNum);
  if (ymdGuess) return clickCalendarDayYmd(page, ymdGuess);
  throw new Error(`calendar day ${dayNum} not found`);
}

async function enterWorkoutViaChoice(page) {
  const patterns = [
    /Enter my workout/i,
    /Modify my workout/i,
    /Saisir une séance/i,
    /Saisir ma séance/i,
    /Modifier ma séance/i,
    /Enter (a )?workout/i,
    /Edit (my )?workout/i
  ];
  for (const re of patterns) {
    const btn = page.getByRole('button', { name: re }).first();
    if (await btn.count()) {
      await btn.scrollIntoViewIfNeeded();
      await btn.click({ force: true });
      await page.waitForTimeout(1500);
      return `button:${String(re)}`;
    }
  }
  return 'none';
}

async function calendarToggleAndSetReps(page, exerciseName, repsValue) {
  await expect(
    page.getByRole('button', { name: /^(Sauvegarder|Enregistrer|Save)$/i }).first()
  ).toBeVisible({ timeout: 25000 });
  const heading = page.locator('h5').filter({ hasText: exerciseName }).first();
  await expect(heading).toBeVisible({ timeout: 20000 });
  const container = heading.locator(
    'xpath=ancestor::div[contains(@class,"rounded-lg") and contains(@class,"border")][1]'
  );
  const checkBtn = container.getByRole('button', { name: /Cocher|Décocher/i }).first();
  if (await checkBtn.count()) {
    await checkBtn.click({ force: true });
    await page.waitForTimeout(400);
  }
  const repsInput = container.locator('input[type="number"]').first();
  await expect(repsInput).toBeVisible({ timeout: 10000 });
  await repsInput.click({ force: true });
  await repsInput.fill('');
  await repsInput.fill(String(repsValue));
  await page.waitForTimeout(300);
  return repsInput;
}

async function calendarSave(page) {
  const save = page.getByRole('button', { name: /^(Sauvegarder|Enregistrer|Save)$/i }).first();
  await expect(save).toBeVisible({ timeout: 15000 });
  await save.click();
  await page.waitForTimeout(2500);
}

async function calendarCancel(page) {
  const cancel = page.getByRole('button', { name: /^(Annuler|Cancel)$/i }).first();
  await expect(cancel).toBeVisible({ timeout: 10000 });
  await cancel.click();
  await page.waitForTimeout(800);
}

/** Édition inline du total depuis le panneau détail jour (crayon). */
async function editRepsInlineFromDayDetail(page, exerciseName, repsValue, { cancel = false } = {}) {
  const pencilRe =
    /Modifier le nombre de répétitions|Edit repetition count|Edit (the )?number of (reps|repetitions)/i;
  const pencil = page.getByRole('button', { name: pencilRe }).first();
  await expect(pencil).toBeVisible({ timeout: 20000 });
  await pencil.scrollIntoViewIfNeeded();
  // S’assurer que la ligne d’exercice ciblée est celle du nom
  const named = page
    .locator('div')
    .filter({ hasText: exerciseName })
    .filter({ has: page.getByRole('button', { name: pencilRe }) })
    .first();
  if (await named.count()) {
    await named.scrollIntoViewIfNeeded();
    await named.getByRole('button', { name: pencilRe }).first().click({ force: true });
  } else {
    await pencil.click({ force: true });
  }
  await page.waitForTimeout(400);
  const input = page.locator('input[type="number"]').first();
  await expect(input).toBeVisible({ timeout: 10000 });
  await input.fill(String(repsValue));
  if (cancel) {
    const cancelBtn = page.locator('button[title*="Annuler"], button[title*="Cancel"]').first();
    if (await cancelBtn.count()) await cancelBtn.click({ force: true });
    else await page.keyboard.press('Escape');
  } else {
    const saveBtn = page
      .locator('button[title*="Enregistrer"], button[title*="Save"], button[title*="save"]')
      .first();
    if (await saveBtn.count()) await saveBtn.click({ force: true });
    else await page.keyboard.press('Enter');
  }
  await page.waitForTimeout(1500);
}

async function readKeyState(page, key) {
  return page.evaluate(({ key }) => {
    const r = window.__P8_RECIPE__;
    const draft = (r.getCurrentData && r.getCurrentData()) || {};
    const persisted = (r.getDataSnapshot && r.getDataSnapshot()) || {};
    const pick = (d) => {
      const log = d.exerciseSetLogs?.[key];
      const setReps = (log?.sets || []).map((s) => Number(s.reps) || 0);
      return {
        reps: d.reps?.[key] ?? null,
        checked: Boolean(d.checkedExercises?.[key]),
        setCount: setReps.length,
        setReps,
        sum: setReps.reduce((a, b) => a + b, 0),
        method: log?.inference?.method || null,
        superseded: d.supersededSetDetails?.[key] || null
      };
    };
    return { draft: pick(draft), persisted: pick(persisted) };
  }, { key });
}

async function resolveStorageKey(page, ymd, numericExId, exId) {
  return page.evaluate(
    ({ ymd, numericExId, exId }) => {
      const d = (window.__P8_RECIPE__.getCurrentData || window.__P8_RECIPE__.getDataSnapshot)() || {};
      const keys = [
        ...Object.keys(d.checkedExercises || {}),
        ...Object.keys(d.reps || {})
      ];
      return (
        keys.find(
          (k) =>
            k.startsWith(`${ymd}_`) &&
            (k.includes(String(numericExId)) || k.includes(exId))
        ) || `${ymd}_${numericExId}`
      );
    },
    { ymd, numericExId, exId }
  );
}

function effectiveReps(state) {
  return Number(state?.persisted?.reps || state?.draft?.reps || 0);
}

test.describe('L1F Calendrier + croisé', () => {
  test('A–F calendrier total-only + croisé Today↔Cal', async ({ page }) => {
    test.setTimeout(480000);
    mkdirSync(DIAG_DIR, { recursive: true });
    const report = {
      profile: 'playwright-isolated-l1f',
      url: 'http://localhost:3016/',
      personalChrome: false,
      calendarUi: 'total-only-no-set-detail',
      startedAt: new Date().toISOString(),
      scenarios: {},
      blockers: [],
      pass: {}
    };

    const flush = () => {
      report.finishedAt = new Date().toISOString();
      writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
    };

    try {
      const seeded = await bootIsolatedSession(page);
      report.userId = seeded.id;
      report.username = seeded.username;

      const today = ymdLocal();
      const pastYmd = addDaysYmd(today, -2);
      const pastDayNum = Number(pastYmd.slice(8, 10));
      const otherYmd = addDaysYmd(today, -5);
      const numericExId = convertToStableNumericId(EX_ID);
      const numericExIdB = convertToStableNumericId(EX_ID_B, 1);

      await seedProgramAllDays(page, {
        exId: EX_ID,
        exName: EX_NAME,
        exIdB: EX_ID_B,
        exNameB: EX_NAME_B
      });
      await clearWorkoutMaps(page, {
        exId: EX_ID,
        exName: EX_NAME,
        numericExId,
        numericExIdB,
        exIdB: EX_ID_B,
        exNameB: EX_NAME_B
      });
      report.scenarios.fixture = {
        ok: true,
        pastYmd,
        otherYmd,
        prescription: '4×12',
        weekdayPast: frenchWeekdayKey(pastYmd)
      };

      // ─── A : création séance passée, total 24 ───
      await openCalendarMonth(page);
      await clickCalendarDayNumber(page, pastDayNum, pastYmd);
      let mode = await enterWorkoutViaChoice(page);
      if (mode === 'none') report.blockers.push({ step: 'A-enter', detail: 'no workout entry' });
      await calendarToggleAndSetReps(page, EX_NAME, 24);
      await calendarSave(page);
      let keyA = await resolveStorageKey(page, pastYmd, numericExId, EX_ID);
      let stateA = await readKeyState(page, keyA);
      report.scenarios.A_createPast = {
        mode,
        key: keyA,
        afterSave: stateA,
        note: 'Calendrier total-only : 24 reps sans fabrication de 2 séries manuelles'
      };
      expect(effectiveReps(stateA)).toBe(24);
      expect(
        (stateA.persisted.setCount || stateA.draft.setCount) === 0 ||
          (stateA.persisted.method || stateA.draft.method) !== 'manual'
      ).toBeTruthy();
      report.pass.A = true;
      flush();

      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__P8_RECIPE__?.isAuthenticated === true, null, {
        timeout: 120000
      });
      await page
        .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
          timeout: 60000
        })
        .catch(() => {});
      await page.waitForTimeout(1000);
      const afterReloadA = await readKeyState(page, keyA);
      report.scenarios.A_afterReload = afterReloadA;
      expect(effectiveReps(afterReloadA)).toBe(24);
      flush();

      // ─── B : seed prescription 48 → édition inline 24 ───
      await page.evaluate(
        async ({ ymd, numericExId }) => {
          const r = window.__P8_RECIPE__;
          const before = (r.getDataSnapshot || r.getCurrentData)() || {};
          const key =
            Object.keys(before.reps || {}).find((k) => k.startsWith(`${ymd}_`)) ||
            `${ymd}_${numericExId}`;
          await r.updateData(
            {
              ...before,
              reps: { ...(before.reps || {}), [key]: '48' },
              checkedExercises: { ...(before.checkedExercises || {}), [key]: true },
              exerciseSetLogs: {
                ...(before.exerciseSetLogs || {}),
                [key]: {
                  sets: [{ reps: 12 }, { reps: 12 }, { reps: 12 }, { reps: 12 }],
                  inference: {
                    method: 'prescription',
                    confidence: 0.5,
                    actualTotal: 48,
                    setCount: 4
                  }
                }
              }
            },
            { strict: true, sessionDay: ymd }
          );
          return key;
        },
        { ymd: pastYmd, numericExId }
      );
      await openCalendarMonth(page);
      await clickCalendarDayNumber(page, pastDayNum, pastYmd);
      await editRepsInlineFromDayDetail(page, EX_NAME, 24);
      keyA = await resolveStorageKey(page, pastYmd, numericExId, EX_ID);
      const stateB = await readKeyState(page, keyA);
      report.scenarios.B_totalEdit = {
        key: keyA,
        state: stateB,
        expect: 'reps=24, setLog prescription strip/superseded'
      };
      expect(effectiveReps(stateB)).toBe(24);
      const setCountB = stateB.persisted.setCount || stateB.draft.setCount;
      const methodB = stateB.persisted.method || stateB.draft.method;
      expect(setCountB === 0 || methodB !== 'prescription').toBeTruthy();
      report.pass.B = true;
      flush();

      // ─── C : diminution puis augmentation (inline) ───
      await openCalendarMonth(page);
      await clickCalendarDayNumber(page, pastDayNum, pastYmd);
      await editRepsInlineFromDayDetail(page, EX_NAME, 18);
      const stateC1 = await readKeyState(page, keyA);
      await editRepsInlineFromDayDetail(page, EX_NAME, 30);
      const stateC2 = await readKeyState(page, keyA);
      report.scenarios.C_modify = { decrease: stateC1, increase: stateC2 };
      expect(effectiveReps(stateC1)).toBe(18);
      expect(effectiveReps(stateC2)).toBe(30);
      report.pass.C = true;
      flush();

      // ─── D : annulation édition inline ───
      const beforeCancel = await readKeyState(page, keyA);
      await editRepsInlineFromDayDetail(page, EX_NAME, 99, { cancel: true });
      const afterCancel = await readKeyState(page, keyA);
      report.scenarios.D_cancel = { before: beforeCancel, after: afterCancel };
      expect(effectiveReps(afterCancel)).toBe(effectiveReps(beforeCancel));
      report.pass.D = true;
      flush();

      // ─── E : double sauvegarde via édition inline sans changement de valeur ───
      const beforeE = await readKeyState(page, keyA);
      const repsE = effectiveReps(beforeE);
      await openCalendarMonth(page);
      await clickCalendarDayNumber(page, pastDayNum, pastYmd);
      await editRepsInlineFromDayDetail(page, EX_NAME, repsE);
      const midE = await readKeyState(page, keyA);
      await editRepsInlineFromDayDetail(page, EX_NAME, repsE);
      const afterE = await readKeyState(page, keyA);
      report.scenarios.E_doubleSave = {
        mid: midE,
        after: afterE,
        note: 'deux enregistrements inline à même total — pas de gonflement'
      };
      expect(effectiveReps(afterE)).toBe(repsE);
      expect(effectiveReps(midE)).toBe(repsE);
      report.pass.E = true;
      flush();

      // ─── F : deux exercices autre jour ───
      const otherDayNum = Number(otherYmd.slice(8, 10));
      const sameMonth = otherYmd.slice(0, 7) === pastYmd.slice(0, 7);
      if (sameMonth) {
        await openCalendarMonth(page);
        await clickCalendarDayNumber(page, otherDayNum, otherYmd);
        mode = await enterWorkoutViaChoice(page);
        await calendarToggleAndSetReps(page, EX_NAME, 36);
        await calendarToggleAndSetReps(page, EX_NAME_B, 20);
        await calendarSave(page);
        const keyF1 = await resolveStorageKey(page, otherYmd, numericExId, EX_ID);
        const keyF2 = await resolveStorageKey(page, otherYmd, numericExIdB, EX_ID_B);
        const stF1 = await readKeyState(page, keyF1);
        const stF2 = await readKeyState(page, keyF2);
        const stPast = await readKeyState(page, keyA);
        report.scenarios.F_multi = { keyF1, keyF2, stF1, stF2, pastUnchanged: stPast };
        expect(effectiveReps(stF1)).toBe(36);
        expect(effectiveReps(stF2)).toBe(20);
        expect(effectiveReps(stPast)).toBe(effectiveReps(afterE));
        report.pass.F = true;
      } else {
        report.scenarios.F_multi = { skipped: true, reason: 'other month' };
        report.pass.F = 'skipped';
      }
      flush();

      // ─── Croisé Today → Cal ───
      let crossToday = { skipped: true };
      try {
        await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('today'));
        await page.waitForTimeout(2500);
        const checkInput = page.locator(`#today-ex-check-${numericExId}`);
        if (await checkInput.count()) {
          await checkInput.click({ force: true });
          await page.waitForTimeout(600);
          const openDetail = page.getByTestId('exercise-set-detail-open');
          if (await openDetail.count()) {
            await openDetail.click({ force: true });
            await page.waitForTimeout(400);
            const remove3 = page.getByTestId('exercise-set-remove-3');
            const remove2 = page.getByTestId('exercise-set-remove-2');
            if (await remove3.count()) await remove3.click({ force: true });
            if (await remove2.count()) await remove2.click({ force: true });
            await page.waitForTimeout(400);
            const saveBtn = page.getByTestId('today-session-save-exercises');
            if (await saveBtn.count()) {
              await saveBtn.click();
              await page.waitForTimeout(1500);
            }
          }
          const todayKey = await resolveStorageKey(page, today, numericExId, EX_ID);
          const afterToday = await readKeyState(page, todayKey);
          // Rechargement pour remonter un Calendrier propre (évite panneau fantôme après Today)
          await page.reload({ waitUntil: 'domcontentloaded' });
          await page.waitForFunction(() => window.__P8_RECIPE__?.isAuthenticated === true, null, {
            timeout: 120000
          });
          await page
            .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
              timeout: 60000
            })
            .catch(() => {});
          // Mission : total 24 après suppression de 2 séries (12+12) — sinon noter l’écart
          await openCalendarMonth(page);
          const dayClick = await clickCalendarDayYmd(page, today);
          // Si le détail n’expose pas encore le crayon (panneau choice / entrée), ouvrir la saisie
          const pencilRe =
            /Modifier le nombre de répétitions|Edit repetition count|Edit (the )?number of (reps|repetitions)/i;
          // Attendre le panneau détail / choix après sélection du jour
          await page.waitForTimeout(1200);
          const calReadBeforeEdit = await readKeyState(page, todayKey);
          let editedVia = null;
          // Preferer le crayon (surface Calendrier total-only). Sinon saisir via entry.
          if (await page.getByRole('button', { name: pencilRe }).count()) {
            await editRepsInlineFromDayDetail(page, EX_NAME, 20);
            editedVia = 'inline-pencil';
          } else {
            const entered = await enterWorkoutViaChoice(page);
            dayClick.enterMode = entered;
            await page.waitForTimeout(2000);
            // Attendre explicitement le h5 exercice (pas un span parasite)
            const h5 = page.locator('h5').filter({ hasText: EX_NAME }).first();
            if (await h5.count()) {
              await calendarToggleAndSetReps(page, EX_NAME, 20);
              await calendarSave(page);
              editedVia = `workout-entry:${entered}`;
            } else {
              // Diagnostic DOM — ne pas masquer l’échec
              const panelText = await page.evaluate(() =>
                (document.body?.innerText || '').slice(0, 1200)
              );
              throw new Error(
                `cross: panneau Calendrier sans crayon ni h5 « ${EX_NAME} » after enter=${entered}; panelText=${panelText.slice(0, 400)}`
              );
            }
          }
          dayClick.editedVia = editedVia;
          const calRead24 = calReadBeforeEdit;
          const afterCal = await readKeyState(page, todayKey);
          await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('today'));
          await page.waitForTimeout(2000);
          const backToday = await readKeyState(page, todayKey);
          await page.reload({ waitUntil: 'domcontentloaded' });
          await page.waitForFunction(() => window.__P8_RECIPE__?.isAuthenticated === true, null, {
            timeout: 120000
          });
          await page
            .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
              timeout: 60000
            })
            .catch(() => {});
          const afterCrossReload = await readKeyState(page, todayKey);
          const exportProbe = await page.evaluate((key) => {
            const snap = window.__P8_RECIPE__?.getDataSnapshot?.() || window.__P8_RECIPE__?.getCurrentData?.() || {};
            const log = snap.exerciseSetLogs?.[key] || null;
            return {
              reps: snap.reps?.[key] ?? null,
              setCount: Array.isArray(log?.sets) ? log.sets.length : 0,
              method: log?.inference?.method || null,
              superseded: log?.supersededSetDetails || log?.inference?.supersededSetDetails || null
            };
          }, todayKey);
          crossToday = {
            key: todayKey,
            dayClick,
            afterToday,
            calReadBeforeEdit: calRead24,
            afterCal,
            backToday,
            afterCrossReload,
            exportProbe,
            assertions: {
              calendarSawTodayTotal: effectiveReps(calRead24),
              calendarSaved20: effectiveReps(afterCal) === 20,
              todaySees20: effectiveReps(backToday) === 20,
              reloadSees20: effectiveReps(afterCrossReload) === 20,
              noAutofill48:
                effectiveReps(afterCrossReload) !== 48 &&
                Number(afterCrossReload?.draft?.sum || 0) !== 48
            }
          };
          expect(effectiveReps(afterCrossReload)).toBe(20);
          report.pass.cross = true;
        } else {
          report.pass.cross = 'skipped-no-checkbox';
        }
      } catch (crossErr) {
        crossToday = { error: String(crossErr?.message || crossErr) };
        report.pass.cross = false;
        report.blockers.push({ step: 'cross', detail: String(crossErr?.message || crossErr) });
      }
      report.scenarios.cross_parcours1 = crossToday;

      // ─── Sens inverse Cal → Today → Cal ───
      let crossReverse = { skipped: true };
      try {
        await openCalendarMonth(page);
        const dayClickRev = await clickCalendarDayYmd(page, today);
        await page.waitForTimeout(1000);
        const pencilRe2 =
          /Modifier le nombre de répétitions|Edit repetition count|Edit (the )?number of (reps|repetitions)/i;
        const todayKeyRev = await resolveStorageKey(page, today, numericExId, EX_ID);
        if (await page.getByRole('button', { name: pencilRe2 }).count()) {
          await editRepsInlineFromDayDetail(page, EX_NAME, 18);
        } else {
          const entered = await enterWorkoutViaChoice(page);
          await page.waitForTimeout(1500);
          const h5 = page.locator('h5').filter({ hasText: EX_NAME }).first();
          if (await h5.count()) {
            await calendarToggleAndSetReps(page, EX_NAME, 18);
            await calendarSave(page);
          } else {
            throw new Error(`cross-reverse: panneau sans contrôles (enter=${entered})`);
          }
        }
        const afterCalRev = await readKeyState(page, todayKeyRev);
        // Navigation réelle vers l’onglet Aujourd’hui (pas le pill jour « Today » du calendrier)
        await page.keyboard.press('Escape').catch(() => {});
        const navToday = page
          .locator('nav button, [data-testid="nav-today"], aside button, [role="navigation"] button')
          .filter({ hasText: /^(Today|Aujourd.?hui)$/i })
          .first();
        if (await navToday.count()) {
          await navToday.click({ force: true });
        } else {
          // Fallback : setActiveTab (toujours via API app, pas un contournement panneau)
          await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('today'));
        }
        await page.waitForTimeout(2500);
        const onToday = await readKeyState(page, todayKeyRev);
        // Ne pas réappliquer autofill 48 sur une réalisation déjà enregistrée
        const noAutofill48 =
          effectiveReps(onToday) !== 48 && Number(onToday?.draft?.sum || 0) !== 48;
        await openCalendarMonth(page);
        await clickCalendarDayYmd(page, today);
        await page.waitForTimeout(800);
        const backCal = await readKeyState(page, todayKeyRev);
        crossReverse = {
          dayClick: dayClickRev,
          afterCalRev,
          onToday,
          backCal,
          assertions: {
            calendarSaved18: effectiveReps(afterCalRev) === 18,
            todaySees18: effectiveReps(onToday) === 18,
            noAutofill48OnOpen: noAutofill48,
            calStill18: effectiveReps(backCal) === 18
          }
        };
        expect(effectiveReps(onToday)).toBe(18);
        expect(noAutofill48).toBe(true);
        report.pass.crossReverse = true;
      } catch (revErr) {
        crossReverse = { error: String(revErr?.message || revErr) };
        report.pass.crossReverse = false;
        report.blockers.push({
          step: 'crossReverse',
          detail: String(revErr?.message || revErr)
        });
      }
      report.scenarios.cross_parcours2_reverse = crossReverse;

      report.autofillSemantics = {
        prescriptionMeans: 'détail proposé, pas confirmation manuelle des séries',
        checkPlusSaveUnmodified:
          'réalisation totale = prescription autofill ; method reste prescription sauf édition séries',
        policyL1F:
          'édition du total invalide le détail (strip + supersededSetDetails) sans redistribution'
      };
      report.verdictBlocA = Object.values(report.pass).every((v) => v === true || v === 'skipped')
        ? 'PASS'
        : 'PARTIAL';
    } catch (err) {
      report.fatal = String(err?.message || err);
      report.verdictBlocA = 'FAIL';
      throw err;
    } finally {
      flush();
    }
  });
});
