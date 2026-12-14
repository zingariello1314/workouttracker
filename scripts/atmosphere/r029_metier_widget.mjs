/**
 * R029 — interactions widget réelles sur harness IDB isolé (atm-iso-*), pas le compte personnel.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R029_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const userDataDir = mkdtempSync(join(tmpdir(), 'r029-metier-'));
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
let report = { round: 'R029', origin: url, personalAccount: false, ok: false };

try {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(800);
  }

  const seeded = await page.evaluate(async () => {
    const today = (() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    })();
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
      id: 'r029-iso-prog',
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
    const training = pack?.scenes?.find((s) => s.preset === 'training');
    if (training) {
      pack.activeSceneId = training.id;
      localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    }
    return { ok: true, scope: DEFAULT_ISOLATED_IDB_SCOPE, today, harnessReady: Boolean(harness) };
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

  const before = await page.evaluate(() => ({
    mutate: window.__ATM_SPORT_BUNDLE__ || null,
    session: document.querySelector('[data-testid="atm-session-widget"]')?.getAttribute('data-session-date'),
    consult: document.querySelector('.atm-session-mode')?.textContent || null
  }));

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
  const gtg = page.locator('[data-testid="atm-gtg-pass-101"]');
  if (await gtg.count()) {
    await gtg.click({ timeout: 5000 }).catch(() => {});
    clicked.gtg = true;
  }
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
    const xp1 = await h.noteSessionXp(new Date().toISOString().slice(0, 10), 10);
    const xp2 = await h.noteSessionXp(new Date().toISOString().slice(0, 10), 10);
    return {
      notice: document.querySelector('.atm-sport-notice')?.textContent || null,
      sessionStatus: document.querySelector('[data-status]')?.getAttribute('data-status'),
      checkedUi: document.querySelector('[data-testid="atm-session-check-101"]')?.getAttribute('aria-pressed'),
      rawChecked: raw?.checkedExercises || {},
      rawGtgDays: raw?.enduranceData?.gtg?.days || {},
      rawChallenges: raw?.enduranceData?.challenges || [],
      xpFirst: xp1?.xpEntries?.length,
      xpSecond: xp2?.xpEntries?.length,
      consult: document.querySelector('.atm-session-mode')?.textContent || null
    };
  });

  const persistedCheck = Object.values(after.rawChecked || {}).some(Boolean);
  const xpDedup = after.xpFirst === 1 && after.xpSecond === 1;
  const canMutateUi = after.consult !== 'Consultation' || clicked.save;
  report = {
    round: 'R029',
    origin: url,
    personalAccount: false,
    userDataDir,
    seeded,
    before,
    clicked,
    after,
    persistedCheck,
    xpDedup,
    ok: Boolean(seeded?.ok && clicked.check && clicked.save && persistedCheck && xpDedup && canMutateUi)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r029_metier_widget.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await ctx.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
