import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Recette navigateur isolée APE — assertions métier strictes.
 * Profil synthétique uniquement.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '../../diagnostics/ape-baseline/recette');
const EX_ID = 91001;
const EX_NAME = 'Tractions pronation';

function freshUser(prefix = 'ape_vert') {
  return {
    username: `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    password: 'ApeVert!99'
  };
}

mkdirSync(OUT_DIR, { recursive: true });

function mondayDates() {
  return {
    mon: ['2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09'],
    fri: ['2026-10-09', '2026-10-16', '2026-10-23', '2026-10-30', '2026-11-06', '2026-11-13']
  };
}

function fingerprintHistory(payload) {
  const keys = Object.keys(payload.checkedExercises || {})
    .filter((k) => k.includes(String(EX_ID)))
    .sort();
  const rows = keys.map((k) => ({
    key: k,
    checked: Boolean(payload.checkedExercises?.[k]),
    reps: payload.reps?.[k] ?? null,
    sets: (payload.exerciseSetLogs?.[k]?.sets || []).map((s) => ({
      reps: s?.reps ?? null,
      weight: s?.weight ?? null,
      weightMode: s?.weightMode ?? null
    })),
    slot: payload.exerciseSetLogs?.[k]?.sourceSlotId || null
  }));
  const canonical = JSON.stringify(rows);
  return {
    count: rows.length,
    sha256: createHash('sha256').update(canonical).digest('hex'),
    rows
  };
}

async function dismissBootOverlay(page) {
  for (let i = 0; i < 50; i += 1) {
    const state = await page.evaluate(() => {
      const unlock = [...document.querySelectorAll('button')].find((b) =>
        /Unlock the app|Déverrouillez l.?app/i.test(
          `${b.getAttribute('aria-label') || ''} ${b.textContent || ''}`
        )
      );
      return {
        hasUnlock: Boolean(unlock),
        unlockDisabled: unlock ? Boolean(unlock.disabled) : null
      };
    });
    if (!state.hasUnlock) return 'clear';
    if (state.unlockDisabled === false) {
      await page
        .getByRole('button', { name: /Unlock the app|Déverrouillez l.?app/i })
        .click({ force: true })
        .catch(() => {});
      await page.waitForTimeout(800);
      continue;
    }
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => {
    document.querySelectorAll('div.fixed.inset-0').forEach((el) => {
      const z = Number(getComputedStyle(el).zIndex);
      if (
        z >= 10000 &&
        /Préparation|Loading Momentum|Chargement|Unlock|Déverrouillez/i.test(el.textContent || '')
      ) {
        el.remove();
      }
    });
  });
  return 'forced';
}

async function bootIsolatedSession(page, user = freshUser()) {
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
      }, user);
      break;
    } catch (err) {
      const msg = String(err?.message || err);
      if (
        !/Execution context was destroyed|Target closed|IDB_OPERATION_TIMEOUT/i.test(msg) ||
        attempt === 3
      ) {
        throw err;
      }
      await page.waitForTimeout(800 * (attempt + 1));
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

  await dismissBootOverlay(page);
  await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
  await page.waitForTimeout(600);

  return seeded;
}

async function seedProgramAndHistory(page, { withHistory = true } = {}) {
  const dates = mondayDates();
  await page.evaluate(
    async ({ exId, exName, mon, fri, withHistory }) => {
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
                name: exName,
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
                name: exName,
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
        for (let i = 0; i < 3; i += 1) {
          try {
            await Promise.resolve(
              r.persistProgramsPartial({ programs: [program], activeProgram: program })
            );
            break;
          } catch (e) {
            if (i === 2) throw e;
            await new Promise((res) => setTimeout(res, 500 * (i + 1)));
          }
        }
      }

      const checkedExercises = {};
      const reps = {};
      const exerciseSetLogs = {};
      if (withHistory) {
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
      }

      const base = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
      for (let i = 0; i < 3; i += 1) {
        try {
          await r.updateData(
            {
              ...base,
              checkedExercises: withHistory ? checkedExercises : base.checkedExercises || {},
              reps: withHistory ? reps : base.reps || {},
              exerciseSetLogs: withHistory ? exerciseSetLogs : base.exerciseSetLogs || {},
              exerciseDisplayNames: { [exId]: exName, [String(exId)]: exName },
              id: 'ape-vert-seed'
            },
            { strict: true, skipCloud: true }
          );
          break;
        } catch (e) {
          if (i === 2) throw e;
          await new Promise((res) => setTimeout(res, 600 * (i + 1)));
        }
      }
    },
    { exId: EX_ID, exName: EX_NAME, mon: dates.mon, fri: dates.fri, withHistory }
  );
  // Attendre que la liste programmes reflète le seed
  await page.waitForFunction(
    () => (window.__P8_RECIPE__?.getPrograms?.() || []).some((p) => p?.id === 'ape_vert_prog'),
    null,
    { timeout: 15000 }
  );
  return dates;
}

async function openProgramExerciseDay(page, dayKey) {
  await dismissBootOverlay(page);
  await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('program'));

  // Liste Programme (sans attendre ProgramDetailView) — data-program-view
  await page.waitForSelector('[data-program-view="ape_vert_prog"]', {
    state: 'visible',
    timeout: 60000
  });
  await page.locator(`[data-program-view="ape_vert_prog"]`).click();

  // Detail lazy : attendre chips jour puis carte exercice ciblée
  await page.waitForSelector(`[data-program-day="${dayKey}"]`, { timeout: 90000 });
  await page.locator(`[data-program-day="${dayKey}"]`).click();
  const card = page.locator(
    `[data-prog-ex-day="${dayKey}"][data-prog-ex-id="${EX_ID}"]`
  );
  await card.waitFor({ state: 'visible', timeout: 30000 });
  return card;
}

test.describe('APE recette verticale isolée', () => {
  test('4×5 → edit 4×6 lundi → Programme ciblé + P3.4 + historique fingerprint + reload', async ({
    page
  }) => {
    test.setTimeout(420000);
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

    await bootIsolatedSession(page, freshUser('ape_vert'));
    await seedProgramAndHistory(page, { withHistory: true });
    report.steps.seedProgramAndHistory = { ok: true };

    const historyBefore = await page.evaluate((exId) => {
      const d = window.__P8_RECIPE__?.getDataSnapshot?.() || {};
      const keys = Object.keys(d.checkedExercises || {})
        .filter((k) => k.includes(String(exId)))
        .sort();
      return {
        checkedExercises: Object.fromEntries(keys.map((k) => [k, d.checkedExercises[k]])),
        reps: Object.fromEntries(keys.map((k) => [k, d.reps?.[k] ?? null])),
        exerciseSetLogs: Object.fromEntries(keys.map((k) => [k, d.exerciseSetLogs?.[k] || null]))
      };
    }, EX_ID);
    const fpBefore = fingerprintHistory(historyBefore);
    report.storage.historyFingerprintBefore = { count: fpBefore.count, sha256: fpBefore.sha256 };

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
      await r.updateData(result.workoutData, { strict: true, skipCloud: true });
      if (typeof r.flushPendingSaveNow === 'function') await r.flushPendingSaveNow();
      const verify = r.getDataSnapshot?.() || {};
      const props = Object.values(verify?.[APE_MEMORY_KEY]?.proposals || {});
      return {
        proposalCount: result?.proposals?.length || 0,
        memoryProposalCount: props.length,
        statuses: props.map((p) => p.status)
      };
    });
    report.steps.proposalEval = evalResult;
    expect(evalResult.proposalCount).toBeGreaterThanOrEqual(1);
    expect(evalResult.memoryProposalCount).toBeGreaterThanOrEqual(1);

    await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
    await page.waitForTimeout(1500);
    const panel = page.locator('[data-ape-panel="true"]');
    await panel.waitFor({ state: 'visible', timeout: 30000 });
    report.dom.panelVisible = true;

    await panel.locator('.ape-panel__summary').first().click();
    await page.waitForTimeout(400);
    await panel.locator('.ape-panel__editor select').nth(1).selectOption('4');
    await panel.locator('.ape-panel__editor select').nth(2).selectOption('6');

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

    const effectiveFrom = await panel.locator('.ape-panel__date input[type="date"]').inputValue();
    report.dom.effectiveFromUi = effectiveFrom;
    expect(effectiveFrom, 'date d’applicabilité UI renseignée').toBeTruthy();

    report.dom.diffBeforeConfirm = await panel.locator('[data-ape-diff="true"]').innerText();
    expect(report.dom.diffBeforeConfirm).toMatch(/lundi.*4\s*[×x]\s*5.*4\s*[×x]\s*6/i);

    const firstOccText = await panel.locator('.ape-panel__rows').innerText();
    report.dom.firstOccurrenceBlock = firstOccText;
    expect(firstOccText).toMatch(/1ʳᵉ occurrence|occurrence/i);

    await panel.locator('[data-ape-accept="true"]').click();
    await page.waitForTimeout(3000);
    report.steps.uiConfirm = { ok: true };

    const storageAfter = await page.evaluate(async (exId) => {
      const r = window.__P8_RECIPE__;
      if (typeof r.flushPendingSaveNow === 'function') await r.flushPendingSaveNow();
      const prog = r.getActiveProgram?.();
      const d = r.getDataSnapshot?.() || {};
      const { getProgramRevisionLog } = await import('/src/utils/programRevisionJournalP34.js');
      const {
        resolveHistoricalDayPlanFromJournal,
        resolveRevisionForProgramAtDate
      } = await import('/src/utils/programRevisionJournalP34.js');
      const { estimateFirstAffectedOccurrence } = await import(
        '/src/utils/sport/ape/apeProposalDraft.js'
      );
      const log = getProgramRevisionLog(d);
      const rev = log.revisions?.[log.revisions.length - 1] || null;
      const applicable = rev?.applicableFrom || rev?.applicableFromYmd || null;
      const futureDates = ['2026-12-14', '2026-12-15', '2026-12-18', '2026-12-21', '2026-12-25'];
      const futurePlans = futureDates.map((dateStr) => {
        const resolved = resolveHistoricalDayPlanFromJournal(d, dateStr, {
          activeProgram: prog
        });
        const dayName = new Date(`${dateStr}T12:00:00`).toLocaleDateString('fr-FR', {
          weekday: 'long'
        });
        const key = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'].find(
          (k) => dayName.toLowerCase().startsWith(k.slice(0, 3))
        );
        // Fallback: lire schedule live pour dates futures si journal pointe structure
        const monSeries = prog?.schedule?.lundi?.exercises?.find((e) => String(e.id) === String(exId))
          ?.series;
        const friSeries = prog?.schedule?.vendredi?.exercises?.find(
          (e) => String(e.id) === String(exId)
        )?.series;
        return {
          dateStr,
          dayHint: dayName,
          proof: resolved?.proof || resolved?.dayPlanProof || null,
          monSeries,
          friSeries
        };
      });
      const atPast = resolveRevisionForProgramAtDate(log, prog?.id, '2026-10-05');
      const atFuture = resolveRevisionForProgramAtDate(log, prog?.id, '2026-12-20');
      return {
        mon: prog?.schedule?.lundi?.exercises?.[0]?.series || null,
        fri: prog?.schedule?.vendredi?.exercises?.[0]?.series || null,
        monName: prog?.schedule?.lundi?.exercises?.[0]?.name || null,
        friName: prog?.schedule?.vendredi?.exercises?.[0]?.name || null,
        revisionCount: log.revisions?.length || 0,
        revision: rev
          ? {
              id: rev.revisionId,
              recordedAt: rev.recordedAt,
              applicableFrom: rev.applicableFrom,
              applicableFromYmd: rev.applicableFromYmd,
              source: rev.source,
              mutationKind: rev.mutationKind,
              structureFingerprint: rev.structureFingerprint,
              hasStructure: Boolean(rev.structure)
            }
          : null,
        proposalStatuses: Object.values(d?.apeDecisionMemory?.proposals || {}).map((p) => ({
          id: p.id,
          status: p.status
        })),
        apeOps: Object.values(d?.apeDecisionMemory?.operations || {}).slice(-2),
        futurePlans,
        pastRevisionId: atPast?.revisionId || null,
        futureRevisionId: atFuture?.revisionId || null,
        applicable
      };
    }, EX_ID);
    report.storage = { ...report.storage, ...storageAfter };

    expect(storageAfter.monName).toBe(EX_NAME);
    expect(storageAfter.friName).toBe(EX_NAME);
    expect(storageAfter.mon === '4×6' || storageAfter.mon === '4x6').toBe(true);
    expect(storageAfter.fri === '4×5' || storageAfter.fri === '4x5').toBe(true);
    expect(storageAfter.revision?.applicableFrom, 'applicableFrom P3.4 résolu').toBeTruthy();
    expect(storageAfter.revision?.hasStructure).toBe(true);
    expect(
      storageAfter.proposalStatuses.every((p) => p.status === 'applied' || p.status === 'superseded'),
      `statuts propositions après commit: ${JSON.stringify(storageAfter.proposalStatuses)}`
    ).toBe(true);
    expect(storageAfter.apeOps.some((op) => op.status === 'committed')).toBe(true);

    // Programme DOM ciblé — lundi
    const monCard = await openProgramExerciseDay(page, 'lundi');
    const monSeriesDom = await monCard.getAttribute('data-prog-ex-series');
    const monNameDom = await monCard.getAttribute('data-prog-ex-name');
    report.dom.lundi = { series: monSeriesDom, name: monNameDom };
    expect(monNameDom).toBe(EX_NAME);
    expect(monSeriesDom === '4×6' || monSeriesDom === '4x6').toBe(true);

    // vendredi
    await page.locator('[data-program-day="vendredi"]').click();
    await page.waitForTimeout(400);
    const friCard = page.locator(
      `[data-prog-ex-day="vendredi"][data-prog-ex-id="${EX_ID}"]`
    );
    await friCard.waitFor({ state: 'visible', timeout: 10000 });
    const friSeriesDom = await friCard.getAttribute('data-prog-ex-series');
    const friNameDom = await friCard.getAttribute('data-prog-ex-name');
    report.dom.vendredi = { series: friSeriesDom, name: friNameDom };
    expect(friNameDom).toBe(EX_NAME);
    expect(friSeriesDom === '4×5' || friSeriesDom === '4x5').toBe(true);

    await page.screenshot({
      path: join(OUT_DIR, 'ape-vertical-programme.png'),
      fullPage: false
    });

    // Historique fingerprint avant reload
    const historyMid = await page.evaluate((exId) => {
      const d = window.__P8_RECIPE__?.getDataSnapshot?.() || {};
      const keys = Object.keys(d.checkedExercises || {})
        .filter((k) => k.includes(String(exId)))
        .sort();
      return {
        checkedExercises: Object.fromEntries(keys.map((k) => [k, d.checkedExercises[k]])),
        reps: Object.fromEntries(keys.map((k) => [k, d.reps?.[k] ?? null])),
        exerciseSetLogs: Object.fromEntries(keys.map((k) => [k, d.exerciseSetLogs?.[k] || null]))
      };
    }, EX_ID);
    const fpMid = fingerprintHistory(historyMid);
    expect(fpMid.sha256, 'historique inchangé après mutation programme').toBe(fpBefore.sha256);
    expect(fpMid.count).toBe(12);

    await page.evaluate(async () => {
      const r = window.__P8_RECIPE__;
      if (typeof r.flushPendingSaveNow === 'function') await r.flushPendingSaveNow();
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__P8_RECIPE__?.isAuthenticated === true, null, {
      timeout: 120000
    });
    await page
      .waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, {
        timeout: 60000
      })
      .catch(() => {});

    const afterReload = await page.evaluate((exId) => {
      const r = window.__P8_RECIPE__;
      const prog = r.getActiveProgram?.();
      const d = r.getDataSnapshot?.() || {};
      const keys = Object.keys(d.checkedExercises || {})
        .filter((k) => k.includes(String(exId)))
        .sort();
      return {
        mon: prog?.schedule?.lundi?.exercises?.[0]?.series || null,
        fri: prog?.schedule?.vendredi?.exercises?.[0]?.series || null,
        monName: prog?.schedule?.lundi?.exercises?.[0]?.name || null,
        journalRevisions: (d.programRevisionLog?.revisions || []).length,
        applicableFrom: d.programRevisionLog?.revisions?.slice(-1)?.[0]?.applicableFrom || null,
        proposalStatuses: Object.values(d?.apeDecisionMemory?.proposals || {}).map((p) => p.status),
        historyPayload: {
          checkedExercises: Object.fromEntries(keys.map((k) => [k, d.checkedExercises[k]])),
          reps: Object.fromEntries(keys.map((k) => [k, d.reps?.[k] ?? null])),
          exerciseSetLogs: Object.fromEntries(keys.map((k) => [k, d.exerciseSetLogs?.[k] || null]))
        }
      };
    }, EX_ID);

    const fpAfter = fingerprintHistory(afterReload.historyPayload);
    report.storage.afterReload = {
      mon: afterReload.mon,
      fri: afterReload.fri,
      monName: afterReload.monName,
      journalRevisions: afterReload.journalRevisions,
      applicableFrom: afterReload.applicableFrom,
      proposalStatuses: afterReload.proposalStatuses,
      historyFingerprint: { count: fpAfter.count, sha256: fpAfter.sha256 }
    };

    expect(afterReload.mon === '4×6' || afterReload.mon === '4x6').toBe(true);
    expect(afterReload.fri === '4×5' || afterReload.fri === '4x5').toBe(true);
    expect(afterReload.journalRevisions).toBeGreaterThanOrEqual(1);
    expect(afterReload.applicableFrom).toBeTruthy();
    expect(fpAfter.sha256, 'fingerprint historique après reload').toBe(fpBefore.sha256);
    expect(afterReload.proposalStatuses.every((s) => s !== 'active' && s !== 'presented')).toBe(
      true
    );

    // Panel ne doit pas republier la proposition appliquée
    await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
    await page.waitForTimeout(1200);
    const panelAfter = page.locator('[data-ape-panel="true"]');
    const panelCount = await panelAfter.count();
    report.dom.panelAfterReloadCount = panelCount;
    if (panelCount > 0) {
      const statuses = await page.evaluate(() =>
        Object.values(
          (window.__P8_RECIPE__?.getDataSnapshot?.() || {}).apeDecisionMemory?.proposals || {}
        ).map((p) => p.status)
      );
      expect(statuses.every((s) => s !== 'active')).toBe(true);
    }

    report.endedAt = new Date().toISOString();
    report.verdict = {
      panel: true,
      mondayEdited: true,
      fridayUntouched: true,
      programDomTargeted: true,
      historyFingerprintStable: fpAfter.sha256 === fpBefore.sha256,
      journalApplicableFrom: Boolean(afterReload.applicableFrom),
      proposalTerminal: true
    };
    writeFileSync(join(OUT_DIR, 'APE-VERTICAL-RECETTE.json'), JSON.stringify(report, null, 2));
  });

  test('déclenchement naturel post-save Aujourd’hui sans evaluate manuel', async ({ page }) => {
    test.setTimeout(300000);
    const report = {
      profile: 'playwright-isolated-ape-natural',
      startedAt: new Date().toISOString(),
      steps: {}
    };
    await bootIsolatedSession(page, freshUser('ape_nat'));
    // Historique initial 4×5 / 5×5 dominant, puis save confirmé produit
    await seedProgramAndHistory(page, { withHistory: true });

    await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('today'));
    await page.waitForTimeout(1000);

    // Parcours naturel : brouillon sale → Enregistrer (saveExerciseChanges) → idle APE
    // (sans appeler evaluateApeAfterConfirmedSave manuellement)
    const natural = await page.evaluate(async (exId) => {
      const r = window.__P8_RECIPE__;
      const sessionDay = '2026-11-16'; // lundi
      const key = `${sessionDay}_${exId}`;
      const beforeMem = r.getDataSnapshot?.()?.apeDecisionMemory || null;
      window.__MOMENTUM_APE_DIAG_SNAPSHOT__ = null;

      if (typeof r.updateTempExerciseData !== 'function' || typeof r.saveExerciseChanges !== 'function') {
        throw new Error('pont recette draft/save manquant');
      }

      const base = r.getDataSnapshot?.() || r.getCurrentData?.() || {};
      const draft = {
        ...base,
        checkedExercises: { ...(base.checkedExercises || {}), [key]: true },
        reps: { ...(base.reps || {}), [key]: 25 },
        exerciseSetLogs: {
          ...(base.exerciseSetLogs || {}),
          [key]: {
            sets: [
              { reps: 5 },
              { reps: 5 },
              { reps: 5 },
              { reps: 5 },
              { reps: 5 }
            ],
            sourceSlotId: 'slot:lundi|main',
            inference: { method: 'manual', confidence: 1 }
          }
        }
      };
      // Marque dirty + brouillon (équivalent saisie UI Aujourd’hui)
      r.updateTempExerciseData(draft, { silent: true });
      await r.saveExerciseChanges();

      const t0 = Date.now();
      let found = null;
      let diag = null;
      while (Date.now() - t0 < 15000) {
        const d = r.getDataSnapshot?.() || {};
        const props = Object.values(d.apeDecisionMemory?.proposals || {});
        const active = props.filter((p) => p.status === 'active' || p.status === 'presented');
        diag = window.__MOMENTUM_APE_DIAG_SNAPSHOT__?.lastEvaluate || null;
        if (active.length || (diag && (diag.proposals?.length || 0) > 0)) {
          found = active.map((p) => ({ id: p.id, status: p.status, maturity: p.maturity }));
          break;
        }
        await new Promise((res) => setTimeout(res, 300));
      }
      return {
        beforeHadProposals: Boolean(beforeMem?.proposals && Object.keys(beforeMem.proposals).length),
        found,
        diag,
        calledSaveExerciseChanges: true,
        usedDraftPath: true
      };
    }, EX_ID);

    report.steps.naturalSave = natural;
    writeFileSync(
      join(OUT_DIR, 'APE-VERTICAL-NATURAL-SAVE.json'),
      JSON.stringify(report, null, 2)
    );

    // Soit idle a publié, soit diag snapshot prouve l’évaluation post-save
    const ok =
      (natural.found && natural.found.length > 0) ||
      (natural.diag && (natural.diag.proposals?.length || 0) > 0);
    expect(ok, 'proposition APE après saveExerciseChanges sans evaluate manuel').toBe(true);
  });
});
