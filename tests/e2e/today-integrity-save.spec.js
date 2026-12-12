import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Parcours réel Sport → Aujourd’hui : séries seules puis Enregistrer.
 * Profil synthétique + IndexedDB isolée (jamais la base personnelle).
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '../../diagnostics/today-integrity');
mkdirSync(OUT_DIR, { recursive: true });

const DAY = '2026-12-11'; // vendredi
const IDS = {
  prono: 91011,
  supi: 91012,
  hyper: 91013
};

function freshUser() {
  return {
    username: `ti_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    password: 'TodayInt!99'
  };
}

async function dismissBootOverlay(page) {
  for (let i = 0; i < 40; i += 1) {
    const state = await page.evaluate(() => {
      const unlock = [...document.querySelectorAll('button')].find((b) =>
        /Unlock the app|Déverrouillez l.?app/i.test(
          `${b.getAttribute('aria-label') || ''} ${b.textContent || ''}`
        )
      );
      return { hasUnlock: Boolean(unlock), unlockDisabled: unlock ? Boolean(unlock.disabled) : null };
    });
    if (!state.hasUnlock) return;
    if (state.unlockDisabled === false) {
      await page
        .getByRole('button', { name: /Unlock the app|Déverrouillez l.?app/i })
        .click({ force: true })
        .catch(() => {});
      await page.waitForTimeout(600);
      continue;
    }
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => {
    document.querySelectorAll('div.fixed.inset-0').forEach((el) => {
      const z = Number(getComputedStyle(el).zIndex);
      if (z >= 10000) el.remove();
    });
  });
}

async function bootIsolated(page) {
  const user = freshUser();
  await page.addInitScript(() => {
    window.__P8_RECIPE_ENABLE__ = true;
  });
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__) || Boolean(window.__P8_RECIPE__),
    null,
    { timeout: 120000 }
  );

  await page.evaluate(async ({ username, password }) => {
    const { generateSalt, hashPassword } = await import('/src/utils/authCrypto.js');
    const { createUser, getUserByUsername } = await import('/src/utils/authIndexedDB.js');
    let existing = await getUserByUsername(username);
    if (!existing) {
      const id = crypto.randomUUID();
      const salt = generateSalt(16);
      const passwordHash = await hashPassword(password, salt);
      const now = new Date().toISOString();
      await createUser({
        id,
        username,
        firstName: 'TI',
        lastName: 'Isolé',
        email: `${username}@ti.local`,
        emailVerified: true,
        passwordSalt: salt,
        passwordHash,
        avatarId: null,
        createdAt: now,
        updatedAt: now
      });
    }
    const login = await window.__P8_AUTH__.login({ username, password, rememberMe: true });
    if (!login?.success) throw new Error(`login: ${login?.error || 'fail'}`);
  }, user);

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
  await dismissBootOverlay(page);
  return user;
}

async function seedFridaySession(page) {
  await page.evaluate(
    async ({ day, ids }) => {
      const r = window.__P8_RECIPE__;
      const program = {
        id: 'ti_integrity_prog',
        name: 'TI Integrity',
        status: 'active',
        startDate: '2026-10-01T00:00:00.000Z',
        updatedAt: new Date().toISOString(),
        schedule: {
          vendredi: {
            name: 'Vendredi',
            exercises: [
              {
                id: ids.prono,
                storageId: ids.prono,
                originalId: ids.prono,
                name: 'Tractions pronation',
                series: '4×5',
                type: 'reps'
              },
              {
                id: ids.supi,
                storageId: ids.supi,
                originalId: ids.supi,
                name: 'Tractions supination',
                series: '3×5',
                type: 'reps'
              },
              {
                id: ids.hyper,
                storageId: ids.hyper,
                originalId: ids.hyper,
                name: 'Hyperextension',
                series: '4×12',
                type: 'reps'
              }
            ]
          }
        }
      };
      await r.setPrograms([program]);
      await r.setActiveProgram(program);

      const prev = r.getDataSnapshot?.() || {};
      const keyProno = `${day}_${ids.prono}`;
      const keySupi = `${day}_${ids.supi}`;
      const keyHyper = `${day}_${ids.hyper}`;
      // Mémoire weekday (autofill) : vendredi précédent
      const prevFri = '2026-12-04';
      const seeded = {
        ...prev,
        checkedExercises: {
          ...(prev.checkedExercises || {}),
          [`${prevFri}_${ids.prono}`]: true,
          [`${prevFri}_${ids.supi}`]: true,
          [`${prevFri}_${ids.hyper}`]: true
        },
        reps: {
          ...(prev.reps || {}),
          [`${prevFri}_${ids.prono}`]: '20',
          [`${prevFri}_${ids.supi}`]: '19',
          [`${prevFri}_${ids.hyper}`]: '48'
        },
        exerciseSetLogs: { ...(prev.exerciseSetLogs || {}) },
        exerciseDisplayNames: {
          ...(prev.exerciseDisplayNames || {}),
          [String(ids.prono)]: 'Tractions pronation',
          [String(ids.supi)]: 'Tractions supination',
          [String(ids.hyper)]: 'Hyperextension'
        }
      };
      await r.updateData(seeded, { strict: true, skipCloud: true });
      r.changeSessionCalendarDate?.(new Date(`${day}T12:00:00`));
      r.setActiveTab?.('today');
      return { keyProno, keySupi, keyHyper };
    },
    { day: DAY, ids: IDS }
  );
  await page.waitForTimeout(800);
}

async function readKeys(page) {
  return page.evaluate(
    ({ day, ids }) => {
      const d = window.__P8_RECIPE__?.getDataSnapshot?.() || {};
      const live =
        typeof window.__P8_RECIPE__?.getCurrentData === 'function'
          ? window.__P8_RECIPE__.getCurrentData()
          : d;
      const pick = (id) => {
        const key = `${day}_${id}`;
        const sets = live?.exerciseSetLogs?.[key]?.sets || [];
        return {
          key,
          reps: live?.reps?.[key] ?? null,
          setCount: sets.length,
          setsSum: sets.reduce((s, x) => s + (Number(x?.reps) || 0), 0),
          checked: live?.checkedExercises?.[key] === true
        };
      };
      return {
        prono: pick(ids.prono),
        supi: pick(ids.supi),
        hyper: pick(ids.hyper),
        dirty: window.__P8_RECIPE__?.getSessionCommitDirty?.() || null
      };
    },
    { day: DAY, ids: IDS }
  );
}

test.describe('Today integrity — save après séries', () => {
  test('séries seules puis Enregistrer conserve 30/20/48 (IDB isolée)', async ({ page }) => {
    const report = {
      generatedAt: new Date().toISOString(),
      day: DAY,
      steps: [],
      error: null
    };

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        report.steps.push({ consoleError: msg.text().slice(0, 500) });
      }
    });
    page.on('pageerror', (err) => {
      report.error = { message: err.message, stack: String(err.stack || '').slice(0, 2000) };
    });

    try {
      await bootIsolated(page);
      await seedFridaySession(page);
      report.steps.push({ boot: 'ok', afterSeed: await readKeys(page) });

      // Coche + autofill via API draft (même writers que l’UI)
      await page.evaluate(
        async ({ day, ids }) => {
          const r = window.__P8_RECIPE__;
          const d = r.getCurrentData?.() || r.getDataSnapshot?.() || {};
          const next = {
            ...d,
            checkedExercises: { ...(d.checkedExercises || {}) },
            reps: { ...(d.reps || {}) },
            exerciseSetLogs: { ...(d.exerciseSetLogs || {}) }
          };
          const apply = (id, autofill) => {
            const key = `${day}_${id}`;
            next.checkedExercises[key] = true;
            next.reps[key] = String(autofill);
          };
          apply(ids.prono, 20);
          apply(ids.supi, 19);
          apply(ids.hyper, 48);
          r.updateTempExerciseData?.(next);
          r.changeSessionCalendarDate?.(new Date(`${day}T12:00:00`));
          r.setActiveTab?.('today');
        },
        { day: DAY, ids: IDS }
      );
      await page.waitForTimeout(400);
      report.steps.push({ afterAutofill: await readKeys(page) });

      // Chronologie vidéo : séries manuelles sans retaper le total
      await page.evaluate(
        async ({ day, ids }) => {
          const { applyExerciseSetLog } = await import('/src/utils/exerciseSetLogUtils.js');
          const { SET_INFERENCE_METHOD } = await import('/src/utils/sport/exerciseSetInference.js');
          const r = window.__P8_RECIPE__;
          let data = r.getCurrentData?.() || r.getDataSnapshot?.() || {};
          const manual = (key, repsList) =>
            applyExerciseSetLog(
              data,
              key,
              repsList.map((reps) => ({ reps })),
              {
                inferenceMeta: {
                  method: SET_INFERENCE_METHOD.MANUAL,
                  confidence: 1,
                  actualTotal: repsList.reduce((a, b) => a + b, 0),
                  setCount: repsList.length
                }
              }
            );
          data = manual(`${day}_${ids.prono}`, [5, 5, 5, 5, 5, 5]);
          r.updateTempExerciseData?.(data, {
            silent: true,
            exerciseId: String(ids.prono),
            storageKey: `${day}_${ids.prono}`,
            origin: 'e2e_sets'
          });
          data = r.getCurrentData?.() || data;
          data = manual(`${day}_${ids.supi}`, [5, 5, 5, 5]);
          r.updateTempExerciseData?.(data, {
            silent: true,
            exerciseId: String(ids.supi),
            storageKey: `${day}_${ids.supi}`,
            origin: 'e2e_sets'
          });
        },
        { day: DAY, ids: IDS }
      );
      await page.waitForTimeout(200);
      const beforeSave = await readKeys(page);
      report.steps.push({ beforeSave });
      expect(String(beforeSave.prono.reps)).toBe('30');
      expect(beforeSave.prono.setCount).toBe(6);
      expect(String(beforeSave.supi.reps)).toBe('20');
      expect(String(beforeSave.hyper.reps)).toBe('48');

      // Enregistrer via le même chemin que le bouton
      const saveResult = await page.evaluate(async () => {
        const r = window.__P8_RECIPE__;
        try {
          await r.saveExerciseChanges?.();
          return { ok: true };
        } catch (e) {
          return {
            ok: false,
            message: String(e?.message || e),
            stack: String(e?.stack || '').slice(0, 2000)
          };
        }
      });
      report.steps.push({ saveResult });
      expect(saveResult.ok, `save failed: ${saveResult.message}`).toBe(true);

      await page.waitForTimeout(500);
      const afterSave = await readKeys(page);
      report.steps.push({ afterSave });
      expect(String(afterSave.prono.reps)).toBe('30');
      expect(afterSave.prono.setCount).toBe(6);
      expect(String(afterSave.supi.reps)).toBe('20');
      expect(String(afterSave.hyper.reps)).toBe('48');

      // Relecture « IDB » via reload + snapshot
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(() => window.__P8_RECIPE__?.isAuthenticated === true, null, {
        timeout: 120000
      });
      await page
        .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
          timeout: 60000
        })
        .catch(() => {});
      await dismissBootOverlay(page);
      await page.evaluate(
        ({ day }) => {
          window.__P8_RECIPE__?.changeSessionCalendarDate?.(new Date(`${day}T12:00:00`));
          window.__P8_RECIPE__?.setActiveTab?.('today');
        },
        { day: DAY }
      );
      await page.waitForTimeout(800);
      const afterReload = await readKeys(page);
      report.steps.push({ afterReload });
      expect(String(afterReload.prono.reps)).toBe('30');
      expect(afterReload.prono.setCount).toBe(6);
      expect(String(afterReload.supi.reps)).toBe('20');
      expect(String(afterReload.hyper.reps)).toBe('48');

      // Navigation autre date puis retour
      await page.evaluate(() => {
        window.__P8_RECIPE__?.changeSessionCalendarDate?.(new Date('2026-12-12T12:00:00'));
      });
      await page.waitForTimeout(400);
      await page.evaluate(
        ({ day }) => {
          window.__P8_RECIPE__?.changeSessionCalendarDate?.(new Date(`${day}T12:00:00`));
        },
        { day: DAY }
      );
      await page.waitForTimeout(400);
      const afterNav = await readKeys(page);
      report.steps.push({ afterNav });
      expect(String(afterNav.prono.reps)).toBe('30');
      expect(String(afterNav.hyper.reps)).toBe('48');

      report.verdict = 'PASS';
    } catch (e) {
      report.verdict = 'FAIL';
      report.error = report.error || {
        message: String(e?.message || e),
        stack: String(e?.stack || '').slice(0, 2000)
      };
      throw e;
    } finally {
      writeFileSync(
        join(OUT_DIR, 'E2E_SETS_ONLY_SAVE.json'),
        JSON.stringify(report, null, 2),
        'utf8'
      );
    }
  });
});
