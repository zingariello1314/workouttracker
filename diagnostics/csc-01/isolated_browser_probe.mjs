/**
 * CSC-0.1 — sonde navigateur isolée.
 * Profil Playwright jetable. N'utilise pas Chrome Default.
 * Charge l'app sur localhost:3001 dans CE profil vide, pas le profil réel.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-01', 'dumps', 'ISOLATED_BROWSER_PROBE.json');
const PROFILE = path.join(ROOT, '.local', 'csc-01', 'isolated-browser-profile');
const ORIGIN = 'http://localhost:3001';

async function readWorkoutState(page) {
  return page.evaluate(async () => {
    const databases = indexedDB.databases ? await indexedDB.databases() : [];
    let row = null;
    if (databases.some((d) => d.name === 'WorkoutTrackerDB')) {
      const db = await new Promise((resolve, reject) => {
        const req = indexedDB.open('WorkoutTrackerDB');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => resolve(req.result);
      });
      if ([...db.objectStoreNames].includes('workouts')) {
        row = await new Promise((resolve, reject) => {
          const tx = db.transaction('workouts', 'readonly');
          const req = tx.objectStore('workouts').getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
      }
      db.close();
    }
    const summaries = (row || []).map((r) => {
      const data = r?.data && typeof r.data === 'object' ? r.data : r;
      return {
        id: r?.id ?? null,
        justificationCount: data?.dayJustifications ? Object.keys(data.dayJustifications).length : 0,
        justificationDates: data?.dayJustifications ? Object.keys(data.dayJustifications) : [],
        checkedCount: data?.checkedExercises ? Object.values(data.checkedExercises).filter(Boolean).length : 0
      };
    });
    return {
      href: location.href,
      title: document.title,
      bodyTextSample: (document.body?.innerText || '').slice(0, 400),
      databases: databases.map((d) => d.name),
      workouts: summaries
    };
  });
}

async function main() {
  fs.rmSync(PROFILE, { recursive: true, force: true });
  fs.mkdirSync(PROFILE, { recursive: true });
  const context = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1400, height: 900 },
    args: ['--disable-extensions']
  });
  const page = context.pages()[0] || (await context.newPage());
  const t0 = Date.now();
  let navError = null;
  try {
    await page.goto(ORIGIN, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(4000);
  } catch (e) {
    navError = String(e?.message || e);
  }
  const afterLoad = navError ? null : await readWorkoutState(page);
  const loadMs = Date.now() - t0;

  const ui = { calendarVisible: false, recapVisible: false, justificationUi: false, notes: [] };
  if (!navError) {
    const text = (afterLoad?.bodyTextSample || '').toLowerCase();
    ui.calendarVisible = /calendrier|calendar/.test(text);
    ui.recapVisible = /récap|recap/.test(text);
    const buttons = await page.locator('button, a, [role="tab"]').allTextContents().catch(() => []);
    ui.controlSample = buttons.slice(0, 40);
    ui.hasSport = buttons.some((t) => /sport|calendrier|séance|seance/i.test(t));
  }

  const shot = path.join(ROOT, '.local', 'csc-01', 'dumps', 'isolated-browser-load.png');
  if (!navError) await page.screenshot({ path: shot, fullPage: false }).catch(() => {});

  await context.close();
  const result = {
    capturedAt: new Date().toISOString(),
    isolation: {
      profile: PROFILE,
      origin: ORIGIN,
      realChromeDefaultUsed: false,
      note: 'Profil vide isolé. Les écritures éventuelles de l app restent dans ce profil jetable.'
    },
    navError,
    loadMs,
    afterLoad,
    ui,
    screenshot: fs.existsSync(shot) ? shot : null
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({
    navError,
    loadMs,
    title: afterLoad?.title,
    href: afterLoad?.href,
    workouts: afterLoad?.workouts,
    ui,
    body: afterLoad?.bodyTextSample
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
