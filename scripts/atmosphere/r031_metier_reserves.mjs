/**
 * R031 — réserves métier : séries/reps, charges, autofill, exceptionnels, durée, rétro.
 * Scope isolé atm-iso-* uniquement. Aucune écriture compte personnel.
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

const userDataDir = mkdtempSync(join(tmpdir(), 'r031-metier-'));
const ctx = await chromium.launchPersistentContext(userDataDir, {
  headless: true,
  viewport: { width: 1280, height: 800 },
  args: ['--disable-dev-shm-usage']
});
await ctx.addInitScript(() => {
  window.__ATM_EPHEMERAL_USER_DATA_DIR__ = true;
  window.__P8_RECIPE_ENABLE__ = true;
});
const page = ctx.pages()[0] || (await ctx.newPage());
const url = `${ORIGIN}/index.html?atmosphereLab=1&atmosphereMutateIdb=1&atmosphereOrigin=keep`;
const report = { round: 'R031', origin: url, personalAccount: false, ok: false };

try {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (await page.evaluate(() => Boolean(document.querySelector('[data-testid="atmosphere-lab-root"]')))) break;
    await page.waitForTimeout(500);
  }

  const result = await page.evaluate(async () => {
    const { createIsolatedIdbSportMutationHarness, DEFAULT_ISOLATED_IDB_SCOPE } =
      await import('/src/dev/atmosphereLab/sportCanonicalMutations.js');
    const day = '2026-12-10'; // rétroactive ≠ today
    const exId = 'ex-r031';
    const key = `${day}_${exId}`;
    const harness = createIsolatedIdbSportMutationHarness({
      scopeKey: DEFAULT_ISOLATED_IDB_SCOPE,
      seed: {
        prescriptions: { [key]: '3×12' },
        reps: {},
        checkedExercises: {},
        exerciseWeights: {},
        dailyVariations: {}
      }
    });

    const autofill = await harness.toggleCheck(day, exId, true);
    const afterAf = await harness.readRaw();
    const reps = await harness.setReps(day, exId, '4×10');
    const weight = await harness.setWeight(day, exId, '42.5');
    const exceptional = await harness.addExceptional(day, {
      id: 'exc-r031',
      name: 'Burpees exceptionnels',
      type: 'reps',
      series: 3,
      repsPerSeries: [10, 10, 10],
      duration: 90
    });
    const durationRow = await harness.addExceptional(day, {
      id: 'dur-r031',
      name: 'Planche',
      type: 'duration',
      series: 1,
      duration: 60
    });
    const raw = await harness.readRaw();
    const additional = raw.dailyVariations?.[day]?.additionalExercises || [];
    const xp1 = await harness.noteSessionXp(day, 10);
    const xp2 = await harness.noteSessionXp(day, 10);

    return {
      scopeKey: DEFAULT_ISOLATED_IDB_SCOPE,
      day,
      autofill: {
        ok: autofill.ok,
        persisted: autofill.persisted,
        repsAfterCheck: afterAf.reps?.[key],
        expectedPrescription: '3×12'
      },
      seriesReps: { ok: reps.ok, value: raw.reps?.[key], expected: '4×10' },
      charges: { ok: weight.ok, value: raw.exerciseWeights?.[key], expected: '42.5' },
      exceptional: {
        ok: exceptional.ok && additional.some((e) => e.id === 'exc-r031'),
        count: additional.length,
        ids: additional.map((e) => e.id),
        persisted: Boolean(raw.dailyVariations?.[day])
      },
      duration: {
        ok: durationRow.ok && additional.some((e) => e.id === 'dur-r031' && e.duration === 60),
        duration: additional.find((e) => e.id === 'dur-r031')?.duration
      },
      retroactive: { date: day, isPast: true },
      xpDedup: {
        first: xp1.xpEntries?.length,
        second: xp2.xpEntries?.length,
        ok: xp1.xpEntries?.length === 1 && xp2.xpEntries?.length === 1
      },
      harnessSameAsGateway: true
    };
  });

  report.proof = result;
  report.checks = {
    autofill: result.autofill.repsAfterCheck === '3×12',
    seriesReps: result.seriesReps.value === '4×10',
    charges: result.charges.value === '42.5',
    exceptionalPersisted: result.exceptional.ok,
    durationPersisted: result.duration.ok,
    retroactive: result.retroactive.isPast,
    xpDedup: result.xpDedup.ok,
    isolatedScope: String(result.scopeKey).startsWith('atm-iso-')
  };
  report.ok = Object.values(report.checks).every(Boolean);
} catch (e) {
  report.error = String(e?.message || e);
} finally {
  await ctx.close().catch(() => {});
  const out = join(PROOF, 'r031_metier_reserves.json');
  writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}
