import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Recette navigateur isolée APE — parcours vertical UI.
 * Profil synthétique uniquement (jamais le profil réel utilisateur).
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '../../diagnostics/ape-baseline/recette');
const EX_ID = 91001;
const USER = {
  username: `ape_vert_${Date.now().toString(36)}`,
  password: 'ApeVert!99'
};

mkdirSync(OUT_DIR, { recursive: true });

function mondayDates() {
  return {
    mon: ['2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09'],
    fri: ['2026-10-09', '2026-10-16', '2026-10-23', '2026-10-30', '2026-11-06', '2026-11-13']
  };
}

async function bootIsolatedSession(page) {
  await page.addInitScript(() => {
    window.__P8_RECIPE_ENABLE__ = true;
    window.__f70iPub = [];
    window.__APE_RECETTE__ = { events: [] };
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
              : `ape_${Date.now()}`;
          const salt = generateSalt(16);
          const passwordHash = await hashPassword(password, salt);
          const now = new Date().toISOString();
          const created = await createUser({
            id,
            username,
            firstName: 'APE',
            lastName: 'Vert',
            email: `${username}@ape.local`,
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
  if (!seeded) throw new Error('boot failed');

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

test.describe('APE recette verticale isolée', () => {
  test('4×5 → 5×5 → proposition → edit 4×6 lundi → Programme + durable + P3.4 + reload', async ({
    page
  }) => {
    test.setTimeout(300000);
    const report = {
      profile: 'playwright-isolated-ape',
      personalChrome: false,
      startedAt: new Date().toISOString(),
      steps: {},
      dom: {},
      storage: {},
      business: {},
      failures: []
    };

    const user = await bootIsolatedSession(page);
    report.steps.boot = { ok: true, user: user.username };

    const dates = mondayDates();

    await page.evaluate(
      async ({ exId, mon, fri }) => {
        const r = window.__P8_RECIPE__;
        const program = {
          id: 'ape_vert_prog',
          name: 'APE Vert Isolé',
          status: 'active',
          startDate: '2026-10-01T00:00:00.000Z',
          updatedAt: new Date().toISOString(),
          schedule: {
            lundi: {
              name: 'Lundi',
              exercises: [
                {
                  id: exId,
                  storageId: exId,
                  originalId: exId,
                  name: 'Squat APE',
                  series: '4×5',
                  type: 'standard'
                }
              ]
            },
            vendredi: {
              name: 'Vendredi',
              exercises: [
                {
                  id: exId,
                  storageId: exId,
                  originalId: exId,
                  name: 'Squat APE',
                  series: '4×5',
                  type: 'standard'
                }
              ]
            }
          }
        };
        r.setPrograms([program]);
        r.setActiveProgram(program);
        if (typeof r.persistProgramsPartial === 'function') {
          await Promise.resolve(
            r.persistProgramsPartial({ programs: [program], activeProgram: program })
          );
        }

        const checkedExercises = {};
        const reps = {};
        const exerciseSetLogs = {};
        const all = [...mon, ...fri];
        for (const d of all) {
          const key = `${d}_${exId}`;
          checkedExercises[key] = true;
          const isPlanRespect = d === '2026-10-19';
          const setCount = isPlanRespect ? 4 : 5;
          const perSet = 5;
          reps[key] = setCount * perSet;
          exerciseSetLogs[key] = {
            sets: Array.from({ length: setCount }, () => ({ reps: perSet })),
            sourceSlotId: mon.includes(d) ? 'slot:lundi|main' : 'slot:vendredi|main',
            inference: { method: 'manual', confidence: 1 }
          };
        }

        const base = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
        await r.updateData(
          {
            ...base,
            checkedExercises,
            reps,
            exerciseSetLogs,
            exerciseDisplayNames: { [exId]: 'Squat APE', [String(exId)]: 'Squat APE' },
            id: 'ape-vert-seed'
          },
          { strict: true, skipCloud: true }
        );
      },
      { exId: EX_ID, mon: dates.mon, fri: dates.fri }
    );
    report.steps.seedProgramAndHistory = { ok: true };

    // Eval APE puis persistance mémoire (chemin post-save, pas commit mutation programme)
    const evalResult = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      const program = r.getActiveProgram?.();
      const workoutData = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
      const { evaluateApeAfterConfirmedSave } = await import(
        '/src/utils/sport/ape/apeEvaluateAfterSave.js'
      );
      const { APE_MEMORY_KEY } = await import('/src/utils/sport/ape/apeDecisionStore.js');
      const result = evaluateApeAfterConfirmedSave({
        workoutData,
        program,
        sessionDay: '2026-11-13'
      });
      const next = result.workoutData || {
        ...workoutData,
        [APE_MEMORY_KEY]: result.workoutData?.[APE_MEMORY_KEY]
      };
      await r.updateData(next, { strict: true, skipCloud: true });
      if (typeof r.flushPendingSaveNow === 'function') {
        await r.flushPendingSaveNow();
      }
      const verify = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
      const props = Object.values(verify?.[APE_MEMORY_KEY]?.proposals || {});
      return {
        proposalCount: result?.proposals?.length || 0,
        memoryProposalCount: props.length,
        statuses: props.map((p) => p.status),
        skipped: result?.skipped || [],
        memoryKey: APE_MEMORY_KEY
      };
    });
    report.steps.proposalEval = evalResult;
    expect(evalResult.proposalCount, 'moteur doit publier ≥1 proposition').toBeGreaterThanOrEqual(1);
    expect(evalResult.memoryProposalCount, 'mémoire APE persistée').toBeGreaterThanOrEqual(1);

    await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
    await page.waitForTimeout(2000);

    // Forcer un re-render Today si besoin
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('navStorageKeyUpdated', {
          detail: { key: 'activeTab', value: 'today' }
        })
      );
    });
    await page.waitForTimeout(1000);

    const panel = page.locator('[data-ape-panel="true"]');
    let panelVisible = false;
    try {
      await panel.waitFor({ state: 'visible', timeout: 30000 });
      panelVisible = true;
    } catch {
      // Diagnostic DOM
      const diag = await page.evaluate(() => {
        const r = window.__P8_RECIPE__;
        const d = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
        return {
          activeTab: localStorage.getItem('momentum.activeTab'),
          proposalCount: Object.keys(d?.apeDecisionMemory?.proposals || {}).length,
          bodyHasAdaptation: /Adaptation|proposition/i.test(document.body?.innerText || ''),
          apePanelCount: document.querySelectorAll('[data-ape-panel]').length
        };
      });
      report.failures.push({ panel_not_visible: diag });
      writeFileSync(join(OUT_DIR, 'APE-VERTICAL-RECETTE.json'), JSON.stringify({ ...report, diag }, null, 2));
      await page.screenshot({ path: join(OUT_DIR, 'ape-vertical-no-panel.png'), fullPage: true });
    }
    report.dom.panelVisible = panelVisible;
    expect(panelVisible, 'panneau APE DOM visible après mémoire persistée').toBe(true);

    await panel.locator('.ape-panel__summary').first().click();
    await page.waitForTimeout(400);

    const setsSelect = panel.locator('.ape-panel__editor select').nth(1);
    await setsSelect.selectOption('4');
    const repsSelect = panel.locator('.ape-panel__editor select').nth(2);
    await repsSelect.selectOption('6');

    const targetLabels = panel.locator('.ape-panel__targets .ape-panel__check');
    const count = await targetLabels.count();
    for (let i = 0; i < count; i += 1) {
      const label = targetLabels.nth(i);
      const text = await label.innerText();
      if (/formats distincts/i.test(text)) continue;
      const box = label.locator('input[type="checkbox"]');
      if (/lundi/i.test(text)) await box.check();
      else if (/vendredi/i.test(text)) await box.uncheck();
    }

    report.dom.diffBeforeConfirm = await panel.locator('[data-ape-diff="true"]').innerText();
    await panel.locator('[data-ape-accept="true"]').click();
    await page.waitForTimeout(3000);
    report.steps.uiConfirm = { ok: true };

    const storageAfter = await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      if (typeof r.flushPendingSaveNow === 'function') await r.flushPendingSaveNow();
      const prog = r.getActiveProgram?.();
      const d = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
      const { getProgramRevisionLog } = await import('/src/utils/programRevisionJournalP34.js');
      const log = getProgramRevisionLog(d);
      return {
        mon: prog?.schedule?.lundi?.exercises?.[0]?.series || null,
        fri: prog?.schedule?.vendredi?.exercises?.[0]?.series || null,
        revisionCount: log.revisions?.length || 0,
        revisions: (log.revisions || []).slice(-3).map((rev) => ({
          id: rev.id || rev.revisionId,
          at: rev.at,
          effectiveFrom: rev.effectiveFrom || rev.applicabilityDate || null,
          origin: rev.origin || rev.source || rev.kind || null
        })),
        apeOps: Object.values(d?.apeDecisionMemory?.operations || {}).slice(-3),
        proposalStatuses: Object.values(d?.apeDecisionMemory?.proposals || {}).map((p) => ({
          id: p.id,
          status: p.status
        })),
        decisions: Object.keys(d?.apeDecisionMemory?.decisions || {}).length
      };
    });
    report.storage = storageAfter;
    report.business.mondayIs4x6 = storageAfter.mon === '4×6' || storageAfter.mon === '4x6';
    report.business.fridayRemains4x5 =
      storageAfter.fri === '4×5' || storageAfter.fri === '4x5';

    await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('programs'));
    await page.waitForTimeout(1500);
    const bodyText = await page.locator('body').innerText();
    report.dom.programTabHas4x6 = /4\s*[×x]\s*6/.test(bodyText);
    report.dom.programTabHas4x5 = /4\s*[×x]\s*5/.test(bodyText);
    await page.screenshot({
      path: join(OUT_DIR, 'ape-vertical-programme.png'),
      fullPage: false
    });

    await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      if (typeof r.flushPendingSaveNow === 'function') await r.flushPendingSaveNow();
    });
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
      const r = window.__P8_RECIPE__;
      const prog = r.getActiveProgram?.();
      const d = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
      const histKeys = Object.keys(d.checkedExercises || {}).filter((k) => k.includes('91001'));
      return {
        mon: prog?.schedule?.lundi?.exercises?.[0]?.series || null,
        fri: prog?.schedule?.vendredi?.exercises?.[0]?.series || null,
        historyPreserved: histKeys.length,
        sampleHistory: histKeys.slice(0, 4),
        journalRevisions: (d.programRevisionLog?.revisions || []).length
      };
    });
    report.storage.afterReload = afterReload;
    report.business.reloadMonday4x6 =
      afterReload.mon === '4×6' || afterReload.mon === '4x6';
    report.business.reloadFriday4x5 =
      afterReload.fri === '4×5' || afterReload.fri === '4x5';
    report.business.oldRealizationsPreserved = afterReload.historyPreserved >= 8;

    report.endedAt = new Date().toISOString();
    report.verdict = {
      panel: report.dom.panelVisible,
      mondayEdited: report.business.mondayIs4x6 || report.business.reloadMonday4x6,
      fridayUntouched: report.business.fridayRemains4x5 || report.business.reloadFriday4x5,
      historyOk: report.business.oldRealizationsPreserved,
      journalTouched:
        (report.storage.revisionCount || 0) > 0 || (afterReload.journalRevisions || 0) > 0
    };

    writeFileSync(join(OUT_DIR, 'APE-VERTICAL-RECETTE.json'), JSON.stringify(report, null, 2));

    expect(
      report.business.mondayIs4x6 || report.business.reloadMonday4x6,
      'lundi 4×6 après confirm UI'
    ).toBe(true);
    expect(
      report.business.fridayRemains4x5 || report.business.reloadFriday4x5,
      'vendredi reste 4×5'
    ).toBe(true);
    expect(report.business.oldRealizationsPreserved, 'historique préservé').toBe(true);
  });
});
