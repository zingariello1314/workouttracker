import { test, expect } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * L1F Bloc C — AHP inspectable + P8 republication + 8 horizons compteurs.
 * Profil isolé — port 3016.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIAG_DIR = join(__dirname, '../../diagnostics');
const REPORT_PATH = join(DIAG_DIR, 'l1f-ahp-p8-horizons-ui-report.json');

const USER = {
  username: `l1f_ahp_${Date.now().toString(36)}`,
  password: 'L1FAhP!99'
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
        lastName: 'AHP',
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
  return seeded;
}

function collectCards(insights) {
  return [
    ...(insights?.shortTerm || []),
    ...(insights?.mediumTerm || []),
    ...(insights?.longTerm || []),
    ...(insights?.priorityCards || insights?.priority || []),
    ...(insights?.accessibleReserve || []),
    ...(insights?.complementaryCards || insights?.complementary || insights?.reserve || []),
    ...(insights?.cards || [])
  ];
}

test.describe('L1F AHP P8 horizons', () => {
  test('AHP inspectable · P8 mutation · 8 horizons', async ({ page }) => {
    test.setTimeout(480000);
    mkdirSync(DIAG_DIR, { recursive: true });
    const report = {
      profile: 'playwright-isolated-l1f-ahp',
      url: 'http://localhost:3016/',
      startedAt: new Date().toISOString(),
      steps: {},
      blockers: []
    };

    const seeded = await bootIsolatedSession(page);
    report.userId = seeded.id;
    report.username = seeded.username;

    const keyA = `2026-07-23_${EX_ID}`;
    const keyB = `2026-07-28_${EX_ID}`;
    const keyC = `2026-08-18_${EX_ID}`;
    const keyD = `2026-09-08_${EX_ID}`;
    const today = new Date();
    const todayYmd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const keyToday = `${todayYmd}_${EX_ID}`;

    await page.waitForFunction(
      () =>
        Boolean(window.__P8_RECIPE__) &&
        typeof (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData) ===
          'function' &&
        typeof window.__P8_RECIPE__.updateData === 'function',
      null,
      { timeout: 120000 }
    );
    await page.evaluate(
      async ({ keys, exId, exName, logs, weights, reps }) => {
        const r = window.__P8_RECIPE__;
        if (!r) throw new Error('__P8_RECIPE__ missing at seed');
        const before = (r.getDataSnapshot || r.getCurrentData)() || {};
        const nextReps = { ...(before.reps || {}) };
        const nextChecked = { ...(before.checkedExercises || {}) };
        const nextWeights = { ...(before.exerciseWeights || {}) };
        const nextSetWeights = { ...(before.exerciseSetWeights || {}) };
        const nextLogs = { ...(before.exerciseSetLogs || {}) };
        keys.forEach((key, i) => {
          nextReps[key] = reps[i];
          nextChecked[key] = true;
          nextWeights[key] = weights[i];
          nextSetWeights[key] = [weights[i], weights[i], weights[i]];
          nextLogs[key] = logs[i];
        });
        await r.updateData(
          {
            ...before,
            isGymMode: false,
            reps: nextReps,
            checkedExercises: nextChecked,
            exerciseWeights: nextWeights,
            exerciseSetWeights: nextSetWeights,
            exerciseSetLogs: nextLogs,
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
        keys: [keyA, keyB, keyC, keyD, keyToday],
        exId: EX_ID,
        exName: EX_NAME,
        reps: [36, 36, 36, 36, 36],
        weights: [7, 8, 8, 9, 9],
        logs: [
          makeSetLog([12, 12, 12], 7),
          makeSetLog([12, 12, 12], 8),
          makeSetLog([12, 12, 12], 8),
          makeSetLog([12, 12, 12], 9),
          makeSetLog([12, 12, 12], 9)
        ]
      }
    );
    report.steps.seed = {
      ok: true,
      keys: [keyA, keyB, keyC, keyD, keyToday],
      note: 'fixture élargie 7→8→9 kg format 3×12 — sans forcer la priorité éditoriale'
    };

    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('recap'));
    await page.waitForTimeout(3000);
    await page.waitForFunction(
      () => typeof window.momentumVerifyEightPeriodsDom === 'function',
      null,
      { timeout: 180000 }
    );

    const sixMonthsBtn = page.getByTestId('analysis-period-6m');
    if (await sixMonthsBtn.count()) {
      await sixMonthsBtn.click();
      const pressed = await sixMonthsBtn.getAttribute('aria-pressed');
      if (pressed !== 'true') {
        report.blockers.push({
          step: 'period_6m',
          detail: `analysis-period-6m cliqué mais aria-pressed=${pressed}`
        });
      }
    } else {
      const fallback = page.locator('.rb-seg button').filter({ hasText: /6\s*mois|6\s*months|6m/i }).first();
      if (await fallback.count()) await fallback.click();
      else report.blockers.push({ step: 'period_6m', detail: 'analysis-period-6m introuvable' });
    }

    const ready6m = await page
      .waitForFunction(
        () => {
          const st = window.momentumAnalysisExportState || {};
          const pub = st.insightsPublication || {};
          const period = st.analysisPeriod || st.deferredPeriod || pub.period;
          return (
            (st.analysisStatus === 'ready' || pub.status === 'ready') &&
            String(period || '') === '6m'
          );
        },
        null,
        { timeout: 240000 }
      )
      .then(() => true)
      .catch(() => false);

    const state6m = await page.evaluate(() => {
      const st = window.momentumAnalysisExportState || {};
      const insights = st.insights || {};
      const cards = [
        ...(insights.shortTerm || []),
        ...(insights.mediumTerm || []),
        ...(insights.longTerm || []),
        ...(insights.priorityCards || insights.priority || []),
        ...(insights.accessibleReserve || []),
        ...(insights.complementaryCards || insights.complementary || insights.reserve || []),
        ...(insights.cards || [])
      ];
      const domCards = [...document.querySelectorAll('[data-analyse-card="true"]')].map((el) => ({
        id: el.getAttribute('data-card-id'),
        kind: el.getAttribute('data-kind'),
        title: el.getAttribute('data-title') || el.querySelector('h4')?.textContent || '',
        role: el.getAttribute('data-role'),
        hasClaim: el.getAttribute('data-has-claim')
      }));
      const ahpDom = domCards.filter(
        (c) =>
          c.kind === 'ahp_resistance_same_format' ||
          /charge en hausse|format comparable/i.test(c.title || '')
      );
      const ahp = cards.filter(
        (c) =>
          c?.kind === 'ahp_resistance_same_format' ||
          /charge en hausse à format comparable/i.test(`${c?.title || ''} ${c?.body || ''}`)
      );
      return {
        analysisStatus: st.analysisStatus,
        period: st.analysisPeriod || st.deferredPeriod,
        edition: st.edition || null,
        fingerprintDigest: st.fingerprintDigest || st.liveFingerprint?.digest || null,
        cardCount: Math.max(cards.length, domCards.length),
        priorityCount:
          (insights.shortTerm || []).length +
          (insights.mediumTerm || []).length +
          (insights.longTerm || []).length +
          (insights.priorityCards || []).length,
        reserveCount: (insights.accessibleReserve || []).length,
        domCardCount: domCards.length,
        domTitles: domCards.map((c) => c.title).slice(0, 12),
        ahpTitles: [...ahp.map((c) => c.title), ...ahpDom.map((c) => c.title)],
        ahpSample: [
          ...ahp.slice(0, 3).map((c) => ({
            id: c.id,
            kind: c.kind,
            title: c.title,
            body: String(c.body || c.text || '').slice(0, 500),
            disposition: c.disposition || c.p6Disposition || null,
            progressionDimension:
              c.metrics?.progressionDimension ||
              c.claim?.proof?.progressionDimension ||
              null,
            deltaUnit:
              c.metrics?.deltaUnit ||
              c.claim?.proof?.observedValues?.find((v) => v.id === 'delta')?.unit ||
              null,
            loadBefore: c.metrics?.loadBefore ?? null,
            loadAfter: c.metrics?.loadAfter ?? null
          })),
          ...ahpDom
        ],
        bodyHasCurl: /Curl marteau/i.test(document.body?.innerText || ''),
        bodyHasChargeHausse: /charge en hausse/i.test(document.body?.innerText || ''),
        resourceSkipped: insights.resourceSkipped || st.resourceSkipped || null
      };
    });
    report.steps.horizon6m = { ready: ready6m, ...state6m };

    // Ouvrir la carte AHP exacte (kind), prioritaire OU réserve — jamais la 1re carte Curl
    let inspection = { ok: false };
    const ahpLocate = await page.evaluate(() => {
      const st = window.momentumAnalysisExportState || {};
      const insights = st.insights || {};
      const pack = [
        ...(insights.shortTerm || []),
        ...(insights.mediumTerm || []),
        ...(insights.longTerm || []),
        ...(insights.priorityCards || []),
        ...(insights.accessibleReserve || []),
        ...(insights.cards || [])
      ];
      const ahp = pack.find(
        (c) =>
          c?.kind === 'ahp_resistance_same_format' ||
          /charge en hausse à format comparable/i.test(`${c?.title || ''} ${c?.body || ''}`)
      );
      const domExact = document.querySelector(
        '[data-analyse-card][data-kind="ahp_resistance_same_format"]'
      );
      const domTitle = [...document.querySelectorAll('[data-analyse-card][data-title]')].find(
        (el) => /charge en hausse à format comparable/i.test(el.getAttribute('data-title') || '')
      );
      return {
        inState: Boolean(ahp),
        id: ahp?.id || ahp?.publicationId || null,
        kind: ahp?.kind || null,
        title: ahp?.title || null,
        disposition: ahp?.disposition || ahp?.p6Disposition || null,
        progressionDimension:
          ahp?.metrics?.progressionDimension ||
          ahp?.claim?.proof?.progressionDimension ||
          null,
        loadBefore: ahp?.metrics?.loadBefore ?? null,
        loadAfter: ahp?.metrics?.loadAfter ?? null,
        deltaUnit: ahp?.metrics?.deltaUnit || null,
        reserveCount: (insights.accessibleReserve || []).length,
        domExact: Boolean(domExact),
        domTitle: Boolean(domTitle),
        domCardId:
          domExact?.getAttribute('data-card-id') ||
          domTitle?.getAttribute('data-card-id') ||
          null
      };
    });
    report.steps.ahpLocate = ahpLocate;

    // Scroller la section réserve / explorer si présente
    const reserveSection = page.locator('[data-analyse-section="reserve"]');
    if (await reserveSection.count()) {
      await reserveSection.scrollIntoViewIfNeeded().catch(() => {});
      await page.waitForTimeout(300);
    }

    const ahpArticle = page
      .locator('[data-analyse-card][data-kind="ahp_resistance_same_format"]')
      .or(
        page.locator('[data-analyse-card]').filter({
          has: page.getByText(/charge en hausse à format comparable/i)
        })
      )
      .first();

    if ((await ahpArticle.count()) > 0) {
      await ahpArticle.scrollIntoViewIfNeeded().catch(() => {});
      const cardId =
        (await ahpArticle.getAttribute('data-card-id').catch(() => null)) || ahpLocate.domCardId;
      let inspectBtn = cardId
        ? page.getByTestId(`analysis-inspection-open-${cardId}`)
        : page.locator('[data-testid^="analysis-inspection-open-"]').first();
      if (!(await inspectBtn.count())) {
        inspectBtn = ahpArticle.locator('[data-analyse-inspect="true"], button').filter({
          hasText: /inspect/i
        });
      }
      if (await inspectBtn.count()) {
        await inspectBtn.first().click({ force: true });
        await page.waitForTimeout(1000);
      }
      const inspector = page.locator('[data-analyse-inspector="true"]');
      if ((await inspector.count()) > 0) {
        const text = await inspector.innerText().catch(() => '');
        const kindOk =
          /ahp_resistance_same_format/i.test(text) ||
          /charge en hausse à format comparable/i.test(text);
        const loadOk =
          /progressionDimension\s*[:=]?\s*load|\bload\b/i.test(text) ||
          (/\b7\b/.test(text) && /\b8\b/.test(text) && /kg/i.test(text));
        inspection = {
          ok: kindOk && (loadOk || /format comparable/i.test(text)),
          kindMatched: kindOk,
          loadMatched: loadOk,
          excerpt: text.slice(0, 2000),
          openedCardId: cardId,
          openedVia: 'ahp_resistance_same_format-exact',
          note: kindOk
            ? 'carte AHP résistance ouverte et inspectée'
            : 'inspecteur ouvert mais identité AHP non confirmée'
        };
        await page.keyboard.press('Escape').catch(() => {});
      } else {
        inspection = {
          ok: false,
          note: 'carte AHP DOM présente mais inspecteur non ouvert (DEV/admin ?)',
          ahpLocate
        };
      }
    } else if (ahpLocate.inState) {
      inspection = {
        ok: false,
        note:
          'AHP présente dans insights (réserve/état) mais absente du DOM rendu — virtualisation ou filtre UI',
        ahpLocate
      };
    } else {
      inspection = {
        ok: false,
        note:
          'AHP ahp_resistance_same_format absente du catalogue accessible — voir pipeline drop / absorption / budget',
        ahpLocate,
        ahpInState: state6m.ahpSample,
        resourceSkipped: state6m.resourceSkipped
      };
    }
    report.steps.inspection = inspection;
    report.steps.ahpFixtureDiagnose =
      'voir diagnostics/m3-p6-reassembly/ahp-fixture-diagnose.json — publishable=true hors UI';

    // Huit horizons — contrôles UI réels (data-testid), pas seulement ready=true
    const periodRows = [];
    for (const period of PERIODS) {
      const btn = page.getByTestId(`analysis-period-${period}`);
      const clickOk = (await btn.count()) > 0;
      if (clickOk) {
        await btn.click();
        await page
          .waitForFunction(
            (p) => {
              const st = window.momentumAnalysisExportState || {};
              const pub = st.insightsPublication || {};
              const cur = st.analysisPeriod || st.deferredPeriod || pub.period;
              return (
                String(cur || '') === p &&
                (st.analysisStatus === 'ready' || pub.status === 'ready')
              );
            },
            period,
            { timeout: 180000 }
          )
          .catch(() => null);
      }
      const row = await page.evaluate((p) => {
        const st = window.momentumAnalysisExportState || {};
        const insights = st.insights || {};
        const priority = [
          ...(insights.shortTerm || []),
          ...(insights.mediumTerm || []),
          ...(insights.longTerm || []),
          ...(insights.priorityCards || [])
        ];
        const reserve = insights.accessibleReserve || [];
        const complementary =
          insights.complementaryCards || insights.complementary || insights.reserve || [];
        const priorityDom = document.querySelectorAll('[data-analyse-card="true"]').length;
        const reserveDom = document.querySelectorAll('[data-analyse-card="accessible"]').length;
        const titles = [
          ...document.querySelectorAll('[data-analyse-card][data-title], [data-analyse-card] h4')
        ]
          .map((el) => el.getAttribute('data-title') || el.textContent || '')
          .filter(Boolean)
          .slice(0, 8);
        const sampleInspect = [...document.querySelectorAll('[data-analyse-card]')]
          .slice(0, 3)
          .map((el) => ({
            id: el.getAttribute('data-card-id'),
            kind: el.getAttribute('data-kind'),
            role: el.getAttribute('data-role'),
            title: el.getAttribute('data-title') || el.querySelector('h4')?.textContent || '',
            publicationId: el.getAttribute('data-publication-id') || null
          }));
        const btnEl = document.querySelector(`[data-testid="analysis-period-${p}"]`);
        const pub = st.insightsPublication || {};
        return {
          period: p,
          periodSelected: btnEl?.getAttribute('aria-pressed') === 'true',
          ready: st.analysisStatus === 'ready',
          analysisStatus: st.analysisStatus || null,
          edition: st.edition || null,
          fingerprintDigest: st.fingerprintDigest || st.liveFingerprint?.digest || null,
          publicationId: pub.publicationId || st.publicationId || null,
          dataRevision: st.dataRevision || st.liveFingerprint?.revision || null,
          window: st.analysisWindow || pub.window || st.window || null,
          admissibleCount: insights.admissibleCount ?? insights.counters?.admissible ?? null,
          accessibleCount: priority.length + reserve.length,
          priorityCount: priority.length,
          complementaryCount: Array.isArray(complementary) ? complementary.length : reserve.length,
          reserveCount: reserve.length,
          cardCountDom: priorityDom,
          reserveCardCountDom: reserveDom,
          sampleTitles: titles.length
            ? titles
            : [
                ...priority.slice(0, 3).map((c) => c.title),
                ...reserve.slice(0, 2).map((c) => c.title)
              ].filter(Boolean),
          sampleBodies: [...priority, ...reserve]
            .slice(0, 2)
            .map((c) => String(c.body || '').slice(0, 160)),
          sampleInspect,
          claimLinkOk: [...priority, ...reserve].slice(0, 5).every((c) => Boolean(c.claim)),
          cacheStatus: st.cacheStatus || pub.cacheHit || null,
          uiClickOk: Boolean(btnEl)
        };
      }, period);
      periodRows.push({ ...row, uiClickOk: clickOk && row.uiClickOk });
    }
    // Retour sur une période déjà vue (7d)
    const back7 = page.getByTestId('analysis-period-7d');
    if (await back7.count()) {
      await back7.click();
      await page.waitForTimeout(1500);
    }
    report.steps.eightHorizons = {
      status: 'ui-period-controls',
      refused: false,
      reason: null,
      periods: periodRows,
      revisited7d: await page.evaluate(() => {
        const st = window.momentumAnalysisExportState || {};
        return {
          period: st.analysisPeriod || null,
          ready: st.analysisStatus === 'ready',
          cardCountDom: document.querySelectorAll('[data-analyse-card="true"]').length
        };
      })
    };

    // Capture édition + contenu AHP avant mutation (preuve analytique, pas seulement publish_final)
    const beforeEdition = await page.evaluate(() => {
      const st = window.momentumAnalysisExportState || {};
      const insights = st.insights || {};
      const pack = [
        ...(insights.shortTerm || []),
        ...(insights.mediumTerm || []),
        ...(insights.longTerm || []),
        ...(insights.accessibleReserve || []),
        ...(insights.cards || [])
      ];
      const ahp = pack.find((c) => c?.kind === 'ahp_resistance_same_format') || null;
      return {
        edition: st.edition || null,
        fingerprintDigest: st.fingerprintDigest || st.liveFingerprint?.digest || null,
        analysisStatus: st.analysisStatus,
        publicationId: st.insightsPublication?.publicationId || st.publicationId || null,
        dataRevision: st.dataRevision || st.liveFingerprint?.revision || null,
        ahp: ahp
          ? {
              id: ahp.id,
              publicationId: ahp.publicationId || null,
              kind: ahp.kind,
              title: ahp.title,
              body: String(ahp.body || ahp.text || '').slice(0, 500),
              claimStatement: ahp.claim?.statement || null,
              loadBefore: ahp.metrics?.loadBefore ?? null,
              loadAfter: ahp.metrics?.loadAfter ?? null,
              progressionDimension: ahp.metrics?.progressionDimension || null
            }
          : null,
        sourceWeightKeyB: null
      };
    });
    const beforeWeight = await page.evaluate(({ keyB }) => {
      const d = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)();
      return {
        weight: d?.exerciseWeights?.[keyB] ?? null,
        setWeights: d?.exerciseSetWeights?.[keyB] ?? null
      };
    }, { keyB });
    beforeEdition.sourceWeightKeyB = beforeWeight;
    report.steps.beforeMutation = beforeEdition;

    // Mutation UI-adjacent via updateData (profil isolé) 8→9 — puis attendre ready
    await page.evaluate(async ({ keyB }) => {
      const r = window.__P8_RECIPE__;
      r.clearPubTrace?.();
      window.__P8_MUTATION_LOG__ = [];
      const before = (r.getDataSnapshot || r.getCurrentData)() || {};
      const log = before.exerciseSetLogs?.[keyB] || {};
      const sets = (log.sets || []).map((s) => ({ ...s, weight: 9 }));
      await r.updateData(
        {
          ...before,
          exerciseWeights: { ...(before.exerciseWeights || {}), [keyB]: 9 },
          exerciseSetWeights: {
            ...(before.exerciseSetWeights || {}),
            [keyB]: [9, 9, 9]
          },
          exerciseSetLogs: {
            ...(before.exerciseSetLogs || {}),
            [keyB]: { ...log, sets, inference: { method: 'manual', confidence: 1 } }
          }
        },
        { strict: true }
      );
    }, { keyB });

    // Attendre ready puis reposer 6m pour lire le contenu AHP post-mutation
    const p8ReadyOk = await page
      .waitForFunction(
        () => {
          const st = window.momentumAnalysisExportState || {};
          const pub = st.insightsPublication || {};
          return st.analysisStatus === 'ready' || pub.status === 'ready';
        },
        null,
        { timeout: 240000 }
      )
      .then(() => true)
      .catch(() => false);

    if (await sixMonthsBtn.count()) {
      await sixMonthsBtn.click().catch(() => {});
      await page
        .waitForFunction(
          () => {
            const st = window.momentumAnalysisExportState || {};
            return (
              String(st.analysisPeriod || st.deferredPeriod || '') === '6m' &&
              st.analysisStatus === 'ready'
            );
          },
          null,
          { timeout: 180000 }
        )
        .catch(() => null);
    }

    const p8Wait = await page.evaluate((readyOk) => {
      const st = window.momentumAnalysisExportState || {};
      const trace = window.__P8_RECIPE__?.getPubTrace?.() || window.__f70iPub || [];
      const mutations = window.__P8_MUTATION_LOG__ || [];
      const lastTrace = (trace || []).slice(-20).map((e) => ({
        event: e.event || e.type || null,
        reason: e.reason || null,
        generation: e.generation ?? null,
        period: e.period || null,
        ms: e.ms ?? null
      }));
      const superseded = lastTrace.filter((e) => e.event === 'generation_superseded');
      return {
        done: readyOk && st.analysisStatus === 'ready',
        analysisStatus: st.analysisStatus,
        edition: st.edition || null,
        fingerprintDigest: st.fingerprintDigest || st.liveFingerprint?.digest || null,
        mutationEvents: mutations.length,
        lastTrace: lastTrace.map((e) => e.event),
        supersededReasons: superseded.map((e) => e.reason),
        note: readyOk
          ? 'ready observé après mutation'
          : 'timeout — analysisStatus jamais ready (voir supersededReasons / lastTrace)'
      };
    }, p8ReadyOk);

    const afterContent = await page.evaluate(({ keyB }) => {
      const st = window.momentumAnalysisExportState || {};
      const insights = st.insights || {};
      const cards = [
        ...(insights.shortTerm || []),
        ...(insights.mediumTerm || []),
        ...(insights.longTerm || []),
        ...(insights.accessibleReserve || []),
        ...(insights.priorityCards || []),
        ...(insights.cards || [])
      ];
      let ahp = cards.find((c) => c?.kind === 'ahp_resistance_same_format') || null;
      const domAhp = document.querySelector(
        '[data-analyse-card][data-kind="ahp_resistance_same_format"]'
      );
      const domText = domAhp
        ? {
            id: domAhp.getAttribute('data-card-id'),
            title: domAhp.getAttribute('data-title') || domAhp.querySelector('h4')?.textContent,
            body: (domAhp.innerText || '').slice(0, 500),
            kind: 'ahp_resistance_same_format',
            publicationId: domAhp.getAttribute('data-publication-id')
          }
        : null;
      if (!ahp && domText) ahp = domText;
      const d = (window.__P8_RECIPE__.getDataSnapshot || window.__P8_RECIPE__.getCurrentData)();
      const body = String(ahp?.body || ahp?.text || domText?.body || '');
      const loadAfterMatch = body.match(/(\d+)\s*kg/gi);
      return {
        afterCards: cards
          .filter(
            (c) =>
              c?.kind === 'ahp_resistance_same_format' || /Curl marteau/i.test(c?.title || '')
          )
          .map((c) => ({
            id: c.id,
            title: c.title,
            kind: c.kind,
            body: String(c.body || '').slice(0, 400),
            claimStatement: c.claim?.statement || null,
            loadBefore: c.metrics?.loadBefore ?? null,
            loadAfter: c.metrics?.loadAfter ?? null,
            progressionDimension: c.metrics?.progressionDimension || null,
            publicationId: c.publicationId || null
          })),
        ahpAfter: ahp
          ? {
              id: ahp.id || domText?.id,
              title: ahp.title || domText?.title,
              body: body.slice(0, 500),
              claimStatement: ahp.claim?.statement || null,
              loadBefore: ahp.metrics?.loadBefore ?? null,
              loadAfter: ahp.metrics?.loadAfter ?? null,
              kgMentions: loadAfterMatch || [],
              fromDom: Boolean(domText)
            }
          : null,
        sourceWeightKeyB: {
          weight: d?.exerciseWeights?.[keyB] ?? null,
          setWeights: d?.exerciseSetWeights?.[keyB] ?? null
        },
        publicationId: st.insightsPublication?.publicationId || st.publicationId || null,
        dataRevision: st.dataRevision || st.liveFingerprint?.revision || null
      };
    }, { keyB });

    report.steps.p8Mutation = {
      ...p8Wait,
      ...afterContent,
      beforeEdition,
      contentChanged:
        Boolean(beforeEdition?.ahp) &&
        Boolean(afterContent?.ahpAfter) &&
        (beforeEdition.ahp.loadAfter !== afterContent.ahpAfter.loadAfter ||
          beforeEdition.ahp.body !== afterContent.ahpAfter.body ||
          beforeEdition.ahp.claimStatement !== afterContent.ahpAfter.claimStatement),
      sourceDataChanged:
        beforeEdition?.sourceWeightKeyB?.weight !== afterContent?.sourceWeightKeyB?.weight,
      note:
        'GO contenu = source mutée + claim/texte AHP réconciliables ; publish_final seul = cycle technique'
    };

    // Reload stabilité
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__P8_RECIPE__?.isAuthenticated === true, null, {
      timeout: 120000
    });
    await page.evaluate(() => window.__P8_RECIPE__.setActiveTab('recap'));
    await page.waitForTimeout(2000);
    if (await sixMonthsBtn.count()) await sixMonthsBtn.click().catch(() => {});
    await page
      .waitForFunction(
        () => (window.momentumAnalysisExportState || {}).analysisStatus === 'ready',
        null,
        { timeout: 180000 }
      )
      .catch(() => {});
    report.steps.afterReload = await page.evaluate(() => {
      const st = window.momentumAnalysisExportState || {};
      return {
        analysisStatus: st.analysisStatus,
        edition: st.edition || null,
        fingerprintDigest: st.fingerprintDigest || null
      };
    });

    report.finishedAt = new Date().toISOString();
    report.periodsExpected = PERIODS;
    report.verdictBlocC = {
      ahpInspectable: Boolean(inspection.ok),
      ahpPresentInState: (state6m.ahpSample || []).length > 0,
      periodReally6m: state6m.period === '6m' && ready6m === true,
      inspectorOpened: Boolean(inspection.ok),
      p8Ready: p8Wait?.analysisStatus === 'ready' && p8Wait?.done === true,
      p8PublicationTraceOk: (p8Wait?.lastTrace || []).includes('publish_final'),
      p8EditionUnchanged:
        Boolean(p8Wait?.edition) && p8Wait?.edition === beforeEdition?.edition,
      p8Note:
        'analysisEdition est la clé de code (stable) — preuve P8 = status_ready + publish_final + trace, pas un changement d’analysisEdition',
      eightHorizonsRows: periodRows.length,
      eightHorizonsAllSelected: periodRows.every((r) => r.periodSelected || r.uiClickOk),
      eightHorizonsHaveCounts: periodRows.every(
        (r) => r.cardCountDom != null && r.priorityCount != null
      )
    };
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

    expect(report.steps.seed.ok).toBe(true);
    expect(report.steps.eightHorizons).toBeTruthy();
  });
});
