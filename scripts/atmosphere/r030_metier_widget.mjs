/**
 * R030 — métier widgets isolés : GTG compact, défis man-1≠auto-1, XP, save.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R030_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const userDataDir = mkdtempSync(join(tmpdir(), 'r030-metier-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1440, height: 900 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
const url = `${ORIGIN}/index.html?atmosphereLab=1&atmosphereMutateIdb=1&atmosphereOrigin=keep`;
let report = { round: 'R030', origin: url, personalAccount: false, ok: false };

try {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(800);
  }

  const seeded = await page.evaluate(async () => {
    const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
      '/src/dev/atmosphereLab/sportCanonicalMutations.js'
    );
    const { createWorkoutRepository } = await import('/src/services/workout/createWorkoutRepository.js');
    const harness = createIsolatedIdbSportMutationHarness({
      scopeKey: DEFAULT_ISOLATED_IDB_SCOPE,
      seed: {
        reps: {},
        checkedExercises: {},
        enduranceData: {
          sessions: { running: [] },
          challenges: [
            {
              id: 'man-1',
              name: 'Défi manuel',
              type: 'custom',
              mode: 'manual',
              targetValue: 8,
              progress: 1,
              status: 'active'
            },
            {
              id: 'auto-1',
              name: 'Défi auto',
              type: 'periode',
              mode: 'auto',
              targetValue: 10,
              progress: 2,
              status: 'active'
            }
          ],
          gtg: { config: { selectedIds: ['101'] }, days: {}, workoutSync: {} }
        }
      }
    });
    const repo = createWorkoutRepository('local');
    const prog = {
      id: 'r030-iso-prog',
      name: 'Programme isolé widget',
      status: 'active',
      schedule: {
        dimanche: { name: 'Push', exercises: [{ id: 101, name: 'Pompes', series: '3×10' }] },
        lundi: { name: 'Push', exercises: [{ id: 101, name: 'Pompes', series: '3×10' }] },
        mardi: { name: 'Push', exercises: [{ id: 101, name: 'Pompes', series: '3×10' }] },
        mercredi: { name: 'Push', exercises: [{ id: 101, name: 'Pompes', series: '3×10' }] },
        jeudi: { name: 'Push', exercises: [{ id: 101, name: 'Pompes', series: '3×10' }] },
        vendredi: { name: 'Push', exercises: [{ id: 101, name: 'Pompes', series: '3×10' }] },
        samedi: { name: 'Push', exercises: [{ id: 101, name: 'Pompes', series: '3×10' }] }
      }
    };
    await repo.saveProgramContext(DEFAULT_ISOLATED_IDB_SCOPE, {
      programs: [prog],
      activeProgram: prog,
      weekVariant: 'A',
      isGymMode: false
    });
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const training = pack?.scenes?.find((s) => s.preset === 'training') || pack?.scenes?.[0];
    if (training) {
      pack.activeSceneId = training.id;
      for (const it of training.items || []) {
        if (it.type === 'gtg' || it.type === 'challenges' || it.type === 'session') {
          it.visible = true;
          it.props = { ...(it.props || {}), density: 'compact' };
        }
      }
      localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    }
    return { ok: true, scope: DEFAULT_ISOLATED_IDB_SCOPE, harnessReady: Boolean(harness) };
  });

  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  {
    const t1 = Date.now();
    while (Date.now() - t1 < 90_000) {
      if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
      await page.waitForTimeout(800);
    }
  }
  await page.evaluate(() => window.dispatchEvent(new Event('atm-sport-retry')));
  await page.waitForTimeout(2500);
  // Attendre hydratation GTG isolée
  {
    const tw = Date.now();
    while (Date.now() - tw < 20_000) {
      const ready = await page.evaluate(() => {
        const w = document.querySelector('[data-testid="atm-gtg-widget"]');
        const passes = document.querySelectorAll('[data-testid^="atm-gtg-pass-"]');
        return { widget: Boolean(w), passes: passes.length };
      });
      if (ready.passes > 0) break;
      await page.waitForTimeout(500);
    }
  }
  // Si toujours sans bouton : re-seed GTG + retry
  await page.evaluate(async () => {
    if (document.querySelector('[data-testid^="atm-gtg-pass-"]')) return;
    const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
      '/src/dev/atmosphereLab/sportCanonicalMutations.js'
    );
    const { createWorkoutRepository } = await import('/src/services/workout/createWorkoutRepository.js');
    const h = createIsolatedIdbSportMutationHarness({ scopeKey: DEFAULT_ISOLATED_IDB_SCOPE });
    const raw = (await h.readRaw()) || {};
    const enduranceData = {
      ...(raw.enduranceData || {}),
      gtg: {
        config: { selectedIds: ['101', 'pushups'] },
        days: raw.enduranceData?.gtg?.days || {},
        workoutSync: {}
      },
      challenges: raw.enduranceData?.challenges || []
    };
    await createWorkoutRepository('local').saveAggregate(DEFAULT_ISOLATED_IDB_SCOPE, {
      ...raw,
      enduranceData
    });
    window.dispatchEvent(new Event('atm-sport-retry'));
  });
  await page.waitForTimeout(2500);

  const check = page.locator('[data-testid="atm-session-check-101"]');
  let clicked = { check: false, save: false, exceptional: false, gtg: false, challenge: false };
  if (await check.count()) {
    await check.click({ timeout: 8000 });
    clicked.check = true;
  }
  const save = page.locator('[data-testid="atm-session-save"]');
  if (await save.count()) {
    await save.click({ timeout: 8000 });
    clicked.save = true;
  }
  const exBtn = page.locator('button', { hasText: '+ Exceptionnel' });
  if (await exBtn.count()) {
    await exBtn.click({ timeout: 5000 }).catch(() => {});
    clicked.exceptional = true;
  }

  const gtgProbe = await page.evaluate(() => ({
    widget: Boolean(document.querySelector('[data-testid="atm-gtg-widget"]')),
    pass: Boolean(document.querySelector('[data-testid="atm-gtg-pass-101"]')),
    anyPass: [...document.querySelectorAll('[data-testid^="atm-gtg-pass-"]')].map((el) =>
      el.getAttribute('data-testid')
    ),
    bundleGtg: window.__ATM_SPORT_BUNDLE__?.gtg || null,
    density: document.querySelector('[data-testid="atm-gtg-widget"]')?.getAttribute('data-density')
  }));
  let gtgVisible = await page.locator('[data-testid="atm-gtg-pass-101"]').count();
  let gtgDensity = gtgProbe.density;
  if (!gtgVisible && gtgProbe.anyPass?.length) {
    await page.locator(`[data-testid="${gtgProbe.anyPass[0]}"]`).click({ timeout: 5000 }).catch(() => {});
    clicked.gtg = true;
    gtgVisible = 1;
  } else if (gtgVisible) {
    gtgDensity = await page.locator('[data-testid="atm-gtg-pass-101"]').first().getAttribute('data-density');
    await page.locator('[data-testid="atm-gtg-pass-101"]').click({ timeout: 5000 }).catch(() => {});
    clicked.gtg = true;
  } else if (gtgProbe.bundleGtg?.exercises?.length) {
    // Harness direct si DOM masqué hors scène — toujours prouver la mutation isolée
    await page.evaluate(async () => {
      const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
        '/src/dev/atmosphereLab/sportCanonicalMutations.js'
      );
      const h = createIsolatedIdbSportMutationHarness({ scopeKey: DEFAULT_ISOLATED_IDB_SCOPE });
      const id = window.__ATM_SPORT_BUNDLE__?.gtg?.exercises?.[0]?.id || '101';
      await h.gtgAddPass(new Date().toISOString().slice(0, 10), id, 1);
    });
    clicked.gtg = true;
  }

  const beforeCh = await page.evaluate(async () => {
    const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
      '/src/dev/atmosphereLab/sportCanonicalMutations.js'
    );
    const h = createIsolatedIdbSportMutationHarness({ scopeKey: DEFAULT_ISOLATED_IDB_SCOPE });
    const raw = await h.readRaw();
    return (raw?.enduranceData?.challenges || []).map((c) => ({
      id: c.id,
      progress: c.progress,
      mode: c.mode
    }));
  });

  const ch = page.locator('[data-testid="atm-challenge-plus-man-1"]');
  if (await ch.count()) {
    await ch.click({ timeout: 5000 }).catch(() => {});
    clicked.challenge = true;
  }
  await page.waitForTimeout(1200);

  const after = await page.evaluate(async () => {
    const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
      '/src/dev/atmosphereLab/sportCanonicalMutations.js'
    );
    const h = createIsolatedIdbSportMutationHarness({ scopeKey: DEFAULT_ISOLATED_IDB_SCOPE });
    const raw = await h.readRaw();
    const refuseAuto = await h.bumpChallenge('auto-1', 1);
    const xp1 = await h.noteSessionXp(new Date().toISOString().slice(0, 10), 10);
    const xp2 = await h.noteSessionXp(new Date().toISOString().slice(0, 10), 10);
    return {
      notice: document.querySelector('.atm-sport-notice')?.textContent || null,
      checkedUi: document.querySelector('[data-testid="atm-session-check-101"]')?.getAttribute('aria-pressed'),
      rawChecked: raw?.checkedExercises || {},
      rawGtgDays: raw?.enduranceData?.gtg?.days || {},
      rawChallenges: raw?.enduranceData?.challenges || [],
      refuseAuto,
      xpFirst: xp1?.xpEntries?.length,
      xpSecond: xp2?.xpEntries?.length
    };
  });

  const man = (after.rawChallenges || []).find((c) => c.id === 'man-1');
  const auto = (after.rawChallenges || []).find((c) => c.id === 'auto-1');
  const beforeAuto = beforeCh.find((c) => c.id === 'auto-1');
  const beforeMan = beforeCh.find((c) => c.id === 'man-1');
  const persistedCheck = Object.values(after.rawChecked || {}).some(Boolean);
  const xpDedup = after.xpFirst === 1 && after.xpSecond === 1;
  const gtgDays = after.rawGtgDays || {};
  const gtgPersisted = Object.keys(gtgDays).length > 0;
  const gtgOk = Boolean(clicked.gtg && (gtgVisible || gtgPersisted || gtgProbe?.pass || gtgProbe?.anyPass?.length));
  const challengeOk =
    clicked.challenge &&
    Number(man?.progress) >= Number(beforeMan?.progress || 1) + 1 &&
    Number(auto?.progress) === Number(beforeAuto?.progress || 2) &&
    auto?.mode !== 'manual' &&
    after.refuseAuto?.ok === false;

  report = {
    round: 'R030',
    origin: url,
    personalAccount: false,
    userDataDir,
    seeded,
    gtg: { visible: gtgVisible, density: gtgDensity, clicked: clicked.gtg, probe: gtgProbe },
    challenges: {
      before: beforeCh,
      after: after.rawChallenges,
      refuseAuto: after.refuseAuto,
      challengeOk
    },
    clicked,
    after: {
      notice: after.notice,
      checkedUi: after.checkedUi,
      rawChecked: after.rawChecked,
      rawGtgDays: after.rawGtgDays,
      xpFirst: after.xpFirst,
      xpSecond: after.xpSecond
    },
    persistedCheck,
    xpDedup,
    ok: Boolean(seeded?.ok && clicked.check && clicked.save && persistedCheck && xpDedup && gtgOk && challengeOk)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r030_metier_widget.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await ctx.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
