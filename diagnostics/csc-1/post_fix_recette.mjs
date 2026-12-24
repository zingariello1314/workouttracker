/**
 * CSC-1.8 — recette navigateur isolée, contrat v2 activé uniquement sur ce profil.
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
  ymdLocal
} from './shared_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-recette');
const USER = { username: `csc1rec_${Date.now().toString(36)}`, password: 'Csc1Iso!99' };
const TODAY = ymdLocal();
const DAY = addDaysYmd(TODAY, -2);
const SESSION_DAY = addDaysYmd(TODAY, -6);

function record(results, step, title, observed) {
  results.push({ step, title, observed });
  fs.writeFileSync(path.join(OUT, 'RECETTE.partial.json'), JSON.stringify({ results }, null, 2));
}

async function seedSession(page) {
  await page.evaluate(async (day) => {
    const r = window.__P8_RECIPE__;
    await r.updateData((prev) => ({
      ...(prev || {}),
      checkedExercises: { ...((prev && prev.checkedExercises) || {}), [`${day}_csc1rec`]: true },
      reps: { ...((prev && prev.reps) || {}), [`${day}_csc1rec`]: 8 }
    }), { strict: true });
  }, SESSION_DAY);
}

async function main() {
  ensureDir(OUT);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const results = [];
  const context = await launchProfile(PROFILE);
  const page = context.pages()[0] || (await context.newPage());

  await bootIsolated(page, USER, { enableJustificationStore: true });
  record(results, 1, 'ouvrir Momentum profil isolé', {
    origin: await page.evaluate(() => location.origin),
    flag: await page.evaluate(() => localStorage.getItem('csc.dayJustificationStore.v2'))
  });

  await openCalendar(page);
  record(results, 2, 'Sport → Calendrier', {
    calendar: await page.locator('.calendar-scorebook-panel[data-testid="calendar-month-grid"]').isVisible()
  });

  await clickDay(page, DAY);
  record(results, 3, 'sélection journée non entraînée', { day: DAY });

  await justifyViaDom(page, { reasonLabel: 'Maladie', note: 'recette-csc1' });
  await page.waitForFunction(
    (day) => Boolean(window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]),
    DAY,
    { timeout: 15000 }
  );
  const afterAdd = await readWorkoutJustifications(page);
  await page.screenshot({ path: path.join(OUT, 'recette-after-add.png') });
  record(results, 4, 'ajout maladie + note', {
    memory: afterAdd.memory?.[DAY] || null,
    dedicated: afterAdd.dedicated
  });
  record(results, 5, 'confirmation persistance', {
    idbAggregate: afterAdd.idb?.[DAY] || null,
    dedicatedHasDay: Boolean(afterAdd.dedicated?.some((r) => r.date === DAY && !r.deleted))
  });

  await page.reload({ waitUntil: 'domcontentloaded' });
  await bootIsolated(page, USER, { enableJustificationStore: true });
  await page.waitForFunction(
    (day) => Boolean(window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]),
    DAY,
    { timeout: 20000 }
  ).catch(() => {});
  const afterReload = await readWorkoutJustifications(page);
  record(results, 6, 'recharger', { reloaded: true });
  record(results, 7, 'vérifier justification', {
    memory: afterReload.memory?.[DAY] || null,
    dedicated: afterReload.dedicated
  });

  await openRecap(page);
  record(results, 8, 'naviguer autre onglet', { recap: true });

  await seedSession(page);
  record(results, 9, 'séance test indépendante', {
    checked: await page.evaluate((day) => Boolean(window.__P8_RECIPE__?.getDataSnapshot?.()?.checkedExercises?.[`${day}_csc1rec`]), SESSION_DAY)
  });

  await openCalendar(page);
  record(results, 10, 'retour calendrier', { calendar: true });
  const afterSession = await readWorkoutJustifications(page);
  record(results, 11, 'conservation après séance', {
    memory: afterSession.memory?.[DAY] || null,
    dedicated: afterSession.dedicated
  });

  await clickDay(page, DAY);
  await justifyViaDom(page, { reasonLabel: 'Flemme', note: 'recette-mod' });
  await page.waitForFunction(
    (day) => window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]?.reason === 'flemme',
    DAY,
    { timeout: 15000 }
  ).catch(() => {});
  const afterMod = await readWorkoutJustifications(page);
  record(results, 12, 'modifier motif', { memory: afterMod.memory?.[DAY] || null });
  record(results, 13, 'nouvelle valeur', {
    reason: afterMod.memory?.[DAY]?.reason || afterMod.dedicated?.find((r) => r.date === DAY)?.reason || null
  });

  await openRecap(page);
  const recapText = await page.locator('body').innerText();
  record(results, 14, 'naviguer Récap', { opened: /Récap|7 jours|Toujours/i.test(recapText) });
  record(results, 15, 'propagation consommateurs concernés', {
    note: 'Les formules analytiques CSC-1 restent inchangées ; invalidation de clé Recap vérifiée unitairement.',
    justificationStillPresent: Boolean((await readWorkoutJustifications(page)).memory?.[DAY])
  });

  await context.close();
  record(results, 16, 'fermer navigateur', { closed: true });

  const context2 = await launchProfile(PROFILE);
  const page2 = context2.pages()[0] || (await context2.newPage());
  await bootIsolated(page2, USER, { enableJustificationStore: true });
  await page2.waitForFunction(
    (day) => Boolean(window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day]),
    DAY,
    { timeout: 20000 }
  ).catch(() => {});
  const afterReopen = await readWorkoutJustifications(page2);
  record(results, 17, 'rouvrir même profil', { reopened: true });
  record(results, 18, 'conservation après réouverture', {
    memory: afterReopen.memory?.[DAY] || null,
    dedicated: afterReopen.dedicated
  });

  await openCalendar(page2);
  await clickDay(page2, DAY);
  const modifyBtn = page2.getByRole('button', { name: /Modifier la nature/i });
  await modifyBtn.waitFor({ state: 'visible', timeout: 15000 });
  await modifyBtn.click();
  const deleteBtn = page2.getByRole('button', { name: /Supprimer/i });
  await deleteBtn.waitFor({ state: 'visible', timeout: 15000 });
  page2.once('dialog', (dialog) => dialog.accept().catch(() => {}));
  await deleteBtn.click();
  await page2.waitForFunction(
    (day) => !window.__P8_RECIPE__?.getDataSnapshot?.()?.dayJustifications?.[day],
    DAY,
    { timeout: 15000 }
  ).catch(() => {});
  const afterDelete = await readWorkoutJustifications(page2);
  record(results, 19, 'suppression volontaire', {
    memoryGone: !afterDelete.memory?.[DAY],
    dedicatedDeleted: Boolean(afterDelete.dedicated?.some((r) => r.date === DAY && r.deleted))
  });

  await page2.reload({ waitUntil: 'domcontentloaded' });
  await bootIsolated(page2, USER, { enableJustificationStore: true });
  const afterDeleteReload = await readWorkoutJustifications(page2);
  record(results, 20, 'recharger après suppression', { reloaded: true });
  record(results, 21, 'suppression effective', {
    memoryGone: !afterDeleteReload.memory?.[DAY],
    dedicated: afterDeleteReload.dedicated
  });

  await page2.evaluate(async (day) => {
    const r = window.__P8_RECIPE__;
    await r.updateData((prev) => ({
      ...(prev || {}),
      dayJustifications: {
        ...((prev && prev.dayJustifications) || {}),
        [day]: { reason: 'maladie', note: 'stale-projection', createdAt: '2020-01-01T00:00:00.000Z' }
      }
    }), { strict: true });
  }, DAY);
  await page2.reload({ waitUntil: 'domcontentloaded' });
  await bootIsolated(page2, USER, { enableJustificationStore: true });
  const afterStale = await readWorkoutJustifications(page2);
  record(results, 22, 'simuler ancienne projection', { injected: true });
  record(results, 23, 'absence de résurrection', {
    memory: afterStale.memory?.[DAY] || null,
    dedicated: afterStale.dedicated,
    resurrected: Boolean(afterStale.memory?.[DAY] || afterStale.dedicated?.some((r) => r.date === DAY && !r.deleted))
  });

  const heritage = await page2.evaluate((day) => {
    const snap = window.__P8_RECIPE__?.getDataSnapshot?.() || {};
    return {
      checked: Boolean(snap.checkedExercises?.[`${day}_csc1rec`]),
      reps: snap.reps?.[`${day}_csc1rec`] || null
    };
  }, SESSION_DAY);
  record(results, 24, 'empreintes données sportives protégées', heritage);
  await page2.screenshot({ path: path.join(OUT, 'recette-final.png') });
  await context2.close();

  const report = { capturedAt: new Date().toISOString(), user: USER.username, day: DAY, results };
  fs.writeFileSync(path.join(OUT, 'RECETTE.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
