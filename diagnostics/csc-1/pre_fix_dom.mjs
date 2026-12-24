/**
 * CSC-1.0 — reproductions DOM avant correction, code produit actuel.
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
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-prefix');
const USER = { username: `csc1pre_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };
const TODAY = ymdLocal();
const DAY = addDaysYmd(TODAY, -2);
const DAY_LEGACY = addDaysYmd(TODAY, -3);
const DAY_NO_CREATED = addDaysYmd(TODAY, -4);

function record(results, id, title, observed, extra = {}) {
  results.push({ id, title, observed, evidence: 'isolated-browser-dom', ...extra });
  fs.writeFileSync(path.join(OUT, 'PRE_FIX_DOM.partial.json'), JSON.stringify({ results }, null, 2));
}

async function main() {
  ensureDir(OUT);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const results = [];
  const context = await launchProfile(PROFILE);
  const page = context.pages()[0] || (await context.newPage());
  const tBoot = Date.now();
  await bootIsolated(page, USER);
  const bootMs = Date.now() - tBoot;
  await openCalendar(page);
  const calendarVisible = await page.locator('.calendar-scorebook-panel[data-testid="calendar-month-grid"]').isVisible();
  record(results, 'UI-02a', 'calendrier accessible', { bootMs, calendar: calendarVisible });
  await page.screenshot({ path: path.join(OUT, 'prefix-calendar-ready.png') });

  const tJust = Date.now();
  await clickDay(page, DAY);
  let addObserved;
  try {
    await justifyViaDom(page, { reasonLabel: 'Maladie', note: 'csc1-pre' });
      await page.waitForFunction(
      (day) => {
        const snap = window.__P8_RECIPE__?.getDataSnapshot?.() || window.__P8_RECIPE__?.getCurrentData?.();
        return Boolean(snap?.dayJustifications?.[day]);
      },
      DAY,
      { timeout: 15000 }
    ).catch(() => {});
    const afterAdd = await readWorkoutJustifications(page);
    addObserved = {
      ms: Date.now() - tJust,
      memoryHas: Boolean(afterAdd.memory?.[DAY]),
      idbHas: Boolean(afterAdd.idb?.[DAY]),
      reason: afterAdd.idb?.[DAY]?.reason || afterAdd.memory?.[DAY]?.reason || null
    };
  } catch (e) {
    addObserved = { error: String(e?.message || e), body: (await page.locator('body').innerText()).slice(0, 500) };
  }
  await page.screenshot({ path: path.join(OUT, 'prefix-after-add.png') });
  record(results, 'UI-02b', 'ajout justification calendrier', addObserved);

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
  const reloadUi = await page.locator(`.calendar-scorebook-panel [data-testid="calendar-day-${DAY}"]`).first().innerText().catch(() => '');
  record(results, 'UI-02c', 'reload après ajout', {
    memoryHas: Boolean(afterReload.memory?.[DAY]),
    idbHas: Boolean(afterReload.idb?.[DAY]),
    immediateMemoryHas: Boolean(afterReload.immediate?.memory?.[DAY]),
    immediateIdbHas: Boolean(afterReload.immediate?.idb?.[DAY]),
    cellText: reloadUi
  });

  await page.evaluate(async () => {
    const r = window.__P8_RECIPE__;
    await r.updateData((prev) => ({
      ...(prev || {}),
      trainingPrefs: { ...(prev?.trainingPrefs || {}), csc1Probe: Date.now() }
    }), { strict: true });
  });
  const afterIndep = await readWorkoutJustifications(page);
  record(results, 'UI-02d', 'sauvegarde indépendante trainingPrefs', {
    stillPresent: Boolean(afterIndep.idb?.[DAY] || afterIndep.memory?.[DAY])
  });

  await seedLegacyJustification(page, DAY_LEGACY, {
    reason: 'repos',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z'
  });
  await seedLegacyJustification(page, DAY_NO_CREATED, { reason: 'flemme' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await bootIsolated(page, USER);
  const afterLegacyReload = await readWorkoutJustifications(page);
  record(results, 'UI-02e', 'justification ancienne valide après reload', {
    kept: Boolean(afterLegacyReload.memory?.[DAY_LEGACY] || afterLegacyReload.idb?.[DAY_LEGACY]),
    memory: afterLegacyReload.memory?.[DAY_LEGACY] || null,
    idb: afterLegacyReload.idb?.[DAY_LEGACY] || null
  });
  record(results, 'UI-02f', 'justification sans createdAt après reload', {
    memoryKept: Boolean(afterLegacyReload.memory?.[DAY_NO_CREATED]),
    idbKept: Boolean(afterLegacyReload.idb?.[DAY_NO_CREATED]),
    memory: afterLegacyReload.memory?.[DAY_NO_CREATED] || null,
    idb: afterLegacyReload.idb?.[DAY_NO_CREATED] || null
  });

  let recapObserved;
  try {
    await openRecap(page);
    recapObserved = { opened: true, textSample: (await page.locator('body').innerText()).slice(0, 250) };
    await openCalendar(page);
    recapObserved.backToCalendar = true;
  } catch (e) {
    recapObserved = { error: String(e?.message || e) };
  }
  record(results, 'UI-03', 'navigation calendrier recap calendrier', recapObserved);

  await context.close();
  const context2 = await launchProfile(PROFILE);
  const page2 = context2.pages()[0] || (await context2.newPage());
  await bootIsolated(page2, USER);
  const afterReopen = await readWorkoutJustifications(page2);
  record(results, 'UI-02g', 'fermeture et réouverture profil test', {
    addedDayKept: Boolean(afterReopen.idb?.[DAY] || afterReopen.memory?.[DAY]),
    noCreatedAtMemory: Boolean(afterReopen.memory?.[DAY_NO_CREATED]),
    noCreatedAtIdb: Boolean(afterReopen.idb?.[DAY_NO_CREATED])
  });
  await context2.close();

  const report = { capturedAt: new Date().toISOString(), user: USER.username, day: DAY, results };
  fs.writeFileSync(path.join(OUT, 'PRE_FIX_DOM.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
