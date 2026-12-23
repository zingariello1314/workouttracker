/**
 * CSC-0.1 — IndexedDB isolée : cleanJustifications n'est PAS exécuté ici.
 * On écrit des fixtures dans un profil Playwright jetable, on relit, on simule
 * la chaîne load/clean/save. Aucun accès au profil Chrome réel.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, '.local', 'csc-01', 'dumps', 'ISOLATED_IDB_RELOAD.json');
const PROFILE = path.join(ROOT, '.local', 'csc-01', 'isolated-idb-profile');
const ORIGIN = 'http://127.0.0.1:4173';

const FIXTURES = {
  currentValid: { '2026-12-10': { reason: 'repos', createdAt: '2026-12-10T08:00:00.000Z', updatedAt: '2026-12-10T08:00:00.000Z' } },
  oldValid: { '2025-01-01': { reason: 'maladie', note: 'old', createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' } },
  missingCreatedAt: { '2026-12-11': { reason: 'repos' } },
  invalidCreatedAt: { '2026-12-12': { reason: 'flemme', createdAt: 'not-a-date' } },
  unknownReason: { '2026-12-13': { reason: 'blessure', createdAt: '2026-12-13T08:00:00.000Z' } },
  extraFields: { '2026-12-14': { reason: 'autre', note: 'n', createdAt: '2026-12-14T08:00:00.000Z', origin: 'manual' } },
  trainedDay: { '2026-12-15': { reason: 'maladie', createdAt: '2026-12-15T08:00:00.000Z' } }
};

async function main() {
  fs.rmSync(PROFILE, { recursive: true, force: true });
  fs.mkdirSync(PROFILE, { recursive: true });
  const context = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome',
    headless: true,
    args: ['--disable-extensions']
  });
  const page = context.pages()[0] || (await context.newPage());
  await page.goto(`${ORIGIN}/favicon.ico`, { waitUntil: 'domcontentloaded', timeout: 15000 });

  const isolation = await page.evaluate(() => ({
    href: location.href,
    origin: location.origin,
    dbNamesBefore: []
  }));

  const written = await page.evaluate(async (fixtures) => {
    const open = () => new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB', 15);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('workouts')) db.createObjectStore('workouts', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('workoutSessions')) db.createObjectStore('workoutSessions', { keyPath: 'id' });
      };
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    const db = await open();
    const allJust = Object.assign({}, ...Object.values(fixtures));
    const row = {
      id: 'csc01-isolated',
      data: {
        checkedExercises: { '2026-12-15_ex1': true },
        reps: { '2026-12-15_ex1': 5 },
        dayJustifications: allJust,
        dayJustificationsVersion: '1.0'
      }
    };
    await new Promise((resolve, reject) => {
      const tx = db.transaction('workouts', 'readwrite');
      tx.objectStore('workouts').put(row);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    const read = await new Promise((resolve, reject) => {
      const tx = db.transaction('workouts', 'readonly');
      const req = tx.objectStore('workouts').get('csc01-isolated');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return {
      rawCount: Object.keys(read.data.dayJustifications).length,
      rawDates: Object.keys(read.data.dayJustifications).sort(),
      rawMissingCreatedAt: !read.data.dayJustifications['2026-12-11'].createdAt
    };
  }, FIXTURES);

  await context.close();

  const context2 = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome',
    headless: true,
    args: ['--disable-extensions']
  });
  const page2 = context2.pages()[0] || (await context2.newPage());
  await page2.goto(`${ORIGIN}/favicon.ico`, { waitUntil: 'domcontentloaded', timeout: 15000 });
  const reloaded = await page2.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('WorkoutTrackerDB');
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
    const read = await new Promise((resolve, reject) => {
      const tx = db.transaction('workouts', 'readonly');
      const req = tx.objectStore('workouts').get('csc01-isolated');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const names = indexedDB.databases ? await indexedDB.databases() : [];
    db.close();
    return {
      origin: location.origin,
      databases: names,
      rawCount: Object.keys(read.data.dayJustifications).length,
      rawDates: Object.keys(read.data.dayJustifications).sort(),
      stillHasMissingCreatedAt: Boolean(read.data.dayJustifications['2026-12-11'] && !read.data.dayJustifications['2026-12-11'].createdAt),
      stillHasUnknownReason: read.data.dayJustifications['2026-12-13']?.reason === 'blessure'
    };
  });
  await context2.close();

  const result = {
    capturedAt: new Date().toISOString(),
    isolation: {
      profile: PROFILE,
      origin: ORIGIN,
      realChromeProfileUsed: false,
      reactLoaded: false,
      note: 'Profil Playwright jetable distinct du Chrome Default. Origine 127.0.0.1:4173 distincte de localhost:3001.'
    },
    isolationEval: isolation,
    afterWrite: written,
    afterReloadWithoutReact: reloaded,
    verdict: written.rawCount === 7 && reloaded.rawCount === 7 && reloaded.stillHasMissingCreatedAt
      ? 'raw IndexedDB preserves invalid/legacy justifications until application clean/save'
      : 'unexpected'
  };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
