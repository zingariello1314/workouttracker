import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

export const ORIGIN = 'http://localhost:3001';

export function ymdLocal(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDaysYmd(ymd, delta) {
  const d = new Date(`${ymd}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return ymdLocal(d);
}

export async function dismissHomeOverlay(page) {
  const unlock = page.getByRole('button', { name: /Unlock the app|Déverrouillez l.?app/i });
  const visible = await unlock.waitFor({ state: 'visible', timeout: 4000 }).then(() => true).catch(() => false);
  if (!visible) return;
  await page.waitForFunction(() => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      /Unlock the app|Déverrouillez l.?app/i.test(`${b.getAttribute('aria-label') || ''} ${b.textContent || ''}`)
    );
    return btn && !btn.disabled;
  }, null, { timeout: 60000 });
  await unlock.click({ force: true });
}

export async function launchProfile(profileDir) {
  fs.mkdirSync(profileDir, { recursive: true });
  return chromium.launchPersistentContext(profileDir, {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 960 },
    args: ['--disable-extensions']
  });
}

export async function bootIsolated(page, user, { enableJustificationStore = false } = {}) {
  await page.addInitScript((enableStore) => {
    window.__P8_RECIPE_ENABLE__ = true;
    if (enableStore) {
      try { localStorage.setItem('csc.dayJustificationStore.v2', '1'); } catch { /* ignore */ }
    }
  }, enableJustificationStore);
  await page.goto(ORIGIN, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__?.register) && Boolean(window.__P8_AUTH__?.login),
    null,
    { timeout: 120000 }
  );
  await dismissHomeOverlay(page);
  const auth = await page.evaluate(async ({ username, password }) => {
    const t0 = Date.now();
    while (window.__P8_AUTH__?.loading && Date.now() - t0 < 30000) {
      await new Promise((r) => setTimeout(r, 100));
    }
    const registered = await window.__P8_AUTH__.register({
      username,
      email: `${username}@csc1.local`,
      password,
      firstName: 'CSC1',
      lastName: 'Iso'
    });
    if (registered?.success) return registered;
    return window.__P8_AUTH__.login({ username, password, rememberMe: true });
  }, user);
  if (!auth?.success) throw new Error(`auth failed: ${auth?.error || 'unknown'}`);
  await page.waitForFunction(
    () => window.__P8_RECIPE__?.isAuthenticated === true && typeof window.__P8_RECIPE__?.updateData === 'function',
    null,
    { timeout: 120000 }
  );
  await page.waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, { timeout: 90000 });
  return auth;
}

export async function waitAppReady(page) {
  await page.waitForFunction(
    () => window.__P8_RECIPE__?.isAuthenticated === true && typeof window.__P8_RECIPE__?.updateData === 'function',
    null,
    { timeout: 120000 }
  );
  await page.waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, { timeout: 90000 });
}

export async function openCalendar(page) {
  await waitAppReady(page);
  const sportNav = page.locator('button, a, [role="button"]').filter({ hasText: /^(Sport)$/i }).first();
  if (await sportNav.count()) await sportNav.click().catch(() => {});
  await page.evaluate(() => {
    try { localStorage.setItem('sport.lastSubTab', 'calendar'); } catch { /* ignore */ }
    window.__P8_RECIPE__?.setActiveTab?.('calendar');
  });
  const navCal = page.getByRole('button', { name: /Calendrier|Calendar/i }).first();
  const navVisible = await navCal.waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false);
  if (navVisible) await navCal.click();
  await page.waitForFunction(
    () => {
      const grid = document.querySelector('.calendar-scorebook-panel[data-testid="calendar-month-grid"]')
        || document.querySelector('[data-testid="calendar-month-grid"].calendar-scorebook-mcal');
      if (!grid) return false;
      const style = window.getComputedStyle(grid);
      return style.visibility !== 'hidden' && style.display !== 'none' && grid.getClientRects().length > 0;
    },
    null,
    { timeout: 90000 }
  );
  const monthBtn = page.getByTestId('calendar-view-month').or(page.getByRole('button', { name: /^(Mois|Month)$/i })).first();
  if (await monthBtn.isVisible().catch(() => false)) await monthBtn.click();
  await page.locator('.calendar-scorebook-panel[data-testid="calendar-month-grid"]').waitFor({ state: 'visible', timeout: 30000 });
}

export async function openRecap(page) {
  await waitAppReady(page);
  await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('recap'));
  const recapNav = page.getByRole('button', { name: /Récap|Recap/i }).first();
  if (await recapNav.isVisible().catch(() => false)) await recapNav.click();
  await page.waitForFunction(
    () => /Récap|Recap|Analyse|Charge|fenêtre|aujourd/i.test(document.body?.innerText || ''),
    null,
    { timeout: 90000 }
  );
}

export async function readWorkoutJustifications(page) {
  return page.evaluate(async () => {
    const recipe = window.__P8_RECIPE__;
    const data = recipe?.getDataSnapshot?.() || recipe?.getCurrentData?.() || recipe?.data || null;
    const mem = data?.dayJustifications || {};
    const databases = indexedDB.databases ? await indexedDB.databases() : [];
    let idb = {};
    let workoutIds = [];
    if (databases.some((d) => d.name === 'WorkoutTrackerDB')) {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('WorkoutTrackerDB');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      });
      if ([...db.objectStoreNames].includes('workouts')) {
        const rows = await new Promise((resolve, reject) => {
          const tx = db.transaction('workouts', 'readonly');
          const req = tx.objectStore('workouts').getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
        workoutIds = rows.map((r) => r?.id ?? null);
        const row = rows[0];
        const payload = row?.data && typeof row.data === 'object' ? row.data : row;
        idb = payload?.dayJustifications || {};
      }
      db.close();
    }
    let dedicated = null;
    if (databases.some((d) => d.name === 'MomentumDayJustificationDB')) {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('MomentumDayJustificationDB');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      });
      const storeName = [...db.objectStoreNames].includes('records') ? 'records' : [...db.objectStoreNames][0];
      const records = storeName
        ? await new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const req = tx.objectStore(storeName).getAll();
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => reject(req.error);
          })
        : [];
      dedicated = records.map((r) => ({
        id: r.id,
        date: r.date,
        reason: r.reason,
        deleted: Boolean(r.deletedAt),
        createdAtKnown: r.createdAtKnown,
        revision: r.revision || null
      }));
      db.close();
    }
    return {
      memoryDates: Object.keys(mem),
      memory: mem,
      idbDates: Object.keys(idb),
      idb,
      workoutIds,
      dedicated
    };
  });
}

export async function seedLegacyJustification(page, dateStr, justification) {
  return page.evaluate(async ({ dateStr, justification }) => {
    const recipe = window.__P8_RECIPE__;
    await recipe.updateData((prev) => ({
      ...(prev || {}),
      dayJustifications: {
        ...((prev && prev.dayJustifications) || {}),
        [dateStr]: justification
      }
    }), { strict: true });
    return true;
  }, { dateStr, justification });
}

export async function clickDay(page, dateStr) {
  const cell = page.locator(`.calendar-scorebook-panel [data-testid="calendar-day-${dateStr}"]:not([data-calendar-view="year"])`);
  await cell.first().waitFor({ state: 'visible', timeout: 30000 });
  await cell.first().scrollIntoViewIfNeeded();
  await cell.first().click();
  const panel = page.locator('#calendar-scorebook-day-panel');
  await panel.waitFor({ state: 'visible', timeout: 15000 });
  const seanceTab = panel.getByRole('tab', { name: /^Séance$/i });
  await seanceTab.waitFor({ state: 'visible', timeout: 15000 });
  await seanceTab.scrollIntoViewIfNeeded();
  await seanceTab.click();
  await page.getByRole('button', { name: /Justifier l.?absence|Modifier la nature/i }).first()
    .waitFor({ state: 'visible', timeout: 15000 });
}

export async function justifyViaDom(page, { reasonLabel, note }) {
  const justifyBtn = page.getByRole('button', { name: /Justifier l.?absence|Modifier la nature|Justify/i });
  await justifyBtn.first().waitFor({ state: 'visible', timeout: 15000 });
  await justifyBtn.first().scrollIntoViewIfNeeded();
  await justifyBtn.first().click();
  const reasonByLabel = page.getByRole('radio', { name: new RegExp(reasonLabel, 'i') });
  await reasonByLabel.first().waitFor({ state: 'visible', timeout: 10000 });
  await reasonByLabel.first().click({ force: true });
  if (note) {
    const area = page.locator('textarea').last();
    await area.fill(note);
  }
  const save = page.getByRole('button', { name: /Sauvegarder|Enregistrer|Save/i });
  await save.last().click();
  await page.getByRole('radio', { name: new RegExp(reasonLabel, 'i') }).first()
    .waitFor({ state: 'hidden', timeout: 10000 })
    .catch(() => {});
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}
