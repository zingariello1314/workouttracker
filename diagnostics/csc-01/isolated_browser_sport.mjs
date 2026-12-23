/**
 * CSC-0.1 — navigation Sport dans un profil isolé, après chargement.
 * N'utilise pas le profil Chrome réel. Ne contourne pas un verrouillage par secret réel.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-01', 'dumps', 'ISOLATED_BROWSER_SPORT.json');
const PROFILE = path.join(ROOT, '.local', 'csc-01', 'isolated-browser-profile-sport');
const ORIGIN = 'http://localhost:3001';

async function idbSummary(page) {
  return page.evaluate(async () => {
    const databases = indexedDB.databases ? await indexedDB.databases() : [];
    if (!databases.some((d) => d.name === 'WorkoutTrackerDB')) {
      return { databases: databases.map((d) => d.name), workouts: [] };
    }
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    const stores = [...db.objectStoreNames];
    let workouts = [];
    if (stores.includes('workouts')) {
      workouts = await new Promise((resolve, reject) => {
        const tx = db.transaction('workouts', 'readonly');
        const req = tx.objectStore('workouts').getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    }
    db.close();
    return {
      versionHint: true,
      stores,
      workouts: workouts.map((r) => {
        const data = r?.data && typeof r.data === 'object' ? r.data : r;
        return {
          id: r?.id ?? null,
          justificationCount: data?.dayJustifications ? Object.keys(data.dayJustifications).length : 0,
          checkedCount: data?.checkedExercises ? Object.values(data.checkedExercises).filter(Boolean).length : 0
        };
      })
    };
  });
}

async function main() {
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
  await page.goto(ORIGIN, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(8000);
  const afterHome = {
    loadMs: Date.now() - t0,
    text: (await page.locator('body').innerText()).slice(0, 500),
    idb: await idbSummary(page)
  };

  const unlockVisible = await page.getByText("Déverrouillez l'app").count();
  let sportClick = { attempted: false, error: null };
  try {
    sportClick.attempted = true;
    await page.getByRole('button', { name: 'Sport' }).first().click({ timeout: 5000 });
    await page.waitForTimeout(4000);
  } catch (e) {
    sportClick.error = String(e?.message || e);
  }
  const afterSport = {
    text: (await page.locator('body').innerText()).slice(0, 800),
    idb: await idbSummary(page)
  };
  const shot = path.join(ROOT, '.local', 'csc-01', 'dumps', 'isolated-browser-sport.png');
  await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
  await context.close();

  const result = {
    capturedAt: new Date().toISOString(),
    isolation: { profile: PROFILE, origin: ORIGIN, realChromeDefaultUsed: false },
    unlockVisible,
    afterHome,
    sportClick,
    afterSport,
    screenshot: shot
  };
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({
    unlockVisible,
    homeLoadMs: afterHome.loadMs,
    homeIdb: afterHome.idb,
    sportClick,
    sportText: afterSport.text.slice(0, 400),
    sportIdb: afterSport.idb
  }, null, 2));
}

main().catch((err) => { console.error(err); process.exit(1); });
