/**
 * CSC-1.0 — reproductions complémentaires avant correction.
 * Fixture isolée avec contenu séance, pour distinguer hasWorkoutContent du nettoyage createdAt.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  addDaysYmd,
  bootIsolated,
  clickDay,
  ensureDir,
  justifyViaDom,
  launchProfile,
  openCalendar,
  openRecap,
  readWorkoutJustifications,
  seedLegacyJustification,
  ymdLocal
} from './shared_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-prefix-followup');
const USER = { username: `csc1fu_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };
const TODAY = ymdLocal();
const DAY = addDaysYmd(TODAY, -2);
const DAY_LEGACY = addDaysYmd(TODAY, -3);
const DAY_NO_CREATED = addDaysYmd(TODAY, -4);
const DAY_SWAP = addDaysYmd(TODAY, -5);
const SEED_DAY = addDaysYmd(TODAY, -6);

async function seedWorkoutContent(page) {
  return page.evaluate(async (seedDay) => {
    const r = window.__P8_RECIPE__;
    await r.updateData((prev) => ({
      ...(prev || {}),
      checkedExercises: { ...((prev && prev.checkedExercises) || {}), [`${seedDay}_csc1seed`]: true },
      reps: { ...((prev && prev.reps) || {}), [`${seedDay}_csc1seed`]: 10 }
    }), { strict: true });
    return true;
  }, SEED_DAY);
}

async function recapFingerprints(page) {
  return page.evaluate(async () => {
    const snap = window.__P8_RECIPE__?.getDataSnapshot?.() || {};
    const recap = await import('/src/hooks/useRecapTabMetrics.js');
    const scope = await import('/src/utils/sport/recapComputeScope.js');
    return {
      checkedVolumeFingerprint: recap.checkedVolumeFingerprint(snap),
      snapshotRevisionOf: scope.snapshotRevisionOf(snap),
      justificationCount: Object.keys(snap.dayJustifications || {}).length
    };
  });
}

async function applySwapLikeProduct(page, dateStr) {
  return page.evaluate(async (swapDateStr) => {
    const r = window.__P8_RECIPE__;
    const current = r.getDataSnapshot() || {};
    const dayJustifications = { ...(current.dayJustifications || {}) };
    const fromJust = dayJustifications[swapDateStr];
    if (fromJust?.reason === 'repos') delete dayJustifications[swapDateStr];
    await r.updateData({
      ...current,
      dayJustifications,
      restDaySwaps: {
        ...(current.restDaySwaps || {}),
        csc1prog: {
          week: { fromDay: 'lundi', toDay: 'mardi', updatedAt: new Date().toISOString() }
        }
      }
    }, { strict: true });
    return { before: fromJust || null, after: (r.getDataSnapshot()?.dayJustifications || {})[swapDateStr] || null };
  }, dateStr);
}

function record(results, id, title, observed) {
  results.push({ id, title, observed, evidence: 'isolated-browser' });
}

async function main() {
  ensureDir(OUT);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const results = [];
  const context = await launchProfile(PROFILE);
  const page = context.pages()[0] || (await context.newPage());
  await bootIsolated(page, USER);
  await seedWorkoutContent(page);
  await openCalendar(page);

  await clickDay(page, DAY);
  await justifyViaDom(page, { reasonLabel: 'Maladie', note: 'followup' });
  await page.waitForFunction(
    (day) => Boolean(window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]),
    DAY,
    { timeout: 15000 }
  );
  const afterAdd = await readWorkoutJustifications(page);
  const fpBefore = await recapFingerprints(page);
  record(results, 'UI-02b-content', 'ajout justification avec patrimoine séance fixture', {
    memoryHas: Boolean(afterAdd.memory?.[DAY]),
    idbHas: Boolean(afterAdd.idb?.[DAY]),
    reason: afterAdd.idb?.[DAY]?.reason || null,
    note: afterAdd.idb?.[DAY]?.note || afterAdd.memory?.[DAY]?.note || null
  });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await bootIsolated(page, USER);
  await page.waitForFunction(
    (day) => Boolean(window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]),
    DAY,
    { timeout: 20000 }
  ).catch(() => {});
  const afterReloadImmediate = await readWorkoutJustifications(page);
  await openCalendar(page);
  const afterReload = await readWorkoutJustifications(page);
  afterReload.immediate = afterReloadImmediate;
  record(results, 'UI-02c-content', 'reload avec contenu séance fixture', {
    memoryHas: Boolean(afterReload.memory?.[DAY]),
    idbHas: Boolean(afterReload.idb?.[DAY]),
    immediateMemoryHas: Boolean(afterReload.immediate?.memory?.[DAY]),
    immediateIdbHas: Boolean(afterReload.immediate?.idb?.[DAY]),
    memory: afterReload.memory?.[DAY] || afterReload.immediate?.memory?.[DAY] || null,
    idb: afterReload.idb?.[DAY] || afterReload.immediate?.idb?.[DAY] || null
  });

  await page.evaluate(async () => {
    const r = window.__P8_RECIPE__;
    await r.updateData((prev) => ({
      ...(prev || {}),
      trainingPrefs: { ...(prev?.trainingPrefs || {}), csc1Probe: Date.now() }
    }), { strict: true });
  });
  const afterIndep = await readWorkoutJustifications(page);
  record(results, 'UI-02d-content', 'sauvegarde indépendante avec contenu séance', {
    stillPresent: Boolean(afterIndep.idb?.[DAY] || afterIndep.memory?.[DAY]),
    idb: afterIndep.idb?.[DAY] || null
  });

  await seedLegacyJustification(page, DAY_LEGACY, {
    reason: 'repos',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z'
  });
  await seedLegacyJustification(page, DAY_NO_CREATED, { reason: 'flemme' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await bootIsolated(page, USER);
  const afterLegacy = await readWorkoutJustifications(page);
  record(results, 'UI-02e-content', 'justification ancienne valide après reload, contenu séance', {
    memory: afterLegacy.memory?.[DAY_LEGACY] || null,
    idb: afterLegacy.idb?.[DAY_LEGACY] || null
  });
  record(results, 'UI-02f-content', 'justification sans createdAt après reload, contenu séance', {
    memory: afterLegacy.memory?.[DAY_NO_CREATED] || null,
    idb: afterLegacy.idb?.[DAY_NO_CREATED] || null
  });

  await seedLegacyJustification(page, DAY_SWAP, {
    reason: 'repos',
    note: 'swap-keep',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z'
  });
  const swap = await applySwapLikeProduct(page, DAY_SWAP);
  record(results, 'UI-04', 'swap repos — mutation identique au produit', swap);

  await seedLegacyJustification(page, DAY, {
    reason: 'flemme',
    note: 'cache-probe',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  const fpAfter = await recapFingerprints(page);
  record(results, 'UI-03-cache', 'empreintes Recap après modification de justification seule', {
    before: fpBefore,
    after: fpAfter,
    recapFingerprintUnchanged: fpBefore.checkedVolumeFingerprint === fpAfter.checkedVolumeFingerprint,
    snapshotRevisionUnchanged: fpBefore.snapshotRevisionOf === fpAfter.snapshotRevisionOf
  });

  await openRecap(page);
  const windows = [];
  for (const label of ["Aujourd'hui", '7 jours', '30 jours', '3 mois', '6 mois', '1 an', '2 ans', 'Toujours']) {
    const t0 = Date.now();
    const btn = page.getByRole('button', { name: label }).first();
    if (await btn.isVisible().catch(() => false)) {
      await btn.click();
      windows.push({ label, ms: Date.now() - t0, clicked: true });
    } else {
      windows.push({ label, clicked: false });
    }
  }
  record(results, 'UI-03-windows', 'navigation fenêtres Recap', { windows });
  await openCalendar(page);
  record(results, 'UI-03-content', 'retour calendrier après Recap', {
    calendar: await page.locator('.calendar-scorebook-panel[data-testid="calendar-month-grid"]').isVisible()
  });

  await context.close();
  const context2 = await launchProfile(PROFILE);
  const page2 = context2.pages()[0] || (await context2.newPage());
  await bootIsolated(page2, USER);
  const afterReopen = await readWorkoutJustifications(page2);
  record(results, 'UI-02g-content', 'fermeture/réouverture profil test avec contenu séance', {
    addedOrModified: afterReopen.idb?.[DAY] || afterReopen.memory?.[DAY] || null,
    legacy: afterReopen.idb?.[DAY_LEGACY] || afterReopen.memory?.[DAY_LEGACY] || null,
    noCreatedAtMemory: afterReopen.memory?.[DAY_NO_CREATED] || null,
    noCreatedAtIdb: afterReopen.idb?.[DAY_NO_CREATED] || null,
    swapDay: afterReopen.idb?.[DAY_SWAP] || afterReopen.memory?.[DAY_SWAP] || null
  });
  await context2.close();

  const report = { capturedAt: new Date().toISOString(), user: USER.username, results };
  fs.writeFileSync(path.join(OUT, 'PRE_FIX_FOLLOWUP.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
