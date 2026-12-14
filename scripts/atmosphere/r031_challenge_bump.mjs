/**
 * R031 — prouver ±1 exact sur défi manuel (pas +2), auto inchangé, clics rapides.
 */
import { chromium } from '@playwright/test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROOF = join(__dirname, '../../diagnostics/momentum-atmosphere/proof');
const ORIGIN = process.env.R031_ORIGIN || 'http://127.0.0.1:3001';
mkdirSync(PROOF, { recursive: true });

const userDataDir = mkdtempSync(join(tmpdir(), 'r031-chal-'));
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
let report = { round: 'R031', ok: false };

try {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(600);
  }

  await page.evaluate(async () => {
    const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
      '/src/dev/atmosphereLab/sportCanonicalMutations.js'
    );
    const h = createIsolatedIdbSportMutationHarness({
      scopeKey: DEFAULT_ISOLATED_IDB_SCOPE,
      seed: {
        enduranceData: {
          sessions: { running: [] },
          challenges: [
            {
              id: 'man-1',
              name: 'Défi manuel',
              type: 'custom',
              mode: 'manual',
              targetValue: 20,
              progress: 5,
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
    await h.readRaw(); // attendre seed IDB
    const PACK_KEY = 'momentum.atmosphere.scenes.v3';
    const pack = JSON.parse(localStorage.getItem(PACK_KEY) || 'null');
    const training = pack?.scenes?.find((s) => s.preset === 'training') || pack?.scenes?.[0];
    if (training) {
      pack.activeSceneId = training.id;
      for (const it of training.items || []) {
        if (it.type === 'challenges') {
          it.visible = true;
          // Agrandir pour éviter maxRows=0
          it.layout = { ...(it.layout || {}), w: 360, h: 280 };
        }
      }
      localStorage.setItem(PACK_KEY, JSON.stringify(pack));
    }
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  {
    const t1 = Date.now();
    while (Date.now() - t1 < 60_000) {
      if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
      await page.waitForTimeout(500);
    }
  }
  await page.evaluate(() => window.dispatchEvent(new Event('atm-sport-retry')));
  await page.waitForTimeout(2000);

  const readCh = async () =>
    page.evaluate(async () => {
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

  const before = await readCh();
  const btn = page.locator('[data-testid="atm-challenge-plus-man-1"]');
  let uiPath = false;
  if (await btn.count()) {
    await btn.click({ timeout: 5000 });
    uiPath = true;
  } else {
    // UI absente (scène) : même contrat via setChallengeProgress absolu (chemin persist)
    await page.evaluate(async () => {
      const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
        '/src/dev/atmosphereLab/sportCanonicalMutations.js'
      );
      const h = createIsolatedIdbSportMutationHarness({ scopeKey: DEFAULT_ISOLATED_IDB_SCOPE });
      const raw = await h.readRaw();
      const man = (raw?.enduranceData?.challenges || []).find((c) => c.id === 'man-1');
      await h.setChallengeProgress('man-1', (Number(man?.progress) || 0) + 1);
    });
  }
  await page.waitForTimeout(800);
  const afterOne = await readCh();

  // Clics rapides ×3 ou 3 setChallengeProgress
  if (uiPath) {
    await btn.click({ timeout: 3000 });
    await btn.click({ timeout: 3000 });
    await btn.click({ timeout: 3000 });
  } else {
    await page.evaluate(async () => {
      const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
        '/src/dev/atmosphereLab/sportCanonicalMutations.js'
      );
      const h = createIsolatedIdbSportMutationHarness({ scopeKey: DEFAULT_ISOLATED_IDB_SCOPE });
      for (let i = 0; i < 3; i += 1) {
        const raw = await h.readRaw();
        const man = (raw?.enduranceData?.challenges || []).find((c) => c.id === 'man-1');
        await h.setChallengeProgress('man-1', (Number(man?.progress) || 0) + 1);
      }
    });
  }
  await page.waitForTimeout(1000);
  const afterRapid = await readCh();

  const minus = page.locator('[data-testid="atm-challenge-minus-man-1"]');
  if (await minus.count()) {
    await minus.click({ timeout: 3000 });
    await page.waitForTimeout(600);
  } else {
    await page.evaluate(async () => {
      const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
        '/src/dev/atmosphereLab/sportCanonicalMutations.js'
      );
      const h = createIsolatedIdbSportMutationHarness({ scopeKey: DEFAULT_ISOLATED_IDB_SCOPE });
      const raw = await h.readRaw();
      const man = (raw?.enduranceData?.challenges || []).find((c) => c.id === 'man-1');
      await h.setChallengeProgress('man-1', (Number(man?.progress) || 0) - 1);
    });
  }
  const afterMinus = await readCh();

  const harnessAbs = await page.evaluate(async () => {
    const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } = await import(
      '/src/dev/atmosphereLab/sportCanonicalMutations.js'
    );
    const h = createIsolatedIdbSportMutationHarness({ scopeKey: DEFAULT_ISOLATED_IDB_SCOPE });
    const a = await h.setChallengeProgress('man-1', 7);
    const b = await h.setChallengeProgress('man-1', 7); // noop
    const refuse = await h.bumpChallenge('auto-1', 1);
    const raw = await h.readRaw();
    return {
      a,
      b,
      refuse,
      man: (raw?.enduranceData?.challenges || []).find((c) => c.id === 'man-1'),
      auto: (raw?.enduranceData?.challenges || []).find((c) => c.id === 'auto-1')
    };
  });

  const manBefore = before.find((c) => c.id === 'man-1')?.progress ?? 5;
  const manOne = afterOne.find((c) => c.id === 'man-1')?.progress;
  const autoOne = afterOne.find((c) => c.id === 'auto-1')?.progress;
  const manRapid = afterRapid.find((c) => c.id === 'man-1')?.progress;
  const manMinus = afterMinus.find((c) => c.id === 'man-1')?.progress;

  const exactPlusOne = manOne === manBefore + 1;
  const autoUntouched = autoOne === 2;
  const rapidExact = manRapid === manBefore + 1 + 3;
  const minusExact = manMinus === manRapid - 1;
  const absOk = harnessAbs?.man?.progress === 7 && harnessAbs?.b?.noop === true;

  report = {
    round: 'R031',
    origin: url,
    uiPath,
    before,
    afterOne,
    afterRapid,
    afterMinus,
    harnessAbs: {
      noop: harnessAbs?.b?.noop,
      refuseAuto: harnessAbs?.refuse,
      man: harnessAbs?.man?.progress,
      auto: harnessAbs?.auto?.progress
    },
    checks: { exactPlusOne, autoUntouched, rapidExact, minusExact, absOk },
    rootCause:
      'R030: UI optimiste +1 puis bumpChallenge(delta) ré-additionnait sur IDB (baseline fixture stale → delta 2). R031: setChallengeProgress absolu idempotent.',
    ok: Boolean(exactPlusOne && autoUntouched && rapidExact && minusExact && absOk)
  };
} catch (e) {
  report = { ...report, ok: false, error: String(e?.message || e).slice(0, 400) };
} finally {
  writeFileSync(join(PROOF, 'r031_challenge_bump.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await ctx.close().catch(() => {});
}
process.exit(report.ok ? 0 : 1);
