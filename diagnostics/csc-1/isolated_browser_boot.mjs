/**
 * CSC-1.0 — déblocage navigateur isolé.
 * Profil Playwright distinct. N'utilise pas Chrome Default.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-1', 'dumps');
const PROFILE = path.join(ROOT, '.local', 'csc-1', 'browser-profile-boot');
const ORIGIN = 'http://localhost:3001';
const USER = {
  username: `csc1_${Date.now().toString(36)}`,
  password: 'Csc1Iso!99'
};

async function dismissHomeOverlay(page) {
  const unlock = page.getByRole('button', { name: /Unlock the app|Déverrouillez l.?app/i });
  await unlock.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
  if (await unlock.isVisible().catch(() => false)) {
    await page.waitForFunction(() => {
      const btn = [...document.querySelectorAll('button')].find((b) =>
        /Unlock the app|Déverrouillez l.?app/i.test(`${b.getAttribute('aria-label') || ''} ${b.textContent || ''}`)
      );
      return btn && !btn.disabled;
    }, null, { timeout: 60000 });
    await unlock.click({ force: true });
  }
}

async function idbState(page) {
  return page.evaluate(async () => {
    const databases = indexedDB.databases ? await indexedDB.databases() : [];
    const wt = databases.find((d) => d.name === 'WorkoutTrackerDB');
    if (!wt) return { databases: databases.map((d) => d.name), workout: null };
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    const stores = [...db.objectStoreNames];
    const readCount = (store) => new Promise((resolve) => {
      if (!stores.includes(store)) {
        resolve(null);
        return;
      }
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    });
    const workouts = await readCount('workouts');
    const sessions = await readCount('workoutSessions');
    const version = db.version;
    db.close();
    return {
      origin: location.origin,
      databases: databases.map((d) => ({ name: d.name, version: d.version })),
      workout: { version, stores, workouts, sessions }
    };
  });
}

async function boot(page) {
  await page.addInitScript(() => {
    window.__P8_RECIPE_ENABLE__ = true;
  });
  await page.goto(ORIGIN, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(
    () => Boolean(window.__P8_AUTH__?.register) && Boolean(window.__P8_AUTH__?.login),
    null,
    { timeout: 120000 }
  );
  await dismissHomeOverlay(page);
  const login = await page.evaluate(async ({ username, password }) => {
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
  }, USER);
  if (!login?.success) throw new Error(`login failed: ${login?.error || 'unknown'}`);
  await page.waitForFunction(
    () => window.__P8_RECIPE__?.isAuthenticated === true && typeof window.__P8_RECIPE__?.updateData === 'function',
    null,
    { timeout: 120000 }
  );
  await page.waitForFunction(() => window.__P8_RECIPE__?.isWorkoutDataLoading === false, null, { timeout: 90000 });
  return login;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.rmSync(PROFILE, { recursive: true, force: true });
  fs.mkdirSync(PROFILE, { recursive: true });
  const context = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 960 },
    args: ['--disable-extensions']
  });
  const page = context.pages()[0] || (await context.newPage());
  const t0 = Date.now();
  const login = await boot(page);
  const afterBoot = await idbState(page);
  await page.evaluate(() => window.__P8_RECIPE__?.setActiveTab?.('calendar'));
  await page.waitForFunction(
    () => Boolean(document.querySelector('[data-testid="calendar-month-grid"]'))
      || Boolean(document.querySelector('[data-testid^="calendar-day-"]')),
    null,
    { timeout: 60000 }
  );
  const calendarReady = true;
  const shot = path.join(OUT, 'csc1-boot-calendar.png');
  await page.screenshot({ path: shot, fullPage: false });
  await context.close();

  const context2 = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 960 },
    args: ['--disable-extensions']
  });
  const page2 = context2.pages()[0] || (await context2.newPage());
  await boot(page2);
  const afterReopen = await idbState(page2);
  await context2.close();

  const result = {
    capturedAt: new Date().toISOString(),
    isolation: {
      profile: PROFILE,
      origin: ORIGIN,
      realChromeDefaultUsed: false,
      username: USER.username
    },
    bootMs: Date.now() - t0,
    loginSuccess: Boolean(login?.success),
    afterBoot,
    calendarReady,
    afterReopen,
    screenshot: shot
  };
  fs.writeFileSync(path.join(OUT, 'BROWSER_BOOT.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({
    bootMs: result.bootMs,
    loginSuccess: result.loginSuccess,
    origin: afterBoot.origin,
    workout: afterBoot.workout,
    calendarReady,
    reopenStores: afterReopen.workout
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
