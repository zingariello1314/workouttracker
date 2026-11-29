import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Recette navigateur isolée — journal durable après 2 corrections + 2 reloads + as-of.
 * Réutilise le boot robuste de la recette P8. Aucune donnée personnelle.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIAG = join(__dirname, '../../diagnostics/p8-journal-asof-reload.json');

const USER = {
  username: `p8journal_${Date.now().toString(36)}`,
  password: 'P8Journal!99'
};

async function bootIsolatedSession(page) {
  await page.addInitScript(() => {
    window.__P8_RECIPE_ENABLE__ = true;
  });
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(2000);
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
              : `p8j_${Date.now()}`;
          const salt = generateSalt(16);
          const passwordHash = await hashPassword(password, salt);
          const now = new Date().toISOString();
          const created = await createUser({
            id,
            username,
            firstName: 'P8',
            lastName: 'Journal',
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
  await page
    .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
      timeout: 60000
    })
    .catch(() => {});

  return seeded;
}

test.describe('P8 journal as-of reload (isolé)', () => {
  test('deux corrections → reloads → as-of reconstruisible', async ({ page }) => {
    test.setTimeout(300000);
    const report = {
      startedAt: new Date().toISOString(),
      personalDataTouched: false
    };

    const seeded = await bootIsolatedSession(page);
    report.userId = seeded.id;

    await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      await r.updateData(
        {
          reps: { '2026-10-20_exA': 30 },
          checkedExercises: { '2026-10-20_exA': true },
          trainingPrefs: {},
          exerciseDisplayNames: { exA: 'Pompes Journal' }
        },
        { strict: true }
      );
    });
    await page.waitForTimeout(800);
    const seededReps = await page.evaluate(() => {
      const d = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)() || {};
      return Number(d.reps?.['2026-10-20_exA'] || 0);
    });
    expect(seededReps).toBe(30);

    const c1 = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      const get = () => (r.getDataSnapshot || r.getCurrentData)() || {};
      const before = get();
      const prevReps = Number(before.reps?.['2026-10-20_exA'] || 0);
      await r.updateData(
        {
          ...before,
          reps: { ...(before.reps || {}), '2026-10-20_exA': 36 },
          checkedExercises: { ...(before.checkedExercises || {}), '2026-10-20_exA': true }
        },
        { strict: true, sessionDay: '2026-10-20' }
      );
      await new Promise((res) => setTimeout(res, 500));
      const after = get();
      const last = (after.sportEventJournal?.entries || []).slice(-1)[0] || null;
      return {
        prevReps,
        reps: Number(after.reps?.['2026-10-20_exA']),
        journalLen: after.sportEventJournal?.entries?.length || 0,
        beforeValue: last?.beforeValue ?? null,
        afterValue: last?.afterValue ?? null,
        knownAt: last?.knownAt || null,
        eventTime: last?.eventTime || null
      };
    });
    report.correction1 = c1;
    expect(c1.prevReps).toBe(30);
    expect(c1.reps).toBe(36);
    expect(c1.journalLen).toBeGreaterThanOrEqual(1);
    expect(c1.beforeValue).toBe(30);
    expect(c1.afterValue).toBe(36);

    await page.reload({ waitUntil: 'domcontentloaded' });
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

    const afterReload1 = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      const d = (r.getDataSnapshot || r.getCurrentData)() || {};
      const { materializeSnapshotAsOf, repsKnownAt } = await import(
        '/src/utils/sport/p8SportEventJournal.js'
      );
      const entry = (d.sportEventJournal?.entries || []).find(
        (e) => e.storageKey === '2026-10-20_exA'
      );
      const asOfBefore = repsKnownAt(d, '2026-10-20_exA', '2026-10-01');
      // Cutoff = jour de knownAt de la 1re entrée → aprèsValue attendue
      const knownDay = String(entry?.knownAt || '').slice(0, 10);
      const asOfOnKnown = knownDay ? repsKnownAt(d, '2026-10-20_exA', knownDay) : null;
      const asOfAfter = materializeSnapshotAsOf(d, '2099-01-01');
      return {
        current: Number(d.reps?.['2026-10-20_exA'] || 0),
        journalLen: d.sportEventJournal?.entries?.length || 0,
        entryBefore: entry?.beforeValue ?? null,
        entryAfter: entry?.afterValue ?? null,
        entryKnownAt: entry?.knownAt || null,
        entryEventTime: entry?.eventTime || null,
        asOfBefore: asOfBefore.value,
        asOfBeforeReason: asOfBefore.reason,
        asOfOnKnown: asOfOnKnown?.value ?? null,
        asOfCurrent: Number(asOfAfter.snapshot.reps?.['2026-10-20_exA'] || 0)
      };
    });
    report.afterReload1 = afterReload1;
    expect(afterReload1.current).toBe(36);
    expect(afterReload1.journalLen).toBeGreaterThan(0);
    expect(afterReload1.entryEventTime).toBeTruthy();
    expect(afterReload1.entryKnownAt).toBeTruthy();
    expect(afterReload1.entryAfter).toBe(36);
    // beforeValue doit survivre au reload (cause racine passe 1 + metadata).
    expect(afterReload1.entryBefore).toBe(30);
    expect(afterReload1.asOfBefore).toBe(30);
    expect(afterReload1.asOfOnKnown).toBe(36);
    expect(afterReload1.asOfCurrent).toBe(36);

    const c2 = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      const get = () => (r.getDataSnapshot || r.getCurrentData)() || {};
      const before = get();
      await r.updateData(
        {
          ...before,
          reps: { ...(before.reps || {}), '2026-10-20_exA': 40 }
        },
        { strict: true, sessionDay: '2026-10-20' }
      );
      await new Promise((res) => setTimeout(res, 500));
      const after = get();
      return {
        reps: Number(after.reps?.['2026-10-20_exA']),
        journalLen: after.sportEventJournal?.entries?.length || 0
      };
    });
    report.correction2 = c2;
    expect(c2.reps).toBe(40);
    expect(c2.journalLen).toBeGreaterThanOrEqual(2);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () =>
        window.__P8_RECIPE__?.isAuthenticated === true &&
        typeof window.__P8_RECIPE__?.getDataSnapshot === 'function',
      null,
      { timeout: 120000 }
    );
    await page
      .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
        timeout: 60000
      })
      .catch(() => {});

    const afterReload2 = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      const d = (r.getDataSnapshot || r.getCurrentData)() || {};
      const { materializeSnapshotAsOf, repsKnownAt } = await import(
        '/src/utils/sport/p8SportEventJournal.js'
      );
      const v0 = repsKnownAt(d, '2026-10-20_exA', '2026-10-01');
      const k1 = String(d.sportEventJournal?.entries?.[0]?.knownAt || '').slice(0, 10);
      const mid = materializeSnapshotAsOf(d, k1);
      const now = materializeSnapshotAsOf(d, '2099-01-01');
      return {
        current: Number(d.reps?.['2026-10-20_exA'] || 0),
        journalLen: d.sportEventJournal?.entries?.length || 0,
        v0: v0.value,
        v1: Number(mid.snapshot.reps?.['2026-10-20_exA'] || 0),
        v2: Number(now.snapshot.reps?.['2026-10-20_exA'] || 0),
        noDuplicateKeys: Object.keys(d.reps || {}).filter((k) => k.startsWith('2026-10-20_exA'))
          .length
      };
    });
    report.afterReload2 = afterReload2;
    expect(afterReload2.current).toBe(40);
    expect(afterReload2.journalLen).toBeGreaterThanOrEqual(2);
    expect(afterReload2.v0).toBe(30);
    expect(afterReload2.v1).toBe(36);
    expect(afterReload2.v2).toBe(40);
    expect(afterReload2.noDuplicateKeys).toBe(1);

    report.finishedAt = new Date().toISOString();
    report.verdict = {
      journalDurable: afterReload2.journalLen >= 2,
      asOfChainOk: afterReload2.v0 === 30 && afterReload2.v1 === 36 && afterReload2.v2 === 40
    };

    mkdirSync(dirname(DIAG), { recursive: true });
    writeFileSync(DIAG, JSON.stringify(report, null, 2), 'utf8');
  });
});
