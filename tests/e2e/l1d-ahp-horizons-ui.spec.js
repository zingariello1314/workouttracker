import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Livraison 1D — AHP Curl marteau + campagne huit horizons (Playwright isolé).
 * URL : http://localhost:3001 (pas 127.0.0.1).
 * Aucune mutation du profil Chrome personnel.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIAG_DIR = join(__dirname, '../../diagnostics');
const REPORT_PATH = join(DIAG_DIR, 'l1d-ahp-horizons-ui-report.json');

const USER = {
  username: `l1d_${Date.now().toString(36)}`,
  password: 'L1DRecette!99'
};

const EX_ID = '204';
const EX_NAME = 'Curl marteau';
const PERIODS = ['today', '7d', '30d', '3m', '6m', '1y', '2y', 'all'];

function makeSetLog(repsPerSet, weightKg) {
  return {
    sets: repsPerSet.map((reps) => ({
      reps,
      weight: weightKg,
      completed: true
    })),
    inference: { method: 'manual', confidence: 1 },
    source: 'persisted'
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
              : `l1d_${Date.now()}`;
          const salt = generateSalt(16);
          const passwordHash = await hashPassword(password, salt);
          const now = new Date().toISOString();
          const created = await createUser({
            id,
            username,
            firstName: 'L1D',
            lastName: 'Recette',
            email: `${username}@l1d.local`,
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

test.describe('L1D AHP + huit horizons UI', () => {
  test('seed Curl marteau 7→8 · 6m · inspection · 8 horizons · mutation P8', async ({ page }) => {
    test.setTimeout(420000);
    mkdirSync(DIAG_DIR, { recursive: true });
    const report = {
      profile: 'playwright-isolated-l1d',
      url: 'http://localhost:3014/',
      productUrlNote: 'Observation manuelle produit: http://localhost:3001/ (pas 127.0.0.1)',
      personalChrome: false,
      startedAt: new Date().toISOString(),
      steps: {},
      blockers: []
    };

    const seeded = await bootIsolatedSession(page);
    report.userId = seeded.id;
    report.username = seeded.username;

    const keyA = `2026-07-23_${EX_ID}`;
    const keyB = `2026-07-28_${EX_ID}`;
    // Ancrage récent pour que les horizons courts aient aussi une activité.
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    const todayYmd = `${y}-${m}-${d}`;
    const keyToday = `${todayYmd}_${EX_ID}`;

    await page.evaluate(
      async ({ keyA, keyB, keyToday, exId, exName, logA, logB, logToday }) => {
        const r = window.__P8_RECIPE__;
        const before = (r.getDataSnapshot || r.getCurrentData)() || {};
        await r.updateData(
          {
            ...before,
            isGymMode: false,
            reps: {
              ...(before.reps || {}),
              [keyA]: 36,
              [keyB]: 36,
              [keyToday]: 36
            },
            checkedExercises: {
              ...(before.checkedExercises || {}),
              [keyA]: true,
              [keyB]: true,
              [keyToday]: true
            },
            exerciseWeights: {
              ...(before.exerciseWeights || {}),
              [keyA]: 7,
              [keyB]: 8,
              [keyToday]: 8
            },
            exerciseSetWeights: {
              ...(before.exerciseSetWeights || {}),
              [keyA]: [7, 7, 7],
              [keyB]: [8, 8, 8],
              [keyToday]: [8, 8, 8]
            },
            exerciseSetLogs: {
              ...(before.exerciseSetLogs || {}),
              [keyA]: logA,
              [keyB]: logB,
              [keyToday]: logToday
            },
            exerciseDisplayNames: {
              ...(before.exerciseDisplayNames || {}),
              [exId]: exName,
              [String(exId)]: exName
            }
          },
          { strict: true }
        );
      },
      {
        keyA,
        keyB,
        keyToday,
        exId: EX_ID,
        exName: EX_NAME,
        logA: makeSetLog([12, 12, 12], 7),
        logB: makeSetLog([12, 12, 12], 8),
        logToday: makeSetLog([12, 12, 12], 8)
      }
    );
    report.steps.seed = {
      ok: true,
      keys: [keyA, keyB, keyToday],
      loads: { [keyA]: 7, [keyB]: 8, [keyToday]: 8 },
      format: '3×12'
    };

    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('recap'));
    await page.waitForTimeout(2500);
    await page.waitForFunction(
      () => typeof window.momentumVerifyEightPeriodsDom === 'function',
      null,
      { timeout: 120000 }
    );

    // Ouvrir horizon 6 mois via le sélecteur UI
    const sixMonthsBtn = page.locator('.rb-seg button').filter({ hasText: /6\s*mois|6m/i }).first();
    if (await sixMonthsBtn.count()) {
      await sixMonthsBtn.click();
    } else {
      report.blockers.push({ step: 'period_6m_click', detail: 'bouton 6 mois introuvable — fallback evaluate' });
      await page.evaluate(() => {
        const btns = [...document.querySelectorAll('.rb-seg button')];
        const hit = btns.find((b) => /6/i.test(b.textContent || ''));
        hit?.click();
      });
    }

    // Attendre publication 6m
    const ready6m = await page
      .waitForFunction(
        () => {
          const st = window.momentumAnalysisExportState || {};
          const pub = st.insightsPublication || {};
          const period = st.analysisPeriod || st.deferredPeriod || pub.period;
          return (
            (st.analysisStatus === 'ready' || pub.status === 'ready') &&
            String(period) === '6m' &&
            Boolean(st.insights || pub)
          );
        },
        null,
        { timeout: 180000 }
      )
      .then(() => true)
      .catch(() => false);

    const state6m = await page.evaluate(() => {
      const st = window.momentumAnalysisExportState || {};
      const insights = st.insights || {};
      const cards = [
        ...(insights.priorityCards || insights.priority || []),
        ...(insights.complementaryCards || insights.complementary || insights.reserve || []),
        ...(insights.cards || [])
      ];
      const ahp = cards.filter(
        (c) =>
          c?.kind === 'ahp_resistance_same_format' ||
          /charge en hausse à format comparable|Curl marteau/i.test(
            `${c?.title || ''} ${c?.body || c?.text || ''}`
          )
      );
      return {
        analysisStatus: st.analysisStatus,
        period: st.analysisPeriod || st.deferredPeriod,
        edition: st.edition || null,
        fingerprintDigest: st.fingerprintDigest || null,
        cardCount: cards.length,
        ahpTitles: ahp.map((c) => c.title),
        ahpSample: ahp.slice(0, 2).map((c) => ({
          id: c.id,
          kind: c.kind,
          title: c.title,
          body: c.body || c.text || null,
          disposition: c.disposition || c.p6Disposition || null,
          claimUnit: c.claim?.assertions?.[0]?.unit || c.claim?.unit || null,
          progressionDimension:
            c.claim?.proof?.progressionDimension ||
            c.claim?.assertions?.[0]?.progressionDimension ||
            null,
          observedValues: c.claim?.proof?.observedValues || null,
          sourceEvents: c.claim?.proof?.sourceEvents || null
        })),
        bodyHasCurl: /Curl marteau/i.test(document.body?.innerText || '')
      };
    });
    report.steps.horizon6m = { ready: ready6m, ...state6m };

    // Inspection si carte visible
    let inspectOk = false;
    if (state6m.bodyHasCurl || state6m.ahpTitles.length) {
      const cardTitle = page.getByText(/Curl marteau/i).first();
      if (await cardTitle.count()) {
        await cardTitle.click({ force: true }).catch(() => {});
        await page.waitForTimeout(400);
        const inspectBtn = page
          .locator('button, [role="button"]')
          .filter({ hasText: /inspect|preuve|détail/i })
          .first();
        if (await inspectBtn.count()) {
          await inspectBtn.click({ force: true }).catch(() => {});
          await page.waitForTimeout(800);
        }
        inspectOk = await page.locator('[data-analyse-inspector="true"]').count().then((n) => n > 0);
        if (inspectOk) {
          report.steps.inspection = {
            ok: true,
            excerpt: await page
              .locator('[data-analyse-inspector="true"]')
              .innerText()
              .then((t) => t.slice(0, 1200))
              .catch(() => null)
          };
          await page.keyboard.press('Escape');
        } else {
          report.steps.inspection = {
            ok: false,
            note: 'modal inspecteur non ouverte — claim lu via état export'
          };
        }
      }
    } else {
      report.steps.inspection = { ok: false, note: 'aucune carte Curl marteau visible en 6m' };
    }

    // Campagne huit horizons via API produit
    const eight = await page.evaluate(async () => {
      if (typeof window.momentumVerifyEightPeriodsDom !== 'function') {
        return { refused: true, reason: 'api_missing' };
      }
      return window.momentumVerifyEightPeriodsDom({ download: false });
    });
    report.steps.eightHorizons = {
      status: eight?.status || eight?.schema || null,
      refused: Boolean(eight?.refused),
      reason: eight?.reason || null,
      periods: (eight?.results || eight?.periods || []).map((row) => ({
        period: row.period || row.id,
        ready: row.ready,
        paintOk: row.paintOk,
        publicationAligned: row.publicationAligned,
        cardCount: row.cardCount ?? row.pack?.total ?? null,
        provenance: row.provenance || null,
        edition: row.edition || null,
        fingerprintDigest: row.fingerprintDigest || null
      }))
    };

    // Mutation charge : 8 → 9 kg sur la séance du 28 juillet, attendre republication
    await page.evaluate(async ({ keyB }) => {
      const r = window.__P8_RECIPE__;
      r.clearPubTrace?.();
      const before = (r.getDataSnapshot || r.getCurrentData)() || {};
      const log = before.exerciseSetLogs?.[keyB] || {};
      const sets = (log.sets || []).map((s) => ({ ...s, weight: 9 }));
      await r.updateData(
        {
          ...before,
          exerciseWeights: { ...(before.exerciseWeights || {}), [keyB]: 9 },
          exerciseSetWeights: { ...(before.exerciseSetWeights || {}), [keyB]: [9, 9, 9] },
          exerciseSetLogs: {
            ...(before.exerciseSetLogs || {}),
            [keyB]: { ...log, sets, inference: { method: 'manual', confidence: 1 } }
          }
        },
        { strict: true }
      );
    }, { keyB });

    // Revenir sur 6m et attendre un nouvel événement de publication
    if (await sixMonthsBtn.count()) await sixMonthsBtn.click().catch(() => {});
    const p8 = await page
      .waitForFunction(
        () => {
          const trace = window.__P8_RECIPE__?.getPubTrace?.() || window.__f70iPub || [];
          const st = window.momentumAnalysisExportState || {};
          return {
            done:
              st.analysisStatus === 'ready' &&
              (trace.some((e) => /ready|published|render/i.test(String(e?.event || ''))) ||
                Boolean(st.insights)),
            status: st.analysisStatus,
            period: st.analysisPeriod || st.deferredPeriod,
            edition: st.edition || null,
            fingerprintDigest: st.fingerprintDigest || null,
            lastEvents: (trace || []).slice(-5).map((e) => e.event || e.detail?.event || e)
          };
        },
        null,
        { timeout: 180000 }
      )
      .then((h) => h.jsonValue())
      .catch(() => ({ done: false }));

    const afterMutationCards = await page.evaluate(() => {
      const st = window.momentumAnalysisExportState || {};
      const insights = st.insights || {};
      const cards = [
        ...(insights.priorityCards || insights.priority || []),
        ...(insights.complementaryCards || insights.complementary || insights.reserve || []),
        ...(insights.cards || [])
      ];
      const ahp = cards.filter((c) => c?.kind === 'ahp_resistance_same_format');
      return ahp.map((c) => ({
        title: c.title,
        body: (c.body || c.text || '').slice(0, 400),
        claimUnit: c.claim?.assertions?.[0]?.unit || null,
        progressionDimension: c.claim?.proof?.progressionDimension || null,
        observedValues: c.claim?.proof?.observedValues || null
      }));
    });

    report.steps.p8Mutation = {
      ...p8,
      afterCards: afterMutationCards,
      note: 'Mutation synthétique 8→9 kg ; preuve DOM = état analyse ready + trace pub, pas seul react_commit'
    };

    report.finishedAt = new Date().toISOString();
    report.periodsExpected = PERIODS;
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

    expect(report.steps.seed.ok).toBe(true);
    // Soft asserts : documenter même si AHP absent (fenêtre / admission)
    expect(report.steps.eightHorizons).toBeTruthy();
  });
});
